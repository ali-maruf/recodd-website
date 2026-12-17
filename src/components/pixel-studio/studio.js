// The pixel studio component. mountStudio(container) builds the scene, the
// controls, the status panel and the popups inside the container and returns a
// controller. Call controller.destroy() to remove everything and stop every
// timer, listener and connection.
//
// All text is written with textContent. Event payloads are never inserted as
// HTML and never executed.

import {
  SCENE,
  CAST,
  AREAS,
  CORRIDOR,
  OBSTACLES,
  WALKABLE,
  TIMING,
  COPY,
  DEMO_SCENES,
  LAUNCH_SCENE,
  QUIPS,
  LOCALE,
  STUDIO_TIME_ZONE,
} from './config.js';
import { createEventStore } from './events.js';
import { createWorld, sendTo, speak, stepWorld, snapshot } from './sim.js';
import { createRenderer } from './render.js';
import { createDemoSource } from './sources.js';

let instances = 0;

// The launch scene comes round every other scene, so a visitor who stays a
// while sees the ticket go from brief to a finished site more than once.
const withLaunch = (scenes) => scenes.flatMap((scene) => [LAUNCH_SCENE, scene]);

// Things on the floor a visitor can poke, in scene pixels.
const HOTSPOTS = [
  { id: 'lamp', x: 104, y: 7, w: 8, h: 8 },
  { id: 'clock', x: 45, y: 8, w: 9, h: 9 },
  { id: 'monitor', x: 12, y: 10, w: 28, h: 21 },
  { id: 'wall', x: 56, y: 4, w: 48, h: 26 },
  { id: 'edit', x: 114, y: 10, w: 40, h: 21 },
  { id: 'plant', x: 0, y: 44, w: 12, h: 20 },
  { id: 'tripod', x: 143, y: 42, w: 16, h: 23 },
  { id: 'planner', x: 4, y: 56, w: 31, h: 34 },
  { id: 'coffee', x: 136, y: 69, w: 24, h: 48 },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function el(doc, tag, attrs = {}, children = []) {
  const node = doc.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of [].concat(children)) if (child) node.append(child);
  return node;
}

const STATE_WORD = { idle: 'Idle', walking: 'Walking', talking: 'Talking' };
const FRAME = 3; // stage border in CSS pixels; matches --rps-rule

export function mountStudio(root, options = {}) {
  if (!root || !root.ownerDocument) throw new Error('mountStudio needs a container element');
  const doc = root.ownerDocument;
  const win = doc.defaultView;

  const cast = options.cast || CAST;
  const areas = options.areas || AREAS;
  const timing = options.timing || TIMING;
  const copy = { ...COPY, ...(options.copy || {}) };
  const clock = options.now || (() => Date.now());
  const locale = options.locale || LOCALE;
  const timeZone = options.timeZone || STUDIO_TIME_ZONE;
  const castById = new Map(cast.map((member) => [member.id, member]));

  const source =
    options.source ||
    createDemoSource({ scenes: options.scenes || withLaunch(DEMO_SCENES), timing: timing.demo, now: clock, startAt: 0 });
  const onPhase = typeof options.onPhase === 'function' ? options.onPhase : null;
  const quips = options.quips || QUIPS;
  const isLive = source.kind === 'live';
  const liveWord = options.liveLabel || 'Live'; // how a live source is named in the badge and panel

  const store = createEventStore({
    characterIds: cast.map((member) => member.id),
    areaIds: Object.keys(areas),
    limits: options.limits,
    now: clock,
  });
  const world = createWorld(
    { cast, areas, corridor: CORRIDOR, obstacles: OBSTACLES, walkable: WALKABLE, timing },
    { now: clock() },
  );

  const reducedQuery = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const state = {
    movementPaused: false,
    popupsMuted: false,
    updatesPaused: false,
    panelOpen: false,
    reducedMotion: typeof options.reducedMotion === 'boolean' ? options.reducedMotion : Boolean(reducedQuery && reducedQuery.matches),
    hidden: doc.hidden === true,
    offscreen: false,
    phase: null,
    connection: 'loading',
    attempt: 0,
    unread: 0,
    destroyed: false,
  };
  const counters = { frames: 0, timersLive: 0 };

  // ---- housekeeping: everything registered here is undone by destroy() ----
  const cleanups = [];
  const timeouts = new Set();
  function listen(target, type, handler, opts) {
    target.addEventListener(type, handler, opts);
    cleanups.push(() => target.removeEventListener(type, handler, opts));
  }
  function later(fn, ms) {
    const id = win.setTimeout(() => {
      timeouts.delete(id);
      if (!state.destroyed) fn();
    }, ms);
    timeouts.add(id);
    return id;
  }
  function cancel(id) {
    if (id === null || id === undefined) return;
    win.clearTimeout(id);
    timeouts.delete(id);
  }

  // ---- time formatting: always with the time zone shown ----
  const fullFormat = new Intl.DateTimeFormat(locale, {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  });
  const timeFormat = new Intl.DateTimeFormat(locale, { timeZone, hour: 'numeric', minute: '2-digit', second: '2-digit' });
  const zoneName = (ms) => {
    const part = fullFormat.formatToParts(new Date(ms)).find((p) => p.type === 'timeZoneName');
    return part ? part.value : timeZone;
  };
  const timeNode = (ms, format) =>
    el(doc, 'time', { datetime: new Date(ms).toISOString(), text: format.format(new Date(ms)) });

  // ---- DOM ----
  instances += 1;
  const uid = instances;
  const ids = { title: `rps-title-${uid}`, panel: `rps-panel-${uid}`, panelTitle: `rps-panel-title-${uid}` };
  const heading = `h${clamp(Number(options.headingLevel) || 2, 1, 6)}`;
  const subheading = `h${clamp((Number(options.headingLevel) || 2) + 1, 1, 6)}`;

  const badgeText = el(doc, 'span', { class: 'rps-badge-text' });
  const badge = el(doc, 'p', { class: 'rps-badge' }, [el(doc, 'span', { class: 'rps-lamp', 'aria-hidden': 'true' }), badgeText]);
  const hud = el(doc, 'div', { class: 'rps-hud' }, [el(doc, heading, { class: 'rps-title', id: ids.title, text: copy.title }), badge]);

  const canvas = el(doc, 'canvas', { class: 'rps-canvas', role: 'img', 'aria-label': copy.canvasLabel });
  const bubblesEl = el(doc, 'div', { class: 'rps-bubbles' });
  const toastsEl = el(doc, 'div', { class: 'rps-toasts', role: 'status', 'aria-live': 'polite' });
  const stage = el(doc, 'div', { class: 'rps-stage' }, [canvas, bubblesEl, toastsEl]);

  const note = el(doc, 'p', { class: 'rps-note', text: copy.fiction });
  const exploreNote = el(doc, 'p', { class: 'rps-explore', text: copy.explore });
  const castButtons = new Map();
  const castList = el(
    doc,
    'ul',
    { class: 'rps-cast', 'aria-label': 'Fictional studio characters. Choose one to say hello.' },
    cast.map((member) => {
      const chip = el(doc, 'span', { class: 'rps-chip', 'aria-hidden': 'true' });
      chip.style.background = member.look.shirt;
      const hello = el(doc, 'button', { type: 'button', class: 'rps-cast-button', 'aria-label': `Say hello to ${member.name}, ${member.role}` }, [
        chip,
        el(doc, 'span', { class: 'rps-cast-name', text: member.name }),
        el(doc, 'span', { class: 'rps-cast-role', text: member.role }),
      ]);
      castButtons.set(member.id, hello);
      return el(doc, 'li', {}, [hello]);
    }),
  );

  const button = (label, attrs = {}) => el(doc, 'button', { type: 'button', class: 'rps-button', text: label, ...attrs });
  const moveButton = button('Pause movement');
  const popupButton = button('Mute popups');
  const updateButton = button('Pause updates');
  const statusLabel = el(doc, 'span', { text: 'Studio status' });
  const statusCount = el(doc, 'span', { class: 'rps-count', hidden: true });
  const statusButton = el(doc, 'button', { type: 'button', class: 'rps-button rps-button-status', 'aria-expanded': 'false', 'aria-controls': ids.panel }, [statusLabel, statusCount]);
  const controls = el(doc, 'div', { class: 'rps-controls', role: 'group', 'aria-label': 'Studio scene controls' }, [moveButton, popupButton, updateButton, statusButton]);

  // Status panel
  const modeTag = el(doc, 'span', { class: 'rps-tag' });
  const modeText = el(doc, 'span', {});
  const factConnection = el(doc, 'dd', {});
  const factData = el(doc, 'dd', {});
  const factUpdated = el(doc, 'dd', {});
  const factZone = el(doc, 'dd', {});
  const holdNotice = el(doc, 'p', { class: 'rps-hold', hidden: true });
  const whoList = el(doc, 'ul', { class: 'rps-who' });
  const eventsList = el(doc, 'ol', { class: 'rps-events', tabindex: '0', 'aria-label': 'Recent studio events, newest first' });
  const eventsEmpty = el(doc, 'p', { class: 'rps-empty' });
  const footText = el(doc, 'p', { class: 'rps-foot' });
  const retryButton = button('Retry connection', { hidden: true });
  const closeButton = button('Close', { class: 'rps-button rps-button-small', 'aria-label': 'Close studio status' });
  const panel = el(doc, 'div', { class: 'rps-panel', id: ids.panel, role: 'region', 'aria-labelledby': ids.panelTitle, hidden: true }, [
    el(doc, 'div', { class: 'rps-panel-head' }, [el(doc, subheading, { class: 'rps-panel-title', id: ids.panelTitle, text: 'Studio status' }), closeButton]),
    el(doc, 'p', { class: 'rps-mode' }, [modeTag, modeText]),
    el(doc, 'dl', { class: 'rps-facts' }, [
      el(doc, 'div', {}, [el(doc, 'dt', { text: 'Connection' }), factConnection]),
      el(doc, 'div', {}, [el(doc, 'dt', { text: 'Data' }), factData]),
      el(doc, 'div', {}, [el(doc, 'dt', { text: 'Last update' }), factUpdated]),
      el(doc, 'div', {}, [el(doc, 'dt', { text: 'Times shown in' }), factZone]),
    ]),
    retryButton,
    holdNotice,
    el(doc, 'p', { class: 'rps-panel-label', text: 'Who is doing what' }),
    whoList,
    el(doc, 'p', { class: 'rps-panel-label', text: 'Recent events' }),
    eventsEmpty,
    eventsList,
    footText,
  ]);

  // Text alternative to the animated scene
  const altList = el(doc, 'ul', {});
  const alt = el(doc, 'details', { class: 'rps-alt' }, [
    el(doc, 'summary', { text: 'Text version of the scene' }),
    el(doc, 'p', { text: copy.fiction }),
    altList,
  ]);

  const section = el(doc, 'section', { class: 'rps', 'aria-labelledby': ids.title }, [hud, stage, note, exploreNote, castList, controls, panel, alt]);

  // Keep whatever was in the container (for example a server-rendered fallback)
  // so destroy() can put it back.
  const original = doc.createDocumentFragment();
  while (root.firstChild) original.append(root.firstChild);
  root.append(section);

  const renderer = createRenderer(canvas, {
    scene: SCENE,
    cast,
    makeCanvas: (w, h) => {
      const c = doc.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    },
  });

  // ---- layout: whole-number scale so pixels stay crisp ----
  const layout = { scale: 0, w: 0, h: 0 };
  function applyLayout() {
    const available = section.clientWidth - FRAME * 2;
    if (available <= 0) return;
    const tallest = Math.max(240, win.innerHeight * 0.7);
    const scale = clamp(Math.floor(Math.min(available / SCENE.width, tallest / SCENE.height)), 1, 6);
    if (scale === layout.scale) return;
    layout.scale = scale;
    layout.w = SCENE.width * scale;
    layout.h = SCENE.height * scale;
    stage.style.width = `${layout.w}px`;
    stage.style.height = `${layout.h}px`;
    section.style.setProperty('--rps-bubble-max', `${Math.min(240, Math.round(layout.w * 0.66))}px`);
    for (const bubble of bubbles.values()) {
      bubble.w = bubble.node.offsetWidth;
      bubble.h = bubble.node.offsetHeight;
    }
    dirty.bubbles = true;
  }

  // ---- speech bubbles ----
  const bubbles = new Map(); // characterId -> { node, until, w, h, mode, fixedTop }
  let nextSpeechAt = 0;
  const dirty = { panel: true, alt: true, bubbles: false };

  // Where a character is on the stage, in CSS pixels.
  function anchorOf(c) {
    return {
      x: c.x * layout.scale,
      headTop: (c.y - renderer.spriteHeight) * layout.scale,
      feet: c.y * layout.scale,
      half: 6 * layout.scale,
    };
  }

  function rectAt(bubble, c, top) {
    const a = anchorOf(c);
    const left = clamp(a.x - bubble.w / 2, 4, Math.max(4, layout.w - bubble.w - 4));
    const fitted = clamp(top, 4, Math.max(4, layout.h - bubble.h - 4));
    return { left, top: fitted, right: left + bubble.w, bottom: fitted + bubble.h, anchorX: a.x };
  }

  function naturalTop(bubble, c, mode) {
    const a = anchorOf(c);
    return mode === 'above' ? a.headTop - bubble.h - 8 : a.feet + 8;
  }

  // A bubble sits above or below its speaker, or at a fixed height when it has
  // been stacked clear of another bubble.
  function currentRect(bubble, c) {
    return rectAt(bubble, c, bubble.mode === 'fixed' ? bubble.fixedTop : naturalTop(bubble, c, bubble.mode));
  }

  function overlapArea(a, b) {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  }

  function otherRects(bubble, chars) {
    const rects = [];
    for (const [otherId, other] of bubbles) {
      if (other === bubble) continue;
      const oc = chars.find((x) => x.id === otherId);
      if (oc) rects.push(currentRect(other, oc));
    }
    return rects;
  }

  // Picks the spot for a bubble: never on top of another bubble if there is
  // room, preferably not hiding its own speaker, and as close to them as it can be.
  function placeBubble(bubble, c, chars) {
    const others = otherRects(bubble, chars);
    const a = anchorOf(c);
    const sprite = { left: a.x - a.half, right: a.x + a.half, top: a.headTop, bottom: a.feet };
    const options = [
      { mode: 'above', top: naturalTop(bubble, c, 'above') },
      { mode: 'below', top: naturalTop(bubble, c, 'below') },
    ];
    for (const other of others) {
      options.push({ mode: 'fixed', top: other.bottom + 6 }, { mode: 'fixed', top: other.top - bubble.h - 6 });
    }
    let best = null;
    for (const option of options) {
      const rect = rectAt(bubble, c, option.top);
      let covered = 0;
      for (const other of others) covered += overlapArea(rect, other);
      const distance = Math.abs(rect.top + bubble.h / 2 - (a.headTop + a.feet) / 2);
      const score = covered * 20 + overlapArea(rect, sprite) * 3 + distance;
      if (best === null || score < best.score) best = { mode: option.mode, top: rect.top, score };
    }
    bubble.mode = best.mode;
    bubble.fixedTop = best.top;
  }

  function positionBubble(bubble, c) {
    const rect = currentRect(bubble, c);
    const a = anchorOf(c);
    bubble.node.style.left = `${Math.round(rect.left)}px`;
    bubble.node.style.top = `${Math.round(rect.top)}px`;
    bubble.node.style.setProperty('--rps-tail', `${Math.round(clamp(rect.anchorX - rect.left, 12, bubble.w - 12))}px`);
    bubble.node.dataset.side = rect.top + bubble.h / 2 <= (a.headTop + a.feet) / 2 ? 'above' : 'below';
  }

  // Small stages (phones) show one bubble at a time so speech never crowds out
  // the scene.
  const bubbleLimit = () => (layout.scale <= 2 ? 1 : timing.maxBubbles);

  function addBubble(event, now) {
    const member = castById.get(event.characterId);
    const node = el(doc, 'div', { class: 'rps-bubble' }, [
      el(doc, 'span', { class: 'rps-bubble-name', text: member.name }),
      el(doc, 'span', { class: 'rps-bubble-text', text: event.message }),
    ]);
    bubblesEl.append(node);
    const [min, max] = timing.bubbleMs;
    const duration = clamp(1600 + event.message.length * timing.bubbleMsPerChar, min, max);
    const bubble = { node, until: now + duration, w: node.offsetWidth, h: node.offsetHeight, mode: 'above', fixedTop: 0 };
    bubbles.set(event.characterId, bubble);
    speak(world, event.characterId, bubble.until, now, event.to);
    world.chars.get(event.characterId).lastSaid = event.message;
    const chars = snapshot(world, now);
    const c = chars.find((x) => x.id === event.characterId);
    placeBubble(bubble, c, chars);
    positionBubble(bubble, c);
    nextSpeechAt = now + timing.speechGapMs;
  }

  function expireBubbles(now) {
    for (const [id, bubble] of bubbles) {
      if (now >= bubble.until) {
        bubble.node.remove();
        bubbles.delete(id);
      }
    }
  }

  // ---- popups (toasts) ----
  const toast = { pending: [], debounce: null, current: null, shownAt: new Map() };

  function dismissToast({ refocus = false } = {}) {
    if (!toast.current) return;
    const hadFocus = toast.current.node.contains(doc.activeElement);
    cancel(toast.current.timer);
    toast.current.node.remove();
    toast.current = null;
    if (refocus && hadFocus) statusButton.focus();
  }

  function showToast({ text, tag, tone = 'info', kind = 'report' }) {
    if (state.popupsMuted || state.destroyed) return;
    dismissToast();
    const close = el(doc, 'button', { type: 'button', class: 'rps-toast-close', 'aria-label': 'Dismiss this update', text: '×' });
    const node = el(doc, 'div', { class: 'rps-toast', 'data-tone': tone }, [
      el(doc, 'div', { class: 'rps-toast-body' }, [el(doc, 'span', { class: 'rps-toast-tag', text: tag }), el(doc, 'p', { class: 'rps-toast-text', text })]),
      close,
    ]);
    const entry = { node, timer: null, kind };
    const arm = () => {
      cancel(entry.timer);
      entry.timer = later(() => {
        if (toast.current === entry) dismissToast({ refocus: true });
      }, timing.toastMs);
    };
    const hold = () => {
      cancel(entry.timer);
      entry.timer = null;
    };
    close.addEventListener('click', () => dismissToast({ refocus: true }));
    node.addEventListener('pointerenter', hold);
    node.addEventListener('pointerleave', arm);
    node.addEventListener('focusin', hold);
    node.addEventListener('focusout', arm);
    toastsEl.append(node);
    toast.current = entry;
    arm();
  }

  function flushReports() {
    toast.debounce = null;
    const items = toast.pending.splice(0);
    if (items.length === 0 || state.popupsMuted || state.updatesPaused) return;
    const tag = isLive ? `${liveWord} update` : `${copy.demoBadge}: scripted example`;
    if (items.length === 1) showToast({ text: `${items[0].name}: ${items[0].text}`, tag });
    else showToast({ text: copy.manyUpdates(items.length), tag });
  }

  function queueReport(event, now) {
    if (state.popupsMuted) return;
    const last = toast.shownAt.get(event.message);
    if (last !== undefined && now - last < timing.toastRepeatMs) return;
    toast.shownAt.set(event.message, now);
    if (toast.shownAt.size > 60) toast.shownAt.delete(toast.shownAt.keys().next().value);
    toast.pending.push({ name: castById.get(event.characterId).name, text: event.message });
    if (toast.pending.length > 20) toast.pending.shift();
    if (toast.debounce === null) toast.debounce = later(flushReports, timing.toastDebounceMs);
  }

  // ---- playing events in the scene ----
  function tryPlay(event) {
    const now = clock();
    const c = world.chars.get(event.characterId);
    if (!c) return true;
    if (event.type === 'say') {
      if (bubbles.size >= bubbleLimit() || bubbles.has(event.characterId) || now < nextSpeechAt) return false;
      addBubble(event, now);
    } else if (event.type === 'move') {
      const areaIds = Object.keys(areas);
      const area = event.area || areaIds[Math.floor(Math.random() * areaIds.length)];
      sendTo(world, event.characterId, area, now, { instant: state.reducedMotion, byEvent: true });
      if (state.reducedMotion) dirty.bubbles = true;
    } else if (event.type === 'activity') {
      c.activity = event.message;
      if (event.phase) {
        state.phase = event.phase;
        if (onPhase) onPhase(event.phase);
      }
    } else if (event.type === 'report') {
      queueReport(event, now);
    }
    dirty.panel = true;
    dirty.alt = true;
    return true;
  }

  function bumpUnread() {
    if (state.panelOpen) return;
    state.unread += 1;
    renderControls();
  }

  // Every raw event from any source comes through here.
  function handleRaw(raw) {
    if (state.destroyed) return { ok: false, reason: 'destroyed' };
    const result = store.accept(raw, source.kind, { hold: state.updatesPaused });
    dirty.panel = true;
    if (result.ok && (result.entry.event.type === 'report' || state.updatesPaused)) bumpUnread();
    return result;
  }

  // ---- connection state ----
  let connectionWasDown = false;
  function handleState({ state: next, attempt = 0 }) {
    if (state.destroyed) return;
    const previous = state.connection;
    if (previous === next && state.attempt === attempt) return;
    state.connection = next;
    state.attempt = attempt;
    dirty.panel = true;
    renderBadge();
    if (!isLive) return;
    // A connection popup describes one moment. Clear it as soon as the state
    // moves on, so "could not be reached" never lingers over a working feed.
    if (toast.current && toast.current.kind === 'connection') dismissToast();
    if (next === 'offline') {
      connectionWasDown = true;
      showToast({ kind: 'connection', tag: 'Connection', tone: 'warn', text: 'You are offline. Showing the last known studio activity.' });
    } else if (next === 'error') {
      connectionWasDown = true;
      showToast({ kind: 'connection', tag: 'Connection', tone: 'warn', text: 'The live feed could not be reached. Showing the last known studio activity.' });
    } else if (next === 'reconnecting') {
      connectionWasDown = true;
    } else if (next === 'open' && connectionWasDown) {
      connectionWasDown = false;
      showToast({ kind: 'connection', tag: 'Connection', text: 'Connection restored. New updates will appear as they arrive.' });
    }
  }

  // ---- rendering the surrounding UI ----
  function connectionWords() {
    if (!isLive) return state.connection === 'open' ? copy.demoConnection : 'Starting the demo...';
    switch (state.connection) {
      case 'open':
        return 'Connected';
      case 'reconnecting':
        return `Reconnecting (attempt ${state.attempt})...`;
      case 'offline':
        return 'Offline. Showing the last known activity.';
      case 'error':
        return 'Could not reach the live feed. Showing the last known activity.';
      default:
        return 'Connecting...';
    }
  }

  function renderBadge() {
    let text = copy.demoBadge;
    let tone = 'demo';
    if (isLive) {
      const words = { open: liveWord, reconnecting: 'Reconnecting', offline: 'Offline', error: 'Feed error' };
      text = words[state.connection] || 'Connecting';
      tone = state.connection === 'open' ? 'live' : state.connection === 'offline' || state.connection === 'error' ? 'down' : 'wait';
    }
    if (state.updatesPaused) text = `${text} - updates paused`;
    badgeText.textContent = text;
    badge.dataset.tone = tone;
  }

  function renderControls() {
    moveButton.textContent = state.reducedMotion ? 'Movement off (reduced motion)' : state.movementPaused ? 'Resume movement' : 'Pause movement';
    moveButton.disabled = state.reducedMotion;
    popupButton.textContent = state.popupsMuted ? 'Unmute popups' : 'Mute popups';
    updateButton.textContent = state.updatesPaused ? 'Resume updates' : 'Pause updates';
    statusButton.setAttribute('aria-expanded', String(state.panelOpen));
    statusLabel.textContent = state.panelOpen ? 'Hide studio status' : 'Studio status';
    statusCount.hidden = state.unread === 0;
    statusCount.textContent = state.unread > 9 ? '9+ new' : `${state.unread} new`;
    section.dataset.reducedMotion = String(state.reducedMotion);
    section.dataset.movementPaused = String(state.movementPaused);
  }

  function whereWords(c) {
    if (c.state === 'walking') {
      const to = areas[c.heading] ? areas[c.heading].label : 'another spot';
      return `Walking to ${to}${state.movementPaused ? ' (movement paused)' : ''}`;
    }
    const at = areas[c.area] ? areas[c.area].label : 'the studio floor';
    return `${STATE_WORD[c.state]} at ${at}`;
  }

  function eventWords(event) {
    const name = castById.get(event.characterId).name;
    if (event.type === 'say') return `${name} said: ${event.message}`;
    if (event.type === 'activity') return `${name} is working on: ${event.message}`;
    if (event.type === 'report') return `${name} reported: ${event.message}`;
    const to = event.area && areas[event.area] ? areas[event.area].label : 'another spot';
    return event.message ? `${name} headed to ${to}. ${event.message}` : `${name} headed to ${to}`;
  }

  function renderPanel(now) {
    modeTag.textContent = isLive ? liveWord : 'Demo';
    modeText.textContent = isLive ? ` ${options.liveDescription || copy.liveMode}` : ` ${copy.demoMode}`;
    factConnection.textContent = connectionWords();
    factData.textContent = isLive ? liveWord : 'Demo (scripted, fictional)';
    factUpdated.replaceChildren(
      store.stats.lastAcceptedAt ? timeNode(store.stats.lastAcceptedAt, fullFormat) : doc.createTextNode('No events yet'),
    );
    factZone.textContent = `${zoneName(now)} (${timeZone})`;
    retryButton.hidden = !(isLive && state.connection === 'error' && typeof source.retry === 'function');

    const held = store.history.filter((entry) => entry.scene === 'held').length;
    holdNotice.hidden = !state.updatesPaused;
    holdNotice.textContent = `Updates are paused. ${held} held ${held === 1 ? 'event is' : 'events are'} listed below. Resume updates to see new ones in the scene.`;

    whoList.replaceChildren(
      ...snapshot(world, now).map((c) => {
        const member = castById.get(c.id);
        return el(doc, 'li', {}, [
          el(doc, 'span', { class: 'rps-who-name', text: `${member.name} (${member.role})` }),
          el(doc, 'span', { class: 'rps-who-state', text: whereWords(c) }),
          c.activity ? el(doc, 'span', { class: 'rps-who-activity', text: `Working on: ${c.activity}` }) : null,
        ]);
      }),
    );

    const recent = store.history.slice().reverse();
    eventsEmpty.hidden = recent.length > 0;
    if (recent.length === 0) {
      if (isLive && (state.connection === 'offline' || state.connection === 'error')) {
        eventsEmpty.textContent = 'No activity to show. The live feed is unavailable.';
      } else if (state.connection === 'open') {
        eventsEmpty.textContent = 'No events yet.';
      } else {
        eventsEmpty.textContent = 'Loading studio activity...';
      }
    }
    eventsList.replaceChildren(
      ...recent.map((entry) => {
        const tags = [entry.event.source === 'live' ? liveWord.toLowerCase() : 'demo'];
        if (entry.scene === 'held') tags.push('held while paused');
        if (entry.scene === 'skipped') tags.push('not shown in the scene');
        return el(doc, 'li', {}, [
          timeNode(entry.event.timestamp, timeFormat),
          el(doc, 'span', { class: 'rps-event-text', text: eventWords(entry.event) }),
          el(doc, 'span', { class: 'rps-event-tags', text: tags.join(' / ') }),
        ]);
      }),
    );

    const ignored = [];
    if (store.stats.rejected) ignored.push(`${store.stats.rejected} invalid`);
    if (store.stats.duplicates) ignored.push(`${store.stats.duplicates} repeated`);
    const shared = isLive ? 'Events come from the studio feed. Controls on this page only affect your own view.' : copy.local;
    footText.textContent = ignored.length ? `${shared} Ignored events: ${ignored.join(', ')}.` : shared;
  }

  function renderAlt(now) {
    altList.replaceChildren(
      ...snapshot(world, now).map((c) => {
        const member = castById.get(c.id);
        let text = `${member.name} (${member.role}): ${whereWords(c).toLowerCase()}.`;
        if (c.activity) text += ` Working on: ${c.activity}.`;
        if (c.lastSaid) text += ` Last said: "${c.lastSaid}"`;
        return el(doc, 'li', { text });
      }),
    );
  }

  // ---- the loop ----
  const motionEnabled = () => !state.reducedMotion && !state.movementPaused;
  let rafId = null;
  let slowTimer = null;
  let lastTick = clock();
  let lastUi = 0;
  const lastStates = new Map();

  function tick() {
    const now = clock();
    const dt = clamp(now - lastTick, 0, 120);
    lastTick = now;
    const motion = motionEnabled();
    stepWorld(world, dt, now, { motion, wander: motion });
    if (!state.updatesPaused) store.drain(tryPlay);
    expireBubbles(now);

    const chars = snapshot(world, now);
    for (const c of chars) {
      const key = `${c.state}:${c.area}:${c.heading}`;
      if (lastStates.get(c.id) !== key) {
        lastStates.set(c.id, key);
        dirty.panel = true;
        dirty.alt = true;
      }
      const bubble = bubbles.get(c.id);
      if (bubble && (c.state === 'walking' || dirty.bubbles)) {
        if (bubbles.size > 1 || dirty.bubbles) {
          const mine = currentRect(bubble, c);
          const covered = otherRects(bubble, chars).reduce((sum, other) => sum + overlapArea(mine, other), 0);
          if (dirty.bubbles || covered > bubble.w * bubble.h * 0.15) placeBubble(bubble, c, chars);
        }
        positionBubble(bubble, c);
      }
    }
    dirty.bubbles = false;
    renderer.draw(chars, now, { animate: motion, phase: state.phase, pokes });
    counters.frames += 1;

    if (now - lastUi >= 300) {
      if (dirty.panel && state.panelOpen) {
        renderPanel(now);
        dirty.panel = false;
      }
      if (dirty.alt) {
        renderAlt(now);
        dirty.alt = false;
      }
      lastUi = now;
    }
  }

  function stopLoop() {
    if (rafId !== null) win.cancelAnimationFrame(rafId);
    rafId = null;
    cancel(slowTimer);
    slowTimer = null;
  }

  // With movement on, draw every animation frame. With movement off there is
  // nothing to animate, so a slow timer is enough to expire bubbles and show
  // new events.
  function schedule() {
    stopLoop();
    if (state.destroyed || state.hidden || state.offscreen) return;
    if (motionEnabled()) {
      rafId = win.requestAnimationFrame(() => {
        rafId = null;
        if (state.destroyed) return;
        tick();
        schedule();
      });
    } else {
      slowTimer = later(() => {
        slowTimer = null;
        tick();
        schedule();
      }, 250);
    }
  }

  // ---- pokes: small reactions that reward a curious visitor ----
  const pokes = new Map(); // id -> { at, until }
  let quipTurn = 0;
  function poke(id) {
    const now = clock();
    pokes.set(id, { at: now, until: now + 900 });
    if (castById.has(id)) {
      const lines = quips[id] || [];
      if (lines.length > 0 && !bubbles.has(id)) {
        quipTurn += 1;
        handleRaw({ id: `poke-${uid}-${quipTurn}-${now}`, characterId: id, type: 'say', message: lines[quipTurn % lines.length], timestamp: now, source: source.kind });
      }
    }
    // With movement off the scene redraws on a slow timer; draw now so the
    // reaction is seen straight away.
    if (!motionEnabled()) tick();
  }

  function hitTest(event) {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    const x = ((event.clientX - box.left) / box.width) * SCENE.width;
    const y = ((event.clientY - box.top) / box.height) * SCENE.height;
    // Characters first, front-most (lowest on screen) wins.
    const chars = snapshot(world, clock()).sort((a, b) => b.y - a.y);
    for (const c of chars) {
      if (x >= c.x - 7 && x <= c.x + 7 && y >= c.y - renderer.spriteHeight - 2 && y <= c.y + 2) return c.id;
    }
    for (const spot of HOTSPOTS) {
      if (x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h) return spot.id;
    }
    return null;
  }

  listen(canvas, 'click', (event) => {
    const id = hitTest(event);
    if (id) poke(id);
  });
  listen(canvas, 'pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    canvas.style.cursor = hitTest(event) ? 'pointer' : '';
  });
  for (const [id, hello] of castButtons) listen(hello, 'click', () => poke(id));

  // ---- controls ----
  function setMovementPaused(value) {
    state.movementPaused = Boolean(value);
    dirty.panel = true;
    dirty.alt = true;
    renderControls();
    lastTick = clock();
    schedule();
  }

  function setPopupsMuted(value) {
    state.popupsMuted = Boolean(value);
    if (state.popupsMuted) {
      toast.pending.length = 0;
      dismissToast({ refocus: true });
    }
    renderControls();
  }

  function setUpdatesPaused(value) {
    state.updatesPaused = Boolean(value);
    if (state.updatesPaused) {
      store.holdQueued();
      toast.pending.length = 0;
    }
    dirty.panel = true;
    renderBadge();
    renderControls();
    if (state.panelOpen) renderPanel(clock());
  }

  function setStatusOpen(value, { focus = false } = {}) {
    state.panelOpen = Boolean(value);
    panel.hidden = !state.panelOpen;
    if (state.panelOpen) {
      state.unread = 0;
      renderPanel(clock());
      dirty.panel = false;
    } else if (focus) {
      statusButton.focus();
    }
    renderControls();
  }

  function setReducedMotion(value) {
    state.reducedMotion = Boolean(value);
    if (state.reducedMotion) {
      // Finish any walk in place: no travelling while motion is reduced.
      const now = clock();
      for (const c of world.chars.values()) {
        if (c.route.length > 0) {
          const node = world.graph.nodes[c.node];
          c.x = node.x;
          c.y = node.y;
          c.route = [];
          c.area = node.area;
          c.state = now < c.talkUntil ? 'talking' : 'idle';
        }
      }
      dirty.bubbles = true;
    }
    dirty.panel = true;
    dirty.alt = true;
    renderControls();
    lastTick = clock();
    schedule();
  }

  listen(moveButton, 'click', () => setMovementPaused(!state.movementPaused));
  listen(popupButton, 'click', () => setPopupsMuted(!state.popupsMuted));
  listen(updateButton, 'click', () => setUpdatesPaused(!state.updatesPaused));
  listen(statusButton, 'click', () => setStatusOpen(!state.panelOpen));
  listen(closeButton, 'click', () => setStatusOpen(false, { focus: true }));
  listen(retryButton, 'click', () => {
    if (typeof source.retry === 'function') source.retry();
  });
  listen(section, 'keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (toast.current && toast.current.node.contains(doc.activeElement)) {
      dismissToast({ refocus: true });
      event.stopPropagation();
    } else if (state.panelOpen) {
      setStatusOpen(false, { focus: panel.contains(doc.activeElement) || doc.activeElement === statusButton });
      event.stopPropagation();
    }
  });

  // Hidden tab or scrolled out of view: nothing draws and the script waits,
  // so the scene costs nothing while nobody can see it.
  let asleep = state.hidden;
  function syncSleep() {
    const sleep = state.hidden || state.offscreen;
    if (sleep === asleep) return;
    asleep = sleep;
    if (sleep) {
      stopLoop();
      if (typeof source.pause === 'function') source.pause();
    } else {
      lastTick = clock();
      if (typeof source.resume === 'function') source.resume();
      schedule();
    }
  }
  listen(doc, 'visibilitychange', () => {
    state.hidden = doc.hidden === true;
    syncSleep();
  });
  if (typeof win.IntersectionObserver === 'function') {
    const seen = new win.IntersectionObserver(
      (entries) => {
        state.offscreen = !entries[entries.length - 1].isIntersecting;
        syncSleep();
      },
      { rootMargin: '120px 0px' },
    );
    seen.observe(section);
    cleanups.push(() => seen.disconnect());
  }

  if (reducedQuery && typeof options.reducedMotion !== 'boolean') {
    const onChange = (event) => setReducedMotion(event.matches);
    if (reducedQuery.addEventListener) {
      reducedQuery.addEventListener('change', onChange);
      cleanups.push(() => reducedQuery.removeEventListener('change', onChange));
    }
  }

  if (isLive && typeof source.setOnline === 'function') {
    listen(win, 'online', () => source.setOnline(true));
    listen(win, 'offline', () => source.setOnline(false));
  }

  if (typeof win.ResizeObserver === 'function') {
    const observer = new win.ResizeObserver(() => applyLayout());
    observer.observe(section);
    cleanups.push(() => observer.disconnect());
  }
  listen(win, 'resize', applyLayout);

  // ---- start ----
  applyLayout();
  renderBadge();
  renderControls();
  renderAlt(clock());
  tick();
  source.start({ onEvent: handleRaw, onState: handleState });
  if (isLive && typeof source.setOnline === 'function' && win.navigator && win.navigator.onLine === false) source.setOnline(false);
  if (state.hidden && typeof source.pause === 'function') source.pause();
  schedule();

  function destroy() {
    if (state.destroyed) return;
    state.destroyed = true;
    stopLoop();
    try {
      source.stop();
    } catch {
      // A source that fails to stop has nothing left for us to clean up.
    }
    for (const id of timeouts) win.clearTimeout(id);
    timeouts.clear();
    while (cleanups.length) cleanups.pop()();
    bubbles.clear();
    toast.current = null;
    toast.pending.length = 0;
    section.remove();
    root.append(original);
  }

  return {
    destroy,
    setMovementPaused,
    setPopupsMuted,
    setUpdatesPaused,
    setStatusOpen,
    setReducedMotion,
    poke,
    pushEvent: handleRaw,
    // Read-only view for tests and debugging.
    inspect() {
      const now = clock();
      return {
        ...state,
        scale: layout.scale,
        frames: counters.frames,
        pendingTimers: timeouts.size,
        loop: rafId !== null ? 'frame' : slowTimer !== null ? 'slow' : 'stopped',
        bubbles: [...bubbles.keys()],
        toast: toast.current ? toast.current.node.textContent : null,
        queue: store.queue.length,
        history: store.history.length,
        stats: { ...store.stats },
        characters: snapshot(world, now),
        source: source.kind,
      };
    },
    element: section,
  };
}
