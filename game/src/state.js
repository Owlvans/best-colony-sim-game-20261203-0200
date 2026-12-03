// state.js — the single shared game state, palette and helpers for Emberfall Hollow.
// One matching palette across the whole page: warm charcoal + amber + moss green.
var PALETTE = {
  charcoal: '#221d18', charcoal2: '#2e2721', panel: '#33291f', panel2: '#3d3226',
  amber: '#e8a33d', amber2: '#f5c86b', moss: '#8aa864', moss2: '#6d8a4e',
  cream: '#f2e7d0', muted: '#b9a88f', red: '#d96a4a', blue: '#7fa8b8',
  border: '#57483a', ink: '#241d16',
  grass: '#5d7046', grass2: '#6b7f4f', ash: '#7a6a58', dirt: '#8a6f4d',
  dirt2: '#77593a', water: '#4a7a8a', ember: '#c96a2e'
};
var TILE = 48, COLS = 16, ROWS = 12;
var SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
var DAY_LENGTH = 75; // seconds of real time per game day at 1x

// Deterministic RNG (mulberry32) so the map decor is stable between loads.
function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }

var G = {
  time: 0,            // total game seconds elapsed
  day: 1,             // current day (1-based)
  hour: 6,            // hour of day 0-24
  speed: 1,           // 0 paused, 1, 2, 4
  paused: false,
  muted: false,
  resources: { wood: 24, stone: 18, food: 14, planks: 6, meals: 4, tools: 2, gold: 5 },
  caps: { wood: 120, stone: 120, food: 120, planks: 80, meals: 60, tools: 40, gold: 200 },
  tiles: [],          // ROWS x COLS terrain objects
  buildings: [],      // placed buildings
  colonists: [],      // the named settlers
  selected: null,     // selected colonist or building
  selKind: null,
  buildOpen: false,
  placing: null,      // building def id being placed, or null
  ghost: null,        // {tx,ty,ok} placement preview
  log: [],
  eventDay: 3,        // next scheduled event day
  eventDone: {},
  stormArmed: false,  // player paid to reinforce against the ember storm
  traderHere: false,
  collapsed: 0,       // colonists currently collapsed
  left: 0,            // colonists who walked away
  builtCount: 0,
  mealsCooked: 0,
  gameOver: false,
  won: false,
  shot: null,
  rng: mulberry32(20261203)
};

function addRes(key, n) {
  var r = G.resources;
  r[key] = clamp((r[key] || 0) + n, 0, G.caps[key]);
  return r[key];
}
function hasCost(cost) {
  for (var k in cost) if ((G.resources[k] || 0) < cost[k]) return false;
  return true;
}
function payCost(cost) {
  for (var k in cost) addRes(k, -cost[k]);
}
function fmtCost(cost) {
  var parts = [];
  for (var k in cost) parts.push(cost[k] + ' ' + k);
  return parts.join(' + ');
}
function logMsg(text, kind) {
  G.log.unshift({ text: text, kind: kind || '', day: G.day });
  if (G.log.length > 40) G.log.length = 40;
  if (typeof renderLog === 'function') renderLog();
}
