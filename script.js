// Mobile menu
(function () {
  var menu = document.getElementById('mmenu');
  var burger = document.getElementById('burger');
  var close = document.getElementById('mclose');
  function set(open) {
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { set(true); });
  close.addEventListener('click', function () { set(false); });
  menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { set(false); });
  });
})();

// PSP XMB wave background.
// Technique: layered translucent sine ribbons sweeping horizontally, the classic
// XMB look. Each band is a filled path whose top edge is a sum of two sine waves
// with slowly drifting phase; bands overlap with additive glow on the dark
// closing card and soft normal blending on the light hero. Amplitude and alpha
// breathe on a slow cycle. Sparkle particles drift upward and twinkle.
// Starmy palette: Kommunitas blues: royal #1663FF, cyan #38B6FF, volt #1E45FB,
// deep navy #020A2E base on the closing card.
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function makeWave(canvas) {
    var dark = canvas.dataset.wave === 'closing';
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, raf = 0, running = false, visible = true;
    var sparkles = [];

    // Ribbon definitions: vertical anchor (fraction of height), amplitude,
    // wavelength divisor, phase speed, colour, peak alpha.
    var bands = dark ? [
      { y: 0.62, amp: 0.16, len: 0.9,  speed: 0.10, rgb: '30,69,251',   a: 0.30 },
      { y: 0.70, amp: 0.13, len: 1.3,  speed: 0.07, rgb: '56,182,255', a: 0.26 },
      { y: 0.76, amp: 0.11, len: 0.7,  speed: 0.13, rgb: '22,99,255', a: 0.34 },
      { y: 0.82, amp: 0.09, len: 1.7,  speed: 0.05, rgb: '127,212,255', a: 0.30 },
      { y: 0.88, amp: 0.07, len: 1.1,  speed: 0.09, rgb: '22,99,255', a: 0.40 }
    ] : [
      { y: 0.60, amp: 0.055, len: 0.9,  speed: 0.10, rgb: '30,69,251',   a: 0.20 },
      { y: 0.65, amp: 0.048, len: 1.3,  speed: 0.07, rgb: '56,182,255', a: 0.24 },
      { y: 0.70, amp: 0.042, len: 0.7,  speed: 0.13, rgb: '22,99,255',  a: 0.26 },
      { y: 0.75, amp: 0.036, len: 1.7,  speed: 0.05, rgb: '56,182,255', a: 0.28 },
      { y: 0.80, amp: 0.030, len: 1.1,  speed: 0.09, rgb: '22,99,255',  a: 0.32 },
      { y: 0.85, amp: 0.024, len: 1.5,  speed: 0.06, rgb: '127,212,255', a: 0.30 }
    ];

    function resize() {
      var r = canvas.parentElement.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      var n = Math.round(Math.min(90, Math.max(36, w / 16)));
      sparkles = [];
      for (var i = 0; i < n; i++) {
        sparkles.push({
          x: Math.random() * w,
          y: h * (0.35 + Math.random() * 0.65),
          r: 0.6 + Math.random() * 1.7,
          vy: 2 + Math.random() * 7,          // px per second upward
          vx: -3 + Math.random() * 6,
          tw: Math.random() * Math.PI * 2,    // twinkle phase
          ts: 0.6 + Math.random() * 1.4       // twinkle speed
        });
      }
    }

    function draw(t) {
      var time = t / 1000;
      ctx.clearRect(0, 0, w, h);

      // Breathing: slow 12s cycle swelling amplitude and alpha.
      var breath = 0.5 + 0.5 * Math.sin(time * (Math.PI * 2 / 12));
      var ampScale = 0.82 + 0.36 * breath;
      var alphaScale = 0.78 + 0.34 * breath;

      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';

      for (var b = 0; b < bands.length; b++) {
        var band = bands[b];
        var baseY = h * band.y;
        var amp = h * band.amp * ampScale;
        var phase = time * band.speed * Math.PI * 2 + b * 1.7;
        var grad = ctx.createLinearGradient(0, baseY - amp, 0, h);
        var peak = Math.min(1, band.a * alphaScale);
        grad.addColorStop(0, 'rgba(' + band.rgb + ',' + peak + ')');
        grad.addColorStop(0.45, 'rgba(' + band.rgb + ',' + (peak * 0.45) + ')');
        grad.addColorStop(1, 'rgba(' + band.rgb + ',0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        var step = Math.max(6, w / 160);
        for (var x = -step; x <= w + step; x += step) {
          var u = x / w;
          // Two summed sines give the XMB ribbon its long sweep and soft crest.
          var y = baseY
            + Math.sin(u * Math.PI * 2 * band.len + phase) * amp
            + Math.sin(u * Math.PI * 2 * band.len * 0.37 - phase * 0.63 + 1.3) * amp * 0.55;
          if (x === -step) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.lineTo(w + step, h);
        ctx.lineTo(-step, h);
        ctx.closePath();
        ctx.fill();

        // Bright crest line along the ribbon edge, the XMB signature sheen.
        ctx.beginPath();
        for (var x2 = -step; x2 <= w + step; x2 += step) {
          var u2 = x2 / w;
          var y2 = baseY
            + Math.sin(u2 * Math.PI * 2 * band.len + phase) * amp
            + Math.sin(u2 * Math.PI * 2 * band.len * 0.37 - phase * 0.63 + 1.3) * amp * 0.55;
          if (x2 === -step) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
        }
        ctx.strokeStyle = 'rgba(' + band.rgb + ',' + Math.min(1, peak * 1.5) + ')';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Sparkles drifting up through the wave, twinkling.
      for (var i = 0; i < sparkles.length; i++) {
        var s = sparkles[i];
        var tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.ts * Math.PI * 2 + s.tw));
        var a = (dark ? 0.85 : 0.5) * tw;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = dark
          ? 'rgba(255,255,255,' + a + ')'
          : 'rgba(22,99,255,' + a + ')';
        ctx.fill();
        if (!reduced && running) {
          s.y -= s.vy / 60;
          s.x += s.vx / 60 + Math.sin(time + s.tw) * 0.08;
          if (s.y < h * 0.3) { s.y = h + 4; s.x = Math.random() * w; }
          if (s.x < -4) s.x = w + 4;
          if (s.x > w + 4) s.x = -4;
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    function loop(t) {
      draw(t);
      if (running) raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running || reduced) return;
      running = true;
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    resize();
    if (reduced) {
      draw(4000); // one static frame, wave still reads
    } else {
      start();
    }

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        resize();
        if (reduced) draw(4000);
      }, 150);
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !document.hidden) start(); else stop();
      }, { threshold: 0.02 }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (visible) start();
    });
  }

  document.querySelectorAll('canvas[data-wave]').forEach(makeWave);
})();
