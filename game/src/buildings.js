// buildings.js — building definitions, costs, unlock chains, placement and construction.
// Unlock chain: Sawmill -> Kitchen + Workshop; Workshop -> Market + Kiln.
// Every building costs something real, and every new one opens a new chain.
var BUILDINGS = [
  { id: 'cabin', name: 'Cabin', w: 1, h: 1, cost: { wood: 6, stone: 4 }, buildTime: 10,
    desc: 'A warm bed. Colonists sleep here to restore rest.', hotkey: '1', color: '#a8763e' },
  { id: 'farm', name: 'Farm Plot', w: 2, h: 2, cost: { wood: 3 }, buildTime: 8,
    desc: 'Grows food over the day. Harvest when ripe.', hotkey: '2', color: '#8aa864' },
  { id: 'sawmill', name: 'Sawmill', w: 1, h: 1, cost: { wood: 6, stone: 2 }, buildTime: 12,
    desc: 'Turns 2 wood into 1 plank. Unlocks Kitchen + Workshop.', hotkey: '3', color: '#b07a3a' },
  { id: 'kitchen', name: 'Kitchen', w: 1, h: 1, cost: { wood: 4, planks: 2 }, buildTime: 12,
    desc: 'Turns 2 food into 1 meal. Needs a Sawmill first.', hotkey: '4', color: '#d96a4a', requires: 'sawmill' },
  { id: 'workshop', name: 'Workshop', w: 1, h: 1, cost: { planks: 6, stone: 4 }, buildTime: 14,
    desc: 'Turns 1 plank into 1 tool. Tools speed all work. Needs a Sawmill.', hotkey: '5', color: '#7fa8b8', requires: 'sawmill' },
  { id: 'well', name: 'Well', w: 1, h: 1, cost: { stone: 3 }, buildTime: 8,
    desc: 'Fresh water. Raises morale of nearby colonists.', hotkey: '6', color: '#6a9ab0' },
  { id: 'storage', name: 'Storehouse', w: 1, h: 1, cost: { wood: 4, stone: 2 }, buildTime: 10,
    desc: 'Raises every resource cap by 60.', hotkey: '7', color: '#9a7a4a' },
  { id: 'kiln', name: 'Ember Kiln', w: 1, h: 1, cost: { stone: 4, planks: 2 }, buildTime: 12,
    desc: 'Smelts 2 stone into 1 gold. Needs a Workshop.', hotkey: '8', color: '#c96a2e', requires: 'workshop' },
  { id: 'market', name: 'Market Stall', w: 1, h: 1, cost: { planks: 8, stone: 6 }, buildTime: 14,
    desc: 'The trader pays double here. Needs a Workshop.', hotkey: '9', color: '#e8c33d', requires: 'workshop' }
];
function buildingDef(id) { return BUILDINGS.find(function (b) { return b.id === id; }); }
function hasBuilding(id) { return G.buildings.some(function (b) { return b.def.id === id && b.done; }); }
function buildingUnlocked(def) {
  if (!def.requires) return true;
  return hasBuilding(def.requires);
}
function lockReason(def) {
  if (buildingUnlocked(def)) return null;
  var req = buildingDef(def.requires);
  return 'Needs ' + (req ? req.name : def.requires);
}
function placeBuilding(defId, tx, ty) {
  var def = buildingDef(defId);
  if (!def || !canPlaceFootprint(def, tx, ty)) return null;
  var b = { def: def, tx: tx, ty: ty, done: false, progress: 0, buildTime: def.buildTime,
    job: null, growth: 0, ripe: false, stored: 0 };
  for (var dy = 0; dy < def.h; dy++)
    for (var dx = 0; dx < def.w; dx++) {
      var t = tileAt(tx + dx, ty + dy);
      if (t) t.building = b;
    }
  G.buildings.push(b);
  return b;
}
function refundBuilding(b) {
  for (var dy = 0; dy < b.def.h; dy++)
    for (var dx = 0; dx < b.def.w; dx++) {
      var t = tileAt(b.tx + dx, b.ty + dy);
      if (t && t.building === b) t.building = null;
    }
  var i = G.buildings.indexOf(b);
  if (i >= 0) G.buildings.splice(i, 1);
  for (var k in b.def.cost) addRes(k, Math.floor(b.def.cost[k] / 2));
}
function tryStartBuild(defId, tx, ty) {
  var def = buildingDef(defId);
  if (!def) return 'Unknown building.';
  if (!buildingUnlocked(def)) return lockReason(def) + '.';
  if (!canPlaceFootprint(def, tx, ty)) return 'No room there — the tile is taken or water.';
  if (!hasCost(def.cost)) return 'Not enough resources (' + fmtCost(def.cost) + ').';
  payCost(def.cost);
  var b = placeBuilding(defId, tx, ty);
  if (!b) return 'Could not place it.';
  logMsg('Foundation laid: ' + def.name + '. A builder is on the way.', 'ev');
  if (typeof playBlip === 'function') playBlip('build');
  // Send the nearest free builder.
  var builder = nearestColonistFor('build', tx, ty);
  if (builder) assignTask(builder, { type: 'build', building: b });
  return null;
}
function nearestColonistFor(kind, tx, ty) {
  var best = null, bestD = 1e9;
  for (var i = 0; i < G.colonists.length; i++) {
    var c = G.colonists[i];
    if (c.state === 'gone' || c.state === 'collapsed') continue;
    if (kind === 'build' && c.job !== 'Builder' && c.task) continue;
    var d = dist(c.x, c.y, tx * TILE, ty * TILE);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}
function tickBuildings(dt) {
  for (var i = 0; i < G.buildings.length; i++) {
    var b = G.buildings[i];
    if (!b.done) continue;
    if (b.def.id === 'farm') {
      if (!b.ripe) {
        b.growth += dt / (DAY_LENGTH * 0.9);
        if (b.growth >= 1) { b.ripe = true; logMsg('A farm plot is ripe — send a farmer to harvest.', 'ev'); }
      }
    }
  }
}
function storageBonus() {
  var n = 0;
  G.buildings.forEach(function (b) { if (b.done && b.def.id === 'storage') n++; });
  return n * 60;
}
