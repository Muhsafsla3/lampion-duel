// input.js — pemetaan keyboard dua pemain di satu keyboard + tombol mouse.
// Pemain 1: sisi kiri (A/D gerak, W lompat, S tunduk/block, F pukul, G tendang, H spesial).
// Pemain 2: sisi kanan (panah gerak/lompat/block, koma pukul, titik tendang, garis miring spesial).
// File ini hanya membaca tombol; logika game ada di game.js.
(function () {
  'use strict';

  var held = Object.create(null);    // kode tombol yang sedang ditekan
  var pressed = Object.create(null); // kode tombol yang baru ditekan frame ini

  var P1 = {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    punch: 'KeyF', kick: 'KeyG', special: 'KeyH'
  };
  var P2 = {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    punch: 'Comma', kick: 'Period', special: 'Slash'
  };

  var GAME_KEYS = [
    'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period', 'Slash',
    'Enter', 'KeyP', 'Escape', 'KeyM', 'KeyR'
  ];

  function isGameKey(code) { return GAME_KEYS.indexOf(code) !== -1; }

  window.addEventListener('keydown', function (e) {
    if (isGameKey(e.code)) e.preventDefault();
    if (!e.repeat) pressed[e.code] = true;
    held[e.code] = true;
  });
  window.addEventListener('keyup', function (e) {
    held[e.code] = false;
  });
  window.addEventListener('blur', function () {
    held = Object.create(null);
    pressed = Object.create(null);
  });

  // Membaca keadaan tombol untuk satu pemain dari tabel pemetaan.
  function readPlayer(map) {
    return {
      left: !!held[map.left],
      right: !!held[map.right],
      jump: !!held[map.jump],
      block: !!held[map.block],
      punch: !!pressed[map.punch],
      kick: !!pressed[map.kick],
      special: !!pressed[map.special]
    };
  }

  window.Input = {
    P1: P1,
    P2: P2,
    isHeld: function (code) { return !!held[code]; },
    wasPressed: function (code) { return !!pressed[code]; },
    readP1: function () { return readPlayer(P1); },
    readP2: function () { return readPlayer(P2); },
    // Dipanggil game.js di akhir tiap frame supaya "baru ditekan" tidak menempel.
    endFrame: function () { pressed = Object.create(null); },
    // Daftar kontrol untuk layar judul / jeda (nama tombol yang ramah dibaca).
    controlLines: function () {
      return [
        ['PEMAIN 1 — SARI KILAT (kiri)', 'A / D gerak   W lompat   S tunduk + block'],
        ['', 'F pukul cepat   G tendang   H jurus spesial (meter penuh)'],
        ['PEMAIN 2 — BIMO GEDE (kanan)', 'Panah kiri / kanan gerak   Panah atas lompat   Panah bawah block'],
        ['', ', pukul   . tendang   / jurus spesial (meter penuh)'],
        ['UMUM', 'Enter mulai   P / Esc jeda   R ulang ronde   M suara nyala/mati'],
        ['TIKUS / MOUSE', 'Klik tombol di bawah layar untuk mulai, jeda, dan ulang ronde']
      ];
    }
  };
})();
