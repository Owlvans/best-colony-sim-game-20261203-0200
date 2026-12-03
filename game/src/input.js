// input.js — clicks, selection, orders, build placement and keyboard.
function canvasPos(evt) {
  var cv = document.getElementById('game');
  var r = cv.getBoundingClientRect();
  return { x: (evt.clientX - r.left) * (cv.width / r.width), y: (evt.clientY - r.top) * (cv.height / r.height) };
}
function colonistAt(x, y) {
  var best = null, bestD = 1e9;
  for (var i = 0; i < G.colonists.length; i++) {
    var c = G.colonists[i];
    if (c.state === 'gone') continue;
    var d = dist(x, y, c.x, c.y);
    if (d < 22 && d < bestD) { bestD = d; best = c; }
  }
  return best;
}
function buildingAt(tx, ty) {
  var t = tileAt(tx, ty);
  return t ? t.building : null;
}
function setupInput() {
  var cv = document.getElementById('game');
  cv.addEventListener('click', function (evt) {
    ensureAudio();
    var p = canvasPos(evt);
    var tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
    if (G.placing) {
      var err = tryStartBuild(G.placing, tx, ty);
      if (err) logMsg(err, 'bad');
      else { G.placing = null; G.ghost = null; closeBuildMenu(); }
      renderBuildMenu();
      return;
    }
    var c = colonistAt(p.x, p.y);
    if (c) { selectColonist(c); playBlip('click'); return; }
    var b = buildingAt(tx, ty);
    if (b) { selectBuilding(b); playBlip('click'); return; }
    // Clicked empty land: order the selected colonist to walk there.
    if (G.selected && G.selKind === 'colonist') {
      var sel = G.selected;
      assignTask(sel, { type: 'goto', tx: tx, ty: ty });
      sel.doing = 'Walking where told';
      logMsg(sel.name + ' heads to the ' + (tileAt(tx, ty).terrain === TERRAIN.pond ? 'pond' : 'meadow') + '.');
      playBlip('click');
    } else {
      G.selected = null; G.selKind = null;
      document.getElementById('selpanel').classList.remove('open');
    }
  });
  cv.addEventListener('mousemove', function (evt) {
    if (!G.placing) return;
    var p = canvasPos(evt);
    var tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
    var def = buildingDef(G.placing);
    G.ghost = { tx: tx, ty: ty, ok: def ? canPlaceFootprint(def, tx, ty) : false };
  });
  cv.addEventListener('contextmenu', function (evt) {
    evt.preventDefault();
    if (G.placing) { G.placing = null; G.ghost = null; renderBuildMenu(); }
  });
  document.addEventListener('keydown', function (evt) {
    if (evt.key === ' ') { evt.preventDefault(); setSpeed(G.paused ? 1 : 0); }
    else if (evt.key === '1') setSpeed(1);
    else if (evt.key === '2') setSpeed(2);
    else if (evt.key === '3') setSpeed(4);
    else if (evt.key === 'b' || evt.key === 'B') toggleBuildMenu();
    else if (evt.key === 'm' || evt.key === 'M') toggleMute();
    else if (evt.key === 'Escape') {
      if (G.placing) { G.placing = null; G.ghost = null; renderBuildMenu(); }
      else if (G.buildOpen) closeBuildMenu();
      else { G.selected = null; G.selKind = null; document.getElementById('selpanel').classList.remove('open'); }
    }
  });
  document.getElementById('btn-pause').onclick = function () { setSpeed(G.paused ? 1 : 0); };
  document.getElementById('btn-1x').onclick = function () { setSpeed(1); };
  document.getElementById('btn-2x').onclick = function () { setSpeed(2); };
  document.getElementById('btn-4x').onclick = function () { setSpeed(4); };
  document.getElementById('btn-build').onclick = function () { toggleBuildMenu(); };
  document.getElementById('btn-mute').onclick = function () { toggleMute(); };
  document.getElementById('buildclose').onclick = function () { closeBuildMenu(); };
}
function selectColonist(c) {
  G.selected = c; G.selKind = 'colonist';
  renderSelPanel();
}
function selectBuilding(b) {
  G.selected = b; G.selKind = 'building';
  renderSelPanel();
}
function toggleBuildMenu() {
  if (G.buildOpen) closeBuildMenu(); else openBuildMenu();
}
function openBuildMenu() {
  G.buildOpen = true;
  document.getElementById('buildmenu').classList.add('open');
  renderBuildMenu();
}
function closeBuildMenu() {
  G.buildOpen = false; G.placing = null; G.ghost = null;
  document.getElementById('buildmenu').classList.remove('open');
}
