// audio.js — semua bunyi disintesis dengan WebAudio, tanpa file suara eksternal.
// Tanggung jawab: efek sekali jalan (pukul, block, lompat, KO, spesial) dan
// musik latar pentatonik sederhana yang bisa dimatikan.
(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var musicGain = null;
  var muted = false;
  var musicTimer = null;
  var musicStep = 0;

  // Skala pentatonik pelog-ish untuk nuansa pasar malam (Hz).
  var MELODY = [392, 440, 494, 587, 659, 587, 494, 440];
  var BASS = [196, 165, 220, 196, 165, 147, 196, 220];

  function ensureCtx() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!ctx || muted) return;
    var t = when || ctx.currentTime;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (!ctx || muted) return;
    var t = ctx.currentTime;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass || 1200;
    var g = ctx.createGain();
    g.gain.value = vol || 0.4;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
  }

  function unlock() {
    var c = ensureCtx();
    if (c && c.state === 'suspended') c.resume();
  }

  var AudioSys = {
    unlock: unlock,
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      if (master) master.gain.value = muted ? 0 : 0.5;
      if (muted) AudioSys.stopMusic();
      return muted;
    },
    punch: function () { unlock(); noise(0.09, 0.5, 900); tone(120, 0.12, 'sine', 0.5, 0, 55); },
    kick: function () { unlock(); noise(0.12, 0.55, 600); tone(95, 0.16, 'sine', 0.55, 0, 45); },
    block: function () { unlock(); tone(880, 0.06, 'square', 0.18); tone(1320, 0.05, 'square', 0.1); },
    jump: function () { unlock(); tone(280, 0.16, 'sine', 0.22, 0, 620); },
    counter: function () { unlock(); tone(1046, 0.08, 'square', 0.25); tone(1568, 0.12, 'square', 0.2); },
    special: function () { unlock(); noise(0.35, 0.35, 2400); tone(220, 0.35, 'sawtooth', 0.2, 0, 880); },
    ko: function () {
      unlock();
      noise(0.5, 0.7, 400);
      tone(70, 0.55, 'sine', 0.7, 0, 32);
      tone(466, 0.3, 'triangle', 0.3);
    },
    roundStart: function () { unlock(); tone(523, 0.12, 'square', 0.2); tone(784, 0.22, 'square', 0.25); },
    startMusic: function () {
      if (!ctx || muted || musicTimer) return;
      musicStep = 0;
      musicTimer = setInterval(function () {
        if (muted || !ctx) return;
        var i = musicStep % 8;
        var t = ctx.currentTime;
        tone(MELODY[i], 0.34, 'triangle', 0.5, t);
        if (i % 2 === 0) tone(BASS[i], 0.5, 'sine', 0.5, t);
        musicStep++;
      }, 340);
    },
    stopMusic: function () {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    }
  };

  window.AudioSys = AudioSys;
})();
