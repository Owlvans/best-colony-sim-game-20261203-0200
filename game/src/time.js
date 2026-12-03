// time.js — the clock: day counter, season readout, speed controls, day/night.
function currentSeason() {
  return SEASONS[Math.floor((G.day - 1) / 8) % 4];
}
function seasonOf(day) { return SEASONS[Math.floor((day - 1) / 8) % 4]; }
function tickTime(dt) {
  G.time += dt;
  var dayFrac = (G.time % DAY_LENGTH) / DAY_LENGTH;
  G.hour = (6 + dayFrac * 24) % 24;
  var newDay = Math.floor(G.time / DAY_LENGTH) + 1;
  if (newDay !== G.day) {
    G.day = newDay;
    onNewDay();
  }
}
function onNewDay() {
  logMsg('— Day ' + G.day + ' — ' + currentSeason() + ' —', 'ev');
  // Regrow a little of the wild: trees and bushes slowly return.
  for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
    var t = G.tiles[y][x];
    if (t.node && t.node.amount < t.node.max && G.rng() < 0.4) t.node.amount++;
  }
  // Scheduled events.
  if (G.day === G.eventDay) {
    G.eventDay += 2;
    triggerEvent();
  }
  // The ember storm, if it was forecast.
  if (G.day === 5 && !G.eventDone.storm) {
    G.eventDone.storm = true;
    var farms = G.buildings.filter(function (b) { return b.done && b.def.id === 'farm'; });
    if (!G.stormArmed && farms.length) {
      farms.forEach(function (f) { f.growth = Math.max(0, f.growth - 0.6); f.ripe = false; });
      logMsg('The ember storm tore through the farms — crops damaged!', 'bad');
      if (typeof playBlip === 'function') playBlip('alarm');
    } else if (farms.length) {
      logMsg('The ember storm broke against the reinforced farms. The wood was well spent.', 'ev');
    }
  }
  if (G.day === 9 && !G.eventDone.festival) {
    G.eventDone.festival = true;
    G.colonists.forEach(function (c) { if (c.state !== 'gone') c.needs.morale = clamp(c.needs.morale + 20, 0, 100); });
    logMsg('Harvest festival! Every colonist gains morale.', 'ev');
  }
  checkObjectives();
  if (typeof renderObjectives === 'function') renderObjectives();
}
function setSpeed(s) {
  G.speed = s;
  G.paused = (s === 0);
  document.querySelectorAll('#speedbtns .sbtn').forEach(function (b) { b.classList.remove('on'); });
  var map = { 0: 'btn-pause', 1: 'btn-1x', 2: 'btn-2x', 4: 'btn-4x' };
  var el = document.getElementById(map[s]);
  if (el) el.classList.add('on');
}
function fmtClock() {
  var h = Math.floor(G.hour), m = Math.floor((G.hour - h) * 60);
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}
// Set the clock to an hour inside the current day (the loop recomputes the
// hour from G.time every tick, so staging must move time, not the hour).
function setHour(h) {
  G.time = (G.day - 1) * DAY_LENGTH + (((h - 6) % 24 + 24) % 24) / 24 * DAY_LENGTH;
  G.hour = h;
}
function dayPart() {
  if (G.hour >= 6 && G.hour < 12) return 'Morning';
  if (G.hour >= 12 && G.hour < 17) return 'Afternoon';
  if (G.hour >= 17 && G.hour < 20) return 'Evening';
  return 'Night';
}
function skyWeather() {
  if (G.day === 5) return 'Ember storm coming';
  if (currentSeason() === 'Winter') return 'Cold, thin light';
  if (G.hour >= 17) return 'Ember dusk';
  return 'Clear skies';
}
