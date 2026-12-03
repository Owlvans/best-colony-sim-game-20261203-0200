// needs.js — hunger, rest and morale: needs that pull against each other.
// Working drains rest and hunger; eating costs food; sleeping costs the day;
// a colonist with nothing left collapses, and one with no hope walks away.
function tickNeeds(dt) {
  var season = currentSeason();
  for (var i = 0; i < G.colonists.length; i++) {
    var c = G.colonists[i];
    if (c.state === 'gone') continue;
    if (c.state === 'collapsed') {
      // A collapsed colonist slowly recovers only if someone brings a meal.
      c.collapseT += dt;
      if (c.collapseT > DAY_LENGTH * 0.6) {
        c.state = 'idle'; c.collapseT = 0; c.needs.hunger = 35; c.needs.rest = 40;
        logMsg(c.name + ' staggers back up, weak but alive.', 'bad');
      }
      continue;
    }
    var working = c.task && (c.task.type === 'work' || c.task.type === 'build' || c.task.type === 'produce' || c.task.type === 'harvest');
    // Hunger drains always, faster while working; rest drains while working.
    c.needs.hunger = clamp(c.needs.hunger - dt * (working ? 0.55 : 0.30), 0, 100);
    if (working) c.needs.rest = clamp(c.needs.rest - dt * 0.45, 0, 100);
    // Winter cold bites unless the colonist is near a cabin, kiln or vent.
    if (season === 'Winter' && !nearWarmth(c)) c.needs.morale = clamp(c.needs.morale - dt * 0.25, 0, 100);
    // Morale follows the body: hungry or exhausted settlers lose heart.
    var target = 55 + (c.needs.hunger - 50) * 0.5 + (c.needs.rest - 50) * 0.4;
    if (nearWell(c)) target += 8;
    c.needs.morale = clamp(c.needs.morale + (target - c.needs.morale) * dt * 0.02, 0, 100);
    // Sleeping in a cabin restores rest fast.
    if (c.state === 'sleeping') {
      c.needs.rest = clamp(c.needs.rest + dt * 6, 0, 100);
      c.needs.hunger = clamp(c.needs.hunger - dt * 0.15, 0, 100);
      if (c.needs.rest >= 98) { c.state = 'idle'; c.task = null; logMsg(c.name + ' wakes up rested and ready.'); }
    }
    // Eating: a hungry colonist heads for a meal, then food.
    if (c.needs.hunger < 35 && c.state !== 'eating' && c.state !== 'sleeping') {
      if (G.resources.meals > 0 || G.resources.food > 0) {
        assignTask(c, { type: 'eat' });
      }
    }
    // Exhaustion: rest so low the colonist must sleep.
    if (c.needs.rest < 12 && c.state !== 'sleeping' && c.state !== 'eating') {
      var cabin = nearestBuilding('cabin', c);
      if (cabin) assignTask(c, { type: 'sleep', building: cabin });
      else c.needs.rest = 20; // no cabin yet: catch breath on the spot
    }
    // Collapse: hunger at zero for too long.
    if (c.needs.hunger <= 0) {
      c.starveT = (c.starveT || 0) + dt;
      if (c.starveT > 20) {
        c.state = 'collapsed'; c.task = null; c.starveT = 0; G.collapsed++;
        logMsg(c.name + ' has collapsed from hunger! Bring food — fast.', 'bad');
        if (typeof playBlip === 'function') playBlip('alarm');
      }
    } else c.starveT = 0;
    // Walking away: morale crushed for a full day.
    if (c.needs.morale < 15) {
      c.despairT = (c.despairT || 0) + dt;
      if (c.despairT > DAY_LENGTH) {
        c.state = 'gone'; c.task = null; G.left++;
        logMsg(c.name + ' has left Emberfall Hollow. Morale was too low.', 'bad');
        if (typeof playBlip === 'function') playBlip('alarm');
      }
    } else c.despairT = 0;
  }
}
function nearWarmth(c) {
  var tx = Math.floor(c.x / TILE), ty = Math.floor(c.y / TILE);
  for (var y = ty - 2; y <= ty + 2; y++) for (var x = tx - 2; x <= tx + 2; x++) {
    var t = tileAt(x, y);
    if (!t) continue;
    if (t.terrain === TERRAIN.vent) return true;
    if (t.building && (t.building.def.id === 'cabin' || t.building.def.id === 'kiln') && t.building.done) return true;
  }
  return false;
}
function nearWell(c) {
  var tx = Math.floor(c.x / TILE), ty = Math.floor(c.y / TILE);
  for (var y = ty - 1; y <= ty + 1; y++) for (var x = tx - 1; x <= tx + 1; x++) {
    var t = tileAt(x, y);
    if (t && t.building && t.building.def.id === 'well' && t.building.done) return true;
  }
  return false;
}
function nearestBuilding(id, c) {
  var best = null, bestD = 1e9;
  for (var i = 0; i < G.buildings.length; i++) {
    var b = G.buildings[i];
    if (b.def.id !== id || !b.done) continue;
    var d = dist(c.x, c.y, (b.tx + b.def.w / 2) * TILE, (b.ty + b.def.h / 2) * TILE);
    if (d < bestD) { bestD = d; best = b; }
  }
  return best;
}
function needLabel(v) {
  if (v >= 70) return 'Good';
  if (v >= 40) return 'Okay';
  if (v >= 20) return 'Low';
  return 'Critical';
}
function needColor(v) {
  if (v >= 70) return PALETTE.moss;
  if (v >= 40) return PALETTE.amber;
  return PALETTE.red;
}
