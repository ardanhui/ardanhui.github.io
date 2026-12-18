(() => {
  'use strict';
  const $ = (s, p = document) => p.querySelector(s);
  const all = (s, p = document) => Array.from(p.querySelectorAll(s));
  const root = document.documentElement;
  const header = $('.masthead');
  const control = $('#motion-control');
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const story = $('#spotlight');
  const layout = $('.spot-layout');
  const chapters = all('.chapter', story);
  const controls = all('.chapters button', story);
  const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
  let paused = false;
  try { paused = localStorage.getItem('ardanhui-pause') === '1'; } catch {}
  let moving = !paused && !system.matches;

  // Use original text for layout, selection and screen readers. Only temporary
  // decorative characters are animated, at their measured letter positions.
  const decoders = new Map();
  const glyphs = 'ABCDEFGHKMNPRSTXYZ0123456789/&#$%';
  function decode(node) {
    if (!moving || decoders.has(node) || document.hidden) return;
    const original = node.firstChild;
    if (!original || original.nodeType !== Node.TEXT_NODE) return;
    const text = original.data;
    const box = node.getBoundingClientRect();
    const range = new Range();
    const layer = document.createElement('span');
    layer.className = 'decode-layer';
    layer.setAttribute('aria-hidden', 'true');
    const characters = Array.from(text, (letter, i) => {
      if (letter === ' ') return null;
      range.setStart(original, i);
      range.setEnd(original, i + 1);
      const rect = range.getBoundingClientRect();
      const span = document.createElement('span');
      span.style.left = (rect.left - box.left) + 'px';
      span.style.width = rect.width + 'px';
      layer.append(span);
      return span;
    });
    const start = performance.now();
    let task;
    const stop = () => {
      clearTimeout(task);
      layer.remove();
      node.classList.remove('decoding');
      decoders.delete(node);
    };
    const step = () => {
      const ratio = (performance.now() - start) / 520;
      if (ratio >= 1 || !moving || document.hidden) return stop();
      characters.forEach((el, i) => {
        if (!el) return;
        const busy = i / characters.length > ratio;
        el.textContent = busy ? glyphs[Math.floor(Math.random() * glyphs.length)] : text[i];
        if (!busy) { el.style.font = 'inherit'; el.style.color = tint; }
      });
      task = setTimeout(step, 54);
    };
    const tint = getComputedStyle(node).color;
    decoders.set(node, stop);
    node.classList.add('decoding');
    node.append(layer);
    step();
  }
  all('[data-scramble]').forEach(el => {
    el.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') decode(el);
    });
  });
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(items => {
      for (const entry of items) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        reveal.unobserve(el);
        if (el.hasAttribute('data-scramble')) {
          document.fonts.ready.then(() => decode(el));
        } else if (moving) {
          el.classList.add('arrive');
          el.addEventListener('animationend', () => el.classList.remove('arrive'), {once:true});
        }
      }
    }, {threshold:.14});
    all('[data-scramble],.project,.record-inner dl > div,.timeline li,.skill-list > div').forEach(el => {
      if (el.matches('.project,.record-inner dl > div')) el.style.setProperty('--delay', 60 * ([...el.parentElement.children].indexOf(el) % 3) + 'ms');
      reveal.observe(el);
    });
  }

  // Two miniature examples with synthetic data. Neither makes a network call.
  function example(selector, update) {
    const sample = $(selector + ' .sample');
    const options = all('.choices button', sample);
    const choose = selected => {
      options.forEach(b => b.setAttribute('aria-pressed', String(b === selected)));
      update(sample, selected, $('output', sample), options.indexOf(selected));
    };
    options.forEach(btn => btn.addEventListener('click', () => choose(btn)));
    choose(options[0]);
  }
  example('#sources', (sample, button, out, i) => {
    $('blockquote', sample).classList.toggle('no-match', i === 1);
    out.textContent = i === 0 ? 'Friday. The deadline is in the notes.' : 'No room listed. The model is skipped.';
  });
  const rows = all('.values li');
  const maxValue = Math.max(...rows.map(row => Number($('strong', row).textContent)));
  example('#totals', (sample, button, out) => {
    const grade = button.dataset.grade;
    const terms = [];
    rows.forEach(row => {
      const n = Number($('strong', row).textContent);
      const included = grade === 'all' || row.dataset.class === grade;
      row.classList.toggle('excluded', !included);
      row.setAttribute('aria-hidden', String(!included));
      row.style.setProperty('--size', n / maxValue);
      if (included) terms.push(n);
    });
    const sum = terms.reduce((a,b) => a + b, 0);
    out.textContent = (terms.length > 1 ? terms.join(' + ') + ' = ' : '') + sum + ' books';
  });

  // The case study is traversable via normal scrolling or chapter buttons.
  // On short screens and in reduced motion it works as direct chapter selection.
  let current = -1;
  let travel = 0;
  let activeFrame = 0;
  function changeChapter(index) {
    if (index === current) return;
    if (chapters[current]?.contains(document.activeElement)) controls[index].focus({preventScroll:true});
    current = index;
    chapters.forEach((chapter, i) => {
      chapter.classList.toggle('current', i === index);
      chapter.inert = i !== index;
      chapter.setAttribute('aria-hidden', String(i !== index));
      controls[i].setAttribute('aria-pressed', String(i === index));
    });
  }
  function paintPage() {
    activeFrame = 0;
    const start = story.getBoundingClientRect().top - header.offsetHeight;
    const view = innerHeight;
    const max = Math.max(1, root.scrollHeight - view);
    const fraction = travel ? clamp(-start / travel) : 0;
    $('.reading-progress').style.setProperty('--read', clamp(scrollY / max).toFixed(5));
    if (travel) changeChapter(Math.min(2, Math.floor(fraction * 3)));
    if (start < view && start > -(travel + view + 200)) {
      const progress = travel ? Math.min(3, 3 * fraction) : current + 1;
      controls.forEach((b, i) => b.style.setProperty('--fill', clamp(progress - i, i === current ? .09 : 0, 1)));
      if (moving) {
        const k = clamp(-start / (travel || view), -1, 1.5);
        story.style.setProperty('--angle', (-4 + 20 * k) + 'deg');
        story.style.setProperty('--turn', (54 * k) + 'deg');
        story.style.setProperty('--glow-x', (Math.sin(k * 6) * 7) + '%');
        story.style.setProperty('--glow-y', (Math.cos(k * 6) * 9) + '%');
      }
    }
  }
  function track() {
    if (!activeFrame) activeFrame = requestAnimationFrame(paintPage);
  }
  function fitStory(keepPlace = false) {
    const initialY = scrollY;
    const before = story.getBoundingClientRect();
    const oldTop = before.top - header.offsetHeight;
    const prior = travel;
    const frameHeight = parseFloat(getComputedStyle(story, '::before').height) || innerHeight - header.offsetHeight;
    const fits = layout.offsetHeight <= frameHeight + 1 && CSS.supports('height','100svh');
    const pin = moving && fits;
    story.classList.toggle('fits', fits);
    story.classList.toggle('pinned', pin);
    travel = pin ? (story.getBoundingClientRect().height - frameHeight) : 0;
    if (keepPlace && Math.abs(prior - travel) > 1 && oldTop <= 1) {
      const inStory = oldTop >= -prior - 1 || (prior === 0 && oldTop >= -frameHeight / 3);
      const fraction = prior ? clamp(-oldTop / prior) : (current + .5) / 3;
      // Base the target on the original scroll offset to avoid double compensation
      // when the browser also tries to keep subsequent content anchored.
      const target = inStory
        ? initialY + oldTop + fraction * travel
        : initialY + story.getBoundingClientRect().height - before.height;
      window.scrollTo({top:target,behavior:'instant'});
    }
    track();
  }
  story.classList.add('interactive');
  $('.chapters').hidden = false;
  changeChapter(0);
  controls.forEach((button, i) => {
    button.addEventListener('click', () => {
      if (!travel) {
        changeChapter(i);
        track();
      } else {
        const start = scrollY + story.getBoundingClientRect().top - header.offsetHeight;
        window.scrollTo({top:start + (i + .5) * travel / 3, behavior:'smooth'});
      }
    });
    button.addEventListener('keydown', e => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? 2 : (i + (e.key === 'ArrowLeft' ? 2 : 1)) % 3;
      controls[next].focus({preventScroll:true});
      controls[next].click();
    });
  });
  addEventListener('scroll', track, {passive:true});
  addEventListener('pageshow', track);
  addEventListener('resize', () => fitStory(true), {passive:true});
  document.fonts.ready.then(() => fitStory(true));
  if ('ResizeObserver' in window) {
    const measure = new ResizeObserver(() => fitStory(true));
    measure.observe(layout);
    measure.observe(document.body);
  }
  // A short ease-out for discrete mouse wheel notches only. Touch, trackpads,
  // zoom gestures, nested scrollers, keyboard and native anchors remain native.
  let wheelFrame = 0, goal = 0, from = 0, startTime = 0;
  function cancelWheel() { cancelAnimationFrame(wheelFrame); wheelFrame = 0; }
  function wheelTick(now) {
    const t = clamp((now - startTime) / 235);
    const y = from + (goal - from) * (1 - Math.pow(1 - t, 3));
    scrollTo({top: y, behavior:'instant'});
    wheelFrame = t < 1 ? requestAnimationFrame(wheelTick) : 0;
  }
  function wheel(e) {
    const step = e.deltaY;
    if (!moving || !e.cancelable || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ||
        !step || e.deltaX || Math.abs(step) % 1 || (!e.deltaMode && Math.abs(step) < 80) ||
        e.target.closest('select,video,dialog,textarea,[contenteditable],.is-open') || $('dialog[open]')) {
      cancelWheel();
      return;
    }
    const distance = step * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
    from = scrollY;
    const base = wheelFrame && (goal - from) * distance > 0 ? goal : from;
    goal = clamp(base + distance, 0, Math.max(0,root.scrollHeight - innerHeight));
    if (goal === from) return cancelWheel();
    e.preventDefault();
    startTime = performance.now();
    if (!wheelFrame) wheelFrame = requestAnimationFrame(wheelTick);
  }
  if (matchMedia('(any-pointer:fine)').matches) addEventListener('wheel', wheel, {passive:false});
  ['keydown','touchstart','pointerdown','hashchange','blur'].forEach(type => addEventListener(type, cancelWheel, {passive:true,capture:true}));
  // Thin strands between two moving cubic curves make each translucent ribbon.
  // The small backing store is recreated only when its CSS size changes.
  // Dark sections use two independently composited sheets. They need no
  // per-frame canvas redraw while the visitor reads or scrolls the case study.
  all('.spot-frame .waves, footer .waves').forEach(canvas => {
    const layer = canvas.cloneNode(false);
    layer.classList.add('secondary-wave');
    canvas.after(layer);
  });
  const scenes = all('canvas.waves').map(canvas => ({
    canvas, ctx:canvas.getContext('2d'), night:canvas.closest('.intro') === null,
    secondary:canvas.classList.contains('secondary-wave'), visible:false, w:0, h:0, ratio:0, palette:new Map()
  })).filter(scene => scene.ctx);
  function size(scene) {
    const w = scene.canvas.clientWidth, h = scene.canvas.clientHeight;
    const ratio = Math.min(scene.night ? 1.25 : 1.5, devicePixelRatio || 1, 1900 / Math.max(w, 1));
    if (w === scene.w && h === scene.h && ratio === scene.ratio) return;
    scene.w = w; scene.h = h; scene.ratio = ratio;
    scene.canvas.width = Math.round(w * ratio);
    scene.canvas.height = Math.round(h * ratio);
    scene.ctx.setTransform(ratio,0,0,ratio,0,0);
    scene.palette.clear();
  }
  function render(scene, seconds) {
    const {ctx:c,w,h,night,palette} = scene;
    if (!w || !h) return;
    c.clearRect(0,0,w,h);
    const narrow = w <= 816;
    const t = seconds * (night ? .33 : .54) + (night ? 1 : 0);
    const s = Math.sin(t), u = Math.cos(t * .79), v = Math.sin(t * .68 + 1.6);
    const paint = (name, colors) => {
      if (palette.has(name)) return palette.get(name);
      const grad = c.createLinearGradient(0,0,w,0);
      colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color));
      palette.set(name, grad);
      return grad;
    };
    const blue = paint('blue',night ? ['#149bff','#3bb5ff','#135bff','#1b70ff','#50bbff'] :
      ['#3078ff','#9fdcff','#267dff','#4fc6ff','#145dff']);
    const light = paint('light',['#f6fcff','#aeedff','#5dccff','#92cfff','#04aafa']);
    const white = paint('white',['#fff','#fff','#fff','#edffff','#fff']);
    // Two continuously joined cubic segments per strand. The two knot positions
    // approach and then cross, so the edge curls over like a fold in fabric.
    function path(a, b, r, back) {
      const mix = i => a[i] + (b[i] - a[i]) * r;
      const at = (x,y) => [w * x, h * y];
      const x = mix(3), y = mix(4), slope = mix(5);
      const p0 = at(-.08,mix(0)), p1 = at(mix(1),mix(2)), p2 = at(x - .15,y - slope);
      const p3 = at(x,y), p4 = at(x + .15,y + slope), p5 = at(mix(6),mix(7)), p6 = at(1.08,mix(8));
      if (back) {
        c.lineTo(...p6);
        c.bezierCurveTo(...p5,...p4,...p3);
        c.bezierCurveTo(...p2,...p1,...p0);
      } else {
        c.moveTo(...p0);
        c.bezierCurveTo(...p1,...p2,...p3);
        c.bezierCurveTo(...p4,...p5,...p6);
      }
    }
    let band = 0;
    function ribbon(a, b, color, strength, strands) {
      if (night && (band++ % 2 !== Number(scene.secondary))) return;
      const lines = Math.round(strands * (narrow ? .62 : night ? .7 : .86));
      c.fillStyle = color;
      for (let j = 0; j < 8; j++) {
        c.beginPath();
        path(a, b, 0, false);
        path(a, b, 1 - j * .125, true);
        c.closePath();
        c.globalAlpha = strength * (.028 + j * .007);
        c.fill();
      }
      for (let j = 0; j <= lines; j++) {
        const r = j / lines;
        c.beginPath();
        path(a,b,r,false);
        c.lineWidth = j === 0 ? 1.55 : (j % 4 ? .72 : 1);
        c.strokeStyle = j === 0 || j % 6 === 0 ? white : color;
        c.globalAlpha = j === 0 ? .89 : strength * (.18 + .62 * (1 - r)) * (.88 + .12 * Math.sin(r * 9 + t));
        c.stroke();
      }
    }
    if (!night && !narrow) {
      // The folds frame the introduction, leaving clear space behind the name.
      ribbon([.30+.08*v,.11,.42,.50+.025*u,.92+.035*s,.065,.87,.47+.15*u,.22+.1*s],
        [.69+.1*u,.23,.41,.45,.86+.054*v,.014,.79,1.04,.52+.13*u],light,.61,32);
      ribbon([.47+.12*s,.12,.71,.56+.036*v,.94+.036*u,-.037,.87,.68+.17*s,.32+.12*v],
        [.78+.08*v,.25,.73,.52,.88+.04*s,.071,.91,.51-.1*u,.65-.12*v],blue,.67,41);
      ribbon([.79+.09*u,.12,.35,.44+.025*v,.88+.038*s,.06,.89,.90+.09*s,.49+.1*u],
        [.27+.10*v,.19,.95,.51,.98+.06*u,-.024,.89,.58-.12*v,.12-.09*s],blue,.61,37);
      ribbon([.36+.07*s,.18,.86,.54,.97+.055*u,-.067,.88,.53-.14*u,.77+.13*s],
        [.69-.13*u,.09,.75,.48,.90-.05*u,.048,.84,.72+.17*v,.39-.09*s],light,.37,23);
    } else if (narrow) {
      ribbon([.51 + .14*s,.13,.41,.5,.63+.07*u,-.07,.89,.12+.15*v,.27+.08*s],
        [.22+.16*v,.17,.08,.48,.72+.08*s,.04,1,.36,.72+.09*u],light,.68,35);
      ribbon([.83+.12*u,.19,.69,.58,.59+.08*v,-.13,.86,.35+.07*u,.47+.14*s],
        [.64+.07*s,.24,.91,.6,.53+.06*u,-.042,.88,.68,.91+.12*v],blue,.86,42);
      ribbon([.6+.12*v,.13,.83,.52,.7+.09*s,-.05,.8,.32,.32+.12*u],
        [1+.04*s,.08,.82,.52,.63+.04*u,-.08,.77,.12,.17+.1*v],blue,.45,26);
    } else {
      ribbon([.52+.08*v,.12,.96,.46+.035*u,.81+.023*s,-.09,.83,.04+.11*u,.17-.09*s],
        [.78+.09*u,.26,1.22,.55,.68+.062*v,-.11,.94,.43,.54+.14*u],light,.49,27);
      ribbon([.93+.08*s,.15,1.16,.51+.036*v,.83+.054*u,-.11,.8,.42+.15*s,.12+.17*v],
        [.54+.13*v,.18,1.14,.46,.84+.05*s,-.055,.9,.27-.12*u,.68-.11*v],blue,.61,40);
      ribbon([.71+.075*u,.18,1.17,.56+.027*v,.79+.05*s,-.123,.87,.30+.09*s,.48+.114*u],
        [.98+.065*v,.22,.76,.58,.88+.04*u,.03,.93,.81-.17*v,.23-.12*s],blue,.76,46);
      ribbon([1.04+.075*s,.12,.89,.48,.89+.09*u,-.069,.88,.53-.14*u,.04+.13*s],
        [.6-.13*u,.06,.65,.48,.89-.06*u,.049,.88,.72+.17*v,.75-.16*s],light,.28,19);
    }
    c.globalAlpha = 1;
  }
  const foreground = scenes.find(scene => !scene.night);
  const projectDialog = $('#case-study');
  let animation = 0, last = 0, elapsed = 0;
  function draw(now) {
    animation = 0;
    if (!moving || document.hidden || !foreground?.visible || projectDialog.open) { last = 0; return; }
    if (!last || now - last >= 31) {
      if (last) elapsed += Math.min(66, now - last) / 1000;
      last = now;
      render(foreground, elapsed);
    }
    animation = requestAnimationFrame(draw);
  }
  function redraw() {
    scenes.forEach(scene => { size(scene); render(scene, scene.night ? 0 : elapsed); });
    if (!animation && moving) animation = requestAnimationFrame(draw);
  }
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const scene = scenes.find(s => s.canvas === entry.target);
        scene.visible = entry.isIntersecting;
        scene.canvas.classList.toggle('on-screen', scene.visible);
      }
      if (!animation && moving && foreground?.visible) animation = requestAnimationFrame(draw);
    });
    scenes.forEach(scene => visibility.observe(scene.canvas));
  } else scenes.forEach(scene => { scene.visible = true; scene.canvas.classList.add('on-screen'); });
  projectDialog.addEventListener('close', () => {
    if (!animation && moving && foreground?.visible) animation = requestAnimationFrame(draw);
  });
  if ('ResizeObserver' in window) {
    const sizeObserver = new ResizeObserver(redraw);
    scenes.forEach(s => sizeObserver.observe(s.canvas));
  } else addEventListener('resize', redraw);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    if (!document.hidden) redraw();
  });

  function motion(keepPlace) {
    moving = !system.matches && !paused;
    if (!moving) {
      cancelWheel();
      decoders.forEach(stop => stop());
      all('.arrive').forEach(el => el.classList.remove('arrive'));
    }
    root.classList.toggle('still', !moving);
    root.classList.toggle('moving', moving);
    control.hidden = system.matches;
    control.title = moving ? 'Pause animation' : 'Resume animation';
    control.setAttribute('aria-label', control.title);
    fitStory(keepPlace);
    redraw();
  }
  control.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('ardanhui-pause', paused ? '1' : '0'); } catch {}
    motion(true);
  });
  system.addEventListener('change', () => motion(true));
  motion(false);
})();
