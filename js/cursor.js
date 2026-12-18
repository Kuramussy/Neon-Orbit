/* ===== NEON ORBIT · custom cursor + interaction FX =====
   A crosshair ring follows the pointer with a soft lag, reacts to hover,
   click and disabled states, and plays synthesized UI sounds through the
   game's existing SFX channel (window.neonUiSfx). Touch devices keep their
   native behaviour. */
(() => {
  const html = document.documentElement;
  if (!html || html.classList.contains('touch')) return;

  const finePointer = window.matchMedia
    ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
    : true;
  if (!finePointer) return;

  const reduceMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

  const INTERACTIVE = [
    'button', 'a', '[role="button"]', 'select', 'summary',
    '.btn', '.selcard', '.stagebtn', '.chaptertab', '.iconbtn',
    '.qclaim', '.treebuy', '.sumbtn', '.skipbtn', '.skinrow button',
    'input[type="checkbox"]', 'input[type="radio"]', 'input[type="range"]',
    'input[type="button"]', 'input[type="submit"]', 'label[for]'
  ].join(',');

  const TEXTY = [
    'input[type="text"]', 'input[type="password"]', 'input[type="search"]',
    'input[type="email"]', 'input[type="number"]', 'input[type="url"]',
    'input[type="tel"]', 'textarea', '[contenteditable="true"]'
  ].join(',');

  const root = document.createElement('div');
  root.id = 'neonCursor';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<div class="nc-ring"><span class="nc-ring-in"><i></i><i></i><i></i><i></i></span></div>' +
    '<div class="nc-dot"></div>';
  document.body.appendChild(root);
  html.classList.add('neon-cursor-on');

  const ring = root.querySelector('.nc-ring');
  const dot = root.querySelector('.nc-dot');

  let mx = innerWidth / 2, my = innerHeight / 2;
  let rx = mx, ry = my;
  let rot = 0, scale = 1, targetScale = 1;
  let shown = false, down = false, hover = false, danger = false, disabled = false, textMode = false;
  let lastInteractive = null, lastX = mx, lastY = my;
  let lastSpark = 0, lastHoverSound = 0, lastT = 0, raf = 0;

  const quality = () => html.dataset.gfx || 'high';
  const canFx = () => !reduceMotion && quality() !== 'low';

  function sound(name) {
    if (typeof window.neonUiSfx !== 'function') return;
    try { window.neonUiSfx(name); } catch (e) { /* audio not ready */ }
  }

  function show() {
    if (shown) return;
    shown = true;
    rx = mx; ry = my;
    root.classList.add('on');
  }

  function hide() {
    shown = false;
    root.classList.remove('on');
  }

  function setTarget(target) {
    const el = target && target.closest ? target.closest(INTERACTIVE) : null;
    const texty = target && target.closest ? target.closest(TEXTY) : null;

    const isText = !!texty;
    const isDisabled = !!el && (el.disabled === true || el.getAttribute('aria-disabled') === 'true');
    const isHover = !!el && !isDisabled;
    const isDanger = isHover && (
      el.classList.contains('danger') ||
      /resetEverything|exitBtn|resetYesBtn/i.test(el.id || '')
    );

    if (isText !== textMode) {
      textMode = isText;
      root.classList.toggle('text', textMode);
    }
    if (isHover !== hover) {
      hover = isHover;
      root.classList.toggle('hover', hover);
    }
    if (isDanger !== danger) {
      danger = isDanger;
      root.classList.toggle('danger', danger);
    }
    if (isDisabled !== disabled) {
      disabled = isDisabled;
      root.classList.toggle('disabled', disabled);
    }

    if (el !== lastInteractive) {
      lastInteractive = el;
      if (el && !isText) {
        const now = performance.now();
        if (now - lastHoverSound > 55) {
          lastHoverSound = now;
          sound(isDisabled ? 'uiDeny' : 'uiHover');
        }
      }
    }
  }

  function spawnRipple(x, y) {
    if (!canFx()) return;
    const r = document.createElement('span');
    r.className = 'nc-ripple' + (danger ? ' danger' : '');
    r.style.left = x + 'px';
    r.style.top = y + 'px';
    root.appendChild(r);
    setTimeout(() => r.remove(), 620);
  }

  function spawnSpark(x, y, dx, dy) {
    if (!canFx()) return;
    if (root.childElementCount > 22) return;
    const s = document.createElement('span');
    s.className = 'nc-spark';
    const a = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5) * 1.3;
    const dist = 5 + Math.random() * 15;
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    s.style.setProperty('--sx', (Math.cos(a) * dist).toFixed(1) + 'px');
    s.style.setProperty('--sy', (Math.sin(a) * dist).toFixed(1) + 'px');
    s.style.setProperty('--sc', (0.35 + Math.random() * 0.75).toFixed(2));
    root.appendChild(s);
    setTimeout(() => s.remove(), 500);
  }

  function render(t) {
    raf = requestAnimationFrame(render);
    const dt = Math.min(50, lastT ? t - lastT : 16);
    lastT = t;

    const speed = Math.hypot(mx - rx, my - ry);
    const k = 1 - Math.exp(-dt / 52);
    rx += (mx - rx) * k;
    ry += (my - ry) * k;

    const base = down ? 0.72 : textMode ? 0.1 : hover ? 1.42 : 1;
    const stretch = Math.min(0.22, speed / 260);
    targetScale = base + (hover ? stretch : stretch * 0.5);
    scale += (targetScale - scale) * Math.min(1, dt / 70);

    const spin = (down ? 0.35 : hover ? 1.15 : 0.42) + Math.min(2.6, speed * 0.05);
    rot = (rot + spin * (dt / 16)) % 360;

    ring.style.transform =
      'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0) rotate(' + rot.toFixed(1) + 'deg) scale(' + scale.toFixed(3) + ')';
    dot.style.transform = 'translate3d(' + mx.toFixed(2) + 'px,' + my.toFixed(2) + 'px,0)';
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    mx = e.clientX;
    my = e.clientY;
    show();
    setTarget(e.target);

    const dx = mx - lastX, dy = my - lastY;
    if (canFx() && dx * dx + dy * dy > 30) {
      const gap = quality() === 'medium' ? 46 : 24;
      if (performance.now() - lastSpark > gap) {
        lastSpark = performance.now();
        spawnSpark(mx, my, dx, dy);
      }
    }
    lastX = mx;
    lastY = my;
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    mx = e.clientX;
    my = e.clientY;
    show();
    setTarget(e.target);
    down = true;
    root.classList.add('down');

    const el = e.target && e.target.closest ? e.target.closest(INTERACTIVE) : null;
    const isDisabled = !!el && (el.disabled === true || el.getAttribute('aria-disabled') === 'true');
    const isSlider = !!el && el.matches('input[type="range"]');

    spawnRipple(mx, my);
    if (isDisabled) sound('uiDeny');
    else if (el && !isSlider) sound('uiClick');
  }, { passive: true });

  window.addEventListener('pointerup', () => {
    down = false;
    root.classList.remove('down');
  }, { passive: true });

  window.addEventListener('pointercancel', () => {
    down = false;
    root.classList.remove('down');
  }, { passive: true });

  document.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });

  /* Keep the cursor target in sync when panels open/close under a still mouse. */
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || !shown) return;
    setTarget(e.target);
  }, { passive: true });

  raf = requestAnimationFrame(render);
  window.addEventListener('pagehide', () => cancelAnimationFrame(raf));
})();
