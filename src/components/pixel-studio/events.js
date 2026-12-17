// Event contract, validation and the bounded event store.
//
// An event is plain data:
//   id          string, 1-64 characters from A-Z a-z 0-9 . _ : -
//   characterId string, must match a character in the cast
//   type        "move" | "say" | "activity" | "report"
//   message     string, up to 200 characters ("move" may leave it empty)
//   timestamp   epoch milliseconds, or an ISO 8601 date string
//   source      "demo" | "live", and it must match the source that delivered it
// Optional: area (for "move") and to (the character spoken to, for "say").
//
// Events are treated as data only. Nothing in an event is executed, followed as
// an instruction, or inserted as HTML.

export const EVENT_TYPES = Object.freeze(['move', 'say', 'activity', 'report']);
export const EVENT_SOURCES = Object.freeze(['demo', 'live']);
export const PHASES = Object.freeze(['brief', 'write', 'design', 'build', 'live']);

export const DEFAULT_LIMITS = Object.freeze({
  idMaxLength: 64,
  messageMaxLength: 200,
  queueMax: 30, // events waiting to be shown in the scene
  historyMax: 50, // events kept for the status panel
  seenMax: 500, // event ids remembered for de-duplication
  futureSkewMs: 5 * 60 * 1000, // timestamps further ahead than this are rejected
  staleMs: 20000, // a queued event older than this is skipped in the scene
});

const ID_PATTERN = /^[A-Za-z0-9._:-]+$/;
// Control characters, zero-width characters and bidirectional overrides.
const UNSAFE_CHARS = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/g;

const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export function cleanText(value) {
  return value.replace(UNSAFE_CHARS, ' ').replace(/\s+/g, ' ').trim();
}

function fail(reason) {
  return { ok: false, reason };
}

export function validateEvent(raw, { characterIds, areaIds, expectedSource, now, limits = DEFAULT_LIMITS }) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return fail('not-an-object');

  const id = own(raw, 'id') ? raw.id : undefined;
  if (typeof id !== 'string' || id.length < 1 || id.length > limits.idMaxLength || !ID_PATTERN.test(id)) {
    return fail('bad-id');
  }

  const characterId = own(raw, 'characterId') ? raw.characterId : undefined;
  if (typeof characterId !== 'string' || !characterIds.has(characterId)) return fail('unknown-character');

  const type = own(raw, 'type') ? raw.type : undefined;
  if (typeof type !== 'string' || !EVENT_TYPES.includes(type)) return fail('unknown-type');

  const rawMessage = own(raw, 'message') ? raw.message : '';
  if (typeof rawMessage !== 'string') return fail('bad-message');
  if (rawMessage.length > limits.messageMaxLength * 4) return fail('bad-message');
  const message = cleanText(rawMessage);
  if (message.length > limits.messageMaxLength) return fail('bad-message');
  if (message.length === 0 && type !== 'move') return fail('bad-message');

  const rawTime = own(raw, 'timestamp') ? raw.timestamp : undefined;
  let timestamp = NaN;
  if (typeof rawTime === 'number') timestamp = rawTime;
  else if (typeof rawTime === 'string' && rawTime.length <= 40) timestamp = Date.parse(rawTime);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return fail('bad-timestamp');
  if (timestamp > now + limits.futureSkewMs) return fail('future-timestamp');

  const source = own(raw, 'source') ? raw.source : undefined;
  if (typeof source !== 'string' || !EVENT_SOURCES.includes(source)) return fail('bad-source');
  if (source !== expectedSource) return fail('source-mismatch');

  const event = { id, characterId, type, message, timestamp, source };

  // Optional fields. An invalid optional field is ignored, not fatal.
  if (own(raw, 'area') && typeof raw.area === 'string' && areaIds.has(raw.area)) event.area = raw.area;
  if (own(raw, 'to') && typeof raw.to === 'string' && characterIds.has(raw.to) && raw.to !== characterId) {
    event.to = raw.to;
  }

  if (own(raw, 'phase') && typeof raw.phase === 'string' && PHASES.includes(raw.phase)) event.phase = raw.phase;

  return { ok: true, event: Object.freeze(event) };
}

// Holds validated events. Everything here is capped, so a noisy or hostile
// source cannot grow memory without limit.
export function createEventStore({ characterIds, areaIds, limits = {}, now = () => Date.now() }) {
  const L = { ...DEFAULT_LIMITS, ...limits };
  const charSet = new Set(characterIds);
  const areaSet = new Set(areaIds);
  const seen = new Set();
  const seenOrder = [];
  const queue = [];
  const history = [];
  const stats = { accepted: 0, duplicates: 0, rejected: 0, skipped: 0, lastRejectReason: null, lastAcceptedAt: null };

  function remember(id) {
    seen.add(id);
    seenOrder.push(id);
    while (seenOrder.length > L.seenMax) seen.delete(seenOrder.shift());
  }

  // hold: record the event for the status panel without showing it in the scene.
  function accept(raw, sourceKind, { hold = false } = {}) {
    const result = validateEvent(raw, {
      characterIds: charSet,
      areaIds: areaSet,
      expectedSource: sourceKind,
      now: now(),
      limits: L,
    });
    if (!result.ok) {
      stats.rejected += 1;
      stats.lastRejectReason = result.reason;
      return result;
    }
    const { event } = result;
    if (seen.has(event.id)) {
      stats.duplicates += 1;
      return fail('duplicate');
    }
    remember(event.id);

    const entry = { event, receivedAt: now(), scene: hold ? 'held' : 'queued' };
    history.push(entry);
    while (history.length > L.historyMax) history.shift();
    if (!hold) {
      queue.push(entry);
      while (queue.length > L.queueMax) {
        queue.shift().scene = 'skipped';
        stats.skipped += 1;
      }
    }
    stats.accepted += 1;
    stats.lastAcceptedAt = entry.receivedAt;
    return { ok: true, entry };
  }

  // Offers each queued event to tryPlay in order. tryPlay returns true if it
  // showed the event. Speech keeps its order: once one "say" has to wait, the
  // ones behind it wait too. Events that waited too long are skipped.
  function drain(tryPlay) {
    if (queue.length === 0) return 0;
    const t = now();
    const keep = [];
    let played = 0;
    let speechBlocked = false;
    for (const entry of queue) {
      if (t - entry.receivedAt > L.staleMs) {
        entry.scene = 'skipped';
        stats.skipped += 1;
        continue;
      }
      const isSpeech = entry.event.type === 'say';
      if (isSpeech && speechBlocked) {
        keep.push(entry);
        continue;
      }
      if (tryPlay(entry.event, entry)) {
        entry.scene = 'shown';
        played += 1;
      } else {
        keep.push(entry);
        if (isSpeech) speechBlocked = true;
      }
    }
    queue.length = 0;
    queue.push(...keep);
    return played;
  }

  // Used when the visitor pauses updates: queued events stay in history only.
  function holdQueued() {
    for (const entry of queue) entry.scene = 'held';
    queue.length = 0;
  }

  return { accept, drain, holdQueued, queue, history, stats, limits: L };
}
