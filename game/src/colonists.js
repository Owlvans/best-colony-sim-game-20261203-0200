// colonists.js — the named settlers: their jobs, walking, carrying and working.
// Six founders, each with a name, a job and a tunic colour. They walk to their
// work, labour with visible progress, carry the yield home, and answer clicks.
var COLONIST_DEFS = [
  { name: 'Asha', job: 'Woodcutter', color: '#c96a2e', skill: 'tree' },
  { name: 'Bram', job: 'Miner', color: '#8a8f96', skill: 'rock' },
  { name: 'Cora', job: 'Farmer', color: '#8aa864', skill: 'berry' },
  { name: 'Dain', job: 'Cook', color: '#d96a4a', skill: 'meals' },
  { name: 'Elowen', job: 'Carpenter', color: '#b07a3a', skill: 'planks' },
  { name: 'Finn', job: 'Builder', color: '#7fa8b8', skill: 'build' }
];
var WALK_SPEED = 62; // px per second

function spawnColonists() {
  G.colonists = COLONIST_DEFS.map(function (d, i) {
    var c = tileCenter(6 + (i % 3), 5 + Math.floor(i / 3));
    return {
      name: d.name, job: d.job, color: d.color, skill: d.skill,
      x: c.x + (i % 2 ? 8 : -8), y: c.y + (i < 3 ? -6 : 8),
      tx: 6 + (i % 3), ty: 5 + Math.floor(i / 3),
      path: null, pathI: 0, task: null, state: 'idle',
      needs: { hunger: 62 + i * 4, rest: 70 + i * 3, morale: 68 + i * 2 },
      carry: null, carryN: 0, workT: 0, bob: Math.random() * 6,
      atBuilding: null, starveT: 0, despairT: 0, collapseT: 0,
      doing: 'Settling in'
    };
  });
}
function assignTask(c, task) {
  if (c.state === 'gone' || c.state === 'collapsed') return;
  if (c.state === 'sleeping' && task.type !== 'sleep') return;
  c.task = task;
  c.state = 'working';
  c.workT = 0;
  c.atBuilding = null;
  var dest = taskDest(c, task);
  if (dest) {
    var p = findPath(c.tx, c.ty, dest.tx, dest.ty);
    c.path = p; c.pathI = 0;
    if (!p) { c.task = null; c.state = 'idle'; c.doing = 'Idle'; }
  }
}
function taskDest(c, task) {
  if (task.type === 'work' && task.node) return { tx: task.node.tx, ty: task.node.ty };
  if (task.type === 'build' && task.building) return nearestFreeTile(task.building.tx, task.building.ty);
  if (task.type === 'harvest' && task.building) return nearestFreeTile(task.building.tx, task.building.ty);
  if (task.type === 'produce' && task.building) return nearestFreeTile(task.building.tx, task.building.ty);
  if (task.type === 'eat') { var s = nearestBuilding('storage', c) || nearestBuilding('kitchen', c); return s ? nearestFreeTile(s.tx, s.ty) : { tx: 8, ty: 5 }; }
  if (task.type === 'sleep' && task.building) return nearestFreeTile(task.building.tx, task.building.ty);
  if (task.type === 'goto') return { tx: task.tx, ty: task.ty };
  return null;
}
// The colonist's own job loop: find work matching their skill and do it.
function autoJob(c) {
  if (c.state === 'gone' || c.state === 'collapsed' || c.state === 'sleeping') return;
  if (c.task) return;
  if (c.job === 'Woodcutter' || c.job === 'Miner' || c.job === 'Farmer') {
    var kind = c.skill;
    var node = findNode(kind);
    if (node) { assignTask(c, { type: 'work', node: node, yield: kind === 'tree' ? 'wood' : kind === 'rock' ? 'stone' : 'food' }); return; }
    // No node of their kind left: gather whatever is around.
    node = findNode('tree') || findNode('berry') || findNode('rock');
    if (node) { var y = node.node.kind === 'tree' ? 'wood' : node.node.kind === 'rock' ? 'stone' : 'food'; assignTask(c, { type: 'work', node: node, yield: y }); return; }
  }
  if (c.job === 'Farmer') {
    var farm = G.buildings.find(function (b) { return b.done && b.def.id === 'farm' && b.ripe; });
    if (farm) { assignTask(c, { type: 'harvest', building: farm }); return; }
  }
  if (c.job === 'Cook') {
    var k = nearestBuilding('kitchen', c);
    if (k && !k.job) { assignTask(c, { type: 'produce', building: k, recipe: 'meals' }); return; }
  }
  if (c.job === 'Carpenter') {
    var s = nearestBuilding('sawmill', c);
    if (s && !s.job) { assignTask(c, { type: 'produce', building: s, recipe: 'planks' }); return; }
  }
  if (c.job === 'Builder') {
    var un = G.buildings.find(function (b) { return !b.done; });
    if (un) { assignTask(c, { type: 'build', building: un }); return; }
  }
  // Fallback: help at the workshop/kiln, or idle near the plaza.
  var w = nearestBuilding('workshop', c);
  if (w && !w.job && G.resources.planks >= 1) { assignTask(c, { type: 'produce', building: w, recipe: 'tools' }); return; }
  var kl = nearestBuilding('kiln', c);
  if (kl && !kl.job && G.resources.stone >= 2) { assignTask(c, { type: 'produce', building: kl, recipe: 'gold' }); return; }
  c.doing = 'Idle — waiting for work';
}
function tickColonists(dt) {
  for (var i = 0; i < G.colonists.length; i++) {
    var c = G.colonists[i];
    if (c.state === 'gone') continue;
    if (c.state === 'collapsed') { c.bob += dt; continue; }
    c.bob += dt * 3;
    if (c.state === 'sleeping') { c.doing = 'Sleeping in the cabin'; continue; }
    // Walk along the path.
    if (c.path && c.pathI < c.path.length) {
      var wp = c.path[c.pathI];
      var dx = wp.x - c.x, dy = wp.y - c.y, d = Math.sqrt(dx * dx + dy * dy);
      var step = WALK_SPEED * dt * (c.carry ? 0.85 : 1);
      if (d <= step) { c.x = wp.x; c.y = wp.y; c.pathI++; }
      else { c.x += dx / d * step; c.y += dy / d * step; }
      c.tx = clamp(Math.floor(c.x / TILE), 0, COLS - 1);
      c.ty = clamp(Math.floor(c.y / TILE), 0, ROWS - 1);
      c.doing = 'Walking to work';
      continue;
    }
    // Arrived: do the task.
    if (!c.task) { autoJob(c); continue; }
    var t = c.task;
    if (t.type === 'goto') { c.task = null; c.state = 'idle'; c.doing = 'Idle'; continue; }
    if (t.type === 'work') {
      if (!t.node || !t.node.node || t.node.node.amount <= 0) { c.task = null; c.state = 'idle'; continue; }
      c.workT += dt * workRate(c);
      c.doing = (t.yield === 'wood' ? 'Chopping wood' : t.yield === 'stone' ? 'Mining stone' : 'Picking berries') + '…';
      if (c.workT >= 3.2) {
        t.node.node.amount--;
        c.carry = t.yield; c.carryN = 2;
        c.workT = 0; c.task = { type: 'deliver', yield: t.yield, n: 2 };
        var s = nearestBuilding('storage', c);
        var dest = s ? nearestFreeTile(s.tx, s.ty) : { tx: 8, ty: 5 };
        var p = findPath(c.tx, c.ty, dest.tx, dest.ty);
        c.path = p; c.pathI = 0;
        c.doing = 'Carrying ' + t.yield + ' home';
        if (typeof playBlip === 'function') playBlip('chop');
      }
      continue;
    }
    if (t.type === 'deliver') {
      addRes(t.yield, t.n);
      logMsg(c.name + ' stored ' + t.n + ' ' + t.yield + '.');
      c.carry = null; c.carryN = 0; c.task = null; c.state = 'idle';
      continue;
    }
    if (t.type === 'build') {
      var b = t.building;
      if (!b || b.done) { c.task = null; c.state = 'idle'; continue; }
      c.workT += dt * workRate(c);
      c.doing = 'Building the ' + b.def.name + '…';
      b.progress += dt * workRate(c);
      if (b.progress >= b.buildTime) {
        b.done = true; b.progress = b.buildTime;
        G.builtCount++;
        logMsg('Finished: ' + b.def.name + ' stands ready!', 'ev');
        if (typeof playBlip === 'function') playBlip('done');
        if (b.def.id === 'storage') { for (var k in G.caps) G.caps[k] += 60; logMsg('Storehouse raised every cap by 60.', 'ev'); }
        c.task = null; c.state = 'idle';
        checkObjectives();
      }
      continue;
    }
    if (t.type === 'harvest') {
      var f = t.building;
      if (!f || !f.ripe) { c.task = null; c.state = 'idle'; continue; }
      c.workT += dt * workRate(c);
      c.doing = 'Harvesting the farm…';
      if (c.workT >= 3) {
        f.ripe = false; f.growth = 0;
        addRes('food', 6);
        logMsg(c.name + ' harvested 6 food from the farm.');
        if (typeof playBlip === 'function') playBlip('done');
        c.task = null; c.state = 'idle'; c.workT = 0;
      }
      continue;
    }
    if (t.type === 'produce') {
      var pb = t.building;
      if (!pb || !pb.done) { c.task = null; c.state = 'idle'; continue; }
      c.atBuilding = pb;
      if (!pb.job) {
        if (!startRecipe(pb, t.recipe)) { c.doing = 'Waiting for materials'; c.workT += dt; if (c.workT > 8) { c.task = null; c.state = 'idle'; c.workT = 0; } continue; }
        c.workT = 0;
      }
      c.doing = RECIPES[t.recipe].label + '…';
      if (!pb.job) { c.task = null; c.state = 'idle'; c.atBuilding = null; }
      continue;
    }
    if (t.type === 'eat') {
      if (G.resources.meals > 0) { addRes('meals', -1); c.needs.hunger = clamp(c.needs.hunger + 55, 0, 100); logMsg(c.name + ' ate a hot meal.'); }
      else if (G.resources.food > 0) { addRes('food', -1); c.needs.hunger = clamp(c.needs.hunger + 30, 0, 100); logMsg(c.name + ' ate raw food.'); }
      else { logMsg(c.name + ' looked for food — there is none!', 'bad'); }
      c.task = null; c.state = 'idle';
      continue;
    }
    if (t.type === 'sleep') {
      c.state = 'sleeping'; c.task = null; c.doing = 'Sleeping in the cabin';
      continue;
    }
    c.task = null; c.state = 'idle';
  }
}
function aliveCount() { return G.colonists.filter(function (c) { return c.state !== 'gone'; }).length; }
