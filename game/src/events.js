// events.js — choices that cost something later: the trader, the storm, the cache.
function triggerEvent() {
  var roll = G.rng();
  if (roll < 0.35) return traderEvent();
  if (roll < 0.6) return stormEvent();
  if (roll < 0.8) return cacheEvent();
  return wandererEvent();
}
function showModal(title, text, opts) {
  document.getElementById('mtitle').textContent = title;
  document.getElementById('mtext').textContent = text;
  var box = document.getElementById('mopts');
  box.innerHTML = '';
  opts.forEach(function (o) {
    var b = document.createElement('button');
    b.innerHTML = '<b>' + o.label + '</b> — ' + o.desc;
    b.onclick = function () {
      document.getElementById('modal').classList.remove('open');
      o.run();
      if (typeof playBlip === 'function') playBlip('done');
    };
    box.appendChild(b);
  });
  document.getElementById('modal').classList.add('open');
  if (typeof playBlip === 'function') playBlip('event');
}
function traderEvent() {
  G.traderHere = true;
  var mult = hasBuilding('market') ? 2 : 1;
  showModal('A trader reaches the isle',
    'Old Maren unloads her cart at the edge of the meadow. She will buy your wood and stone for gold — ' +
    (mult === 2 ? 'your Market Stall doubles her prices.' : 'a Market Stall would double her prices.') +
    ' Or she will sell you a sack of food for gold. Choose — she leaves at dawn.',
    [
      { label: 'Sell 10 wood', desc: 'gain ' + (6 * mult) + ' gold', run: function () {
          if (G.resources.wood >= 10) { addRes('wood', -10); addRes('gold', 6 * mult); logMsg('Traded 10 wood for ' + (6 * mult) + ' gold.', 'ev'); }
          else logMsg('Not enough wood to trade.', 'bad');
        } },
      { label: 'Sell 10 stone', desc: 'gain ' + (5 * mult) + ' gold', run: function () {
          if (G.resources.stone >= 10) { addRes('stone', -10); addRes('gold', 5 * mult); logMsg('Traded 10 stone for ' + (5 * mult) + ' gold.', 'ev'); }
          else logMsg('Not enough stone to trade.', 'bad');
        } },
      { label: 'Buy 8 food', desc: 'costs 6 gold', run: function () {
          if (G.resources.gold >= 6) { addRes('gold', -6); addRes('food', 8); logMsg('Bought 8 food from the trader.', 'ev'); }
          else logMsg('Not enough gold to buy food.', 'bad');
        } },
      { label: 'Send her away', desc: 'no trade, no cost', run: function () { logMsg('The trader packs up and leaves.'); } }
    ]);
}
function stormEvent() {
  showModal('Ember storm on the horizon',
    'The sky over the ash-meadow turns copper. By Day 5 an ember storm will hit the farms. ' +
    'Spend 6 wood now to board up the plots, or take your chances with the crops.',
    [
      { label: 'Reinforce the farms', desc: 'costs 6 wood, crops survive', run: function () {
          if (G.resources.wood >= 6) { addRes('wood', -6); G.stormArmed = true; logMsg('Farms boarded up with 6 wood. The storm will break on them.', 'ev'); }
          else logMsg('Not enough wood to reinforce!', 'bad');
        } },
      { label: 'Take the risk', desc: 'free now, crops may burn', run: function () { logMsg('The settlement braces for the storm, unprotected.'); } }
    ]);
}
function cacheEvent() {
  showModal('A buried cache',
    'Finn trips over a rusted lockbox half-buried in the ash. It is heavy, and prying it open will take ' +
    'a colonist away from work — but something glints inside.',
    [
      { label: 'Pry it open', desc: 'gain 8 stone + 4 gold, one colonist rests after', run: function () {
          addRes('stone', 8); addRes('gold', 4);
          var c = G.colonists.find(function (x) { return x.state !== 'gone' && x.state !== 'collapsed'; });
          if (c) c.needs.rest = clamp(c.needs.rest - 20, 0, 100);
          logMsg('The cache held stone and gold. Whoever opened it is exhausted.', 'ev');
        } },
      { label: 'Leave it buried', desc: 'nothing gained, nothing spent', run: function () { logMsg('The lockbox stays in the ash.'); } }
    ]);
}
function wandererEvent() {
  showModal('A wanderer at the gate',
    'A traveller in a patched cloak asks for shelter. She is a skilled cook, but the settlement is short ' +
    'on food — one more mouth to feed, or one more pair of hands?',
    [
      { label: 'Take her in', desc: 'costs 4 food now, gain a 7th colonist', run: function () {
          if (G.resources.food + G.resources.meals >= 4) {
            if (G.resources.food >= 4) addRes('food', -4); else { addRes('meals', -4); }
            var names = ['Wren', 'Tomas', 'Ilsa', 'Perrin'];
            var nm = names[G.colonists.length % names.length];
            var c = tileCenter(8, 6);
            G.colonists.push({ name: nm, job: 'Cook', color: '#a86a9a', skill: 'meals',
              x: c.x, y: c.y, tx: 8, ty: 6, path: null, pathI: 0, task: null, state: 'idle',
              needs: { hunger: 70, rest: 80, morale: 70 }, carry: null, carryN: 0, workT: 0,
              bob: 0, atBuilding: null, starveT: 0, despairT: 0, collapseT: 0, doing: 'New arrival' });
            logMsg(nm + ' joins Emberfall Hollow as a cook!', 'ev');
            if (typeof renderRoster === 'function') renderRoster();
          } else logMsg('Not enough food to take her in.', 'bad');
        } },
      { label: 'Turn her away', desc: 'she moves on', run: function () { logMsg('The wanderer nods and walks back into the ash.'); } }
    ]);
}
