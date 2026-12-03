// main.js — bootstrap and the game loop for Emberfall Hollow.
// Builds the starting settlement, runs the simulation tick, and stages the
// four screenshot framings (?shot=cover|chains|needs|build) for the maker.
function initialSettlement() {
  genMap();
  // The founding settlement, laid out around the dirt plaza.
  var start = [
    ['storage', 7, 5], ['well', 8, 5],
    ['cabin', 5, 3], ['cabin', 6, 3],
    ['farm', 5, 6], ['sawmill', 9, 4]
  ];
  start.forEach(function (s) {
    var b = placeBuilding(s[0], s[1], s[2]);
    if (b) { b.done = true; b.progress = b.buildTime; }
  });
  // One farm already half-grown so the first day shows progress.
  var farm = G.buildings.find(function (b) { return b.def.id === 'farm'; });
  if (farm) farm.growth = 0.45;
  spawnColonists();
  logMsg('Six founders land on the ash-meadow and name it Emberfall Hollow.', 'ev');
  logMsg('Asha chops wood, Bram mines stone, Cora farms. Build a kitchen when the sawmill runs.', '');
}
function gameTick(dt) {
  if (G.gameOver) return;
  tickTime(dt);
  tickColonists(dt);
  tickNeeds(dt);
  tickRecipes(dt);
  tickBuildings(dt);
  // Lose condition: everyone gone or collapsed.
  if (aliveCount() === 0 || (G.colonists.every(function (c) { return c.state === 'gone' || c.state === 'collapsed'; }))) {
    G.gameOver = true;
    logMsg('Emberfall Hollow is empty. The settlement has failed.', 'bad');
    showModal('The hollow falls silent',
      'Every colonist has collapsed or walked away. The fires go out one by one. ' +
      'A colony fails for reasons you can see coming — hunger, exhaustion, despair. Start again and mind the ledger.',
      [{ label: 'Found a new settlement', desc: 'reload the page', run: function () { location.reload(); } }]);
  }
  // Win condition: Day 10 with everyone alive and 10 gold.
  if (G.day >= 10 && aliveCount() >= 6 && G.resources.gold >= 10 && !G.won) {
    G.won = true;
    logMsg('Emberfall Hollow thrives — the founders\' ledger is complete!', 'ev');
    showModal('Emberfall Hollow thrives',
      'Day 10: six colonists alive, gold in the storehouse, food on the table. ' +
      'The little colony on the ash-meadow is a going concern. Keep playing — the meadow always needs tending.',
      [{ label: 'Keep tending the hollow', desc: 'close and carry on', run: function () { } }]);
  }
}
// Fast-forward the simulation by N game-seconds without rendering.
function fastForward(seconds) {
  var step = 0.25;
  for (var t = 0; t < seconds; t += step) {
    tickTime(step); tickColonists(step); tickNeeds(step); tickRecipes(step); tickBuildings(step);
  }
}
// Stage a screenshot framing from ?shot=cover|chains|needs|build.
function applyShot(shot) {
  G.shot = shot;
  if (shot === 'cover') {
    fastForward(28);
    setHour(10.5);
    openBuildMenu();
    var cora = G.colonists.find(function (c) { return c.name === 'Cora'; });
    if (cora) selectColonist(cora);
  } else if (shot === 'chains') {
    fastForward(45);
    setHour(11);
    closeBuildMenu();
    var el = G.colonists.find(function (c) { return c.name === 'Elowen'; });
    if (el) selectColonist(el);
    // Make sure the sawmill is visibly producing.
    var sm = G.buildings.find(function (b) { return b.def.id === 'sawmill'; });
    if (sm && !sm.job && G.resources.wood >= 2) startRecipe(sm, 'planks');
  } else if (shot === 'needs') {
    fastForward(60);
    setHour(18.5);
    closeBuildMenu();
    var asha = G.colonists.find(function (c) { return c.name === 'Asha'; });
    if (asha) {
      asha.needs.hunger = 28; asha.needs.rest = 32; asha.needs.morale = 45;
      selectColonist(asha);
    }
  } else if (shot === 'build') {
    fastForward(20);
    setHour(14);
    openBuildMenu();
    G.placing = 'farm';
    var def = buildingDef('farm');
    var spot = { tx: 10, ty: 6 };
    if (!canPlaceFootprint(def, spot.tx, spot.ty)) spot = { tx: 11, ty: 7 };
    G.ghost = { tx: spot.tx, ty: spot.ty, ok: canPlaceFootprint(def, spot.tx, spot.ty) };
    renderBuildMenu();
  }
  renderTopBar(); renderRoster(); renderLog(); renderObjectives();
}
function boot() {
  initialSettlement();
  setupInput();
  renderBuildMenu();
  renderObjectives();
  renderLog();
  var q = new URLSearchParams(location.search);
  var shot = q.get('shot');
  if (shot) applyShot(shot);
  else {
    logMsg('Day 1 — Spring. Build, gather, eat, rest. The hollow is yours.', 'ev');
  }
  renderTopBar(); renderRoster();
  var last = performance.now();
  var uiT = 0;
  function loop(now) {
    var dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!G.paused && G.speed > 0 && !G.gameOver) gameTick(dt * G.speed);
    render();
    uiT += dt;
    if (uiT > 0.5) { uiT = 0; renderTopBar(); renderRoster(); renderSelPanel(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  // Expose a handle for play-testing drivers.
  window.__game = { G: G, fastForward: fastForward, applyShot: applyShot };
}
document.addEventListener('DOMContentLoaded', boot);
