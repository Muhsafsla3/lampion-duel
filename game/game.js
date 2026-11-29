// game.js — orkestrasi permainan: state layar, ronde, proyektil, partikel,
// hit-stop, getar layar, pengumuman, dan tombol mouse. Satu-satunya file yang
// menyentuh canvas utama dan menghubungkan semua modul lain.
(function () {
  'use strict';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 960, H = 540;

  var p1 = new Fighter('kilat', 300, 1);
  var p2 = new Fighter('gede', 660, -1);

  // state: 'title' | 'intro' | 'fight' | 'roundEnd' | 'matchEnd' | 'paused'
  var state = 'title';
  var prevState = 'title';
  var round = 1;
  var timer = 60;
  var timerAcc = 0;
  var banner = '';
  var bannerSub = '';
  var bannerTimer = 0;
  var introTimer = 0;
  var endTimer = 0;
  var roundWinner = null;
  var matchWinner = null;
  var projectiles = [];
  var particles = [];
  var hitStop = 0;
  var shake = 0;
  var t = 0;
  var practice = false;
  var floaters = []; // teks melayang: COUNTER!, BLOCK, dsb.

  function centerText(lines, y0, lineH, color, size) {
    ctx.save();
    ctx.font = 'bold ' + (size || 22) + 'px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < lines.length; i++) {
      ctx.fillStyle = color || '#ffe9b0';
      ctx.fillText(lines[i], 480, y0 + i * lineH);
    }
    ctx.restore();
  }

  function spawnSparks(x, y, color, n) {
    for (var i = 0; i < (n || 12); i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 2 + Math.random() * 5;
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
        life: 14 + Math.random() * 10, max: 24,
        color: color || '#ffd76a', size: 2 + Math.random() * 3
      });
    }
  }

  function addFloater(x, y, text, color) {
    floaters.push({ x: x, y: y, text: text, color: color || '#ffd76a', life: 40 });
  }

  function fireProjectile(owner) {
    var dir = owner.facing;
    projectiles.push({
      x: owner.x + dir * (owner.def.width / 2 + 14),
      y: owner.y - owner.def.height * 0.62,
      vx: dir * 5.2,
      owner: owner,
      r: 16
    });
    if (window.AudioSys) window.AudioSys.special();
  }

  // Cek satu serangan terhadap lawan. Dipanggil saat jendela aktif.
  function resolveAttack(att, def) {
    if (att.hitDone) return;
    var m = window.FIGHTER_MOVES[att.move];
    var gap = att.edgeGap(def);
    var inRange = gap <= m.range && gap >= -20;
    var verticalOk = Math.abs(att.y - def.y) < 120;
    if (!inRange || !verticalOk) return;
    att.hitDone = true;
    var isCounter = def.isVulnerableToCounter();
    var res = def.takeHit(m.damage, { counter: isCounter });
    att.gainMeter(m.meter);
    def.gainMeter(4);
    var hitX = def.x - att.facing * (def.def.width / 2);
    var hitY = def.y - def.def.height * 0.6;
    spawnSparks(hitX, hitY, isCounter ? '#ff3d5e' : '#ffd76a', isCounter ? 22 : 12);
    hitStop = isCounter ? 7 : 5;
    if (isCounter) {
      addFloater(def.x, def.y - def.def.height - 16, 'COUNTER!', '#ff3d5e');
      if (window.AudioSys) window.AudioSys.counter();
    } else if (res.blocked) {
      addFloater(def.x, def.y - def.def.height - 16, 'BLOCK', '#8cdcff');
      if (window.AudioSys) window.AudioSys.block();
    } else {
      if (window.AudioSys) att.move === 'kick' ? window.AudioSys.kick() : window.AudioSys.punch();
    }
    if (res.ko) endRound(att);
  }

  function endRound(winner) {
    roundWinner = winner;
    state = 'roundEnd';
    endTimer = 150;
    winner.roundsWon++;
    banner = winner === null ? 'DRAW!' : 'K.O.!';
    bannerSub = winner === null
      ? 'Ronde seri — main lagi'
      : winner.name + ' MENANG RONDE ' + round;
    bannerTimer = 150;
    if (window.AudioSys) window.AudioSys.ko();
    spawnSparks(winner ? winner.x : 480, 300, '#ff5a3c', 30);
    shake = 10;
  }

  function endRoundTimeout() {
    var winner = null;
    if (p1.hp > p2.hp) winner = p1;
    else if (p2.hp > p1.hp) winner = p2;
    roundWinner = winner;
    state = 'roundEnd';
    endTimer = 150;
    if (winner) winner.roundsWon++;
    banner = 'WAKTU HABIS!';
    bannerSub = winner ? winner.name + ' MENANG RONDE ' + round + ' (HP lebih banyak)' : 'Ronde seri — main lagi';
    bannerTimer = 150;
    if (window.AudioSys) window.AudioSys.ko();
  }

  function startRound() {
    p1.reset(300, 1);
    p2.reset(660, -1);
    projectiles = [];
    particles = [];
    floaters = [];
    hitStop = 0;
    shake = 0;
    timer = 60;
    timerAcc = 0;
    state = 'intro';
    introTimer = 90;
    banner = 'RONDE ' + round;
    bannerSub = 'Siap...';
    bannerTimer = 90;
    if (window.AudioSys) window.AudioSys.roundStart();
  }

  function startMatch(practiceMode) {
    practice = !!practiceMode;
    p1.roundsWon = 0;
    p2.roundsWon = 0;
    round = 1;
    matchWinner = null;
    startRound();
    if (window.AudioSys) {
      window.AudioSys.unlock();
      window.AudioSys.startMusic();
    }
  }

  function nextAfterRound() {
    if (roundWinner && roundWinner.roundsWon >= 2) {
      matchWinner = roundWinner;
      state = 'matchEnd';
      banner = matchWinner.name + ' JUARA!';
      bannerSub = 'Menang ' + matchWinner.roundsWon + ' ronde — klik Main Lagi untuk tanding ulang';
      bannerTimer = 9999;
      if (window.AudioSys) window.AudioSys.stopMusic();
      return;
    }
    round++;
    startRound();
  }

  function togglePause() {
    if (state === 'paused') {
      state = prevState;
      banner = '';
    } else if (state === 'fight' || state === 'intro' || state === 'roundEnd') {
      prevState = state;
      state = 'paused';
      banner = 'JEDA';
      bannerSub = 'P / Esc lanjut — R ulang ronde';
    }
  }

  function toggleMute() {
    if (!window.AudioSys) return;
    var m = window.AudioSys.setMuted(!window.AudioSys.isMuted());
    document.getElementById('btn-mute').textContent = m ? 'Suara: Mati' : 'Suara: Nyala';
    if (!m && (state === 'fight' || state === 'intro')) window.AudioSys.startMusic();
  }

  // ---- update ----

  function stepFight() {
    // Timer ronde.
    timerAcc++;
    if (timerAcc >= 60) {
      timerAcc = 0;
      timer--;
      if (timer <= 0) {
        endRoundTimeout();
        return;
      }
    }

    var i1 = window.Input.readP1();
    var i2 = practice ? { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false } : window.Input.readP2();

    p1.step(i1, p2);
    p2.step(i2, p1);

    // Spesial yang baru dimulai menembakkan proyektil lampion.
    [p1, p2].forEach(function (f) {
      if (f.isAttacking() && f.move === 'special' && f.moveFrame === window.FIGHTER_MOVES.special.startup && !f._fired) {
        f._fired = true;
        fireProjectile(f);
      }
      if (!f.isAttacking()) f._fired = false;
    });

    // Serangan jarak dekat.
    [p1, p2].forEach(function (att) {
      var def = att === p1 ? p2 : p1;
      if (att.isAttacking() && att.move !== 'special' && att.isMoveActive()) resolveAttack(att, def);
    });

    // Proyektil lampion: lambat, bisa di-block.
    for (var i = projectiles.length - 1; i >= 0; i--) {
      var pr = projectiles[i];
      pr.x += pr.vx;
      if (Math.random() < 0.5) particles.push({
        x: pr.x, y: pr.y + (Math.random() - 0.5) * 20,
        vx: -pr.vx * 0.1, vy: -0.5, life: 10, max: 10,
        color: '#ff9d2e', size: 2
      });
      var target = pr.owner === p1 ? p2 : p1;
      var dx = Math.abs(pr.x - target.x);
      var dy = Math.abs(pr.y - (target.y - target.def.height * 0.55));
      if (dx < target.def.width / 2 + pr.r && dy < target.def.height * 0.55) {
        var res = target.takeHit(16, { chip: 2 });
        target.gainMeter(4);
        spawnSparks(pr.x, pr.y, '#ff7a2e', 20);
        shake = 8;
        hitStop = 6;
        if (res.blocked) {
          addFloater(target.x, target.y - target.def.height - 16, 'BLOCK', '#8cdcff');
          if (window.AudioSys) window.AudioSys.block();
        } else if (window.AudioSys) window.AudioSys.kick();
        if (res.ko) { projectiles.splice(i, 1); endRound(pr.owner); return; }
        projectiles.splice(i, 1);
        continue;
      }
      if (pr.x < 10 || pr.x > 950) projectiles.splice(i, 1);
    }

    // Jaga petarung tidak saling tumpuk.
    var minGap = (p1.def.width + p2.def.width) / 2 - 4;
    var gap = p2.x - p1.x;
    if (Math.abs(gap) < minGap && p1.y === p2.y) {
      var push = (minGap - Math.abs(gap)) / 2;
      var sgn = gap >= 0 ? 1 : -1;
      p1.x -= push * sgn;
      p2.x += push * sgn;
    }
  }

  function update() {
    t++;
    if (hitStop > 0) { hitStop--; return; }
    if (shake > 0) shake--;

    // Partikel & teks melayang selalu jalan.
    for (var i = particles.length - 1; i >= 0; i--) {
      var pt = particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.15;
      pt.life--;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (var j = floaters.length - 1; j >= 0; j--) {
      floaters[j].y -= 1;
      floaters[j].life--;
      if (floaters[j].life <= 0) floaters.splice(j, 1);
    }

    if (bannerTimer > 0 && bannerTimer < 9000) bannerTimer--;

    if (state === 'intro') {
      introTimer--;
      if (introTimer <= 0) {
        state = 'fight';
        banner = 'FIGHT!';
        bannerSub = '';
        bannerTimer = 45;
      }
    } else if (state === 'fight') {
      stepFight();
    } else if (state === 'roundEnd') {
      endTimer--;
      if (endTimer <= 0) nextAfterRound();
    }

    // Tombol global.
    if (window.Input.wasPressed('Enter') && (state === 'title' || state === 'matchEnd')) startMatch(false);
    if (window.Input.wasPressed('KeyP') || window.Input.wasPressed('Escape')) togglePause();
    if (window.Input.wasPressed('KeyM')) toggleMute();
    if (window.Input.wasPressed('KeyR') && state !== 'title') startRound();
  }

  // ---- gambar ----

  function drawTitle() {
    ctx.fillStyle = 'rgba(10,4,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    Draw.bigText(ctx, 'LAMPION DUEL', 108, '#ffd76a', 72);
    centerText(['DUEL LAMPION PASAR MALAM — 2 PEMAIN, 1 KEYBOARD'], 160, 26, '#ff9d2e', 20);
    // Dua petarung berpose di bawah judul.
    var pose1 = new Fighter('kilat', 330, 1);
    pose1.state = 'idle';
    pose1.y = 380;
    var pose2 = new Fighter('gede', 630, -1);
    pose2.state = 'idle';
    pose2.y = 380;
    Draw.drawFighter(ctx, pose1, t);
    Draw.drawFighter(ctx, pose2, t);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.fillStyle = '#19d3e6';
    ctx.fillText('SARI KILAT', 330, 406);
    ctx.fillStyle = '#ff7a2e';
    ctx.fillText('BIMO GEDE', 630, 406);
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('Gesit — pukulan kilat jarak pendek', 330, 426);
    ctx.fillText('Besar — tendangan jauh dan lampion api', 630, 426);
    ctx.restore();
    // Kontrol.
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px Verdana, sans-serif';
    var lines = window.Input.controlLines();
    var y = 452;
    lines.forEach(function (pair) {
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(pair[0], 60, y);
      ctx.fillStyle = '#ffe9b0';
      ctx.font = '13px Verdana, sans-serif';
      ctx.fillText(pair[1], 330, y);
      ctx.font = 'bold 13px Verdana, sans-serif';
      y += 16;
    });
    ctx.restore();
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10,4,24,0.7)';
    ctx.fillRect(0, 0, W, H);
    Draw.bigText(ctx, 'JEDA', 150, '#ffd76a', 64);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px Verdana, sans-serif';
    var lines = window.Input.controlLines();
    var y = 210;
    lines.forEach(function (pair) {
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(pair[0], 60, y);
      ctx.fillStyle = '#ffe9b0';
      ctx.font = '15px Verdana, sans-serif';
      ctx.fillText(pair[1], 330, y);
      ctx.font = 'bold 15px Verdana, sans-serif';
      y += 22;
    });
    ctx.restore();
    centerText(['P / Esc untuk lanjut — R untuk ulang ronde'], 470, 22, '#ffffff', 16);
  }

  function draw() {
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
    window.Stage.drawBackground(ctx, t);
    if (state !== 'title') {
      // Proyektil lampion.
      projectiles.forEach(function (pr) {
        var glow = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.r * 2.2);
        glow.addColorStop(0, 'rgba(255,180,60,0.7)');
        glow.addColorStop(1, 'rgba(255,180,60,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff5a3c';
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, pr.r, pr.r * 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd76a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, pr.r * 0.55, pr.r * 1.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      Draw.drawFighter(ctx, p1, t);
      Draw.drawFighter(ctx, p2, t);
      // Partikel percikan.
      particles.forEach(function (pt) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.max);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      // Teks melayang.
      floaters.forEach(function (fl) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, fl.life / 40);
        ctx.font = 'bold 22px Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(20,5,30,0.9)';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      });
      Draw.drawHUD(ctx, { p1: p1, p2: p2, timer: timer });
      if (bannerTimer > 0 && banner) {
        Draw.bigText(ctx, banner, 230, banner === 'K.O.!' || banner.indexOf('JUARA') !== -1 ? '#ff5a3c' : '#ffd76a', 64);
        if (bannerSub) centerText([bannerSub], 285, 24, '#ffffff', 20);
      }
      if (state === 'matchEnd') {
        centerText(['Klik MAIN LAGI di bawah atau tekan Enter'], 340, 24, '#ffe9b0', 18);
      }
      if (state === 'paused') drawPaused();
    } else {
      drawTitle();
    }
    ctx.restore();
  }

  // ---- tombol mouse ----
  document.getElementById('btn-start').addEventListener('click', function () {
    if (state === 'title' || state === 'matchEnd') startMatch(false);
  });
  document.getElementById('btn-practice').addEventListener('click', function () {
    if (state === 'title' || state === 'matchEnd') startMatch(true);
  });
  document.getElementById('btn-pause').addEventListener('click', togglePause);
  document.getElementById('btn-restart').addEventListener('click', function () {
    if (state !== 'title') startRound();
  });
  document.getElementById('btn-mute').addEventListener('click', toggleMute);

  // ---- hook screenshot: ?shot=title|fight|ko|special ----
  // Memaksa state permainan yang asli supaya bisa difoto headless.
  function applyShot() {
    var q = new URLSearchParams(window.location.search).get('shot');
    if (!q) return;
    if (q === 'title') { state = 'title'; return; }
    startMatch(false);
    if (q === 'fight') {
      state = 'fight';
      banner = '';
      bannerTimer = 0;
      p1.x = 400; p2.x = 500;
      p2.state = 'attack'; p2.move = 'kick'; p2.moveFrame = 11;
      p1.state = 'block';
    } else if (q === 'ko') {
      state = 'fight';
      p2.hp = 0; p2.state = 'ko';
      banner = 'K.O.!';
      bannerSub = 'SARI KILAT MENANG RONDE 1';
      bannerTimer = 9999;
      p1.x = 380; p2.x = 560;
    } else if (q === 'special') {
      state = 'fight';
      banner = '';
      bannerTimer = 0;
      p1.x = 260; p2.x = 800;
      p1.meter = 100;
      p1.state = 'attack';
      p1.move = 'special';
      p1.moveFrame = 14;
      fireProjectile(p1);
      projectiles[0].x = 470;
      spawnSparks(470, p1.y - 80, '#ff9d2e', 14);
    }
  }

  function loop() {
    update();
    draw();
    window.Input.endFrame();
    window.__lampionReady = true;
    requestAnimationFrame(loop);
  }

  applyShot();
  requestAnimationFrame(loop);
})();
