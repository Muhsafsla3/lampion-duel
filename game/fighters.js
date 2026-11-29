// fighters.js — definisi dua petarung dan mesin serangan mereka.
// Sari Kilat: ramping, gesit, pukulan cepat jarak pendek.
// Bimo Gede: besar, lambat, tendangan jauh + proyektil lampion.
// File ini tidak tahu soal layar atau input; ia hanya menggerakkan satu petarung.
(function () {
  'use strict';

  var FLOOR_Y = 470;      // garis tanah (kaki petarung)
  var GRAVITY = 0.9;
  var WALK_SPEED = { kilat: 4.6, gede: 3.0 };
  var JUMP_VEL = -15.5;

  // Tabel serangan: jangkauan, damage, frame startup / aktif / recovery.
  // Pukulan cepat pulih cepat; tendangan dan spesial lebih lambat dan bisa dihukum.
  var MOVES = {
    punch: { range: 62, damage: 6, startup: 4, active: 4, recovery: 9, meter: 8 },
    kick: { range: 96, damage: 10, startup: 9, active: 5, recovery: 17, meter: 12 },
    special: { range: 0, damage: 16, startup: 14, active: 2, recovery: 26, meter: -100 }
  };

  var DEFS = {
    kilat: {
      name: 'SARI KILAT', short: 'KILAT',
      color: '#19d3e6', dark: '#0a7d8c', skin: '#f2c48d', accent: '#ffe45c',
      width: 46, height: 118, slim: true,
      desc: 'Gesit — pukulan kilat jarak pendek'
    },
    gede: {
      name: 'BIMO GEDE', short: 'GEDE',
      color: '#ff7a2e', dark: '#a83c00', skin: '#e8a06a', accent: '#ff3d5e',
      width: 74, height: 138, slim: false,
      desc: 'Besar — tendangan jauh dan lampion api'
    }
  };

  function Fighter(kind, x, facing) {
    var def = DEFS[kind];
    this.kind = kind;
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 menghadap kanan, -1 menghadap kiri
    this.hp = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle'; // idle | walk | jump | attack | block | hit | ko
    this.move = null;    // nama serangan yang sedang jalan
    this.moveFrame = 0;  // frame sejak serangan dimulai
    this.hitDone = false;
    this.hitTimer = 0;   // frame sisa animasi kena pukul
    this.walkPhase = 0;
    this.onGround = true;
  }

  Fighter.prototype.reset = function (x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.move = null;
    this.moveFrame = 0;
    this.hitDone = false;
    this.hitTimer = 0;
    this.onGround = true;
  };

  Fighter.prototype.isAttacking = function () {
    return this.state === 'attack' && this.move !== null;
  };

  // Apakah serangan sedang di jendela aktif (bisa mengenai)?
  Fighter.prototype.isMoveActive = function () {
    if (!this.isAttacking()) return false;
    var m = MOVES[this.move];
    return this.moveFrame >= m.startup && this.moveFrame < m.startup + m.active;
  };

  // Apakah petarung sedang di startup/aktif serangan (rentan counter)?
  Fighter.prototype.isVulnerableToCounter = function () {
    if (!this.isAttacking()) return false;
    var m = MOVES[this.move];
    return this.moveFrame < m.startup + m.active;
  };

  Fighter.prototype.startMove = function (name) {
    if (this.state === 'ko' || this.state === 'hit' || this.state === 'attack') return false;
    if (!this.onGround) return false;
    if (name === 'special' && this.meter < 100) return false;
    this.move = name;
    this.moveFrame = 0;
    this.hitDone = false;
    this.state = 'attack';
    if (name === 'special') this.meter = 0;
    return true;
  };

  Fighter.prototype.takeHit = function (dmg, opts) {
    opts = opts || {};
    var blocked = this.state === 'block' && this.onGround;
    var finalDmg = blocked ? (opts.chip || 1) : dmg;
    if (opts.counter) finalDmg = Math.round(finalDmg * 1.5);
    this.hp = Math.max(0, this.hp - finalDmg);
    if (this.hp <= 0) {
      this.state = 'ko';
      this.move = null;
      return { ko: true, blocked: blocked, counter: !!opts.counter, damage: finalDmg };
    }
    if (!blocked) {
      this.state = 'hit';
      this.hitTimer = opts.counter ? 16 : 11;
      this.move = null;
      this.moveFrame = 0;
    }
    return { ko: false, blocked: blocked, counter: !!opts.counter, damage: finalDmg };
  };

  Fighter.prototype.gainMeter = function (n) {
    this.meter = Math.max(0, Math.min(100, this.meter + n));
  };

  // Satu langkah simulasi. `inp` = hasil Input.readP1/P2, `foe` = lawan.
  Fighter.prototype.step = function (inp, foe) {
    if (this.state === 'ko') return;
    if (this.state === 'hit') {
      this.hitTimer--;
      if (this.hitTimer <= 0) this.state = 'idle';
      return;
    }
    if (this.state === 'attack') {
      this.moveFrame++;
      var m = MOVES[this.move];
      if (this.moveFrame >= m.startup + m.active + m.recovery) {
        this.state = 'idle';
        this.move = null;
        this.moveFrame = 0;
      }
      return;
    }

    // Arah hadap selalu ke lawan.
    this.facing = foe.x >= this.x ? 1 : -1;

    if (!this.onGround) {
      this.state = 'jump';
    } else if (inp.block) {
      this.state = 'block';
    } else if (inp.left || inp.right) {
      this.state = 'walk';
    } else {
      this.state = 'idle';
    }

    // Serangan (hanya dari tanah).
    if (this.onGround && !inp.block) {
      if (inp.special && this.meter >= 100) { this.startMove('special'); return; }
      if (inp.kick) { this.startMove('kick'); return; }
      if (inp.punch) { this.startMove('punch'); return; }
    }

    // Gerak horizontal.
    var speed = WALK_SPEED[this.kind];
    this.vx = 0;
    if (this.state === 'walk' || this.state === 'jump') {
      if (inp.left) this.vx = -speed;
      if (inp.right) this.vx = speed;
    }
    if (this.state === 'block') this.vx = 0;

    // Lompat.
    if (inp.jump && this.onGround && this.state !== 'block') {
      this.vy = JUMP_VEL;
      this.onGround = false;
      this.state = 'jump';
      if (window.AudioSys) window.AudioSys.jump();
    }

    this.x += this.vx;
    this.y += this.vy;
    if (!this.onGround) {
      this.vy += GRAVITY;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.onGround = true;
        this.state = 'idle';
      }
    }

    // Batas panggung.
    var half = this.def.width / 2;
    if (this.x < 40 + half) this.x = 40 + half;
    if (this.x > 920 - half) this.x = 920 - half;

    if (this.state === 'walk') this.walkPhase += 0.35;
  };

  // Jarak tepi-ke-tepi antara dua petarung (untuk jangkauan serangan).
  Fighter.prototype.edgeGap = function (foe) {
    var myEdge = this.x + this.facing * (this.def.width / 2);
    var foeEdge = foe.x - this.facing * (foe.def.width / 2);
    return (foeEdge - myEdge) * this.facing;
  };

  window.Fighter = Fighter;
  window.FIGHTER_MOVES = MOVES;
  window.FIGHTER_DEFS = DEFS;
  window.FLOOR_Y = FLOOR_Y;
})();
