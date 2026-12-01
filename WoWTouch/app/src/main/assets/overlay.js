/* WoW touch overlay: traduce táctil -> teclado/mouse de escritorio.
 * Inyectar con WebViewCompat.addDocumentStartJavaScript en play.shadopan.com
 *
 * Gestos en la pantalla libre:
 *   - Tap            -> clic izquierdo (seleccionar / apuntar)
 *   - Mantener       -> clic derecho (interactuar, lootear, hablar con NPC)
 *   - Arrastrar      -> clic derecho sostenido + mover (gira cámara y personaje)
 *   - Pellizcar      -> rueda del mouse (zoom)
 * Joystick izquierdo -> W / S y Q / E (strafe)  [A / D si STRAFE = false]
 */
(() => {
  if (window.__wowTouch) return;
  window.__wowTouch = true;

  // ---- Parecer PC ----
  try { Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 0 }); } catch (e) {}
  try { delete window.ontouchstart; } catch (e) {}

  // ---- Parecer Chrome de escritorio (Client Hints y window.chrome) ----
  try {
    const m = /Chrome\/(\d+)/.exec(navigator.userAgent);
    const v = m ? m[1] : '131';
    const full = v + '.0.0.0';
    const brands = [
      { brand: 'Not/A)Brand', version: '24' },
      { brand: 'Chromium', version: v },
      { brand: 'Google Chrome', version: v },
    ];
    const uad = {
      brands, mobile: false, platform: 'Windows',
      getHighEntropyValues: () => Promise.resolve({
        brands, mobile: false, platform: 'Windows', platformVersion: '10.0.0',
        architecture: 'x86', bitness: '64', model: '', wow64: false, uaFullVersion: full,
        fullVersionList: brands.map(b => ({ brand: b.brand, version: b.version === '24' ? '24.0.0.0' : full })),
      }),
      toJSON: () => ({ brands, mobile: false, platform: 'Windows' }),
    };
    Object.defineProperty(navigator, 'userAgentData', { get: () => uad, configurable: true });
  } catch (e) {}
  try { if (!window.chrome) window.chrome = { runtime: {} }; } catch (e) {}

  // ---- Informe de diagnóstico (botón "i") ----
  function report() {
    let gl2 = false;
    try { gl2 = !!document.createElement('canvas').getContext('webgl2'); } catch (e) {}
    return [
      'UA: ' + navigator.userAgent,
      'brands: ' + JSON.stringify(navigator.userAgentData && navigator.userAgentData.brands),
      'WebGL2: ' + gl2,
      'WebAssembly: ' + typeof WebAssembly,
      'SharedArrayBuffer: ' + typeof SharedArrayBuffer,
      'crossOriginIsolated: ' + window.crossOriginIsolated,
      'OffscreenCanvas: ' + typeof OffscreenCanvas,
      'WebGPU: ' + !!navigator.gpu,
      'AudioWorklet: ' + typeof AudioWorkletNode,
      'VideoDecoder: ' + typeof VideoDecoder,
      'IndexedDB: ' + typeof indexedDB,
      'pantalla: ' + innerWidth + 'x' + innerHeight + ' dpr ' + devicePixelRatio,
    ].join('\n');
  }

  const STRAFE = true;     // joystick lateral = Q/E (true) o A/D (false)
  const SENS = 1.2;        // sensibilidad de cámara
  const LONG_PRESS_MS = 450;

  // ---- Teclado ----
  const SPECIAL = {
    ' ': ['Space', 32], Tab: ['Tab', 9], Enter: ['Enter', 13], Escape: ['Escape', 27],
    Shift: ['ShiftLeft', 16], Control: ['ControlLeft', 17], '-': ['Minus', 189], '=': ['Equal', 187],
  };
  function info(k) {
    if (SPECIAL[k]) return SPECIAL[k];
    if (/^[0-9]$/.test(k)) return ['Digit' + k, k.charCodeAt(0)];
    const u = k.toUpperCase();
    return ['Key' + u, u.charCodeAt(0)];
  }
  const target = () => document.querySelector('canvas') || document.body;
  const mod = { shift: false, ctrl: false };

  function kev(type, k) {
    const [code, kc] = info(k);
    const e = new KeyboardEvent(type, {
      key: k, code, keyCode: kc, which: kc, bubbles: true, cancelable: true,
      shiftKey: mod.shift, ctrlKey: mod.ctrl,
    });
    try {
      Object.defineProperty(e, 'keyCode', { get: () => kc });
      Object.defineProperty(e, 'which', { get: () => kc });
    } catch (_) {}
    target().dispatchEvent(e);
  }
  function press(k, keepMods) {
    kev('keydown', k);
  }
  function release(k, keepMods) {
    kev('keyup', k);
    if (!keepMods && k !== 'Shift' && k !== 'Control') clearMods();
  }
  function clearMods() {
    if (mod.shift) { mod.shift = false; kev('keyup', 'Shift'); shiftBtn && shiftBtn.classList.remove('on'); }
    if (mod.ctrl) { mod.ctrl = false; kev('keyup', 'Control'); ctrlBtn && ctrlBtn.classList.remove('on'); }
  }

  // ---- Mouse ----
  function mouse(type, x, y, button, buttons, mx = 0, my = 0) {
    const init = {
      bubbles: true, cancelable: true, view: window, clientX: x, clientY: y,
      screenX: x, screenY: y, button, buttons, movementX: mx, movementY: my,
    };
    const t = target();
    const ptr = { mousedown: 'pointerdown', mouseup: 'pointerup', mousemove: 'pointermove' }[type];
    if (ptr && window.PointerEvent) {
      t.dispatchEvent(new PointerEvent(ptr, { ...init, pointerType: 'mouse', pointerId: 1, isPrimary: true }));
    }
    t.dispatchEvent(new MouseEvent(type, init));
  }
  const click = (x, y, b) => {
    const bs = b === 2 ? 2 : 1;
    mouse('mousedown', x, y, b, bs);
    mouse('mouseup', x, y, b, 0);
    if (b === 0) mouse('click', x, y, 0, 0);
    else mouse('contextmenu', x, y, 2, 0);
  };
  const wheel = dy => target().dispatchEvent(new WheelEvent('wheel', {
    bubbles: true, cancelable: true, deltaY: dy, deltaMode: 0,
    clientX: innerWidth / 2, clientY: innerHeight / 2,
  }));

  // ---- UI ----
  let shiftBtn, ctrlBtn;
  const el = (tag, cls, txt, parent) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt) n.textContent = txt;
    if (parent) parent.appendChild(n);
    return n;
  };

  function init() {
    const css = document.createElement('style');
    css.textContent = `
      #wt{position:fixed;inset:0;z-index:2147483647;pointer-events:none;font-family:sans-serif;
          -webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
      #wt .layer{position:absolute;inset:0;pointer-events:auto;touch-action:none}
      #wt .b{position:absolute;pointer-events:auto;touch-action:none;display:flex;align-items:center;
          justify-content:center;color:#fff;font-size:15px;font-weight:600;border-radius:10px;
          background:rgba(20,20,30,.45);border:1px solid rgba(255,255,255,.35)}
      #wt .b.on{background:rgba(255,190,40,.75);color:#000}
      #wt .bar{position:absolute;right:96px;bottom:14px;display:grid;grid-template-columns:repeat(6,44px);
          gap:5px;pointer-events:none}
      #wt .bar .b{position:static;height:44px}
      #wt .menu{position:absolute;left:50%;top:6px;transform:translateX(-50%);display:flex;gap:5px;pointer-events:none}
      #wt .menu .b{position:static;width:38px;height:32px;font-size:13px;opacity:.8}
      #wt .joy{left:24px;bottom:24px;width:130px;height:130px;border-radius:50%}
      #wt .knob{position:absolute;left:45px;top:45px;width:40px;height:40px;border-radius:50%;
          background:rgba(255,255,255,.55);pointer-events:none}
    `;
    document.head.appendChild(css);

    const root = el('div', null, null, document.body);
    root.id = 'wt';
    const layer = el('div', 'layer', null, root);

    // --- gestos en pantalla libre ---
    let g = null, pinch = 0;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    layer.addEventListener('touchstart', e => {
      e.preventDefault();
      if (e.touches.length >= 2) {
        if (g && g.drag) mouse('mouseup', g.x, g.y, 2, 0);
        if (g) clearTimeout(g.timer);
        g = null; pinch = dist(e.touches); return;
      }
      const t = e.changedTouches[0];
      g = { id: t.identifier, x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY,
            t0: Date.now(), drag: false, long: false };
      g.timer = setTimeout(() => {
        if (g && !g.drag) { g.long = true; click(g.x, g.y, 2); }
      }, LONG_PRESS_MS);
    }, { passive: false });

    layer.addEventListener('touchmove', e => {
      e.preventDefault();
      if (e.touches.length >= 2 && pinch) {
        const d = dist(e.touches);
        wheel((pinch - d) * 2);
        pinch = d; return;
      }
      if (!g) return;
      const t = [...e.changedTouches].find(x => x.identifier === g.id);
      if (!t) return;
      const dx = (t.clientX - g.x) * SENS, dy = (t.clientY - g.y) * SENS;
      if (!g.drag && !g.long && Math.hypot(t.clientX - g.x0, t.clientY - g.y0) > 10) {
        g.drag = true; clearTimeout(g.timer);
        mouse('mousedown', g.x, g.y, 2, 2);
      }
      if (g.drag) mouse('mousemove', t.clientX, t.clientY, 0, 2, dx, dy);
      g.x = t.clientX; g.y = t.clientY;
    }, { passive: false });

    const end = e => {
      e.preventDefault();
      if (e.touches.length < 2) pinch = 0;
      if (!g) return;
      const t = [...e.changedTouches].find(x => x.identifier === g.id);
      if (!t) return;
      clearTimeout(g.timer);
      if (g.drag) mouse('mouseup', g.x, g.y, 2, 0);
      else if (!g.long && Date.now() - g.t0 < 300) click(g.x, g.y, 0);
      g = null;
    };
    layer.addEventListener('touchend', end, { passive: false });
    layer.addEventListener('touchcancel', end, { passive: false });
    layer.addEventListener('contextmenu', e => e.preventDefault());

    // --- botón genérico ---
    function btn(label, key, parent, style) {
      const b = el('div', 'b', label, parent);
      if (style) Object.assign(b.style, style);
      b.addEventListener('touchstart', e => {
        e.preventDefault(); e.stopPropagation();
        b.classList.add('on'); press(key);
      }, { passive: false });
      const up = e => {
        e.preventDefault(); e.stopPropagation();
        b.classList.remove('on'); release(key);
      };
      b.addEventListener('touchend', up, { passive: false });
      b.addEventListener('touchcancel', up, { passive: false });
      return b;
    }

    // --- barra de acción 1..0 - = ---
    const bar = el('div', 'bar', null, root);
    ['1','2','3','4','5','6','7','8','9','0','-','='].forEach(k => btn(k, k, bar));

    // --- menú ---
    const menu = el('div', 'menu', null, root);
    [['C','c'],['B','b'],['M','m'],['L','l'],['N','n'],['P','p'],['Esc','Escape'],['↵','Enter']]
      .forEach(([l, k]) => btn(l, k, menu));

    // --- diagnóstico ---
    const info = el('div', 'b', 'i', root);
    Object.assign(info.style, { left: '8px', top: '6px', width: '32px', height: '32px', opacity: '.6' });
    const panel = el('pre', null, null, root);
    panel.style.cssText = 'position:absolute;left:8px;top:44px;max-width:80%;margin:0;padding:8px;' +
      'background:rgba(0,0,0,.88);color:#7CFC00;font:11px monospace;white-space:pre-wrap;' +
      'word-break:break-all;border-radius:8px;display:none;pointer-events:auto;user-select:text';
    panel.addEventListener('touchstart', e => { e.stopPropagation(); panel.style.display = 'none'; });
    info.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation();
      panel.textContent = report();
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });

    // --- salto, tab, modificadores ---
    btn('SALTO', ' ', root, { right: '14px', bottom: '28px', width: '72px', height: '72px', borderRadius: '50%' });
    btn('Tab', 'Tab', root, { right: '14px', bottom: '112px', width: '56px', height: '40px' });

    const sticky = (label, name, key, bottom) => {
      const b = el('div', 'b', label, root);
      Object.assign(b.style, { right: '78px', bottom, width: '52px', height: '40px' });
      b.addEventListener('touchstart', e => {
        e.preventDefault(); e.stopPropagation();
        mod[name] = !mod[name];
        b.classList.toggle('on', mod[name]);
        kev(mod[name] ? 'keydown' : 'keyup', key);
      }, { passive: false });
      return b;
    };
    shiftBtn = sticky('Shift', 'shift', 'Shift', '112px');
    ctrlBtn = sticky('Ctrl', 'ctrl', 'Control', '160px');

    // --- joystick ---
    const joy = el('div', 'b joy', null, root);
    const knob = el('div', 'knob', null, joy);
    const dirs = { f: false, b: false, l: false, r: false };
    const kmap = { f: 'w', b: 's', l: STRAFE ? 'q' : 'a', r: STRAFE ? 'e' : 'd' };
    const setDir = (d, on) => {
      if (dirs[d] === on) return;
      dirs[d] = on;
      on ? kev('keydown', kmap[d]) : kev('keyup', kmap[d]);
    };
    let jid = null;
    const joyMove = t => {
      const r = joy.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = t.clientX - cx, dy = t.clientY - cy;
      const m = Math.hypot(dx, dy), max = r.width / 2;
      if (m > max) { dx *= max / m; dy *= max / m; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      const th = max * 0.3;
      setDir('f', dy < -th); setDir('b', dy > th);
      setDir('l', dx < -th); setDir('r', dx > th);
    };
    joy.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation();
      jid = e.changedTouches[0].identifier; joyMove(e.changedTouches[0]);
    }, { passive: false });
    joy.addEventListener('touchmove', e => {
      e.preventDefault(); e.stopPropagation();
      const t = [...e.changedTouches].find(x => x.identifier === jid);
      if (t) joyMove(t);
    }, { passive: false });
    const joyEnd = e => {
      e.preventDefault(); e.stopPropagation();
      jid = null; knob.style.transform = '';
      Object.keys(dirs).forEach(d => setDir(d, false));
    };
    joy.addEventListener('touchend', joyEnd, { passive: false });
    joy.addEventListener('touchcancel', joyEnd, { passive: false });
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
