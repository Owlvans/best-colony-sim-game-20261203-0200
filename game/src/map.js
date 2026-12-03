// map.js — terrain generation and the tile grid for Emberfall Hollow.
// The isle: mossy meadow ringed by ash, a pond, ember vents, and harvestable
// trees, rocks and berry bushes the colonists work.
var TERRAIN = { meadow: 0, ash: 1, dirt: 2, pond: 3, vent: 4 };

function tileAt(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return null;
  return G.tiles[ty][tx];
}
function tileCenter(tx, ty) { return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }; }
function isWalkable(tx, ty) {
  var t = tileAt(tx, ty);
  if (!t || t.terrain === TERRAIN.pond || t.terrain === TERRAIN.vent) return false;
  if (t.building) return false;
  return true;
}
// A tile is buildable when it is land, empty, and not a resource node.
function isBuildable(tx, ty) {
  var t = tileAt(tx, ty);
  if (!t) return false;
  if (t.terrain === TERRAIN.pond || t.terrain === TERRAIN.vent) return false;
  if (t.building || t.node) return false;
  return true;
}
function canPlaceFootprint(def, tx, ty) {
  for (var dy = 0; dy < def.h; dy++)
    for (var dx = 0; dx < def.w; dx++)
      if (!isBuildable(tx + dx, ty + dy)) return false;
  return true;
}
// Breadth-first path over walkable tiles; returns pixel waypoints.
function findPath(sx, sy, tx, ty) {
  sx = clamp(sx, 0, COLS - 1); sy = clamp(sy, 0, ROWS - 1);
  tx = clamp(tx, 0, COLS - 1); ty = clamp(ty, 0, ROWS - 1);
  if (sx === tx && sy === ty) return [];
  var prev = {}, seen = {}, q = [[sx, sy]];
  seen[sy * COLS + sx] = true;
  var found = false;
  while (q.length) {
    var cur = q.shift(), cx = cur[0], cy = cur[1];
    if (cx === tx && cy === ty) { found = true; break; }
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var i = 0; i < 4; i++) {
      var nx = cx + dirs[i][0], ny = cy + dirs[i][1];
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (seen[ny * COLS + nx]) continue;
      if (!isWalkable(nx, ny) && !(nx === tx && ny === ty)) continue;
      seen[ny * COLS + nx] = true;
      prev[ny * COLS + nx] = cy * COLS + cx;
      q.push([nx, ny]);
    }
  }
  if (!found) return null;
  var path = [], key = ty * COLS + tx;
  while (key !== sy * COLS + sx) {
    var px = key % COLS, py = Math.floor(key / COLS);
    var c = tileCenter(px, py);
    path.unshift({ x: c.x, y: c.y });
    key = prev[key];
    if (key === undefined) break;
  }
  return path;
}
function nearestFreeTile(tx, ty) {
  for (var r = 0; r < 6; r++)
    for (var dy = -r; dy <= r; dy++)
      for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        var t = tileAt(tx + dx, ty + dy);
        if (t && isWalkable(tx + dx, ty + dy)) return { tx: tx + dx, ty: ty + dy };
      }
  return { tx: clamp(tx, 0, COLS - 1), ty: clamp(ty, 0, ROWS - 1) };
}

function genMap() {
  var rng = mulberry32(20261203);
  G.tiles = [];
  for (var y = 0; y < ROWS; y++) {
    var row = [];
    for (var x = 0; x < COLS; x++) {
      var edge = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1;
      var t = edge ? TERRAIN.ash : TERRAIN.meadow;
      if (!edge && rng() < 0.10) t = TERRAIN.dirt;
      // speckles for texture, fixed per tile
      var specks = [];
      for (var s = 0; s < 7; s++) specks.push({ x: rng() * TILE, y: rng() * TILE, r: 1 + rng() * 2.4, a: 0.10 + rng() * 0.16 });
      row.push({ tx: x, ty: y, terrain: t, node: null, building: null, specks: specks, shade: 0.92 + rng() * 0.14 });
    }
    G.tiles.push(row);
  }
  // The pond, south-west.
  var pond = [[1, 9], [2, 9], [1, 10], [2, 10], [3, 10], [2, 8]];
  pond.forEach(function (p) { G.tiles[p[1]][p[0]].terrain = TERRAIN.pond; });
  // Ember vents, north-east — pretty, dangerous, unbuildable.
  [[13, 1], [14, 2], [13, 3]].forEach(function (p) { G.tiles[p[1]][p[0]].terrain = TERRAIN.vent; });
  // A dirt plaza around the centre.
  for (var py = 4; py <= 7; py++)
    for (var px = 5; px <= 10; px++)
      if (G.tiles[py][px].terrain === TERRAIN.meadow) G.tiles[py][px].terrain = TERRAIN.dirt;
  // Resource nodes: trees, rocks, berry bushes.
  function placeNode(kind, spots) {
    spots.forEach(function (p) {
      var t = G.tiles[p[1]][p[0]];
      if (t.terrain === TERRAIN.meadow || t.terrain === TERRAIN.dirt)
        t.node = { kind: kind, amount: kind === 'tree' ? 5 : kind === 'rock' ? 5 : 4, max: 5 };
    });
  }
  placeNode('tree', [[1, 1], [2, 2], [1, 4], [3, 1], [12, 1], [14, 5], [13, 7], [1, 7], [11, 10], [14, 10], [5, 1], [9, 2]]);
  placeNode('rock', [[12, 4], [14, 8], [11, 1], [2, 6], [13, 10], [4, 10]]);
  placeNode('berry', [[4, 8], [9, 9], [12, 8], [6, 10], [10, 3]]);
  buildTerrainCache();
}
// Paint every tile base once into an offscreen layer; the frame loop blits it.
function buildTerrainCache() {
  var cv = document.createElement('canvas');
  cv.width = COLS * TILE; cv.height = ROWS * TILE;
  var c = cv.getContext('2d');
  for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) drawTileBase(G.tiles[y][x], c);
  G.terrainCanvas = cv;
}
function findNode(kind) {
  var best = null, bestD = 1e9;
  for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
    var t = G.tiles[y][x];
    if (t.node && t.node.kind === kind && t.node.amount > 0) {
      var d = dist(x, y, 8, 5);
      if (d < bestD) { bestD = d; best = t; }
    }
  }
  return best;
}
function countNodes(kind) {
  var n = 0;
  for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
    var t = G.tiles[y][x];
    if (t.node && t.node.kind === kind && t.node.amount > 0) n++;
  }
  return n;
}
