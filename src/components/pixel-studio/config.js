// Recodd pixel studio - everything you are likely to edit lives in this file:
// the cast, where they stand, what they say in the demo, and the timings.
// Run "npm test" after editing: the tests check that every line of the demo
// script still fits the event contract.

export const LOCALE = 'en-AU';
export const STUDIO_TIME_ZONE = 'Australia/Sydney';

// Logical size of the scene in pixel-art pixels. The canvas is scaled up by a
// whole number so every pixel stays square and crisp.
export const SCENE = { width: 160, height: 120 };

// The cast. These are fictional characters, not real staff.
// Change "name" and "role" freely. Keep "id" short and unique: the demo script
// and any live events refer to characters by id.
export const CAST = [
  {
    id: 'byte',
    name: 'Byte',
    role: 'Websites',
    home: 'web',
    look: { hair: '#55555f', skin: '#c68e63', shirt: '#ff1a1a', pants: '#3a3a42', style: 'short' },
  },
  {
    id: 'hue',
    name: 'Hue',
    role: 'Design',
    home: 'design',
    look: { hair: '#b0483a', skin: '#f1c9a5', shirt: '#ffe800', pants: '#3a3a42', style: 'bun' },
  },
  {
    id: 'reel',
    name: 'Reel',
    role: 'Video and content',
    home: 'edit',
    look: { hair: '#6b4a32', skin: '#8d5a3b', shirt: '#fafafa', pants: '#33333a', style: 'cap', cap: '#ff1a1a' },
  },
  {
    id: 'dot',
    name: 'Dot',
    role: 'Words and planning',
    home: 'planner',
    look: { hair: '#d9d9d9', skin: '#e0ac7e', shirt: '#9a9a9a', pants: '#3a3a42', style: 'long' },
  },
];

// Work areas. "points" are the spots (x, y of the feet) where a character can
// stand. One character per spot, so an area holds as many characters as it has
// points.
export const AREAS = {
  web: { label: 'the web desk', points: [[20, 52], [34, 52]] },
  design: { label: 'the design wall', points: [[72, 47], [88, 47]] },
  edit: { label: 'the edit bay', points: [[124, 52], [138, 52]] },
  planner: { label: 'the planning board', points: [[42, 88], [26, 102]] },
  coffee: { label: 'the coffee corner', points: [[126, 96], [126, 110]] },
  huddle: { label: 'the huddle table', points: [[62, 93], [98, 93], [72, 107], [88, 107]] },
};

// Extra waypoints so characters walk around the furniture instead of through it.
export const CORRIDOR = [[27, 64], [80, 60], [133, 66], [50, 76], [110, 76], [50, 110], [110, 112], [80, 114]];

// Floor space taken up by furniture. Characters never stand or walk here.
export const OBSTACLES = [
  { id: 'web-desk', x: 5, y: 35, w: 42, h: 8 },
  { id: 'edit-desk', x: 111, y: 35, w: 46, h: 8 },
  { id: 'plant', x: 1, y: 54, w: 9, h: 8 },
  { id: 'tripod', x: 146, y: 56, w: 11, h: 8 },
  { id: 'planner', x: 5, y: 80, w: 29, h: 10 },
  { id: 'table', x: 69, y: 84, w: 22, h: 12 },
  { id: 'counter', x: 137, y: 84, w: 23, h: 32 },
];

export const WALKABLE = { minX: 6, maxX: 154, minY: 44, maxY: 116 };

export const TIMING = {
  walkSpeed: 24, // pixel-art pixels per second
  idleMs: [7000, 15000], // how long a character stays put before wandering
  afterEventIdleMs: [11000, 17000], // stays longer after being sent somewhere by an event
  maxBubbles: 2, // speech bubbles on screen at once
  bubbleMs: [2800, 6500], // shortest and longest time a bubble stays up
  bubbleMsPerChar: 55,
  speechGapMs: 450, // pause between one bubble appearing and the next
  toastDebounceMs: 1200, // reports arriving within this window share one popup
  toastMs: 9000, // how long a popup stays before it closes itself
  toastRepeatMs: 60000, // the same report text is not shown as a popup twice within this time
  demo: {
    firstBeatMs: 1200,
    sceneRestMs: [7000, 11000], // quiet time between demo conversations
    walkAllowanceMs: 4400, // time given for characters to walk before they speak
  },
};

// Words shown around the scene. Australian English.
export const COPY = {
  title: 'The studio floor',
  canvasLabel:
    'Animated pixel-art studio. Four fictional characters move between a web desk, a design wall, an edit bay, a planning board, a coffee corner and a huddle table.',
  fiction:
    'Fictional characters in a scripted demo that runs in your browser. Not real staff, visitors or client conversations.',
  explore: 'Tap a character to say hello, or poke the desks, the plant and the coffee machine.',
  demoBadge: 'Studio demo',
  demoDetail: 'Scripted and fictional',
  demoMode:
    'Studio demo. Every event here is scripted, fictional studio activity. It is not live project progress and it is not written by AI.',
  demoConnection: 'Running in your browser. No server connection is used.',
  local: 'This scene runs separately in each visitor\'s browser. Nothing is shared between visitors or sent anywhere.',
  liveMode: 'Live studio feed.',
  manyUpdates: (n) => `${n} new studio updates. Open Studio status to read them.`,
};

// The demo script. Each scene is a short conversation.
//   who     - a character id from CAST
//   type    - "move" (walk to an area), "say" (speech bubble),
//             "activity" (what they are working on, shown in Studio status),
//             "report" (a status report popup)
//   area    - for "move": an area id from AREAS
//   to      - for "say": the character being spoken to (optional)
//   message - the words. Keep them under 200 characters, about studio work,
//             and free of client names, prices, results and promises.
//   after   - optional pause in milliseconds before the next line
//   phase   - optional: brief, write, design, build or live. Moves the job
//             ticket beside the scene along. Only the launch scene uses it.
export const LAUNCH_SCENE = {
  id: 'brief-to-launch',
  beats: [
    { who: 'dot', type: 'activity', phase: 'brief', message: 'Reading a new sample brief', after: 300 },
    { who: 'dot', type: 'move', area: 'planner' },
    { who: 'dot', type: 'say', message: 'New brief on the board. A phone-first site, three to five pages.' },
    { who: 'dot', type: 'activity', phase: 'write', message: 'Writing the words for the sample site' },
    { who: 'dot', type: 'say', message: 'Words first: what they do, what it costs, how to book.' },
    { who: 'hue', type: 'move', area: 'design' },
    { who: 'hue', type: 'activity', phase: 'design', message: 'Designing the sample layout' },
    { who: 'hue', type: 'say', message: 'Type is locked. The button gets the red.' },
    { who: 'byte', type: 'move', area: 'web' },
    { who: 'byte', type: 'activity', phase: 'build', message: 'Building the sample site, phone first' },
    { who: 'byte', type: 'say', message: 'Built on a phone screen first. Now the big screen.' },
    { who: 'reel', type: 'move', area: 'web' },
    { who: 'reel', type: 'say', to: 'byte', message: 'It loads faster than the coffee machine.' },
    { who: 'byte', type: 'activity', phase: 'live', message: 'Demo job finished' },
    { who: 'dot', type: 'report', message: 'Demo job finished. A real site from the portfolio is showing on the ticket.' },
  ],
};

// What each character says when a visitor taps them. Fictional and light.
export const QUIPS = {
  byte: ['Tab order checked. Twice.', 'Phone first. Always.', 'If it loads slowly, it is not finished.', 'Shh. The build is compiling.'],
  hue: ["That's not red. That's Signal Red.", 'One more font? No.', 'Squint test: passed.', 'Hard edges only, thanks.'],
  reel: ['Rolling. Kidding, it is a still.', 'The good light is at 6am. I am not.', 'Captions on. Most people watch muted.'],
  dot: ["Brief's on the board.", 'Kettle is on.', 'Moving a card to done. Very satisfying.', 'Words before pictures.'],
};

export const DEMO_SCENES = [
  {
    id: 'morning-huddle',
    beats: [
      { who: 'dot', type: 'move', area: 'huddle' },
      { who: 'byte', type: 'move', area: 'huddle' },
      { who: 'hue', type: 'move', area: 'huddle' },
      { who: 'dot', type: 'say', to: 'byte', message: "Morning. What's on the board today?" },
      { who: 'byte', type: 'say', to: 'dot', message: 'Homepage layout. Phone first, then everything bigger.' },
      { who: 'hue', type: 'say', to: 'dot', message: "I've got three colour options. Two are sensible." },
      { who: 'dot', type: 'say', to: 'hue', message: 'Show me the sensible ones first.' },
      { who: 'byte', type: 'activity', message: 'Building a mobile-first homepage layout' },
      { who: 'hue', type: 'activity', message: 'Preparing colour options for review' },
      { who: 'dot', type: 'report', message: 'Plan for the day set: layout, colour options, then a review.' },
    ],
  },
  {
    id: 'enquiry-button',
    beats: [
      { who: 'byte', type: 'move', area: 'web' },
      { who: 'hue', type: 'move', area: 'web' },
      { who: 'hue', type: 'say', to: 'byte', message: 'The enquiry button is hiding below the fold.' },
      { who: 'byte', type: 'say', to: 'hue', message: 'Moving it up. Nobody scrolls to find a phone number.' },
      { who: 'hue', type: 'say', to: 'byte', message: 'Make it thumb-sized. Most people are on a phone.' },
      { who: 'byte', type: 'say', to: 'hue', message: 'Done. One thumb, no pinching.' },
      { who: 'byte', type: 'activity', message: 'Tidying the enquiry section of a sample page' },
      { who: 'byte', type: 'report', message: 'Enquiry button moved above the fold on the sample layout.' },
    ],
  },
  {
    id: 'reel-edit',
    beats: [
      { who: 'reel', type: 'move', area: 'edit' },
      { who: 'dot', type: 'move', area: 'edit' },
      { who: 'dot', type: 'say', to: 'reel', message: "How's the reel edit looking?" },
      { who: 'reel', type: 'say', to: 'dot', message: 'First cut is done. Captions next, then colour.' },
      { who: 'dot', type: 'say', to: 'reel', message: 'Keep the first three seconds strong.' },
      { who: 'reel', type: 'say', to: 'dot', message: 'Always. It opens on the coffee pour.' },
      { who: 'reel', type: 'activity', message: 'Adding captions to a sample reel' },
      { who: 'reel', type: 'report', message: 'First cut of the sample reel is ready for captions.' },
    ],
  },
  {
    id: 'coffee',
    beats: [
      { who: 'reel', type: 'move', area: 'coffee' },
      { who: 'byte', type: 'move', area: 'coffee' },
      { who: 'reel', type: 'say', to: 'byte', message: 'Coffee?' },
      { who: 'byte', type: 'say', to: 'reel', message: 'Yes. The sample site loads faster than this machine.' },
      { who: 'reel', type: 'say', to: 'byte', message: "That's a low bar." },
      { who: 'byte', type: 'say', to: 'reel', message: 'Still counts.' },
    ],
  },
  {
    id: 'hero-photo',
    beats: [
      { who: 'hue', type: 'move', area: 'design' },
      { who: 'reel', type: 'move', area: 'design' },
      { who: 'hue', type: 'say', to: 'reel', message: 'Which photo for the top of the page: the shopfront or the people?' },
      { who: 'reel', type: 'say', to: 'hue', message: 'The people. I can shoot real ones instead of stock.' },
      { who: 'hue', type: 'say', to: 'reel', message: 'Good. I will leave a labelled placeholder until then.' },
      { who: 'hue', type: 'activity', message: 'Laying out a sample page around a people-first photo' },
      { who: 'hue', type: 'report', message: 'Sample page layout updated with a labelled photo placeholder.' },
    ],
  },
  {
    id: 'review-prep',
    beats: [
      { who: 'dot', type: 'move', area: 'planner' },
      { who: 'byte', type: 'move', area: 'planner' },
      { who: 'dot', type: 'say', to: 'byte', message: 'Review is at three. Has the sample form been tested?' },
      { who: 'byte', type: 'say', to: 'dot', message: 'Tested with dummy details. It behaves.' },
      { who: 'dot', type: 'say', to: 'byte', message: 'Lovely. Moving that card to ready for review.' },
      { who: 'dot', type: 'activity', message: 'Updating the planning board' },
      { who: 'dot', type: 'report', message: 'Sample form check moved to ready for review.' },
    ],
  },
  {
    id: 'wrap',
    beats: [
      { who: 'dot', type: 'move', area: 'huddle' },
      { who: 'reel', type: 'move', area: 'huddle' },
      { who: 'hue', type: 'move', area: 'huddle' },
      { who: 'dot', type: 'say', to: 'reel', message: 'Shot list for the next shoot?' },
      { who: 'reel', type: 'say', to: 'dot', message: 'Nine shots, one location, done in a morning.' },
      { who: 'hue', type: 'say', to: 'reel', message: 'Grab a wide one for the website while you are there.' },
      { who: 'reel', type: 'say', to: 'hue', message: 'Already on the list.' },
      { who: 'reel', type: 'activity', message: 'Planning a sample shot list' },
    ],
  },
];
