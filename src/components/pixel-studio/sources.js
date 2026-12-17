// Event sources. A source hands raw events to the studio and reports its
// connection state. The studio validates every event, so a source never needs
// to be trusted.
//
// Every source has this shape:
//   kind    "demo" or "live"
//   label   short name shown in the status panel
//   start({ onEvent(raw), onState({ state, attempt }) })
//   stop()
// Optional: pause() and resume() (called when the tab is hidden and shown),
// setOnline(boolean) and retry() for live sources.
//
// Connection states: "connecting", "open", "reconnecting", "offline", "error".

const between = (rng, [min, max]) => min + rng() * (max - min);

// The default source: a scripted demo that runs entirely in the browser.
export function createDemoSource({ scenes, timing, rng = Math.random, now = () => Date.now(), timers = globalThis, startAt }) {
  let handlers = null;
  let timer = null;
  let running = false;
  let paused = false;
  let sceneIndex =
    scenes.length === 0 ? 0 : Number.isInteger(startAt) ? startAt % scenes.length : Math.floor(rng() * scenes.length) % scenes.length;
  let beatIndex = 0;
  let sequence = 0;
  const runId = Math.floor(rng() * 0xffffff).toString(36);

  function clear() {
    if (timer !== null) timers.clearTimeout(timer);
    timer = null;
  }

  function schedule(ms) {
    clear();
    timer = timers.setTimeout(() => {
      timer = null;
      emit();
    }, ms);
  }

  function gapAfter(beat, next) {
    if (typeof beat.after === 'number') return beat.after;
    if (beat.type === 'move') return next && next.type === 'move' ? 600 : timing.walkAllowanceMs;
    if (beat.type === 'say') return Math.min(4200, Math.max(2400, 1400 + beat.message.length * 45));
    if (beat.type === 'report') return 1500;
    return 500;
  }

  function emit() {
    if (!running || paused || scenes.length === 0) return;
    const scene = scenes[sceneIndex];
    const beat = scene.beats[beatIndex];
    sequence += 1;
    const event = {
      id: `demo-${runId}-${sequence}`,
      characterId: beat.who,
      type: beat.type,
      message: beat.message || '',
      timestamp: now(),
      source: 'demo',
    };
    if (beat.area) event.area = beat.area;
    if (beat.to) event.to = beat.to;
    if (beat.phase) event.phase = beat.phase;

    beatIndex += 1;
    let wait;
    if (beatIndex >= scene.beats.length) {
      beatIndex = 0;
      sceneIndex = (sceneIndex + 1) % scenes.length;
      wait = between(rng, timing.sceneRestMs);
    } else {
      wait = gapAfter(beat, scene.beats[beatIndex]);
    }
    schedule(wait);
    handlers.onEvent(event);
  }

  return {
    kind: 'demo',
    label: 'Studio demo',
    start(h) {
      handlers = h;
      running = true;
      paused = false;
      handlers.onState({ state: 'open', attempt: 0 });
      schedule(timing.firstBeatMs);
    },
    stop() {
      running = false;
      clear();
      handlers = null;
    },
    pause() {
      paused = true;
      clear();
    },
    resume() {
      if (!running || !paused) return;
      paused = false;
      schedule(800);
    },
  };
}

// A reconnecting wrapper for a real feed. "connect" opens one connection and
// returns { close() }. It is given { onOpen, onMessage(data), onClose, onError }.
// Nothing here is used by the demo; it is the replaceable part for a verified
// live source later.
export function createLiveSource({
  connect,
  label = 'Live studio feed',
  timers = globalThis,
  backoff = { baseMs: 1000, maxMs: 15000, maxAttempts: 5 },
}) {
  let handlers = null;
  let connection = null;
  let timer = null;
  let running = false;
  let online = true;
  let attempts = 0;
  let generation = 0; // ignores callbacks from connections we have moved on from
  let lastState = null;

  function setState(state) {
    if (!handlers) return;
    const key = `${state}:${attempts}`;
    if (key === lastState) return;
    lastState = key;
    handlers.onState({ state, attempt: attempts });
  }

  function clearTimer() {
    if (timer !== null) timers.clearTimeout(timer);
    timer = null;
  }

  function closeConnection() {
    const c = connection;
    connection = null;
    if (c && typeof c.close === 'function') {
      try {
        c.close();
      } catch {
        // A connection that fails to close is already gone.
      }
    }
  }

  function retryLater() {
    if (!running) return;
    if (!online) {
      setState('offline');
      return;
    }
    attempts += 1;
    if (attempts > backoff.maxAttempts) {
      setState('error');
      return;
    }
    setState('reconnecting');
    const delay = Math.min(backoff.maxMs, backoff.baseMs * 2 ** (attempts - 1));
    clearTimer();
    timer = timers.setTimeout(() => {
      timer = null;
      open();
    }, delay);
  }

  function open() {
    if (!running || !online) return;
    generation += 1;
    const mine = generation;
    let finished = false;
    setState(attempts > 0 ? 'reconnecting' : 'connecting');
    const lost = () => {
      if (mine !== generation || finished) return;
      finished = true;
      closeConnection();
      retryLater();
    };
    try {
      connection = connect({
        onOpen: () => {
          if (mine !== generation || finished) return;
          attempts = 0;
          setState('open');
        },
        onMessage: (data) => {
          if (mine !== generation || finished || !handlers) return;
          handlers.onEvent(data);
        },
        onClose: lost,
        onError: lost,
      });
    } catch {
      connection = null;
      lost();
    }
  }

  return {
    kind: 'live',
    label,
    start(h) {
      handlers = h;
      running = true;
      attempts = 0;
      lastState = null;
      open();
    },
    stop() {
      running = false;
      generation += 1;
      clearTimer();
      closeConnection();
      handlers = null;
    },
    setOnline(value) {
      online = Boolean(value);
      if (!running) return;
      generation += 1;
      clearTimer();
      closeConnection();
      if (!online) {
        setState('offline');
      } else {
        attempts = 0;
        open();
      }
    },
    retry() {
      if (!running) return;
      generation += 1;
      clearTimer();
      closeConnection();
      attempts = 0;
      lastState = null;
      open();
    },
  };
}

// Server-sent events transport for createLiveSource. Use a same-origin URL
// served by the site's own backend. Never put keys or tokens in the URL: the
// browser can only be given data that is safe for every visitor to see.
export function sseTransport(url, { EventSourceImpl = globalThis.EventSource } = {}) {
  return ({ onOpen, onMessage, onError }) => {
    const stream = new EventSourceImpl(url);
    stream.onopen = () => onOpen();
    stream.onmessage = (message) => {
      let data = null;
      try {
        data = JSON.parse(message.data);
      } catch {
        data = null; // the studio counts this as an invalid event
      }
      onMessage(data);
    };
    stream.onerror = () => {
      stream.close();
      onError();
    };
    return { close: () => stream.close() };
  };
}

// A hand-driven transport for tests and the test harness page. It never touches
// the network.
export function createManualTransport() {
  let handlers = null;
  const api = {
    reachable: true,
    connections: 0,
    connect(h) {
      api.connections += 1;
      handlers = h;
      const mine = h;
      queueMicrotask(() => {
        if (handlers !== mine) return;
        if (api.reachable) mine.onOpen();
        else {
          handlers = null;
          mine.onError();
        }
      });
      return {
        close() {
          if (handlers === mine) handlers = null;
        },
      };
    },
    send(data) {
      if (handlers) handlers.onMessage(data);
    },
    drop() {
      const h = handlers;
      handlers = null;
      if (h) h.onClose();
    },
    get connected() {
      return handlers !== null;
    },
  };
  return api;
}
