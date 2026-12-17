/* ============================================================
   AUDIO.JS — Sistema de Áudio (Web Audio API, SFX, Música)
   Parte 2/5 do game.js dividido
   ============================================================ */

/* ---------- SISTEMA DE ÁUDIO (IIFE) ---------- */
const Audio = (() => {
let ctx = null, masterGain = null, musicGain = null, sfxGain = null;
let muted = false, musicPlaying = false, musicTimer = null, musicStep = 0;

function init() {
if (ctx) return;
try {
ctx = new (window.AudioContext || window.webkitAudioContext)();
const comp = ctx.createDynamicsCompressor();
comp.threshold.value = -10; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
comp.connect(ctx.destination);
masterGain = ctx.createGain(); masterGain.gain.value = 2.4; masterGain.connect(comp);
musicGain = ctx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(masterGain);
sfxGain = ctx.createGain(); sfxGain.gain.value = 1.45; sfxGain.connect(masterGain);
} catch(e) { console.warn('Audio não suportado', e); }
}

function resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(()=>{}); }

function tone({freq=440, dur=0.15, type='sine', vol=0.3, slideTo=null, delay=0, dest=null}) {
if (!ctx || muted) return;
const t0 = ctx.currentTime + delay;
const osc = ctx.createOscillator(), g = ctx.createGain();
osc.type = type; osc.frequency.setValueAtTime(freq, t0);
if (slideTo != null) osc.frequency.exponentialRampToValueAtTime(Math.max(1,slideTo), t0 + dur);
g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
osc.connect(g); g.connect(dest || sfxGain);
osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise({dur=0.12, vol=0.25, type='lowpass', freq=1200, delay=0}) {
if (!ctx || muted) return;
const t0 = ctx.currentTime + delay;
const bufferSize = Math.floor(ctx.sampleRate * dur);
const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
const data = buffer.getChannelData(0);
for (let i=0;i<bufferSize;i++) data[i] = Math.random()*2-1;
const src = ctx.createBufferSource(); src.buffer = buffer;
const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq;
const g = ctx.createGain();
g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
src.connect(filter); filter.connect(g); g.connect(sfxGain);
src.start(t0); src.stop(t0 + dur + 0.02);
}

const SFX = {
splash() { tone({freq: 880, dur: 0.5, type:'sine', vol:0.52}); tone({freq: 1320, dur: 0.7, type:'sine', vol:0.4, delay:0.08}); noise({dur:0.6, vol:0.24, type:'highpass', freq:2000}); },
shoot() { tone({freq: 680, dur: 0.08, type:'square', vol:0.24, slideTo: 220}); noise({dur:0.05, vol:0.14, type:'highpass', freq:3000}); },
shootMagic() { tone({freq: 520, dur: 0.14, type:'triangle', vol:0.28, slideTo: 180}); tone({freq: 1040, dur: 0.1, type:'sine', vol:0.16}); },
hit() { tone({freq: 180, dur: 0.06, type:'square', vol:0.24, slideTo: 90}); noise({dur:0.04, vol:0.18, type:'lowpass', freq:900}); },
enemyDeath() { tone({freq: 300, dur: 0.18, type:'sawtooth', vol:0.26, slideTo: 60}); noise({dur:0.18, vol:0.2, type:'lowpass', freq:600}); },
playerHurt() { tone({freq: 200, dur: 0.2, type:'sawtooth', vol:0.34, slideTo: 70}); noise({dur:0.15, vol:0.2, type:'lowpass', freq:500}); },
levelUp() { [523, 659, 784, 1046].forEach((f,i)=> tone({freq:f, dur:0.25, type:'triangle', vol:0.38, delay:i*0.08})); },
purchase() { tone({freq: 880, dur: 0.08, type:'square', vol:0.28}); tone({freq: 1320, dur: 0.12, type:'square', vol:0.26, delay:0.06}); },
equip() { tone({freq: 440, dur: 0.1, type:'triangle', vol:0.28}); tone({freq: 660, dur: 0.12, type:'triangle', vol:0.24, delay:0.05}); },
forge() { tone({freq: 320, dur: 0.12, type:'square', vol:0.32, slideTo: 640}); tone({freq: 980, dur: 0.18, type:'triangle', vol:0.28, delay:0.07}); tone({freq: 1320, dur: 0.22, type:'sine', vol:0.24, delay:0.14}); },
phaseComplete() { [392, 523, 659, 784, 1046].forEach((f,i)=> tone({freq:f, dur:0.3, type:'triangle', vol:0.35, delay:i*0.1})); },
gameOver() { [440, 392, 330, 262].forEach((f,i)=> tone({freq:f, dur:0.5, type:'sawtooth', vol:0.32, delay:i*0.18})); },
cast() { tone({freq: 300, dur: 0.2, type:'sine', vol:0.3, slideTo: 800}); tone({freq: 600, dur: 0.25, type:'sine', vol:0.22, delay:0.05}); },
click() { tone({freq: 900, dur: 0.05, type:'square', vol:0.22}); },
trap() { tone({freq: 140, dur: 0.25, type:'sawtooth', vol:0.28, slideTo: 60}); noise({dur:0.2, vol:0.2, type:'lowpass', freq:400}); },
bossSpawn() { tone({freq: 110, dur: 1.0, type:'sawtooth', vol:0.36}); tone({freq: 55, dur: 1.2, type:'sine', vol:0.42, delay:0.1}); noise({dur:0.8, vol:0.26, type:'lowpass', freq:300}); },
dash() { tone({freq: 320, dur: 0.12, type:'sine', vol:0.28, slideTo: 720}); noise({dur:0.12, vol:0.16, type:'highpass', freq:1500}); },
message() { tone({freq: 784, dur: 0.09, type:'sine', vol:0.24}); tone({freq: 1046, dur: 0.14, type:'sine', vol:0.22, delay:0.07}); }
};

const SCALE = [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.00];
const PADS = [110.0, 164.81, 196.00];

// Tema tranquilo, acolhedor e heroico para a página inicial (C Major Pentatônica / Fantasia)
const LOBBY_MELODY = [261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 329.63, 293.66, 261.63, 329.63, 392.00, 523.25, 587.33, 523.25, 440.00, 392.00];
const LOBBY_CHORDS = [130.81, 196.00, 110.00, 174.61];

let musicMode = 'battle';

function playMusicNote() {
if (!ctx || muted) return;
if (musicMode === 'lobby') {
if (musicStep % 4 === 0) {
const ch = LOBBY_CHORDS[Math.floor(musicStep / 4) % LOBBY_CHORDS.length];
tone({freq: ch, dur: 2.6, type:'sine', vol:0.15, dest: musicGain});
tone({freq: ch * 1.5, dur: 2.6, type:'sine', vol:0.09, dest: musicGain});
tone({freq: ch * 2, dur: 2.2, type:'triangle', vol:0.06, dest: musicGain});
}
const mel = LOBBY_MELODY[musicStep % LOBBY_MELODY.length];
tone({freq: mel, dur: 0.75, type:'triangle', vol:0.13, dest: musicGain});
if (musicStep % 2 === 1) tone({freq: mel * 2, dur: 0.45, type:'sine', vol:0.06, dest: musicGain, delay: 0.12});
musicStep++;
return;
}
if (musicStep % 8 === 0) {
const padFreq = PADS[Math.floor(musicStep/8) % PADS.length];
tone({freq: padFreq, dur: 4.0, type:'sine', vol:0.11, dest: musicGain});
tone({freq: padFreq*1.5, dur: 4.0, type:'sine', vol:0.07, dest: musicGain});
}
const idx = [0,2,4,6,4,2,0,4][musicStep % 8];
const octave = musicStep % 16 < 8 ? 1 : 2;
tone({freq: SCALE[idx] * octave, dur: 0.6, type:'triangle', vol:0.09, dest: musicGain});
if (musicStep % 4 === 2) tone({freq: SCALE[Math.floor(Math.random()*SCALE.length)] * 2, dur: 0.4, type:'sine', vol:0.055, dest: musicGain});
musicStep++;
}

function startMusic(mode = 'battle') {
if (!ctx) return;
if (musicPlaying && musicMode === mode) return;
musicMode = mode;
musicPlaying = true;
musicStep = 0;
musicGain.gain.cancelScheduledValues(ctx.currentTime);
musicGain.gain.setValueAtTime(musicGain.gain.value, ctx.currentTime);
musicGain.gain.linearRampToValueAtTime(muted ? 0 : (mode === 'lobby' ? 1.15 : 0.95), ctx.currentTime + 1.0);
if (musicTimer) clearInterval(musicTimer);
musicTimer = setInterval(playMusicNote, mode === 'lobby' ? 540 : 480);
playMusicNote();
}

function stopMusic() {
if (!musicPlaying) return;
musicPlaying = false;
if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
if (ctx && musicGain) { musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5); }
}

function setMuted(v) {
muted = v;
if (musicGain && ctx) { musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.linearRampToValueAtTime(muted ? 0 : (musicPlaying ? (musicMode === 'lobby' ? 1.15 : 0.95) : 0), ctx.currentTime + 0.2); }
if (sfxGain && ctx) { sfxGain.gain.cancelScheduledValues(ctx.currentTime); sfxGain.gain.linearRampToValueAtTime(muted ? 0 : 1.45, ctx.currentTime + 0.15); }
}

function setVolume(v) {
if (!ctx || !masterGain) return;
masterGain.gain.value = 2.4 * Math.max(0, Math.min(1, v));
}

return { init, resume, sfx: SFX, startMusic, stopMusic, setMuted, setVolume, get muted(){ return muted; }, get ready(){ return !!ctx; } };
})();

/* ---------- INICIALIZAÇÃO DO ÁUDIO (EVENT LISTENERS) ---------- */
function initAudioOnce() {
if (!Audio.ready) Audio.init();
Audio.resume();
const mp = document.getElementById('modePicker');
if (mp && mp.classList.contains('show') && typeof state !== 'undefined' && !state.gameStarted) Audio.startMusic('lobby');
}
window.addEventListener('pointerdown', initAudioOnce, { passive: true });
window.addEventListener('keydown', initAudioOnce, { passive: true });
