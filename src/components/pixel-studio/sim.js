// The studio simulation: where characters are, where they are going, and which
// state each one is in. No drawing and no DOM here, so it can be tested in Node.
//
// Character states:
//   idle     standing at a spot, not speaking
//   walking  moving along a route (may be speaking as it goes)
//   talking  standing at a spot with a speech bubble up

export const STATES = Object.freeze(['idle', 'walking', 'talking']);

const between = (rng, [min, max]) => min + rng() * (max - min);

function insideRect(x, y, r, margin) {
  return x > r.x - margin && x < r.x + r.w + margin && y > r.y - margin && y < r.y + r.h + margin;
}

function segmentIsClear(a, b, obstacles, margin) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
  for (let i = 0; i <= steps; i += 1) {
    const x = a.x + ((b.x - a.x) * i) / steps;
    const y = a.y + ((b.y - a.y) * i) / steps;
    for (const r of obstacles) if (insideRect(x, y, r, margin)) return false;
  }
  return true;
}

// Builds a small graph of standing spots and corridor waypoints. Two nodes are
// joined when a character can walk straight between them without clipping
// furniture.
export function buildGraph({ areas, corridor, obstacles, margin = 4 }) {
  const nodes = [];
  for (const [areaId, area] of Object.entries(areas)) {
    area.points.forEach(([x, y]) => nodes.push({ x, y, area: areaId }));
  }
  corridor.forEach(([x, y]) => nodes.push({ x, y, area: null }));
  const edges = nodes.map(() => []);
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      if (segmentIsClear(nodes[i], nodes[j], obstacles, margin)) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        edges[i].push({ to: j, d });
        edges[j].push({ to: i, d });
      }
    }
  }
  return { nodes, edges };
}

// Dijkstra over a graph of a few dozen nodes. Returns node indexes from start
// to goal, or null if there is no route.
export function shortestPath(graph, start, goal) {
  const n = graph.nodes.length;
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const done = new Array(n).fill(false);
  dist[start] = 0;
  for (let k = 0; k < n; k += 1) {
    let u = -1;
    for (let i = 0; i < n; i += 1) if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i;
    if (u === -1 || dist[u] === Infinity) break;
    if (u === goal) break;
    done[u] = true;
    for (const { to, d } of graph.edges[u]) {
      if (dist[u] + d < dist[to]) {
        dist[to] = dist[u] + d;
        prev[to] = u;
      }
    }
  }
  if (dist[goal] === Infinity) return null;
  const path = [];
  for (let at = goal; at !== -1; at = prev[at]) path.unshift(at);
  return path;
}

export function createWorld({ cast, areas, corridor, obstacles, walkable, timing }, { rng = Math.random, now = 0 } = {}) {
  const graph = buildGraph({ areas, corridor, obstacles });
  const world = { graph, areas, walkable, timing, rng, chars: new Map(), order: cast.map((c) => c.id) };
  for (const member of cast) {
    const node = freeNode(world, member.home, null);
    if (node === -1) throw new Error(`No free spot in "${member.home}" for ${member.id}`);
    world.chars.set(member.id, {
      id: member.id,
      home: member.home,
      x: graph.nodes[node].x,
      y: graph.nodes[node].y,
      state: 'idle',
      node, // the spot this character holds (its destination while walking)
      route: [], // node indexes still to walk through
      area: member.home,
      activity: '',
      lastSaid: '',
      talkUntil: 0,
      idleUntil: now + between(rng, timing.idleMs),
    });
  }
  return world;
}

// First standing spot in an area that no other character holds, or -1.
function freeNode(world, areaId, exceptId) {
  const taken = new Set();
  for (const c of world.chars.values()) if (c.id !== exceptId) taken.add(c.node);
  const { nodes } = world.graph;
  for (let i = 0; i < nodes.length; i += 1) if (nodes[i].area === areaId && !taken.has(i)) return i;
  return -1;
}

export function areaHasRoom(world, areaId, exceptId) {
  return freeNode(world, areaId, exceptId) !== -1;
}

// Sends a character to an area. Returns false if the area is unknown or full.
// instant: place the character there without walking (used for reduced motion).
export function sendTo(world, charId, areaId, now, { instant = false, byEvent = false } = {}) {
  const c = world.chars.get(charId);
  if (!c || !world.areas[areaId]) return false;
  const { nodes } = world.graph;
  if (nodes[c.node].area === areaId) {
    // Already there, or already on the way.
    if (byEvent) c.idleUntil = Math.max(c.idleUntil, now + between(world.rng, world.timing.afterEventIdleMs));
    return true;
  }
  const goal = freeNode(world, areaId, charId);
  if (goal === -1) return false;

  // A walking character finishes the step it is on, then heads to the new goal.
  const from = c.route.length > 0 ? c.route[0] : c.node;
  const path = shortestPath(world.graph, from, goal);
  if (!path) return false;

  c.node = goal;
  const stay = byEvent ? world.timing.afterEventIdleMs : world.timing.idleMs;
  c.idleUntil = now + between(world.rng, stay);
  if (instant) {
    c.x = nodes[goal].x;
    c.y = nodes[goal].y;
    c.route = [];
    c.area = areaId;
    c.state = now < c.talkUntil ? 'talking' : 'idle';
    return true;
  }
  c.route = c.route.length > 0 ? path : path.slice(1);
  if (c.route.length === 0) {
    c.area = areaId;
    c.state = now < c.talkUntil ? 'talking' : 'idle';
  } else {
    c.state = 'walking';
  }
  return true;
}

// Marks a character as speaking until the given time. The listener, and anyone
// else standing in the same area, stays put so conversations are not walked
// away from.
export function speak(world, charId, until, now, toId) {
  const c = world.chars.get(charId);
  if (!c) return false;
  c.talkUntil = until;
  if (c.state === 'idle') c.state = 'talking';
  const linger = until + 1500;
  c.idleUntil = Math.max(c.idleUntil, linger);
  const listener = toId ? world.chars.get(toId) : null;
  if (listener) listener.idleUntil = Math.max(listener.idleUntil, linger);
  // Anyone standing in the same area is part of the conversation and stays too.
  if (c.state !== 'walking') {
    for (const other of world.chars.values()) {
      if (other.state !== 'walking' && other.area === c.area) other.idleUntil = Math.max(other.idleUntil, linger);
    }
  }
  return true;
}

// Advances the world. motion=false freezes positions (movement paused or
// reduced motion); speech timers still run.
export function stepWorld(world, dtMs, now, { motion = true, wander = true } = {}) {
  const { nodes } = world.graph;
  for (const c of world.chars.values()) {
    if (c.state === 'walking' && motion) {
      let budget = (world.timing.walkSpeed * dtMs) / 1000;
      while (budget > 0 && c.route.length > 0) {
        const target = nodes[c.route[0]];
        const dx = target.x - c.x;
        const dy = target.y - c.y;
        const d = Math.hypot(dx, dy);
        if (d <= budget) {
          c.x = target.x;
          c.y = target.y;
          budget -= d;
          c.route.shift();
        } else {
          c.x += (dx / d) * budget;
          c.y += (dy / d) * budget;
          budget = 0;
        }
      }
      if (c.route.length === 0) {
        c.area = nodes[c.node].area;
        c.state = now < c.talkUntil ? 'talking' : 'idle';
      }
    } else if (c.state === 'talking' && now >= c.talkUntil) {
      c.state = 'idle';
    }

    if (c.state === 'idle' && motion && wander && now >= c.idleUntil) {
      const areaIds = Object.keys(world.areas);
      const awayFromHome = c.area !== c.home;
      const pick = awayFromHome && world.rng() < 0.6 ? c.home : areaIds[Math.floor(world.rng() * areaIds.length)];
      if (pick === c.area || !sendTo(world, c.id, pick, now)) {
        c.idleUntil = now + 2500;
      }
    }
  }
}

export function snapshot(world, now = 0) {
  return world.order.map((id) => {
    const c = world.chars.get(id);
    return {
      id,
      x: c.x,
      y: c.y,
      state: c.state,
      area: c.area,
      heading: c.state === 'walking' ? world.graph.nodes[c.node].area : null,
      activity: c.activity,
      lastSaid: c.lastSaid,
      speaking: now < c.talkUntil,
    };
  });
}
