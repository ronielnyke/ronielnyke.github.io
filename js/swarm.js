/* Swarm Rebuild
 * A swarm of named agents scans the page (blueprint wireframes appear under a scan line), then rebuilds every
 * layer one by one with animated, glowing cursors. It also rebuilds the 3D scene (window.SWARM3D, read by background.js).
 * Self-contained: injects its own CSS and UI, never edits page content, and restores everything it touches.
 * The navigation bar is rebuilt by the swarm too (bar, logo, links, burger); it never moves, and the burger is tappable again as soon as it is built.
 */
(function () {
  'use strict';
  if (window.__swarmRebuild) return;
  window.__swarmRebuild = true;

  /* ---------- styles ---------- */
  var css = [
    '#sw-root{position:fixed;inset:0;z-index:10060;pointer-events:none;font-family:Inter,system-ui,sans-serif}',
    '#sw-back{position:absolute;inset:0;background:#04050f;opacity:0;transition:opacity .6s}',
    '#sw-back::after{content:"";position:absolute;inset:0;background:radial-gradient(60% 45% at 50% 0,rgba(99,102,241,.28),transparent 70%),radial-gradient(40% 30% at 90% 100%,rgba(249,115,22,.16),transparent 70%),linear-gradient(rgba(255,255,255,.03) 1px,transparent 1px) 0 0/44px 44px,linear-gradient(90deg,rgba(255,255,255,.03) 1px,transparent 1px) 0 0/44px 44px}',
    '#sw-root.scan #sw-back{opacity:.97}',
    '#sw-fx{position:absolute;inset:0;width:100%;height:100%}',
    '#sw-scanline{position:absolute;left:0;right:0;height:90px;top:0;border-bottom:2px solid #ff3b3b;background:linear-gradient(to top,rgba(255,59,59,.22),transparent);box-shadow:0 8px 18px -6px rgba(255,59,59,.7);opacity:0}',
    '#sw-core{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:16px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);display:grid;place-items:center;color:#fff;font-weight:800;font-size:13px;letter-spacing:1px;opacity:0;transition:opacity .4s;backdrop-filter:blur(4px);box-shadow:0 0 40px rgba(99,102,241,.5)}',
    '#sw-root.scan #sw-core{opacity:1;animation:swpulse 1.6s ease-in-out infinite}',
    '@keyframes swpulse{50%{box-shadow:0 0 60px rgba(249,115,22,.55);transform:scale(1.06)}}',
    '.sw-agent{position:absolute;left:0;top:0;width:22px;height:22px;will-change:transform;filter:drop-shadow(0 2px 5px rgba(0,0,0,.65))}',
    '.sw-agent svg{width:22px;height:22px;display:none;transition:transform .08s}',
    '.sw-agent[data-m=arrow] .m-arrow,.sw-agent[data-m=cross] .m-cross,.sw-agent[data-m=ibeam] .m-ibeam{display:block}',
    '.sw-agent .m-cross,.sw-agent .m-ibeam{margin:-9px 0 0 -8px}',
    '.sw-agent.press svg{transform:scale(.78) translate(1px,1px)}',
    '.sw-tag{position:absolute;left:18px;top:16px;font:700 10px/1 Inter,sans-serif;padding:3px 7px;border-radius:6px;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.4)}',
    '.sw-box{position:absolute;left:0;top:0;border:1.5px solid #3b82f6;display:none;will-change:transform;border-radius:2px}',
    '.sw-box i{position:absolute;width:7px;height:7px;background:#fff;border:1.5px solid currentColor}',
    '.sw-box i:nth-child(1){left:-4.5px;top:-4.5px}.sw-box i:nth-child(2){right:-4.5px;top:-4.5px}.sw-box i:nth-child(3){left:-4.5px;bottom:-4.5px}.sw-box i:nth-child(4){right:-4.5px;bottom:-4.5px}',
    '.sw-box b{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:7px;color:#fff;font:600 10px/1 Inter,sans-serif;padding:3px 6px;border-radius:4px;white-space:nowrap}',
    '#sw-hud{z-index:5;position:absolute;left:50%;bottom:22px;transform:translate(-50%,30px);opacity:0;display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:14px;background:rgba(24,26,40,.9);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(10px);color:#dfe3ff;font-size:12px;pointer-events:auto;transition:opacity .35s,transform .35s;max-width:calc(100vw - 20px);box-shadow:0 10px 40px rgba(0,0,0,.5)}',
    '#sw-root.on #sw-hud{opacity:1;transform:translate(-50%,0)}',
    '#sw-dots{display:flex}#sw-dots span{width:16px;height:16px;border-radius:50%;border:2px solid #1b1e30;margin-left:-5px}#sw-dots span:first-child{margin-left:0}',
    '#sw-status{white-space:nowrap}#sw-status b{color:#fff}',
    '#sw-bar{width:90px;height:3px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden;flex:none}#sw-fill{display:block;height:100%;width:0;background:linear-gradient(90deg,#6366f1,#f97316,#ffb44a)}',
    '#sw-hud button{all:unset;cursor:pointer;padding:5px 9px;border-radius:8px;background:rgba(255,255,255,.1);color:#fff;font-weight:600;font-size:12px;line-height:1}',
    '#sw-hud button:hover{background:rgba(255,255,255,.2)}#sw-hud button:focus-visible{outline:2px solid #f97316}',
    '#sw-hud button.off{opacity:.55}#sw-hud button{white-space:nowrap}',
    '#sw-launch{all:unset;position:fixed;left:16px;bottom:16px;z-index:1040;display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border-radius:999px;cursor:pointer;color:#fff;font:600 13px/1 Inter,sans-serif;background:rgba(10,13,36,.82);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(8px);box-shadow:0 8px 28px rgba(0,0,0,.45);transition:transform .2s,border-color .2s}',
    '#sw-launch:hover{transform:translateY(-2px);border-color:#f97316}#sw-launch:focus-visible{outline:2px solid #f97316;outline-offset:3px}',
    '#sw-launch svg{width:18px;height:18px}',
    '#sw-launch.hide{display:none}',
    '#sw-log{position:absolute;left:16px;bottom:78px;width:300px;font:500 11px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#aab2d8;display:flex;flex-direction:column;gap:2px;opacity:0;transition:opacity .4s;-webkit-mask-image:linear-gradient(to top,#000 50%,transparent);mask-image:linear-gradient(to top,#000 50%,transparent)}',
    '#sw-root.on #sw-log{opacity:1}',
    '#sw-log div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:swlog .3s ease-out}',
    '#sw-log i{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:7px;vertical-align:middle}',
    '#sw-log em{font-style:normal;color:#fff;margin-right:6px}',
    '@keyframes swlog{from{opacity:0;transform:translateY(6px)}}',
    '#sw-flash{position:absolute;inset:0;opacity:0;pointer-events:none;background:radial-gradient(circle at 50% 45%,rgba(255,176,70,.4),rgba(99,102,241,.14) 45%,transparent 70%)}',
    '#sw-root.flash #sw-flash{animation:swflash 1s ease-out}',
    '@keyframes swflash{0%{opacity:0}18%{opacity:1}100%{opacity:0}}',
    '.sw-caret{display:inline-block;width:0;height:1em;vertical-align:text-bottom;position:relative}',
    '.sw-caret::after{content:"";position:absolute;left:1px;top:.05em;bottom:0;width:2px;background:#f97316;box-shadow:0 0 8px #f97316;animation:swblink .5s steps(1) infinite}',
    '@keyframes swblink{50%{opacity:0}}',
    '@media(max-width:991px){#topnav.navbar,#topnav.navbar.scrolled{padding:10px 0!important;transition:background .3s,border-color .3s!important}#topnav .navbar-toggler{min-width:44px;min-height:44px;transform:none!important;translate:none!important;touch-action:manipulation;-webkit-tap-highlight-color:transparent}}',
    '@media(max-width:600px){#sw-launch span{display:none}#sw-launch{padding:12px}#sw-bar{width:44px}#sw-hud{gap:8px;padding:9px 10px;bottom:12px}#sw-agents-txt,#sw-3d,#sw-log{display:none}.sw-tag{display:none}}'
  ].join('');
  var st = document.createElement('style');
  st.id = 'sw-style';
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- UI ---------- */
  var COLORS = ['#6366f1', '#f97316', '#22d3ee', '#ff4d6d', '#a3e635', '#facc15', '#c084fc', '#38bdf8', '#fb7185', '#34d399'];
  var NAMES = ['Layout', 'Type', 'Color', 'Spacing', 'Motion', 'Assets', 'Icons', 'Grid', 'Shadow', 'Radius', 'Links', 'Forms', 'Depth', 'Light', 'Glass', 'Chrome', 'Scroll', 'Hover', 'Sync'];
  var CURSOR = '<svg viewBox="0 0 24 24"><path d="M3 2l17 8.2-7.2 2.2L10 20z" fill="COL" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  var CURSOR_CROSS = '<svg class="m-cross" viewBox="0 0 24 24"><path d="M12 2.5v19M2.5 12h19" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M12 2.5v19M2.5 12h19" stroke="COL" stroke-width="1.8" stroke-linecap="round" fill="none"/><circle cx="12" cy="12" r="3" fill="none" stroke="#fff" stroke-width="1.2"/></svg>';
  var CURSOR_IBEAM = '<svg class="m-ibeam" viewBox="0 0 24 24"><path d="M8 3h8M8 21h8M12 3v18" stroke="#fff" stroke-width="4.2" stroke-linecap="round" fill="none"/><path d="M8 3h8M8 21h8M12 3v18" stroke="COL" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
  function setMode(ag, m) { if (ag.m !== m) { ag.m = m; ag.node.setAttribute('data-m', m); } }
  function ink(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000) > 150 ? '#0b0d1a' : '#fff';
  }
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  var launch = document.createElement('button');
  launch.id = 'sw-launch';
  launch.type = 'button';
  launch.setAttribute('aria-label', 'Start Swarm Rebuild');
  launch.innerHTML = CURSOR.replace('COL', '#f97316') + '<span>Swarm Rebuild</span>';
  document.body.appendChild(launch);

  var root = document.createElement('div');
  root.id = 'sw-root';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<div id="sw-back"></div><canvas id="sw-fx"></canvas><div id="sw-flash"></div><div id="sw-scanline"></div><div id="sw-core">RNG</div>' +
    '<div id="sw-layer"></div><div id="sw-log"></div>' +
    '<div id="sw-hud" role="toolbar" aria-label="Swarm Rebuild controls">' +
    '<div id="sw-dots"></div>' +
    '<div id="sw-status"><span id="sw-agents-txt"><b id="sw-na">0</b> agents &nbsp;</span><span id="sw-msg">Scanning page...</span><span id="sw-hint"></span><span id="sw-3d"></span></div>' +
    '<div id="sw-bar"><span id="sw-fill"></span></div>' +
    '<button type="button" id="sw-tour" title="Camera follows the swarm">Tour</button>' +
    '<button type="button" id="sw-speed" title="Playback speed">1x</button>' +
    '<button type="button" id="sw-snd" title="Sound on / off">Sound on</button>' +
    '<button type="button" id="sw-x" title="Close" aria-label="Close">&#x2715;</button>' +
    '</div>';
  var $c = {}, $ = function (id) { return $c[id] || ($c[id] = root.querySelector('#' + id)); };
  var fxc = $('sw-fx'), ctx = fxc.getContext('2d');

  /* ---------- state ---------- */
  var S = null;
  var speeds = [1, 2, 4], speedIdx = 0, follow = true;

  /* ---------- sound: synthesized with WebAudio (no files). On by default; browsers only allow audio after the first tap/click/key. ---------- */
  var soundOn = true;
  try { if (localStorage.getItem('rng-sw-sound') === 'off') soundOn = false; } catch (e) {}
  if (!soundOn) { $('sw-snd').classList.add('off'); $('sw-snd').textContent = 'Sound off'; }
  var audio = null, master = null, rev = null, noiseBuf = null, gateAt = {}, drone = null;
  function ac() {
    if (!soundOn) return null;
    try {
      if (!audio) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audio = new AC();
        audio.onstatechange = onAudioState;
        master = audio.createGain(); master.gain.value = 0.6;
        var comp = audio.createDynamicsCompressor(); master.connect(comp); comp.connect(audio.destination);
        var n = Math.floor(audio.sampleRate * 0.6), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0), q;
        for (q = 0; q < n; q++) d[q] = Math.random() * 2 - 1;
        noiseBuf = b;
        // small "room": decaying stereo noise impulse
        var rl = Math.floor(audio.sampleRate * 1.1), ib = audio.createBuffer(2, rl, audio.sampleRate);
        for (var c = 0; c < 2; c++) { var id = ib.getChannelData(c); for (q = 0; q < rl; q++) id[q] = (Math.random() * 2 - 1) * Math.pow(1 - q / rl, 2.6); }
        rev = audio.createConvolver(); rev.buffer = ib;
        var rg = audio.createGain(); rg.gain.value = 0.5; rev.connect(rg); rg.connect(master);
      }
      if (audio.state === 'suspended') { var rp = audio.resume(); if (rp && rp.catch) rp.catch(function () {}); }
      return audio.state === 'running' ? audio : null;
    } catch (e) { return null; }
  }
  function onAudioState() {
    if (!audio || audio.state !== 'running') return;
    var h = document.getElementById('sw-hint'); if (h) h.textContent = '';
    if (S && S.phase === 'build' && !S.finishAt) { sfx.droneStart(); sfx.droneSet(S.p3 || 0); }   // joined late: start the hum now
  }
  // sound starts by itself as soon as the browser allows it: retry quietly until it does
  setInterval(function () { if (soundOn && S && (!audio || audio.state !== 'running')) ac(); }, 350);
  function gate(k, ms) { var n = performance.now(); if (n - (gateAt[k] || 0) < ms) return false; gateAt[k] = n; return true; }
  function out(node, pan, wet) {
    var last = node;
    if (pan !== undefined && audio.createStereoPanner) { var pn = audio.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, pan)); last.connect(pn); last = pn; }
    last.connect(master);
    if (wet) { var w = audio.createGain(); w.gain.value = wet; last.connect(w); w.connect(rev); }
  }
  function panOf(x) { return Math.max(-0.9, Math.min(0.9, (x / Math.max(1, window.innerWidth)) * 2 - 1)); }
  function tone(type, f0, f1, dur, vol, delay, pan, wet) {
    var a = ac(); if (!a) return;
    var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); out(g, pan, wet); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur, vol, freq, q, delay, pan, wet) {
    var a = ac(); if (!a) return;
    var t = a.currentTime + (delay || 0), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); out(g, pan, wet); s.start(t, Math.random() * 0.2); s.stop(t + dur + 0.03);
  }
  var sfx = {
    scan: function (dur) { tone('sawtooth', 90, 1100, dur, 0.04, 0, 0, 0.25); tone('sine', 180, 2400, dur, 0.04, 0, 0, 0.3); noise(dur, 0.05, 2200, 0.8); },
    boom: function () { tone('sine', 110, 38, 0.7, 0.2, 0, 0, 0.35); noise(0.5, 0.07, 300, 0.7, 0, 0, 0.4); },
    whoosh: function (x) { if (!gate('w', 80)) return; noise(0.14, 0.06, 700 + Math.random() * 1000, 1.2, 0, panOf(x)); },
    key: function (nav, x) { if (!gate('k', 30)) return; var pn = panOf(x); noise(0.03, 0.1, nav ? 2200 : 3400, 3, 0, pn); tone('square', (nav ? 200 : 280) + Math.random() * 90, 110, 0.035, 0.025, 0, pn); },
    done: function (i, nav, x) { if (!gate('d', 55)) return; var f = [262, 330, 392, 523, 659][i % 5] * (nav ? 1 : 1.5), pn = panOf(x); tone('triangle', f, f, 0.18, 0.05, 0, pn, 0.35); tone('sine', f * 2, f * 2, 0.12, 0.02, 0, pn, 0.35); },
    finish: function () {
      tone('sine', 90, 36, 0.9, 0.22, 0, 0, 0.4);
      [523, 659, 784, 1047, 1319].forEach(function (f, k) { tone('triangle', f, f, 0.7, 0.06, k * 0.08, (k - 2) * 0.35, 0.5); tone('sine', f * 2, f * 2, 0.5, 0.02, k * 0.08, (k - 2) * 0.35, 0.5); });
      noise(0.8, 0.05, 6000, 0.6, 0.25, 0, 0.5);
    },
    click: function (x) { if (!gate('c', 40)) return; var pn = panOf(x); noise(0.025, 0.09, 4200, 2, 0, pn); tone('square', 900, 420, 0.03, 0.03, 0, pn); },
    back: function (x) { if (!gate('b', 40)) return; noise(0.03, 0.08, 1500, 2, 0, panOf(x)); tone('square', 150, 90, 0.04, 0.025, 0, panOf(x)); },
    on: function () { tone('sine', 520, 780, 0.12, 0.06); },
    // low machine hum that rises while the swarm builds
    droneStart: function () {
      var a = ac(); if (!a || drone) return;
      var o1 = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(), t = a.currentTime;
      o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 55; o2.frequency.value = 55.6; f.type = 'lowpass'; f.frequency.value = 220; f.Q.value = 4;
      lfo.frequency.value = 0.5; lg.gain.value = 70; lfo.connect(lg); lg.connect(f.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 1.2);
      o1.connect(f); o2.connect(f); f.connect(g); out(g, 0, 0.2);
      o1.start(t); o2.start(t); lfo.start(t);
      drone = { o1: o1, o2: o2, lfo: lfo, f: f, g: g };
    },
    droneSet: function (p) {
      if (!drone || !audio) return; var t = audio.currentTime;
      drone.o1.frequency.setTargetAtTime(55 + p * 60, t, 0.3); drone.o2.frequency.setTargetAtTime(55.6 + p * 60.4, t, 0.3);
      drone.f.frequency.setTargetAtTime(220 + p * 900, t, 0.3);
    },
    droneStop: function () {
      if (!drone || !audio) { drone = null; return; }
      var d = drone, t = audio.currentTime; drone = null;
      try { d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(Math.max(0.0001, d.g.gain.value), t); d.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); d.o1.stop(t + 0.7); d.o2.stop(t + 0.7); d.lfo.stop(t + 0.7); } catch (e) {}
    }
  };
  // first tap / click / key unlocks audio (browser rule)
  var unlockEv = ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'];
  function unlock() {
    if (ac()) { unlockEv.forEach(function (ev) { window.removeEventListener(ev, unlock, true); }); var m = document.getElementById('sw-hint'); if (m) m.textContent = ''; }
  }
  unlockEv.forEach(function (ev) { window.addEventListener(ev, unlock, true); });

  var LITE = window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4;
  function set3D(active, p) { window.SWARM3D = { active: active, p: p }; }

  function sizeCanvas() {
    var d = LITE ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    fxc.width = Math.round(innerWidth * d); fxc.height = Math.round(innerHeight * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }

  /* ---------- collect layers ---------- */
  var SKIP = /^(SCRIPT|STYLE|LINK|META|NOSCRIPT|TEMPLATE|HEAD|BR|WBR|TITLE)$/;

  var fixMemo;
  function isFixed(el) {
    if (!el || el === document.body) return false;
    if (fixMemo.has(el)) return fixMemo.get(el);
    var v = getComputedStyle(el).position === 'fixed' || isFixed(el.parentElement);
    fixMemo.set(el, v); return v;
  }
  function collect() {
    fixMemo = new WeakMap();
    var out = [], all = document.body.getElementsByTagName('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (SKIP.test(el.tagName)) continue;
      if (el.closest('#sw-root,#sw-launch,#loader,#curtain,#progress,#glow,#bg3d')) continue;
      if (el.closest('#topnav') && el.matches('#topnav,#topnav .container,#topnav .navbar-collapse,#topnav .navbar-nav,#navToggle,#navToggle *')) continue; // bar + burger stay put and visible
      if (el.closest('#nav') && !el.closest('#nav.open') && window.innerWidth < 992) continue; // closed burger menu
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (getComputedStyle(el).display === 'none') continue;
      var fixed = isFixed(el);
      out.push({
        done: false, nav: !!el.closest('#topnav'), el: el, fixed: fixed, y: fixed ? 0 : r.top + window.pageYOffset, orig: el.style.visibility,
        r: { l: r.left, t: r.top + (fixed ? 0 : window.pageYOffset), w: r.width, h: r.height }
      });
      if (out.length >= 1200) break;
    }
    return out;
  }

  /* ---------- run ---------- */
  function start() {
    if (S) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    var layers = collect();
    if (!layers.length) return;

    document.body.appendChild(root);
    var tn = document.getElementById('topnav');
    $('sw-back').style.clipPath = 'inset(' + Math.ceil(tn ? tn.getBoundingClientRect().bottom : 0) + 'px 0 0 0)';
    sizeCanvas();
    launch.classList.add('hide');
    var layerBox = $('sw-layer');
    layerBox.innerHTML = '';
    var nAgents = Math.max(6, Math.min(LITE ? 8 : 19, Math.round(layers.length / 14)));
    if (LITE && speedIdx === 0) { speedIdx = 1; $('sw-speed').textContent = '2x'; }
    var dots = $('sw-dots'); dots.innerHTML = '';
    for (var d = 0; d < Math.min(4, nAgents); d++) dots.innerHTML += '<span style="background:' + COLORS[d] + '"></span>';
    $('sw-na').textContent = nAgents;

    var agents = [];
    for (var a = 0; a < nAgents; a++) {
      var colr = COLORS[a % COLORS.length];
      var node = document.createElement('div');
      node.className = 'sw-agent';
      node.setAttribute('data-m', 'arrow');
      node.innerHTML = CURSOR.replace('COL', colr).replace('<svg ', '<svg class="m-arrow" ') + CURSOR_CROSS.replace(/COL/g, colr) + CURSOR_IBEAM.replace(/COL/g, colr) + '<span class="sw-tag" style="background:' + colr + ';color:' + ink(colr) + '">' + NAMES[a % NAMES.length] + '</span>';
      var box = document.createElement('div');
      box.className = 'sw-box';
      box.style.borderColor = colr; box.style.color = colr; box.style.background = rgba(colr, 0.09);
      box.innerHTML = '<i></i><i></i><i></i><i></i><b style="background:' + colr + ';color:' + ink(colr) + '"></b>';
      layerBox.appendChild(box); layerBox.appendChild(node);
      agents.push({
        node: node, box: box, label: box.lastChild, col: colr, trail: [], m: 'arrow',
        x: innerWidth / 2 + (Math.random() - 0.5) * 60, y: innerHeight / 2 + (Math.random() - 0.5) * 60,
        ph: Math.random() * 6.28, st: 'scan', task: null, t0: 0, dur: 0, fx: 0, fy: 0
      });
    }

    S = { navCount: layers.filter(function (q) { return q.nav; }).length, layers: layers, agents: agents, sparks: [], rings: [], next: 0, done: 0, phase: 'scan', t: 0, last: performance.now(), raf: 0, scrollTarget: 0, userScrollAt: 0, finishAt: 0, p3: 0 };

    layers.forEach(function (L) { L.el.style.visibility = 'hidden'; });
    set3D(true, 0);

    root.className = 'scan';
    requestAnimationFrame(function () { root.className = 'scan on'; });
    $('sw-msg').textContent = 'Scanning page...';
    sfx.scan(LITE ? 1.8 : 2.8);
    $('sw-hint').textContent = (soundOn && !ac()) ? ' \u00b7 tap for sound' : '';
    $('sw-3d').textContent = '';
    $('sw-fill').style.width = '0%';
    $('sw-tour').textContent = 'Tour';
    $('sw-tour').classList.toggle('off', !follow);
    S.raf = requestAnimationFrame(tick);
  }

  function showNav() {
    var n = document.querySelectorAll('#topnav, #topnav *');
    for (var i = 0; i < n.length; i++) { if (n[i].style.visibility === 'hidden') n[i].style.visibility = ''; }
  }
  function restore() {
    if (!S) return;
    S.layers.forEach(function (L) { endType(L); if (L.drag) L.el.style.clipPath = ''; L.el.style.visibility = L.orig; });
    showNav();
  }

  function stop() {
    if (!S) return;
    cancelAnimationFrame(S.raf);
    sfx.droneStop();
    restore();
    showNav();
    S = null;
    set3D(false, 1);
    try { ctx.clearRect(0, 0, fxc.width, fxc.height); } catch (e) {}
    root.className = '';
    if (root.parentNode) root.parentNode.removeChild(root);
    launch.classList.remove('hide');
  }

  function shake(ag, ax) { var q = S.t * 9 + ag.ph * (ax ? 2.1 : 1); return Math.sin(q * 1.7) * 0.5 + Math.sin(q * 3.3 + 1.3) * 0.28; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  /* viewport rect from the rect cached at scan time (no layout reads while building) */
  function vr(L) {
    var t = L.r.t - (L.fixed ? 0 : S.sy);
    return { left: L.r.l, top: t, width: L.r.w, height: L.r.h, right: L.r.l + L.r.w, bottom: t + L.r.h };
  }
  function claim(ag) {
    if (S.next >= S.layers.length) return false;
    var L = S.layers[S.next++];
    ag.task = L; L.busy = true;
    var r = vr(L);
    ag.sx = ag.x; ag.sy = ag.y;
    L.tp = prepType(L);
    L.drag = !L.tp && !L.nav && typeof L.el.getTotalLength !== 'function' && r.width >= 24 && r.height >= 14;
    ag.fx = L.drag ? r.left + 2 + Math.random() * 4 : r.left + Math.min(r.width, 40) * 0.5 + Math.random() * Math.max(0, Math.min(r.width, 160) - 40);
    ag.fy = L.drag ? Math.max(76, r.top + 2 + Math.random() * 4) : r.top + Math.min(r.height, 24) * 0.5 + Math.random() * Math.max(0, Math.min(r.height, 80) - 24);
    var dx = ag.fx - ag.x, dy = ag.fy - ag.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, side = Math.random() < 0.5 ? -1 : 1;
    var bow = d * (0.07 + Math.random() * 0.15) * side, os = (d > 160 && Math.random() < 0.7) ? Math.min(22, d * 0.035) : 0;
    ag.c1x = ag.x + dx * 0.28 - uy * bow; ag.c1y = ag.y + dy * 0.28 + ux * bow;      // curved, hand-like path (cubic bezier)
    ag.c2x = ag.fx - dx * 0.22 - uy * bow * 0.35; ag.c2y = ag.fy - dy * 0.22 + ux * bow * 0.35;
    ag.ex = ag.fx + ux * os; ag.ey = ag.fy + uy * os;                                  // long moves overshoot a little, then correct
    ag.aimDur = (os ? 0.09 : 0.04) + Math.random() * 0.08;
    var tgt = Math.max(28, Math.min(r.width, r.height, 120));
    ag.dur = Math.max(0.16, Math.min(0.7, 0.13 + 0.07 * Math.log(d / tgt + 1) / Math.LN2)) * (0.9 + Math.random() * 0.25);  // Fitts' law
    ag.t0 = S.t; ag.st = 'fly';
    sfx.whoosh(ag.x);
    if (!L.fixed) {
      var want = L.y - innerHeight * 0.38;
      if (want > S.scrollTarget) S.scrollTarget = want;
    }
    return true;
  }

  function finishFx() {
    var W = innerWidth, H = innerHeight, k, n = LITE ? 30 : 90;
    for (k = 0; k < 3; k++) S.rings.push({ x: W / 2, y: H * 0.45, r: -k * 70, life: 1, col: COLORS[k], big: true });
    for (k = 0; k < n; k++) {
      var a = Math.random() * 6.283, v = 140 + Math.random() * 380;
      S.sparks.push({ x: W / 2, y: H * 0.45, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 1.1, max: 1.1, col: COLORS[k % COLORS.length] });
    }
    root.classList.add('flash');
  }
  function burst(x, y, col) {
    if (S.rings.length < 26) S.rings.push({ x: x, y: y, r: 4, life: 1, col: col });
    if (LITE) return;
    for (var k = 0; k < 9; k++) {
      var a = Math.random() * 6.28, v = 40 + Math.random() * 120;
      S.sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.55, max: 0.55, col: col });
    }
  }

  /* Describe an element like a build log would: tag#id or tag.class */
  function describe(el) {
    var d = el.tagName.toLowerCase();
    if (el.id) return d + '#' + el.id;
    var c = (typeof el.className === 'string' ? el.className : (el.className && el.className.baseVal) || '').trim().split(/\s+/)[0];
    return c ? d + '.' + c : d;
  }

  /* Text-only elements are really typed back in, character by character (layout never shifts). */
  function prepType(L) {
    var el = L.el;
    if (el.id === 'typed' || el.closest('.typed') || el.children.length || /^(SCRIPT|STYLE|TEXTAREA|SELECT|OPTION|INPUT|BUTTON)$/.test(el.tagName)) return null;
    var nodes = el.childNodes;
    if (nodes.length !== 1 || nodes[0].nodeType !== 3 || nodes[0].nodeValue.trim().length < 2) return null;
    return { node: nodes[0], text: nodes[0].nodeValue, a: null, b: null };
  }
  var KEYROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  function nearKey(ch) {                                  // a neighbouring key, like a real mistype
    var lo = ch.toLowerCase(), r, c;
    for (r = 0; r < 3; r++) { c = KEYROWS[r].indexOf(lo); if (c > -1) { var o = KEYROWS[r].charAt(c + (c > 0 && Math.random() < 0.5 ? -1 : 1) || c) || 'e'; return ch === lo ? o : o.toUpperCase(); } }
    return 'e';
  }
  /* typing script: uneven rhythm, pauses after words and punctuation, hesitations and the odd typo that gets backspaced */
  function typeFrames(text) {
    var f = [], n = text.length, i, typoAt = (n > 10 && Math.random() < 0.45) ? 3 + Math.floor(Math.random() * (n - 6)) : -1, tot = 0;
    for (i = 1; i <= n; i++) {
      var w = 0.7 + Math.random() * 0.8, prev = text.charAt(i - 2);
      if (/[\s.,;:!?]/.test(prev)) w += 0.9;
      if (Math.random() < 0.04) w += 1.4;
      if (i - 1 === typoAt && /[A-Za-z]/.test(text.charAt(i - 1))) {
        f.push({ n: i - 1, a: text.slice(0, i - 1) + nearKey(text.charAt(i - 1)), w: w, bad: true });
        f.push({ n: i - 1, a: text.slice(0, i - 1), w: 1.7, back: true });
        w = 0.8;
      }
      f.push({ n: i, a: text.slice(0, i), w: w });
    }
    for (i = 0; i < f.length; i++) { tot += f[i].w; f[i].c = tot; }
    f.tot = tot; return f;
  }
  function beginType(L) {
    var tp = L.tp;
    tp.a = document.createElement('span'); tp.b = document.createElement('span');
    tp.b.style.visibility = 'hidden'; tp.b.textContent = tp.text;
    tp.c = document.createElement('i'); tp.c.className = 'sw-caret'; tp.n = 0;
    tp.frames = typeFrames(tp.text); tp.fi = -1;
    L.el.replaceChild(tp.a, tp.node); L.el.appendChild(tp.c); L.el.appendChild(tp.b);
  }
  function stepType(L, k) {
    var tp = L.tp;
    if (!tp || !tp.a) return;
    var f = tp.frames, want = k * f.tot, fi = Math.max(0, tp.fi);
    while (fi < f.length - 1 && f[fi].c < want) fi++;
    if (k >= 1) fi = f.length - 1;
    if (fi === tp.fi) return;
    var fr = f[fi], x = L.r.l + Math.min(L.r.w, 640) * k;
    if (fr.back) sfx.back(x); else if (fi % 2 === 0 || fr.bad) sfx.key(L.nav, x);
    tp.fi = fi; tp.a.textContent = fr.a; tp.b.textContent = tp.text.slice(fr.n);
  }
  function endType(L) {
    var tp = L.tp;
    if (!tp || !tp.a) return;
    if (tp.a.parentNode === L.el) { L.el.replaceChild(tp.node, tp.a); }
    if (tp.b && tp.b.parentNode === L.el) L.el.removeChild(tp.b);
    if (tp.c && tp.c.parentNode === L.el) L.el.removeChild(tp.c);
    tp.a = tp.b = tp.c = null;
  }

  /* Each kind of layer is built in its own way. */
  function begin(L, dur, sp) {
    var el = L.el, ms = Math.max(240, dur * 1000 / sp * 1.1);
    el.style.visibility = L.orig;
    try {
      if (L.nav) {                                               // navigation: the bar is swept in left to right, parts drop into place
        if (el.id === 'topnav') { el.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: ms * 1.15, easing: 'cubic-bezier(.65,0,.35,1)' }); return; }
        if (typeof el.getTotalLength !== 'function' && !L.tp) {
          el.animate([{ opacity: 0, translate: '0 -14px', scale: '0.85' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' });
          return;
        }
      }
      if (LITE && typeof el.getTotalLength !== 'function') {
        el.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: Math.max(200, ms * 0.6), easing: 'ease-out' });
        return;
      }
      var cs = getComputedStyle(el), noFilter = cs.filter === 'none';
      if (L.drag) {
        el.style.clipPath = 'inset(0 100% 100% 0)';
        if (noFilter) el.animate([{ filter: 'brightness(1.7) blur(6px)' }, { filter: 'brightness(1) blur(0px)' }], { duration: ms, easing: 'ease-out' });
        return;
      }
      if (typeof el.getTotalLength === 'function') {            // svg shape: the outline is drawn, then filled
        var len = el.getTotalLength();
        el.animate([{ strokeDasharray: len, strokeDashoffset: len, fillOpacity: 0 }, { strokeDasharray: len, strokeDashoffset: 0, fillOpacity: 0, offset: 0.7 }, { strokeDasharray: len, strokeDashoffset: 0, fillOpacity: 1 }], { duration: ms, easing: 'ease-out' });
      } else if (/^(IMG|CANVAS|VIDEO|PICTURE)$/.test(el.tagName)) { // images are scanned in top to bottom
        var f1 = { clipPath: 'inset(0 0 100% 0)' }, f2 = { clipPath: 'inset(0 0 0% 0)' };
        if (noFilter) { f1.filter = 'blur(14px) grayscale(1)'; f2.filter = 'blur(0px) grayscale(0)'; }
        el.animate([f1, f2], { duration: ms, easing: 'cubic-bezier(.3,.7,.2,1)' });
      } else if (L.tp) {                                         // text: the box appears, the words are typed in
        el.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 220 / sp, easing: 'ease-out' });
      } else {                                                   // container: grows out from its center
        var a = { clipPath: 'inset(50% 50% 50% 50%)', opacity: 0, scale: '0.94' }, b = { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, scale: '1' };
        if (noFilter) { a.filter = 'brightness(1.8)'; b.filter = 'brightness(1)'; }
        el.animate([a, b], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    } catch (e) {}
  }

  function log(L, ag, kind, extra) {
    var box = $('sw-log');
    if (!box || window.innerWidth < 601) return;
    var row = document.createElement('div'), dot = document.createElement('i'), em = document.createElement('em');
    dot.style.background = ag.col; em.textContent = kind;
    row.appendChild(dot); row.appendChild(em); row.appendChild(document.createTextNode(describe(L.el) + (extra ? ' ' + extra : '')));
    box.appendChild(row);
    while (box.childNodes.length > 7) box.removeChild(box.firstChild);
  }
  function kindOf(L) {
    var el = L.el;
    if (typeof el.getTotalLength === 'function') return 'draw';
    if (/^(IMG|CANVAS|VIDEO|PICTURE)$/.test(el.tagName)) return 'image';
    return L.tp ? 'type' : 'build';
  }

  function draw(p) {
    var W = innerWidth, H = innerHeight, i, g;
    ctx.clearRect(0, 0, W, H);
    if (S.phase === 'scan') {
      var yl = p * (H + 90), sy0 = window.pageYOffset;
      ctx.lineWidth = 1;
      for (i = 0; i < S.layers.length; i++) {
        var L = S.layers[i], t = L.r.t - (L.fixed ? 0 : sy0);
        if (t > yl || t + L.r.h < 0 || t > H) continue;
        var near = Math.max(0, 1 - (yl - t) / 220);
        ctx.strokeStyle = 'rgba(99,140,255,' + (0.16 + near * 0.7) + ')';
        ctx.strokeRect(L.r.l + 0.5, t + 0.5, L.r.w, L.r.h);
        if (near > 0.6) { ctx.fillStyle = 'rgba(99,140,255,' + (near - 0.6) * 0.18 + ')'; ctx.fillRect(L.r.l, t, L.r.w, L.r.h); }
      }
    }
    if (S.phase === 'build') {
      var sy1 = window.pageYOffset;
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(99,140,255,0.2)';
      for (i = 0; i < S.layers.length; i++) {
        var Q = S.layers[i];
        if (Q.done || Q.busy) continue;
        var qt = Q.r.t - (Q.fixed ? 0 : sy1);
        if (qt > H || qt + Q.r.h < 0) continue;
        ctx.strokeRect(Q.r.l + 0.5, qt + 0.5, Q.r.w, Q.r.h);
      }
    }
    // energy beams: every agent is wired to the layer it is building
    if (S.phase === 'build') {
      ctx.lineWidth = 1.4;
      for (i = 0; i < S.agents.length; i++) {
        g = S.agents[i];
        if (g.st !== 'build' || !g.task) continue;
        var bb = vr(g.task), kb = Math.min(1, (S.t - g.t0) / Math.max(0.01, g.dur));
        ctx.strokeStyle = rgba(g.col, 0.22 + 0.25 * Math.sin(S.t * 30 + i));
        ctx.beginPath(); ctx.moveTo(g.x + 3, g.y + 3); ctx.lineTo(Math.max(bb.left, Math.min(bb.right, g.x)), Math.max(bb.top, Math.min(bb.bottom, g.y))); ctx.stroke(); // to the nearest edge of the layer
        // build progress bar along the bottom edge of the layer
        ctx.fillStyle = rgba(g.col, 0.9); ctx.fillRect(bb.left, bb.bottom - 2, bb.width * kb, 2);
      }
    }
    // shockwave rings
    for (i = 0; i < S.rings.length; i++) {
      var rg = S.rings[i]; if (rg.r < 0) continue;
      ctx.strokeStyle = rgba(rg.col, Math.max(0, rg.life) * (rg.big ? 0.7 : 0.55)); ctx.lineWidth = rg.big ? 3 : 1.6;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, 6.283); ctx.stroke();
    }
    // cursor trails
    ctx.lineCap = 'round'; ctx.lineWidth = 2;
    for (i = 0; i < S.agents.length; i++) {
      g = S.agents[i];
      var tr = g.trail;
      for (var k = 1; k < tr.length; k++) {
        ctx.strokeStyle = rgba(g.col, (k / tr.length) * 0.5);
        ctx.beginPath(); ctx.moveTo(tr[k - 1].x + 3, tr[k - 1].y + 3); ctx.lineTo(tr[k].x + 3, tr[k].y + 3); ctx.stroke();
      }
    }
    // sparks
    for (i = 0; i < S.sparks.length; i++) {
      var s = S.sparks[i];
      ctx.fillStyle = rgba(s.col, Math.max(0, s.life / s.max));
      ctx.beginPath(); ctx.arc(s.x, s.y, 2.2 * (s.life / s.max) + 0.4, 0, 6.283); ctx.fill();
    }
  }

  function tick(now) {
    try { tickInner(now); } catch (err) { if (window.console) console.error('swarm', err); stop(); }
  }
  function tickInner(now) {
    if (!S) return;
    var sp = speeds[speedIdx];
    var rdt = Math.min(0.05, (now - S.last) / 1000);
    var dt = rdt * sp;
    S.last = now; S.t += dt;
    var W = innerWidth, H = innerHeight, i, ag, scanP = 0;
    S.sy = window.pageYOffset;

    if (S.phase === 'scan') {
      var dur = LITE ? 1.8 : 2.8;
      scanP = Math.min(1, S.t / dur);
      $('sw-fill').style.width = (scanP * 100) + '%';
      var sl = $('sw-scanline');
      sl.style.opacity = scanP < 1 ? 1 : 0;
      sl.style.top = (scanP * (H + 90) - 90) + 'px';
      if (!LITE && scanP < 1) for (var sp2 = 0; sp2 < 2; sp2++) S.sparks.push({ x: Math.random() * W, y: scanP * (H + 90) + Math.random() * 6, vx: (Math.random() - 0.5) * 70, vy: -40 - Math.random() * 90, life: 0.5, max: 0.5, col: '#ff6b6b' });
      for (i = 0; i < S.agents.length; i++) {
        ag = S.agents[i];
        var ang = S.t * (1.2 + (i % 3) * 0.35) + ag.ph, rad = 38 + (i % 5) * 16 + Math.sin(S.t * 2 + ag.ph) * 10;
        var tx = W / 2 + Math.cos(ang) * rad, ty = H / 2 + Math.sin(ang * 1.1) * rad * 1.2;
        ag.x += (tx - ag.x) * Math.min(1, dt * 6); ag.y += (ty - ag.y) * Math.min(1, dt * 6);
        place(ag, Math.cos(ang + 1.6) * 20);
      }
      if (scanP >= 1) {
        S.phase = 'build'; S.t = 0;
        root.className = 'on';
        $('sw-msg').innerHTML = '<span id="sw-ph">Navigation</span> &middot; <b id="sw-c">0</b> / ' + S.layers.length + ' layers';
        sl.style.opacity = 0;
        S.agents.forEach(function (g, k) { g.st = 'idle'; g.wait = k * 0.05; });
        sfx.boom(); sfx.droneStart();
      }
    } else if (S.phase === 'build') {
      for (i = 0; i < S.agents.length; i++) {
        ag = S.agents[i];
        if (ag.st === 'idle') {
          ag.wait -= dt; ag.x += shake(ag, 0) * 0.3; ag.y += shake(ag, 1) * 0.3;
          if (ag.wait <= 0 && !claim(ag)) { ag.st = 'gone'; }
        } else if (ag.st === 'fly') {
          var k = Math.min(1, (S.t - ag.t0) / ag.dur), e = k * k * k * (10 - 15 * k + 6 * k * k), u = 1 - e;   // minimum-jerk speed profile
          ag.x = u * u * u * ag.sx + 3 * u * u * e * ag.c1x + 3 * u * e * e * ag.c2x + e * e * e * ag.ex + shake(ag, 0) * (1 - e);
          ag.y = u * u * u * ag.sy + 3 * u * u * e * ag.c1y + 3 * u * e * e * ag.c2y + e * e * e * ag.ey + shake(ag, 1) * (1 - e);
          if (k >= 1) { ag.st = 'aim'; ag.t0 = S.t; }
        } else if (ag.st === 'aim') {
          var ka = Math.min(1, (S.t - ag.t0) / ag.aimDur), ea = ease(ka);
          ag.x = ag.ex + (ag.fx - ag.ex) * ea + shake(ag, 0) * 0.6; ag.y = ag.ey + (ag.fy - ag.ey) * ea + shake(ag, 1) * 0.6;
          if (ka >= 1) {
            ag.pressUntil = S.t + 0.14; ag.node.classList.add('press');                  // the "click"
            if (S.rings.length < 30) S.rings.push({ x: ag.x, y: ag.y, r: 2, life: 0.7, col: '#ffffff', spd: 95 });
            sfx.click(ag.x);
            ag.st = 'build'; ag.t0 = S.t;
            var T = ag.task, rr = vr(T);
            setMode(ag, 'arrow'); ag.nextMode = T.tp ? 'ibeam' : (T.drag ? 'cross' : 'arrow');   // after the click the cursor becomes the tool: I-beam to type, crosshair to draw a box
            ag.dur = T.tp ? Math.max(0.32, Math.min(1.9, T.tp.text.trim().length * 0.021)) : (T.drag ? 0.35 + Math.min(0.75, (rr.width * rr.height) / 450000) : 0.18 + Math.min(0.42, (rr.width * rr.height) / 700000));
            if (T.nav) ag.dur = ag.dur * 2.2 + 0.3;   // the navigation is built slowly so the swarm can be seen doing it
            if (T.tp) beginType(T);
            begin(T, ag.dur, sp);
            ag.desc = describe(T.el);
            ag.label.textContent = ag.desc + ' · ' + Math.round(rr.width) + ' × ' + Math.round(rr.height);
            ag.box.style.display = 'block';
          }
        } else if (ag.st === 'build') {
          var rb = vr(ag.task), dgl = ag.task.drag, kk0 = Math.min(1, (S.t - ag.t0) / ag.dur), ed0 = dgl ? ease(kk0) : 1;
          ag.box.style.width = (rb.width * ed0) + 'px'; ag.box.style.height = (rb.height * ed0) + 'px';
          ag.box.style.transform = 'translate(' + rb.left + 'px,' + rb.top + 'px)';
          if (dgl) { ag.label.textContent = ag.desc + ' · ' + Math.round(rb.width * ed0) + ' × ' + Math.round(rb.height * ed0); var cp = ((1 - ed0) * 100).toFixed(1) + '%'; ag.task.el.style.clipPath = 'inset(0 ' + cp + ' ' + cp + ' 0)'; }
          var kk = Math.min(1, (S.t - ag.t0) / ag.dur);
          if (ag.task.tp) {
            stepType(ag.task, kk);
            ag.x += (rb.left + Math.min(rb.width, 640) * kk + 6 - ag.x) * Math.min(1, dt * 14);
            ag.y += (rb.top + Math.min(rb.height, 40) * 0.6 - ag.y) * Math.min(1, dt * 14);
          } else if (dgl) {   // the cursor drags a rectangle open from corner to corner, the element appears inside it
            var ed = ease(kk), dxm = Math.max(10, Math.min(W - 10, rb.left + rb.width * ed)), dym = Math.max(70, Math.min(H - 10, rb.top + rb.height * ed));
            ag.x += (dxm - ag.x) * Math.min(1, dt * 16) + shake(ag, 0) * 0.3; ag.y += (dym - ag.y) * Math.min(1, dt * 16) + shake(ag, 1) * 0.3;
          } else { ag.x += shake(ag, 0) * 0.4; ag.y += shake(ag, 1) * 0.4; }
          if (kk >= 1) {
            var DT = ag.task;
            endType(DT);
            if (DT.drag) DT.el.style.clipPath = '';
            log(DT, ag, kindOf(DT), DT.tp ? DT.tp.text.trim().length + ' chars' : Math.round(rb.width) + '×' + Math.round(rb.height));
            DT.done = true; DT.busy = false;
            burst(Math.max(rb.left + 4, Math.min(rb.right, ag.x)), Math.max(rb.top + 4, Math.min(rb.bottom, ag.y)), ag.col);
            sfx.done(S.done, DT.nav, ag.x);
            S.done++;
            ag.box.style.display = 'none'; ag.task = null; ag.st = 'idle'; ag.nextMode = null; setMode(ag, 'arrow'); ag.wait = Math.random() < 0.08 ? 0.25 + Math.random() * 0.2 : 0.03 + Math.random() * 0.14;   // short human pause between jobs
          }
        } else if (ag.st === 'gone') {
          ag.x += (W * 0.5 + Math.cos(ag.ph) * W * 0.6 - ag.x) * dt * 1.2;
          ag.y += (-60 - ag.y) * dt * 1.2;
          ag.node.style.opacity = Math.max(0, parseFloat(ag.node.style.opacity || 1) - dt * 1.2);
        }
        if (ag.pressUntil && S.t > ag.pressUntil) { ag.pressUntil = 0; ag.node.classList.remove('press'); if (ag.st === 'build' && ag.nextMode) setMode(ag, ag.nextMode); }
        if (ag.st !== 'scan') place(ag, 0);
      }
      var phTxt = S.done < S.navCount ? 'Navigation' : 'Page', phEl = document.getElementById('sw-ph');
      if (phEl && S.phTxt !== phTxt) { S.phTxt = phTxt; phEl.textContent = phTxt; }
      var prog = S.done / S.layers.length;
      var pct = Math.round(prog * 100);
      if (pct !== S.pct) {
        S.pct = pct;
        var c = document.getElementById('sw-c');
        if (c) c.textContent = S.done;
        $('sw-fill').style.width = pct + '%';
        $('sw-3d').innerHTML = ' &middot; 3D <b>' + pct + '%</b>';
      }
      // the 3D scene is rebuilt in step with the page
      S.p3 = prog; if (gate('dr', 250)) sfx.droneSet(prog);
      set3D(true, prog);

      if (S.done >= S.layers.length && !S.finishAt) {
        S.finishAt = S.t;
        sfx.finish(); sfx.droneStop(); finishFx();
        restore();
        set3D(true, 1);
        $('sw-msg').innerHTML = 'Rebuild complete &middot; <b>' + S.layers.length + '</b> layers';
        $('sw-3d').textContent = ' + 3D';
        $('sw-tour').textContent = 'Replay';
        $('sw-tour').classList.remove('off');
        $('sw-fill').style.width = '100%';
        var run = S;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(function () {
          if (S !== run) return;
          root.style.transition = 'opacity .6s'; root.style.opacity = '0';
          setTimeout(function () {
            if (S !== run) return;
            root.style.opacity = ''; root.style.transition = '';
            stop();
          }, 650);
        }, 1500);
      }
    }

    // trails + sparks bookkeeping
    for (i = 0; i < S.agents.length; i++) {
      ag = S.agents[i];
      ag.trail.push({ x: ag.x, y: ag.y });
      var maxT = LITE ? 0 : ((ag.st === 'fly' || ag.st === 'scan') ? 14 : 3);
      while (ag.trail.length > maxT) ag.trail.shift();
    }
    for (i = S.sparks.length - 1; i >= 0; i--) {
      var sk = S.sparks[i];
      sk.life -= rdt; sk.x += sk.vx * rdt; sk.y += sk.vy * rdt; sk.vy += 220 * rdt;
      if (sk.life <= 0) S.sparks.splice(i, 1);
    }
    for (i = S.rings.length - 1; i >= 0; i--) {
      var rn = S.rings[i];
      rn.r += (rn.spd || (rn.big ? 620 : 150)) * rdt; if (rn.r > 0) rn.life -= rdt * (rn.big ? 0.8 : 1.9);
      if (rn.life <= 0) S.rings.splice(i, 1);
    }
    draw(scanP);

    // camera follow (Tour)
    if (follow && S.phase === 'build' && !S.finishAt && now - S.userScrollAt > 1800) {
      var maxS = Math.max(0, document.documentElement.scrollHeight - H);
      var tgt = Math.max(0, Math.min(maxS, S.scrollTarget));
      var cur = window.pageYOffset, diff = tgt - cur;
      if (Math.abs(diff) > 1) window.scrollTo({ top: cur + diff * Math.min(1, dt * 4), behavior: 'instant' });
    }

    S.raf = requestAnimationFrame(tick);
  }

  function place(ag, tilt) {
    ag.node.style.transform = 'translate3d(' + ag.x.toFixed(1) + 'px,' + ag.y.toFixed(1) + 'px,0) rotate(' + (tilt || 0).toFixed(0) + 'deg)';
  }

  /* ---------- controls ---------- */
  launch.addEventListener('click', start);
  $('sw-x').addEventListener('click', stop);
  $('sw-speed').addEventListener('click', function () {
    speedIdx = (speedIdx + 1) % speeds.length;
    this.textContent = speeds[speedIdx] + 'x';
  });
  $('sw-snd').addEventListener('click', function () {
    soundOn = !soundOn;
    try { localStorage.setItem('rng-sw-sound', soundOn ? 'on' : 'off'); } catch (e) {}
    this.classList.toggle('off', !soundOn);
    this.textContent = soundOn ? 'Sound on' : 'Sound off';
    if (soundOn) { ac(); sfx.on(); }
  });
  $('sw-tour').addEventListener('click', function () {
    if (S && S.finishAt) { stop(); start(); return; }
    follow = !follow;
    this.classList.toggle('off', !follow);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S) stop(); });
  ['wheel', 'touchmove', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (S) S.userScrollAt = performance.now(); }, { passive: true });
  });
  window.addEventListener('resize', function () { if (S) sizeCanvas(); });
  window.addEventListener('pagehide', function () { if (S) { restore(); set3D(false, 1); } });
  window.addEventListener('pageshow', function () { if (!S) showNav(); });
  window.addEventListener('error', function () { if (S) stop(); });

  /* ---------- automatic start ---------- */
  function auto() { setTimeout(function () { if (!S) start(); }, 1100); }
  if (document.readyState === 'complete') auto(); else window.addEventListener('load', auto);
})();
