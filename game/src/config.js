// Tumbleworks: shared constants, tool list and level layout.
// One clear job: every number the rest of the game agrees on lives here.
export const WORLD = { width: 1280, height: 720, groundY: 660 };
export const STEP = 1 / 60;
export const GRAVITY = 1500;
export const GRID = 20;

export const TOOLS = [
  { id: 'block', key: '1', name: 'Block', hint: 'Click to place a wooden block (R rotates)' },
  { id: 'beam', key: '2', name: 'Beam', hint: 'Drag from one point to another to lay a beam' },
  { id: 'wheel', key: '3', name: 'Wheel', hint: 'Click to place a wheel — snap it under a beam to make a cart' },
  { id: 'ball', key: '4', name: 'Ball', hint: 'Click to drop a bouncy steel ball' },
  { id: 'rope', key: '5', name: 'Rope', hint: 'Drag between two parts to tie them with rope' },
  { id: 'bomb', key: '6', name: 'Bomb', hint: 'Click to plant a bomb — it pops after a second' },
  { id: 'grab', key: '7', name: 'Grab', hint: 'Drag any part around, fling it, shake a tower loose' },
  { id: 'erase', key: '8', name: 'Erase', hint: 'Click a part to remove it' },
];

export const CHALLENGES = [
  { id: 'flag', name: 'Reach the Flag', goal: 'Get the gold ball onto the high ledge by the flag' },
  { id: 'tower', name: 'Topple the Tower', goal: 'Knock at least 70% of the red crates off their perch' },
  { id: 'bridge', name: 'Bridge the Gap', goal: 'Span the gap and roll a ball across to the far side' },
];

export const PRESETS = [
  { id: 'tower', name: 'Tower' },
  { id: 'cart', name: 'Cart' },
  { id: 'bridge', name: 'Bridge' },
  { id: 'catapult', name: 'Catapult' },
];

// Static scenery: the ground, the high ledge with the flag, the tower perch,
// and the far platform across the gap. Segments are {x1,y1,x2,y2}.
export function baseSegments() {
  return [
    { x1: 0, y1: WORLD.groundY, x2: 520, y2: WORLD.groundY },
    { x1: 760, y1: WORLD.groundY, x2: WORLD.width, y2: WORLD.groundY },
    { x1: 1020, y1: 470, x2: 1240, y2: 470 }, // high ledge (flag)
    { x1: 1020, y1: 470, x2: 1020, y2: WORLD.groundY }, // ledge wall
    { x1: 880, y1: 560, x2: 1000, y2: 560 }, // tower perch
    { x1: 1000, y1: 560, x2: 1000, y2: WORLD.groundY }, // perch wall
  ];
}

export const FLAG = { x: 1140, y: 470, zone: { x1: 1030, y1: 380, x2: 1230, y2: 470 } };
export const GAP = { x1: 520, x2: 760, y: WORLD.groundY };
export const TOWER_SPOT = { x: 940, y: 560 };
