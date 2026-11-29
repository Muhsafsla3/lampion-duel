// draw.js — semua gambar petarung, HUD, dan pengumuman di canvas.
// Petarung digambar dari bentuk geometris dengan pose sederhana:
// jalan, lompat, menyerang, kena pukul, block, dan kalah.
(function () {
  'use strict';

  function limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Menggambar satu petarung di posisi kakinya (f.x, f.y), menghadap f.facing.
  function drawFighter(ctx, f, t) {
    var d = f.def;
    var dir = f.facing;
    var x = f.x;
    var feet = f.y;
    var h = d.height;
    var crouch = f.state === 'block' ? 14 : 0;
    var bob = f.state === 'idle' ? Math.sin(t * 0.08) * 2 : 0;
    var top = feet - h + crouch - bob;
    var hipY = feet - h * 0.42 + crouch;
    var shoulderY = top + h * 0.22;
    var headR = d.slim ? 13 : 16;
    var headY = top + headR + 2;
    var bodyW = d.slim ? 20 : 34;

    ctx.save();
    if (f.state === 'ko') {
      // Terbaring di tanah.
      ctx.translate(x, feet - 10);
      ctx.rotate(dir * 0.12);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, h * 0.42, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(h * 0.45, -6, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = d.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(h * 0.45 - 8, -14);
      ctx.lineTo(h * 0.45 + 8, -14);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Bayangan.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, feet + 4, bodyW + 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Kaki.
    var legSwing = 0;
    if (f.state === 'walk') legSwing = Math.sin(f.walkPhase) * 10;
    if (f.state === 'jump') legSwing = 8;
    var footY = feet;
    var ankleY = feet - h * 0.2 + crouch * 0.5;
    if (f.state === 'jump') { footY = feet + 14; ankleY = feet - h * 0.1; }
    limb(ctx, x - 6, hipY, x - 12 + legSwing, footY, 9, d.dark);
    limb(ctx, x + 6, hipY, x + 12 - legSwing, footY, 9, d.dark);
    ctx.fillStyle = '#2a1608';
    ctx.fillRect(x - 18 + legSwing, footY - 4, 14, 6);
    ctx.fillRect(x + 4 - legSwing, footY - 4, 14, 6);

    // Badan.
    ctx.fillStyle = d.color;
    ctx.beginPath();
    if (d.slim) {
      ctx.moveTo(x - bodyW / 2, hipY);
      ctx.lineTo(x - bodyW / 2 + 3, shoulderY);
      ctx.lineTo(x + bodyW / 2 - 3, shoulderY);
      ctx.lineTo(x + bodyW / 2, hipY);
    } else {
      ctx.ellipse(x, (hipY + shoulderY) / 2, bodyW / 2 + 6, (hipY - shoulderY) / 2 + 8, 0, 0, Math.PI * 2);
    }
    ctx.closePath();
    ctx.fill();
    // Ikat pinggang lampion.
    ctx.fillStyle = d.accent;
    ctx.fillRect(x - bodyW / 2 - 2, hipY - 8, bodyW + 4, 7);

    // Kepala + ikat kepala.
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(x, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(x - headR, headY - headR + 2, headR * 2, 6);
    // Ujung ikat kepala berkibar.
    var flutter = Math.sin(t * 0.15 + x) * 4;
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - dir * headR, headY - headR + 5);
    ctx.lineTo(x - dir * (headR + 16), headY - headR + 8 + flutter);
    ctx.stroke();
    // Mata.
    ctx.fillStyle = '#1a0e00';
    var eyeX = x + dir * 5;
    if (f.state === 'hit') {
      ctx.strokeStyle = '#1a0e00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(eyeX - 3, headY - 2);
      ctx.lineTo(eyeX + 3, headY + 2);
      ctx.moveTo(eyeX + 3, headY - 2);
      ctx.lineTo(eyeX - 3, headY + 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(eyeX, headY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lengan — pose tergantung state.
    var armX = x + dir * (bodyW / 2);
    var guardX = x + dir * (bodyW / 2 + 8);
    var guardY = shoulderY + 14;
    if (f.state === 'block') {
      // Kedua lengan menyilang di depan dada.
      limb(ctx, x, shoulderY + 4, guardX + 6, guardY - 6, 8, d.skin);
      limb(ctx, x, shoulderY + 10, guardX + 4, guardY + 12, 8, d.skin);
    } else if (f.isAttacking()) {
      var m = window.FIGHTER_MOVES[f.move];
      var ext = 0;
      if (f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active) ext = 1;
      else if (f.moveFrame < m.startup) ext = (f.moveFrame / m.startup) * 0.7;
      else ext = Math.max(0, 1 - (f.moveFrame - m.startup - m.active) / m.recovery);
      if (f.move === 'punch') {
        var reach = 34 * ext;
        limb(ctx, x, shoulderY + 4, armX + dir * reach, shoulderY + 4, 9, d.skin);
        ctx.fillStyle = d.skin;
        ctx.beginPath();
        ctx.arc(armX + dir * reach, shoulderY + 4, 7, 0, Math.PI * 2);
        ctx.fill();
        limb(ctx, x, shoulderY + 12, guardX - dir * 4, guardY + 10, 8, d.skin);
      } else if (f.move === 'kick') {
        var kreach = 62 * ext;
        limb(ctx, x + dir * 6, hipY, x + dir * (14 + kreach), hipY + 6, 11, d.dark);
        ctx.fillStyle = '#2a1608';
        ctx.fillRect(x + dir * (10 + kreach), hipY + 2, 16, 8);
        limb(ctx, x, shoulderY + 4, guardX, guardY, 8, d.skin);
        limb(ctx, x, shoulderY + 12, guardX - dir * 4, guardY + 10, 8, d.skin);
      } else {
        // Spesial: kedua tangan mendorong lampion api ke depan.
        var sreach = 26 * ext;
        limb(ctx, x, shoulderY + 4, armX + dir * sreach, shoulderY + 2, 9, d.skin);
        limb(ctx, x, shoulderY + 12, armX + dir * sreach, shoulderY + 12, 9, d.skin);
        ctx.fillStyle = '#ffcf3d';
        ctx.beginPath();
        ctx.arc(armX + dir * (sreach + 8), shoulderY + 7, 10 + 4 * ext, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.state === 'hit') {
      // Tersentak ke belakang.
      limb(ctx, x, shoulderY + 4, x - dir * 16, shoulderY - 6, 8, d.skin);
      limb(ctx, x, shoulderY + 12, x - dir * 14, shoulderY + 16, 8, d.skin);
    } else {
      // Kuda-kuda siap.
      var sway = f.state === 'walk' ? Math.sin(f.walkPhase) * 3 : Math.sin(t * 0.08) * 2;
      limb(ctx, x, shoulderY + 4, guardX, guardY + sway, 8, d.skin);
      limb(ctx, x, shoulderY + 12, guardX - dir * 4, guardY + 10 - sway, 8, d.skin);
    }

    // Efek block: perisai tembus pandang.
    if (f.state === 'block') {
      ctx.strokeStyle = 'rgba(140,220,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + dir * (bodyW / 2 + 16), (shoulderY + hipY) / 2, 34, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function bar(ctx, x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3a0d0d';
    ctx.fillRect(x, y, w, h);
    var fw = Math.max(0, w * frac);
    var grad = ctx.createLinearGradient(x, y, x + w, y);
    if (flip) { grad.addColorStop(0, '#ff5a3c'); grad.addColorStop(1, '#ffd76a'); }
    else { grad.addColorStop(0, '#ffd76a'); grad.addColorStop(1, '#ff5a3c'); }
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  }

  function drawHUD(ctx, g) {
    ctx.save();
    ctx.textBaseline = 'middle';
    // Nama + health bar.
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'left';
    ctx.fillText(g.p1.name, 28, 26);
    ctx.textAlign = 'right';
    ctx.fillText(g.p2.name, 932, 26);
    bar(ctx, 28, 38, 360, 20, g.p1.hp / 100, null, false);
    bar(ctx, 572, 38, 360, 20, g.p2.hp / 100, null, true);
    // Meter spesial.
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.textAlign = 'left';
    ctx.fillText('METER H: ' + Math.floor(g.p1.meter) + '%', 28, 72);
    ctx.textAlign = 'right';
    ctx.fillText('METER /: ' + Math.floor(g.p2.meter) + '%', 932, 72);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(28, 78, 180, 8);
    ctx.fillRect(752, 78, 180, 8);
    ctx.fillStyle = g.p1.meter >= 100 ? '#ffcf3d' : '#19d3e6';
    ctx.fillRect(28, 78, 180 * (g.p1.meter / 100), 8);
    ctx.fillStyle = g.p2.meter >= 100 ? '#ffcf3d' : '#ff7a2e';
    ctx.fillRect(752 + 180 * (1 - g.p2.meter / 100), 78, 180 * (g.p2.meter / 100), 8);
    // Timer ronde.
    ctx.fillStyle = '#1d0b33';
    ctx.beginPath();
    ctx.arc(480, 46, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff9d2e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 26px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(g.timer))), 480, 47);
    // Bulatan ronde menang.
    function dots(cx, won, color) {
      for (var i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(cx + i * 22, 96, 8, 0, Math.PI * 2);
        ctx.fillStyle = i < won ? color : 'rgba(0,0,0,0.55)';
        ctx.fill();
        ctx.strokeStyle = '#ffe9b0';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    dots(36, g.p1.roundsWon, '#19d3e6');
    dots(880, g.p2.roundsWon, '#ff7a2e');
    ctx.restore();
  }

  function bigText(ctx, text, y, color, size) {
    ctx.save();
    ctx.font = 'bold ' + (size || 64) + 'px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(20,5,30,0.9)';
    ctx.strokeText(text, 480, y);
    ctx.fillStyle = color || '#ffd76a';
    ctx.fillText(text, 480, y);
    ctx.restore();
  }

  window.Draw = {
    drawFighter: drawFighter,
    drawHUD: drawHUD,
    bigText: bigText
  };
})();
