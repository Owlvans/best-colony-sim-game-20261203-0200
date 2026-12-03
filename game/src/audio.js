// audio.js — small WebAudio bleeps generated in code. No audio files, no network.
var audioCtx = null;
function ensureAudio() {
  if (audioCtx) return audioCtx;
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  } catch (e) { audioCtx = null; }
  return audioCtx;
}
function tone(freq, dur, type, gain) {
  if (G.muted) return;
  var ctx = ensureAudio();
  if (!ctx || ctx.state === 'suspended') { if (ctx) ctx.resume(); return; }
  try {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.06, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch (e) { /* audio is a garnish, never a crash */ }
}
function playBlip(kind) {
  if (kind === 'chop') { tone(180, 0.08, 'triangle', 0.05); setTimeout(function () { tone(140, 0.07, 'triangle', 0.04); }, 70); }
  else if (kind === 'build') { tone(320, 0.1, 'square', 0.03); setTimeout(function () { tone(420, 0.12, 'square', 0.03); }, 90); }
  else if (kind === 'done') { tone(520, 0.12, 'sine', 0.06); setTimeout(function () { tone(660, 0.16, 'sine', 0.06); }, 110); }
  else if (kind === 'alarm') { tone(220, 0.2, 'sawtooth', 0.05); setTimeout(function () { tone(180, 0.25, 'sawtooth', 0.05); }, 180); }
  else if (kind === 'event') { tone(440, 0.15, 'sine', 0.05); setTimeout(function () { tone(554, 0.15, 'sine', 0.05); }, 140); }
  else if (kind === 'click') { tone(700, 0.05, 'sine', 0.04); }
}
function toggleMute() {
  G.muted = !G.muted;
  document.getElementById('btn-mute').textContent = G.muted ? '✕' : '♪';
}
