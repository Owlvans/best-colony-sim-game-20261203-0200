// ui.js — DOM panels: resource top bar, colonist roster, build menu, selection
// panel, settlement log and the Founder's Ledger objectives.
var OBJECTIVES = [
  { id: 'kitchen', text: 'Build a Kitchen (needs the Sawmill)', done: function () { return hasBuilding('kitchen'); } },
  { id: 'workshop', text: 'Build a Workshop (needs the Sawmill)', done: function () { return hasBuilding('workshop'); } },
  { id: 'meals', text: 'Cook 3 meals in the kitchen', done: function () { return G.mealsCooked >= 3; } },
  { id: 'gold', text: 'Hold 10 gold', done: function () { return G.resources.gold >= 10; } },
  { id: 'day10', text: 'Survive to Day 10 with everyone alive', done: function () { return G.day >= 10 && aliveCount() >= 6; } }
];
function renderTopBar() {
  for (var k in G.resources) {
    var el = document.getElementById('r-' + k);
    if (el) el.textContent = G.resources[k];
  }
  document.getElementById('daylabel').textContent = 'Day ' + G.day + ' — ' + currentSeason();
  document.getElementById('seasonlabel').textContent = fmtClock() + ' · ' + dayPart() + ' · ' + skyWeather();
  var warn = document.getElementById('warnbanner');
  warn.classList.toggle('show', starvationRisk() && !G.gameOver);
}
function renderRoster() {
  var box = document.getElementById('citlist');
  box.innerHTML = '';
  G.colonists.forEach(function (c) {
    if (c.state === 'gone') return;
    var d = document.createElement('div');
    d.className = 'cit' + (G.selected === c ? ' sel' : '');
    var state = c.state === 'collapsed' ? ' — COLLAPSED' : c.state === 'sleeping' ? ' — sleeping' : '';
    d.innerHTML =
      '<div class="nm">' + c.name + ' <span style="color:' + c.color + '">●</span></div>' +
      '<div class="jb">' + c.job + state + '</div>' +
      '<div style="font-size:11px;color:var(--muted)">' + c.doing + '</div>' +
      '<div class="needrow"><span>Hunger</span><span>' + Math.round(c.needs.hunger) + '</span></div>' +
      '<div class="bar"><i style="width:' + c.needs.hunger + '%;background:' + needColor(c.needs.hunger) + '"></i></div>' +
      '<div class="needrow"><span>Rest</span><span>' + Math.round(c.needs.rest) + '</span></div>' +
      '<div class="bar"><i style="width:' + c.needs.rest + '%;background:' + needColor(c.needs.rest) + '"></i></div>' +
      '<div class="needrow"><span>Morale</span><span>' + Math.round(c.needs.morale) + '</span></div>' +
      '<div class="bar"><i style="width:' + c.needs.morale + '%;background:' + needColor(c.needs.morale) + '"></i></div>';
    d.onclick = function () { selectColonist(c); };
    box.appendChild(d);
  });
  if (G.left > 0) {
    var g = document.createElement('div');
    g.style.cssText = 'font-size:12px;color:var(--red);padding:4px';
    g.textContent = G.left + ' colonist' + (G.left > 1 ? 's have' : ' has') + ' walked away.';
    box.appendChild(g);
  }
}
function renderLog() {
  var box = document.getElementById('log');
  if (!box) return;
  box.innerHTML = '';
  G.log.slice(0, 14).forEach(function (e) {
    var d = document.createElement('div');
    if (e.kind) d.className = e.kind;
    d.textContent = 'Day ' + e.day + ' — ' + e.text;
    box.appendChild(d);
  });
}
function renderObjectives() {
  var box = document.getElementById('objlist');
  if (!box) return;
  box.innerHTML = '';
  OBJECTIVES.forEach(function (o) {
    var d = document.createElement('div');
    var done = o.done();
    if (done) d.className = 'done';
    d.textContent = (done ? '✓ ' : '○ ') + o.text;
    box.appendChild(d);
  });
}
function checkObjectives() { renderObjectives(); }
function renderSelPanel() {
  var p = document.getElementById('selpanel');
  if (!G.selected) { p.classList.remove('open'); return; }
  if (G.selKind === 'colonist') {
    var c = G.selected;
    var warn = '';
    if (c.needs.hunger < 25) warn += '<div class="warn">⚠ Starving — feed ' + c.name + ' soon.</div>';
    if (c.needs.rest < 25) warn += '<div class="warn">⚠ Exhausted — needs sleep.</div>';
    if (c.needs.morale < 25) warn += '<div class="warn">⚠ Morale collapsing — may leave!</div>';
    if (c.state === 'collapsed') warn += '<div class="warn">⚠ COLLAPSED — needs food to recover.</div>';
    p.innerHTML = '<h3>' + c.name + '</h3><div class="sub">' + c.job + ' · ' + c.doing + '</div>' +
      '<div class="stat">Hunger: <b>' + Math.round(c.needs.hunger) + '</b> (' + needLabel(c.needs.hunger) + ')<br>' +
      'Rest: <b>' + Math.round(c.needs.rest) + '</b> (' + needLabel(c.needs.rest) + ')<br>' +
      'Morale: <b>' + Math.round(c.needs.morale) + '</b> (' + needLabel(c.needs.morale) + ')<br>' +
      (c.carry ? 'Carrying: <b>' + c.carryN + ' ' + c.carry + '</b><br>' : '') +
      'Click empty land to send ' + c.name + ' there.</div>' + warn;
  } else if (G.selKind === 'building') {
    var b = G.selected;
    var extra = '';
    if (b.def.id === 'farm') extra = b.ripe ? '<div class="stat" style="color:var(--amber2)">Ripe — a farmer will harvest it.</div>' : '<div class="stat">Growing… ' + Math.round(b.growth * 100) + '%</div>';
    if (b.job) extra = '<div class="stat">' + b.job.label + '… ' + Math.round(b.job.progress / b.job.time * 100) + '%</div>';
    p.innerHTML = '<h3>' + b.def.name + '</h3><div class="sub">' + (b.done ? 'Finished' : 'Under construction ' + Math.round(b.progress / b.buildTime * 100) + '%') + '</div>' +
      '<div class="stat">' + b.def.desc + '</div>' + extra;
  }
  p.classList.add('open');
}
// Mini building icons for the build menu, drawn with the same shapes as the map.
function drawIcon(cv, def) {
  var c = cv.getContext('2d');
  c.clearRect(0, 0, 44, 44);
  var g = c.createLinearGradient(0, 0, 0, 44);
  g.addColorStop(0, shade(def.color, 1.15)); g.addColorStop(1, shade(def.color, 0.8));
  if (def.id === 'farm') {
    c.fillStyle = '#5d4426'; c.fillRect(4, 4, 36, 36);
    c.strokeStyle = PALETTE.moss; c.lineWidth = 2;
    for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(10 + i * 12, 34); c.lineTo(10 + i * 12, 18); c.stroke(); }
  } else if (def.id === 'well') {
    c.strokeStyle = '#8a8a80'; c.lineWidth = 4;
    c.beginPath(); c.arc(22, 26, 10, 0, 6.29); c.stroke();
    c.fillStyle = '#3a6a7a'; c.beginPath(); c.arc(22, 26, 7, 0, 6.29); c.fill();
    c.fillStyle = '#a8763e'; c.beginPath(); c.moveTo(8, 14); c.lineTo(22, 4); c.lineTo(36, 14); c.closePath(); c.fill();
  } else if (def.id === 'kiln') {
    c.fillStyle = g; c.fillRect(8, 14, 28, 24);
    var kg = c.createRadialGradient(22, 28, 1, 22, 28, 10);
    kg.addColorStop(0, 'rgba(255,170,60,0.95)'); kg.addColorStop(1, 'rgba(255,120,30,0)');
    c.fillStyle = kg; c.beginPath(); c.arc(22, 28, 10, 0, 6.29); c.fill();
  } else {
    c.fillStyle = g; c.fillRect(8, 16, 28, 22);
    c.fillStyle = '#3a2a1a';
    c.beginPath(); c.moveTo(5, 18); c.lineTo(22, 5); c.lineTo(39, 18); c.closePath(); c.fill();
    c.fillStyle = '#f5c86b'; c.fillRect(13, 22, 6, 6); c.fillRect(25, 22, 6, 6);
    c.fillStyle = '#241a10'; c.fillRect(19, 28, 6, 10);
  }
}
function renderBuildMenu() {
  var box = document.getElementById('buildlist');
  if (!box) return;
  box.innerHTML = '';
  BUILDINGS.forEach(function (def) {
    var unlocked = buildingUnlocked(def);
    var afford = hasCost(def.cost);
    var card = document.createElement('div');
    card.className = 'bcard' + (unlocked ? '' : ' locked') + (G.placing === def.id ? ' sel' : '');
    var cv = document.createElement('canvas');
    cv.width = 44; cv.height = 44;
    drawIcon(cv, def);
    var info = document.createElement('div');
    info.className = 'bi';
    info.innerHTML = '<b>' + def.name + '</b> <span class="key">[' + def.hotkey + ']</span><br>' +
      '<span style="font-size:11px;color:var(--muted)">' + def.desc + '</span><br>' +
      (unlocked ? '<span class="cost">' + fmtCost(def.cost) + '</span>' + (afford ? '' : ' <span class="lock">— can\'t afford</span>')
        : '<span class="lock">🔒 ' + lockReason(def) + '</span>');
    card.appendChild(cv); card.appendChild(info);
    card.onclick = function () {
      if (!unlocked) return;
      if (G.placing === def.id) { G.placing = null; G.ghost = null; }
      else { G.placing = def.id; logMsg('Placing ' + def.name + ' — click a free tile.'); playBlip('click'); }
      renderBuildMenu();
    };
    box.appendChild(card);
  });
}
function refreshUI() {
  renderTopBar();
  renderRoster();
  renderSelPanel();
}
