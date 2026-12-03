// render.js — canvas drawing: textured tiles, shaded buildings, walking colonists.
// Everything is drawn in code (no image files): gradients, speckles and shadows
// give the map depth instead of flat single-tone vector.
var ctx = null;
function getCtx() {
  if (!ctx) ctx = document.getElementById('game').getContext('2d');
  return ctx;
}
function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16);
  var r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  var g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  var b = clamp(Math.round((n & 255) * f), 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function drawTileBase(t, c) {
  c = c || getCtx();
  var x = t.tx * TILE, y = t.ty * TILE;
  var base;
  if (t.terrain === TERRAIN.meadow) base = t.shade > 1 ? PALETTE.grass2 : PALETTE.grass;
  else if (t.terrain === TERRAIN.ash) base = PALETTE.ash;
  else if (t.terrain === TERRAIN.dirt) base = PALETTE.dirt;
  else if (t.terrain === TERRAIN.pond) base = PALETTE.water;
  else base = '#4a3423';
  // Vertical gradient + speckle texture so no tile is a flat tone.
  var g = c.createLinearGradient(x, y, x, y + TILE);
  g.addColorStop(0, shade(base, 1.12));
  g.addColorStop(1, shade(base, 0.88));
  c.fillStyle = g;
  c.fillRect(x, y, TILE, TILE);
  c.fillStyle = 'rgba(0,0,0,0.10)';
  t.specks.forEach(function (s) {
    c.beginPath(); c.arc(x + s.x, y + s.y, s.r, 0, 6.29); c.fill();
  });
  if (t.terrain === TERRAIN.meadow) {
    c.strokeStyle = 'rgba(30,50,20,0.5)'; c.lineWidth = 1;
    for (var i = 0; i < 3; i++) {
      var gx = x + 6 + i * 14, gy = y + 10 + (i % 2) * 20;
      c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + 2, gy - 7); c.moveTo(gx + 5, gy); c.lineTo(gx + 7, gy - 6); c.stroke();
    }
  }
  if (t.terrain === TERRAIN.pond) {
    c.strokeStyle = 'rgba(220,240,245,0.45)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x + 8, y + 16); c.quadraticCurveTo(x + 24, y + 12, x + 40, y + 16); c.stroke();
    c.beginPath(); c.moveTo(x + 10, y + 32); c.quadraticCurveTo(x + 26, y + 28, x + 38, y + 32); c.stroke();
  }
  if (t.terrain === TERRAIN.vent) {
    var vg = c.createRadialGradient(x + 24, y + 24, 2, x + 24, y + 24, 22);
    vg.addColorStop(0, 'rgba(255,150,50,0.85)');
    vg.addColorStop(0.5, 'rgba(200,90,40,0.4)');
    vg.addColorStop(1, 'rgba(200,90,40,0)');
    c.fillStyle = vg; c.fillRect(x, y, TILE, TILE);
    c.fillStyle = '#2a1a10';
    c.beginPath(); c.ellipse(x + 24, y + 28, 12, 7, 0, 0, 6.29); c.fill();
  }
  c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 1;
  c.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
}
function drawNode(t) {
  var c = getCtx(), x = t.tx * TILE, y = t.ty * TILE, n = t.node;
  var cx = x + TILE / 2, cy = y + TILE / 2;
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.beginPath(); c.ellipse(cx, y + TILE - 8, 14, 5, 0, 0, 6.29); c.fill();
  if (n.kind === 'tree') {
    c.fillStyle = '#6a4a26'; c.fillRect(cx - 3, y + 26, 6, 14);
    var s = 0.7 + 0.3 * (n.amount / n.max);
    c.fillStyle = shade('#4a6a34', 1.05);
    c.beginPath(); c.arc(cx, y + 20 * s, 13 * s, 0, 6.29); c.fill();
    c.fillStyle = shade('#5d7f3f', 1.1);
    c.beginPath(); c.arc(cx - 5, y + 24 * s, 8 * s, 0, 6.29); c.fill();
    c.beginPath(); c.arc(cx + 6, y + 23 * s, 7 * s, 0, 6.29); c.fill();
  } else if (n.kind === 'rock') {
    c.fillStyle = shade('#8a8a80', 0.85);
    c.beginPath(); c.moveTo(cx - 13, y + 36); c.lineTo(cx - 8, y + 18); c.lineTo(cx + 4, y + 14); c.lineTo(cx + 13, y + 30); c.lineTo(cx + 10, y + 38); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.25)';
    c.beginPath(); c.moveTo(cx - 8, y + 18); c.lineTo(cx + 4, y + 14); c.lineTo(cx + 8, y + 24); c.lineTo(cx - 2, y + 26); c.closePath(); c.fill();
  } else if (n.kind === 'berry') {
    c.fillStyle = '#3f5a2e';
    c.beginPath(); c.arc(cx - 7, y + 28, 9, 0, 6.29); c.arc(cx + 7, y + 28, 9, 0, 6.29); c.arc(cx, y + 22, 10, 0, 6.29); c.fill();
    c.fillStyle = '#c94a6a';
    var berries = Math.max(1, Math.round(3 * n.amount / n.max));
    for (var i = 0; i < berries; i++) {
      c.beginPath(); c.arc(cx - 8 + i * 8, y + 26 + (i % 2) * 5, 2.6, 0, 6.29); c.fill();
    }
  }
  if (n.amount < n.max) {
    c.fillStyle = 'rgba(20,12,6,0.8)'; c.fillRect(x + 6, y + 4, 36, 5);
    c.fillStyle = PALETTE.amber; c.fillRect(x + 6, y + 4, 36 * (n.amount / n.max), 5);
  }
}
function drawBuilding(b) {
  var c = getCtx();
  var x = b.tx * TILE, y = b.ty * TILE, w = b.def.w * TILE, h = b.def.h * TILE;
  var cx = x + w / 2;
  // Ground shadow.
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(cx, y + h - 4, w * 0.48, 7, 0, 0, 6.29); c.fill();
  if (!b.done) {
    // Construction site: scaffold + progress.
    c.strokeStyle = '#a8763e'; c.lineWidth = 2;
    c.strokeRect(x + 5, y + 5, w - 10, h - 10);
    c.beginPath(); c.moveTo(x + 5, y + 5); c.lineTo(x + w - 5, y + h - 5); c.moveTo(x + w - 5, y + 5); c.lineTo(x + 5, y + h - 5); c.stroke();
    c.fillStyle = 'rgba(20,12,6,0.85)'; c.fillRect(x + 4, y - 8, w - 8, 7);
    c.fillStyle = PALETTE.amber; c.fillRect(x + 4, y - 8, (w - 8) * (b.progress / b.buildTime), 7);
    return;
  }
  var col = b.def.color;
  if (b.def.id === 'cabin') {
    c.fillStyle = shade(col, 0.9); c.fillRect(x + 6, y + 18, w - 12, h - 22);
    c.fillStyle = shade(col, 1.15); c.fillRect(x + 6, y + 18, w - 12, 5);
    c.fillStyle = '#7a3a26';
    c.beginPath(); c.moveTo(x + 2, y + 20); c.lineTo(cx, y + 4); c.lineTo(x + w - 2, y + 20); c.closePath(); c.fill();
    c.fillStyle = '#5a2c1c'; c.fillRect(cx - 6, y + 30, 12, 14);
    c.fillStyle = '#f5c86b'; c.fillRect(x + 11, y + 24, 7, 7); c.fillRect(x + w - 18, y + 24, 7, 7);
    c.fillStyle = '#6a6a62'; c.fillRect(x + w - 12, y + 2, 5, 10);
  } else if (b.def.id === 'farm') {
    c.fillStyle = shade('#5d4426', 1.0);
    c.fillRect(x + 3, y + 3, w - 6, h - 6);
    c.strokeStyle = '#4a3520'; c.lineWidth = 1;
    for (var r = 0; r < 4; r++) { c.beginPath(); c.moveTo(x + 6, y + 12 + r * 20); c.lineTo(x + w - 6, y + 12 + r * 20); c.stroke(); }
    var g = b.ripe ? 1 : Math.max(0.25, b.growth);
    c.strokeStyle = g > 0.7 ? '#e8c33d' : PALETTE.moss;
    c.lineWidth = 2.5;
    for (var fx = 0; fx < 4; fx++) for (var fy = 0; fy < 3; fy++) {
      var px = x + 14 + fx * 20, py = y + 16 + fy * 20;
      c.beginPath(); c.moveTo(px, py); c.lineTo(px - 2, py - 10 * g); c.moveTo(px, py); c.lineTo(px + 2, py - 10 * g); c.stroke();
    }
    if (b.ripe) {
      c.fillStyle = PALETTE.amber2; c.font = 'bold 11px Georgia'; c.textAlign = 'center';
      c.fillText('RIPE — HARVEST!', cx, y + h - 8);
    }
  } else if (b.def.id === 'sawmill' || b.def.id === 'workshop' || b.def.id === 'kitchen' || b.def.id === 'kiln' || b.def.id === 'market' || b.def.id === 'storage' || b.def.id === 'well') {
    drawWorkBuilding(b, x, y, w, h, cx, col);
  }
  // Production progress bar over working buildings.
  if (b.job) {
    c.fillStyle = 'rgba(20,12,6,0.85)'; c.fillRect(x + 4, y - 8, w - 8, 7);
    c.fillStyle = PALETTE.moss; c.fillRect(x + 4, y - 8, (w - 8) * (b.job.progress / b.job.time), 7);
  }
}
function drawWorkBuilding(b, x, y, w, h, cx, col) {
  var c = getCtx();
  c.fillStyle = shade(col, 0.85); c.fillRect(x + 5, y + 14, w - 10, h - 18);
  c.fillStyle = shade(col, 1.2); c.fillRect(x + 5, y + 14, w - 10, 4);
  c.fillStyle = '#3a2a1a';
  c.beginPath(); c.moveTo(x + 2, y + 16); c.lineTo(cx, y + 2); c.lineTo(x + w - 2, y + 16); c.closePath(); c.fill();
  c.fillStyle = '#241a10'; c.fillRect(cx - 7, y + 28, 14, 16);
  if (b.def.id === 'sawmill') {
    c.strokeStyle = '#d8c8a0'; c.lineWidth = 2;
    c.beginPath(); c.arc(cx, y + 26, 8, 0, 6.29); c.stroke();
    c.fillStyle = '#d8c8a0'; c.fillRect(x + 8, y + 38, 12, 3); c.fillRect(x + w - 20, y + 38, 12, 3);
  } else if (b.def.id === 'kitchen') {
    c.fillStyle = '#f5c86b'; c.fillRect(x + 9, y + 20, 8, 8); c.fillRect(x + w - 17, y + 20, 8, 8);
    c.strokeStyle = 'rgba(240,220,180,0.8)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(cx - 4, y + 10); c.quadraticCurveTo(cx - 7, y + 2, cx - 3, y - 2); c.stroke();
  } else if (b.def.id === 'workshop') {
    c.fillStyle = '#d8dce2'; c.fillRect(x + 9, y + 22, 10, 4); c.fillRect(x + w - 19, y + 22, 10, 4);
    c.fillStyle = '#e8a33d'; c.beginPath(); c.arc(cx, y + 34, 4, 0, 6.29); c.fill();
  } else if (b.def.id === 'kiln') {
    var kg = c.createRadialGradient(cx, y + 30, 1, cx, y + 30, 12);
    kg.addColorStop(0, 'rgba(255,170,60,0.95)'); kg.addColorStop(1, 'rgba(255,120,30,0)');
    c.fillStyle = kg; c.beginPath(); c.arc(cx, y + 30, 12, 0, 6.29); c.fill();
    c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(cx, y + 32, 6, 0, 6.29); c.fill();
  } else if (b.def.id === 'well') {
    c.strokeStyle = '#8a8a80'; c.lineWidth = 4;
    c.beginPath(); c.arc(cx, y + 30, 11, 0, 6.29); c.stroke();
    c.fillStyle = '#3a6a7a'; c.beginPath(); c.arc(cx, y + 30, 8, 0, 6.29); c.fill();
    c.fillStyle = '#7a5a34'; c.fillRect(x + 8, y + 8, 4, 16); c.fillRect(x + w - 12, y + 8, 4, 16);
    c.fillStyle = '#a8763e'; c.beginPath(); c.moveTo(x + 4, y + 10); c.lineTo(cx, y - 2); c.lineTo(x + w - 4, y + 10); c.closePath(); c.fill();
  } else if (b.def.id === 'storage') {
    c.fillStyle = '#6a4a26';
    c.fillRect(x + 8, y + 26, 10, 8); c.fillRect(x + w - 18, y + 26, 10, 8); c.fillRect(cx - 6, y + 34, 12, 8);
    c.fillStyle = '#d8c8a0'; c.fillRect(x + 8, y + 26, 10, 2); c.fillRect(x + w - 18, y + 26, 10, 2);
  } else if (b.def.id === 'market') {
    c.fillStyle = '#c94a6a';
    c.beginPath(); c.moveTo(x + 4, y + 18); c.lineTo(cx, y + 6); c.lineTo(x + w - 4, y + 18); c.closePath(); c.fill();
    c.fillStyle = '#e8c33d'; c.beginPath(); c.arc(cx, y + 32, 5, 0, 6.29); c.fill();
    c.fillStyle = '#e8c33d'; c.font = 'bold 10px Georgia'; c.textAlign = 'center'; c.fillText('★', cx, y + 16);
  }
  c.fillStyle = 'rgba(242,231,208,0.9)'; c.font = 'bold 9px Georgia'; c.textAlign = 'center';
  c.fillText(b.def.name.toUpperCase(), cx, y + h - 4);
}
function drawColonist(c) {
  var cnv = getCtx();
  var bobY = Math.sin(c.bob) * (c.path && c.pathI < c.path.length ? 1.6 : 0.7);
  var x = c.x, y = c.y + bobY;
  cnv.fillStyle = 'rgba(0,0,0,0.3)';
  cnv.beginPath(); cnv.ellipse(c.x, c.y + 12, 9, 3.5, 0, 0, 6.29); cnv.fill();
  if (c.state === 'collapsed') {
    cnv.fillStyle = c.color;
    cnv.beginPath(); cnv.ellipse(x, y + 8, 12, 5, 0, 0, 6.29); cnv.fill();
    cnv.fillStyle = '#f2e7d0'; cnv.beginPath(); cnv.arc(x + 12, y + 6, 5, 0, 6.29); cnv.fill();
    cnv.fillStyle = PALETTE.red; cnv.font = 'bold 10px Georgia'; cnv.textAlign = 'center';
    cnv.fillText('COLLAPSED', x, y - 8);
    return;
  }
  // Body: tunic with shading, head, hair.
  var g = cnv.createLinearGradient(x - 7, y - 8, x + 7, y + 12);
  g.addColorStop(0, shade(c.color, 1.15)); g.addColorStop(1, shade(c.color, 0.8));
  cnv.fillStyle = g;
  cnv.beginPath(); cnv.moveTo(x - 7, y + 12); cnv.lineTo(x - 6, y - 4); cnv.quadraticCurveTo(x, y - 9, x + 6, y - 4); cnv.lineTo(x + 7, y + 12); cnv.closePath(); cnv.fill();
  cnv.fillStyle = '#e8c9a0';
  cnv.beginPath(); cnv.arc(x, y - 11, 5.5, 0, 6.29); cnv.fill();
  cnv.fillStyle = '#3a2a1a';
  cnv.beginPath(); cnv.arc(x, y - 13, 5.5, Math.PI, 0); cnv.fill();
  // Carried goods above the head.
  if (c.carry) {
    cnv.fillStyle = c.carry === 'wood' ? '#8a5a2e' : c.carry === 'stone' ? '#9a9a92' : '#c9a13b';
    cnv.fillRect(x - 7, y - 26, 14, 6);
    cnv.fillStyle = 'rgba(0,0,0,0.35)'; cnv.fillRect(x - 7, y - 26, 14, 2);
  }
  // Name label — always legible, bigger when selected or working.
  var sel = G.selected === c;
  cnv.font = (sel ? 'bold 12px' : '11px') + ' Georgia';
  cnv.textAlign = 'center';
  var label = c.name;
  var w = cnv.measureText(label).width + 8;
  cnv.fillStyle = sel ? 'rgba(232,163,61,0.95)' : 'rgba(20,14,8,0.75)';
  cnv.fillRect(x - w / 2, y - (c.carry ? 40 : 32), w, 13);
  cnv.fillStyle = sel ? '#241d16' : '#f2e7d0';
  cnv.fillText(label, x, y - (c.carry ? 40 : 32) + 10);
  // Work progress ring when labouring.
  if (c.task && (c.task.type === 'work' || c.task.type === 'build' || c.task.type === 'harvest')) {
    var frac = c.task.type === 'work' ? c.workT / 3.2 : c.task.type === 'build' ? (c.task.building.progress / c.task.building.buildTime) : c.workT / 3;
    cnv.strokeStyle = 'rgba(20,12,6,0.85)'; cnv.lineWidth = 3;
    cnv.beginPath(); cnv.arc(x, y + 2, 13, 0, 6.29); cnv.stroke();
    cnv.strokeStyle = PALETTE.amber; cnv.lineWidth = 3;
    cnv.beginPath(); cnv.arc(x, y + 2, 13, -Math.PI / 2, -Math.PI / 2 + clamp(frac, 0, 1) * 6.283); cnv.stroke();
  }
  // Selection ring.
  if (sel) {
    cnv.strokeStyle = PALETTE.amber; cnv.lineWidth = 2;
    cnv.beginPath(); cnv.ellipse(c.x, c.y + 12, 13, 6, 0, 0, 6.29); cnv.stroke();
  }
  // Hunger warning over the head.
  if (c.needs.hunger < 25 && c.state !== 'collapsed') {
    cnv.fillStyle = PALETTE.red; cnv.font = 'bold 12px Georgia';
    cnv.fillText('!', x + 12, y - 20);
  }
}
function drawGhost() {
  if (!G.placing || !G.ghost) return;
  var c = getCtx(), def = buildingDef(G.placing);
  var x = G.ghost.tx * TILE, y = G.ghost.ty * TILE;
  c.fillStyle = G.ghost.ok ? 'rgba(138,168,100,0.45)' : 'rgba(217,106,74,0.45)';
  c.fillRect(x, y, def.w * TILE, def.h * TILE);
  c.strokeStyle = G.ghost.ok ? PALETTE.moss : PALETTE.red; c.lineWidth = 2;
  c.strokeRect(x + 1, y + 1, def.w * TILE - 2, def.h * TILE - 2);
  c.fillStyle = '#f2e7d0'; c.font = 'bold 12px Georgia'; c.textAlign = 'center';
  c.fillText(def.name + ' — ' + fmtCost(def.cost), x + def.w * TILE / 2, y - 6 < 10 ? y + def.h * TILE + 14 : y - 6);
}
function drawTint() {
  var c = getCtx();
  var h = G.hour;
  if (h >= 17 && h < 20) { // ember dusk
    c.fillStyle = 'rgba(200,110,40,0.10)'; c.fillRect(0, 0, COLS * TILE, ROWS * TILE);
  } else if (h >= 20 || h < 6) { // night
    c.fillStyle = 'rgba(20,16,60,0.22)'; c.fillRect(0, 0, COLS * TILE, ROWS * TILE);
    // Warm light pools around finished cabins and kilns.
    G.buildings.forEach(function (b) {
      if (!b.done) return;
      if (b.def.id === 'cabin' || b.def.id === 'kiln') {
        var g = c.createRadialGradient((b.tx + 0.5) * TILE, (b.ty + 0.5) * TILE, 4, (b.tx + 0.5) * TILE, (b.ty + 0.5) * TILE, 60);
        g.addColorStop(0, 'rgba(245,200,107,0.20)'); g.addColorStop(1, 'rgba(245,200,107,0)');
        c.fillStyle = g; c.fillRect(b.tx * TILE - 60, b.ty * TILE - 60, TILE + 120, TILE + 120);
      }
    });
  }
}
function render() {
  var c = getCtx();
  c.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  // The terrain never changes, so it is painted once into an offscreen layer.
  if (G.terrainCanvas) c.drawImage(G.terrainCanvas, 0, 0);
  else for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) drawTileBase(G.tiles[y][x]);
  for (var yy = 0; yy < ROWS; yy++) for (var xx = 0; xx < COLS; xx++) {
    var t = G.tiles[yy][xx];
    if (t.node) drawNode(t);
  }
  // Buildings sorted by row so nearer ones overlap correctly.
  var bs = G.buildings.slice().sort(function (a, b) { return (a.ty + a.def.h) - (b.ty + b.def.h); });
  bs.forEach(drawBuilding);
  // Colonists sorted by y.
  var cs = G.colonists.filter(function (cc) { return cc.state !== 'gone'; }).slice().sort(function (a, b) { return a.y - b.y; });
  cs.forEach(drawColonist);
  drawGhost();
  drawTint();
}
