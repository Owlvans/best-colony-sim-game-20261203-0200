// resources.js — resource counts and the production chains.
// Chains: wood -> (sawmill) planks -> (workshop) tools; food -> (kitchen) meals;
// stone -> (kiln) gold. Every step is done by a named colonist at a building.
var RES_DEFS = [
  { key: 'wood', name: 'Wood', color: '#8a5a2e' },
  { key: 'stone', name: 'Stone', color: '#9a9a92' },
  { key: 'food', name: 'Food', color: '#c9a13b' },
  { key: 'planks', name: 'Planks', color: '#b07a3a' },
  { key: 'meals', name: 'Meals', color: '#d96a4a' },
  { key: 'tools', name: 'Tools', color: '#7fa8b8' },
  { key: 'gold', name: 'Gold', color: '#e8c33d' }
];
// How fast a colonist works: tools speed everyone up, tired/hungry slows them down.
function workRate(c) {
  var r = 1;
  if (G.resources.tools > 0) r *= 1.35;
  if (c.needs.hunger < 30) r *= 0.6;
  if (c.needs.rest < 25) r *= 0.6;
  if (c.needs.morale < 25) r *= 0.7;
  return r;
}
// A production job running inside a building: {recipe, progress, need}
var RECIPES = {
  planks: { in: { wood: 2 }, out: { planks: 1 }, time: 6, label: 'Sawing planks' },
  meals: { in: { food: 2 }, out: { meals: 1 }, time: 5, label: 'Cooking a meal' },
  tools: { in: { planks: 1 }, out: { tools: 1 }, time: 8, label: 'Forging a tool' },
  gold: { in: { stone: 2 }, out: { gold: 1 }, time: 9, label: 'Smelting gold' }
};
function buildingHasRecipe(b, recipeKey) {
  if (b.def.id === 'sawmill' && recipeKey === 'planks') return true;
  if (b.def.id === 'kitchen' && recipeKey === 'meals') return true;
  if (b.def.id === 'workshop' && recipeKey === 'tools') return true;
  if (b.def.id === 'kiln' && recipeKey === 'gold') return true;
  return false;
}
// Try to start the building's recipe; returns true when a job started.
function startRecipe(b, recipeKey) {
  var rec = RECIPES[recipeKey];
  if (!rec || b.job) return false;
  if (!hasCost(rec.in)) return false;
  payCost(rec.in);
  b.job = { recipe: recipeKey, progress: 0, time: rec.time, label: rec.label };
  return true;
}
function tickRecipes(dt) {
  for (var i = 0; i < G.buildings.length; i++) {
    var b = G.buildings[i];
    if (!b.job) continue;
    var worker = G.colonists.find(function (c) { return c.atBuilding === b && c.task && c.task.type === 'produce'; });
    var rate = worker ? workRate(worker) : 0.5;
    b.job.progress += dt * rate;
    if (b.job.progress >= b.job.time) {
      var rec = RECIPES[b.job.recipe];
      for (var k in rec.out) addRes(k, rec.out[k]);
      if (b.job.recipe === 'meals') G.mealsCooked++;
      logMsg('Finished: ' + rec.label.toLowerCase() + ' (' + fmtCost(rec.out) + ').');
      if (typeof playBlip === 'function') playBlip('done');
      b.job = null;
    }
  }
}
function totalFood() { return G.resources.food + G.resources.meals; }
function starvationRisk() { return totalFood() < 4; }
