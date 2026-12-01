/* Event Horizon: how the game is running on each player's phone (2026-11-29).
   Every 10 s of real play it sends frame rate, stutters, the rough device, screen and the game's own errors
   to https://beelink.tailcc6b31.ts.net/eh-health (server: board/eh-health.py). Nothing else: no battery, no location.
   Shown on the admin dashboard (tailnet only). Loaded after eh-social.js. */
(function () {
  // computer players and automated browsers send nothing, so the dashboard shows real phones only:
  // ?nohealth=1, localStorage eh-nohealth=1, or a driven browser (navigator.webdriver) unless a test sets EH_HEALTH_API
  let off = /[?&]nohealth=1/.test(location.search) || navigator.webdriver && !window.EH_HEALTH_API;
  try { off = off || localStorage.getItem('eh-nohealth') === '1'; } catch (e) {}
  if (off) return;
  const API = window.EH_HEALTH_API || 'https://beelink.tailcc6b31.ts.net/eh-health/api/report';
  const G = () => window.EHG;
  let pid = ''; try { pid = localStorage.getItem('eh-pid') || ''; } catch (e) {}
  const sess = Math.random().toString(36).slice(2, 12);

  // ---- rough device, from what the browser already tells every website ----
  const ua = navigator.userAgent || '';
  function device() {
    let os = 'Other', br = 'Other', m;
    if (/iPhone/.test(ua)) os = 'iPhone'; else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) os = 'iPad';
    else if ((m = ua.match(/Android (\d+)/))) os = 'Android ' + m[1]; else if (/Windows/.test(ua)) os = 'Windows'; else if (/Mac OS X/.test(ua)) os = 'Mac';
    else if (/CrOS/.test(ua)) os = 'Chromebook'; else if (/Linux/.test(ua)) os = 'Linux';
    if ((m = ua.match(/OS (\d+)_/)) && /iPhone|iPad/.test(os)) os += ' iOS ' + m[1];
    if ((m = ua.match(/(?:CriOS|Chrome)\/(\d+)/)) && !/Edg|OPR|SamsungBrowser/.test(ua)) br = 'Chrome ' + m[1];
    else if ((m = ua.match(/SamsungBrowser\/(\d+)/))) br = 'Samsung ' + m[1];
    else if ((m = ua.match(/Edg\w*\/(\d+)/))) br = 'Edge ' + m[1];
    else if ((m = ua.match(/(?:Firefox|FxiOS)\/(\d+)/))) br = 'Firefox ' + m[1];
    else if ((m = ua.match(/Version\/(\d+).*Safari/))) br = 'Safari ' + m[1];
    if (navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)) br += ' (home screen)';
    return { os, br, cores: navigator.hardwareConcurrency || 0, mem: navigator.deviceMemory || 0,
             scr: `${screen.width}x${screen.height}@${(window.devicePixelRatio || 1).toFixed(2).replace(/\.?0+$/, '')}` };
  }

  // ---- screen refresh rate (measured once, from the browser's own frame clock) ----
  let hz = 0;
  (function measure() { let n = 0, t0 = 0; const f = t => { if (!t0) t0 = t; if (++n < 61) requestAnimationFrame(f); else hz = Math.round(60000 / (t - t0)); }; requestAnimationFrame(f); })();

  // ---- frames the game actually drew, while playing (not paused, not hidden) ----
  let win = [], run = { n: 0, dt: 0, long: 0, worst: 0, sum2: 0 }, lastT = 0;
  function onFrame() {
    const now = performance.now(), g = G();
    const playing = g && g.mode && g.mode() === 'g3' && !document.hidden;
    if (playing && lastT && now - lastT < 1000) {
      const d = now - lastT; win.push(d);
      run.n++; run.dt += d; if (d > 50) run.long++; if (d > run.worst) run.worst = d;
    }
    lastT = playing ? now : 0;
  }
  let theirs = null;                                  // eh-social.js uses the same hook: call it too
  function mine() { onFrame(); if (theirs) try { theirs(); } catch (e) {} }
  function hook() { if (window.EH_onRender !== mine) { theirs = window.EH_onRender || null; window.EH_onRender = mine; } }
  hook(); setInterval(hook, 1000);

  // ---- the game's own errors (other sites' scripts and browser add-ons are left out) ----
  const errs = [];
  function ours(src) { return !src || src.startsWith(location.origin) || /\/(eh-|tone|three)[\w.-]*\.js/.test(src); }
  function addErr(msg, src, line) {
    if (!ours(src)) return;
    const file = (src || '').split('/').pop().split('?')[0];
    const e = (String(msg || 'error').slice(0, 200) + (file ? ` (${file}:${line || 0})` : '')).replace(/https?:\/\/\S+/g, '');
    if (errs.length < 10 && !errs.includes(e)) errs.push(e);
  }
  addEventListener('error', ev => { if (ev && ev.message) addErr(ev.message, ev.filename, ev.lineno); });
  addEventListener('unhandledrejection', ev => { const r = ev && ev.reason; addErr('promise: ' + (r && (r.message || r) || '?'), r && r.stack && (r.stack.match(/https?:\/\/[^\s)]+\.js/) || [''])[0], 0); });

  function pct(a, p) { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }
  function send(kind, extra) {
    const g = G(); const live = g && g.live ? g.live() : null;
    let name = ''; try { name = localStorage.getItem('eh-name') || ''; } catch (e) {}
    const body = Object.assign({ kind, pid, name, sess, v: g ? g.v : '', d: device(), hz, t: live ? live.t : 0, lvl: live ? live.lvl : 0,
                                 errs: errs.splice(0) }, extra);
    try { fetch(API, { method: 'POST', body: JSON.stringify(body), keepalive: true, mode: 'cors', headers: { 'Content-Type': 'text/plain' } }).catch(() => {}); } catch (e) {}
  }
  let wasPlaying = false, started = false;
  const IN_RUN = ['g3', 'g3level', 'g3chest', 'g3pause'];
  setInterval(() => {
    const g = G(); const live = g && g.mode && IN_RUN.includes(g.mode()) ? g.live() : null;
    if (!started && g) { started = true; send('open', {}); }
    if (live && win.length >= 20) {
      const sum = win.reduce((a, b) => a + b, 0);
      send('tick', { fps: +(1000 * win.length / sum).toFixed(1), p50: +pct(win, .5).toFixed(1), p95: +pct(win, .95).toFixed(1),
                     worst: +Math.max(...win).toFixed(0), long: win.filter(d => d > 50).length, frames: win.length });
      win = [];
    } else if (errs.length) send('err', {});
    if (wasPlaying && !live && run.n) {               // the run just ended: one summary
      send('end', { fps: +(1000 * run.n / run.dt).toFixed(1), long: run.long, worst: +run.worst.toFixed(0), frames: run.n });
      run = { n: 0, dt: 0, long: 0, worst: 0 };
    }
    wasPlaying = !!live;
  }, 10000);
  function endNow() {                                 // the page is closed or put away mid-run: send what we have
    if (!run.n) return;
    send('end', { fps: +(1000 * run.n / run.dt).toFixed(1), long: run.long, worst: +run.worst.toFixed(0), frames: run.n, closed: 1 });
    run = { n: 0, dt: 0, long: 0, worst: 0 }; wasPlaying = false;
  }
  addEventListener('pagehide', endNow);
})();
