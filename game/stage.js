// stage.js — menggambar panggung festival malam: langit, bulan, deretan lampion,
// kios pasar malam, dan lantai tanah. Semua digambar dengan canvas, tanpa gambar luar.
(function () {
  'use strict';

  var lanterns = [];
  for (var i = 0; i < 9; i++) {
    lanterns.push({
      x: 60 + i * 105 + (i % 2 ? 18 : -8),
      y: 58 + (i % 3) * 26,
      r: 16 + (i % 3) * 4,
      hue: i % 3 === 0 ? '#ff5a3c' : (i % 3 === 1 ? '#ffb62e' : '#ff3d7e'),
      sway: i * 0.7,
      speed: 0.008 + (i % 4) * 0.002
    });
  }

  function drawLantern(ctx, l, t) {
    var sway = Math.sin(t * l.speed * 60 + l.sway) * 6;
    var x = l.x + sway;
    var y = l.y;
    // Tali gantung.
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, y - l.r - 4);
    ctx.stroke();
    // Cahaya.
    var glow = ctx.createRadialGradient(x, y, 4, x, y, l.r * 2.6);
    glow.addColorStop(0, 'rgba(255,190,80,0.5)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, l.r * 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Badan lampion.
    ctx.fillStyle = l.hue;
    ctx.beginPath();
    ctx.ellipse(x, y, l.r, l.r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,20,0,0.55)';
    ctx.lineWidth = 2;
    for (var k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.ellipse(x, y, l.r * (0.45 + 0.3 * Math.abs(k)), l.r * 1.15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Tutup atas-bawah + jumbai.
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(x - l.r * 0.35, y - l.r * 1.15 - 4, l.r * 0.7, 5);
    ctx.fillRect(x - l.r * 0.35, y + l.r * 1.15 - 1, l.r * 0.7, 5);
    ctx.strokeStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(x, y + l.r * 1.15 + 4);
    ctx.lineTo(x, y + l.r * 1.15 + 16);
    ctx.stroke();
  }

  function drawBackground(ctx, t) {
    var W = 960, H = 540;
    // Langit malam.
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#160a2e');
    sky.addColorStop(0.55, '#2c1248');
    sky.addColorStop(1, '#4a1a3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Bintang.
    ctx.fillStyle = 'rgba(255,255,220,0.8)';
    for (var s = 0; s < 40; s++) {
      var sx = (s * 173) % W;
      var sy = (s * 97) % 150;
      var tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.02 + s));
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // Bulan.
    ctx.fillStyle = '#ffeec2';
    ctx.beginPath();
    ctx.arc(830, 70, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2d894';
    ctx.beginPath();
    ctx.arc(820, 62, 8, 0, Math.PI * 2);
    ctx.arc(842, 78, 5, 0, Math.PI * 2);
    ctx.fill();

    // Siluet atap kios pasar malam.
    ctx.fillStyle = '#1d0b33';
    for (var k = 0; k < 5; k++) {
      var kx = 20 + k * 190;
      ctx.beginPath();
      ctx.moveTo(kx, 330);
      ctx.lineTo(kx + 80, 285);
      ctx.lineTo(kx + 160, 330);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(kx + 8, 330, 144, 60);
    }
    // Lampu kios.
    ctx.fillStyle = '#ffca5c';
    for (var q = 0; q < 5; q++) {
      var qx = 40 + q * 190;
      ctx.fillRect(qx, 345, 18, 12);
      ctx.fillRect(qx + 110, 345, 18, 12);
    }

    // Lampion gantung.
    for (var i = 0; i < lanterns.length; i++) drawLantern(ctx, lanterns[i], t);

    // Lantai tanah panggung.
    var floor = ctx.createLinearGradient(0, 470, 0, H);
    floor.addColorStop(0, '#5a3a22');
    floor.addColorStop(1, '#33200f');
    ctx.fillStyle = floor;
    ctx.fillRect(0, 470, W, H - 470);
    ctx.strokeStyle = '#ff9d2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.lineTo(W, 470);
    ctx.stroke();
    // Garis panggung.
    ctx.strokeStyle = 'rgba(255,214,106,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 470);
    ctx.lineTo(920, 470);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (var d = 0; d < 12; d++) {
      ctx.fillRect(60 + d * 74, 500 + (d % 3) * 8, 26, 4);
    }
  }

  window.Stage = { drawBackground: drawBackground };
})();
