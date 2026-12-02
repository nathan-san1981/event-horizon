/* Event Horizon together: chat, watching, tournaments, dares.
   - One small chat for everybody who plays, and a list of who is playing right now.
   - 👀 Watch: see somebody's game live (a small picture about twice a second, sent only while somebody is watching).
     Chat shows along the bottom-left for the player and for everybody watching (like a stream chat); watchers type over the game and cheer with emoji, and every watcher sees the cheers.
   - 🏁 Tournament: anybody starts one (longest alive, most kills, 3-minute sprint, highest level). Every run begun before the clock
     runs out counts, your best run is your score, the winner gets a 🏆 on the leaderboard.
   - ⚔️ Challenge: "beat my time" at one player or everyone, or chase somebody's time. Settled when a time is posted, or after 24 hours.
   "Chat & watching: on/off" is in the pause menu. Loaded after eh-board.js. The game gives it window.EHG.live() and nothing else. */
const BOTSTY = {nova:'all-out attack',comet:'gem chaser',halo:'careful survivor',orbit:'circles the swarm'};      // 2026-12-01, Nathan: computer players show their strategy in their name
(function () {
  const Q = new URLSearchParams(location.search), testB = Q.get('board') || '', SEE = Q.get('see') || '';     // SEE: this page is one tile of the wall (wall.html), showing that one live game
  const API = (/^http:\/\/127\.0\.0\.1:\d+$/.test(testB) ? testB : (window.EH_BOARD || 'https://beelink.tailcc6b31.ts.net/eh-board')) + '/api';
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(36).padStart(2, '0')).join('');
  let pid = ls.get('eh-pid'); if (!pid) { pid = rnd(12).slice(0, 20); ls.set('eh-pid', pid); }
  const wid = rnd(8).slice(0, 12);                       // who I am as a watcher (not my player key)
  const on = () => !!SEE || ls.get('eh-social') !== 'off';
  const E = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tm = t => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const left = s => s >= 7200 ? Math.round(s / 3600) + ' h' : s >= 3600 ? '1 h ' + Math.floor((s - 3600) / 60) + ' min' : s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + ' s';
  const charE = id => { try { const c = window.EHG.chars.find(c => c.id === id); return c ? c.e : ''; } catch (e) { return ''; } };
  const mode = () => { try { return window.EHG.mode(); } catch (e) { return ''; } };
  const playing = () => /^(g3|g3level|g3chest|g3pause)$/.test(mode());
  const myName = () => ls.get('eh-name') || '';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const KINDS = { time: ['⏱', 'Last the longest', 'Longest time alive in one run.'], kills: ['💀', 'Most kills', 'Most monsters killed in one run.'],
    sprint: ['⚡', '3-minute sprint', 'Most kills in the first 3 minutes of a run.'], level: ['🪜', 'Highest level', 'Highest level reached in one run.'] };
  const LENS = [[10, '10 min'], [30, '30 min'], [60, '1 hour'], [1440, 'All day']];
  const fmtV = (k, v) => k === 'time' ? tm(v) : k === 'level' ? 'LV ' + v : Number(v).toLocaleString() + ' 💀';
  async function call(path, body) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(API + path, body ? { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain' }, signal: ctl.signal } : { signal: ctl.signal, cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'The chat is not answering.');
      return j;
    } catch (e) { throw new Error(e.name === 'AbortError' || e instanceof TypeError ? 'The chat is offline right now.' : e.message); }
    finally { clearTimeout(to); }
  }

  const css = document.createElement('style');
  css.textContent = `
  .sc{display:flex;flex-direction:column;gap:10px;text-align:left}
  .sc h3{font-family:var(--display);font-weight:800;font-size:20px;margin:0;text-align:center}
  .sc h4{margin:4px 0 0;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);font-weight:600}
  .sc .rows{display:flex;flex-direction:column;gap:6px}
  .sc .row{display:grid;grid-template-columns:1.6em 1fr auto auto;gap:8px;align-items:center;padding:8px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.03);font-size:15px}
  .sc .row.me{background:rgba(127,227,255,.14);box-shadow:inset 3px 0 0 var(--cold)}
  .sc .row .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sc .row .st{color:var(--dim);font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}
  .sc .row .st b{color:var(--ink);font-size:15px}
  .sc .row button,.sc .ask button,.sc .gold{border-radius:999px;padding:8px 14px;border:0;background:var(--disk);color:#1a0d00;font-weight:600;font-size:14px}
  .sc .row button.alt{background:none;border:1px solid var(--line);color:var(--ink)}
  .sc .box{border:1px solid var(--line);border-radius:12px;background:rgba(255,196,107,.06);padding:10px 12px;display:flex;flex-direction:column;gap:8px}
  .sc .box .hd{font-size:15px;font-weight:600;text-align:center}
  .sc .box .hd small{display:block;font-weight:400;color:var(--dim);font-size:13px}
  .sc .pick{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
  .sc .pick button{border-radius:999px;padding:7px 12px;border:1px solid var(--line);background:none;color:var(--ink);font-size:14px}
  .sc .pick button[aria-pressed="true"]{background:var(--cold);color:#04121a;border-color:var(--cold);font-weight:600}
  .sc ul{list-style:none;margin:0;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.03);height:30dvh;min-height:120px;overflow-y:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:5px;font-size:15px;line-height:1.35}
  .sc ul li{overflow-wrap:anywhere}
  .sc ul li.sys{color:var(--disk);font-size:14px}
  .sc ul b{color:var(--cold);font-weight:600}
  .sc ul i{color:var(--dim);font-style:normal;font-size:11px;margin-left:6px}
  .sc .msg{font-size:14px;color:var(--dim);margin:0;text-align:center;line-height:1.45}
  .sc .msg b{color:var(--ink)}
  .sc .ask{display:flex;gap:8px}
  .sc input,#scWatch input{flex:1;min-width:0;font:inherit;font-size:16px;color:var(--ink);background:rgba(255,255,255,.08);border:1px solid var(--line);border-radius:999px;padding:10px 15px;-webkit-user-select:text;user-select:text}
  .sc input:focus,#scWatch input:focus{outline:2px solid var(--cold);outline-offset:1px}
  .sc .link{background:none;border:0;color:var(--cold);font-size:13px;padding:2px;text-decoration:underline}
  #scView{background:rgba(5,4,10,.94)}
  #scView .card{max-height:calc(100dvh - 40px);overflow-y:auto;-webkit-overflow-scrolling:touch}
  .scFeed{display:flex;flex-direction:column;gap:3px;pointer-events:none;font-size:14px;line-height:1.3;width:min(72vw,330px);align-items:flex-start}
  .scFeed div{background:rgba(5,4,10,.62);color:#fff;padding:3px 9px;border-radius:9px;max-width:100%;overflow-wrap:anywhere;opacity:.96;transition:opacity 1.2s;text-align:left;text-shadow:0 1px 2px #000;animation:scIn .25s ease-out}
  @keyframes scIn{from{transform:translateX(-12px);opacity:0}}
  .scFeed div.old{opacity:0}
  .scFeed div.rx{order:-1;font-size:19px;letter-spacing:2px;animation:none}
  .scFeed div.rx small{font-size:12px;color:#cfc6e6;letter-spacing:0;margin-left:4px}
  #scWatch .emo.cool button{opacity:.35}
  .scFeed b{color:#7fe3ff;font-weight:700}
  #scFeed{position:fixed;left:calc(8px + env(safe-area-inset-left));bottom:calc(64px + env(safe-area-inset-bottom));z-index:55}
  #scFx{position:fixed;inset:0;z-index:76;pointer-events:none;overflow:hidden}
  #scFx span{position:absolute;bottom:16%;font-size:34px;animation:scUp 2.4s ease-out forwards;text-align:center}
  #scFx span small{display:block;font-size:11px;color:#ece6f7;background:rgba(5,4,10,.5);border-radius:6px;padding:0 5px}
  @keyframes scUp{0%{transform:translateY(0) scale(.6);opacity:0}15%{opacity:1;transform:translateY(-20px) scale(1.15)}100%{transform:translateY(-44vh) scale(1);opacity:0}}
  #scWatch{position:fixed;inset:0;z-index:74;background:#05040a;display:flex;flex-direction:column;color:var(--ink)}
  #scWatch .pic{flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}
  #scWatch img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0}
  #scWatch .top{position:absolute;top:0;left:0;right:0;display:flex;gap:8px;align-items:center;padding:calc(8px + env(safe-area-inset-top)) 10px 14px;background:linear-gradient(rgba(5,4,10,.85),rgba(5,4,10,0));font-size:14px;z-index:6}
  #scWatch .top button{border-radius:999px;border:1px solid var(--line);background:rgba(5,4,10,.6);color:var(--ink);padding:7px 13px;font-size:14px;white-space:nowrap}
  #scWatch .top span{flex:1;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #scWatch .note{z-index:4;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--dim);font-size:15px;text-align:center;padding:20px}
#scWatch .endc{background:rgba(14,10,30,.88);border:1px solid var(--line);border-radius:16px;padding:18px 18px 14px;color:var(--ink);line-height:1.5;max-width:320px}
#scWatch .endc .eb{display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap}
#scWatch .endc button{border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.08);color:var(--ink);padding:9px 14px;font-size:14px}
  #scWatch .scFeed{position:absolute;left:calc(8px + env(safe-area-inset-left));bottom:10px;z-index:5;font-size:15px}
  #scWatch .emo{display:flex;gap:2px;padding:2px 6px;background:rgba(5,4,10,.92);overflow-x:auto;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;scroll-snap-type:x proximity;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}
  #scWatch .emo::-webkit-scrollbar{display:none}
  #scWatch .emo button{flex:0 0 auto;background:none;border:0;font-size:27px;padding:5px 7px;scroll-snap-align:start;line-height:1}
  .scE{width:1.1em;height:1.1em;vertical-align:-.18em}
  .scFeed .rx img.scE{width:1.7em;height:1.7em;vertical-align:-.45em;margin:-4px 0}   /* the drawn turd: its picture has empty space around it */
  #scWatch img.scE,#scWatch.mir img.scE{position:static;display:inline-block;width:1.1em;height:1.1em;opacity:1}   /* not the watch-picture rule above */
  .scFeed .em{font-size:19px;vertical-align:-2px}
  #scWatch.mir,#scWatch.mir .pic{background:transparent}
  #scWatch.mir img{display:none}
  #scWatch.mir .top{background:none;top:calc(36px + env(safe-area-inset-top));padding:0 10px;align-items:flex-start;text-shadow:0 1px 3px #000;pointer-events:none}
  #scWatch.mir .top button{pointer-events:auto}
  #scWatch.mir .top span{margin-top:40px;text-align:right;font-size:13px}
  #scWatch.mir #scWNext{margin-top:34px}
  /* 2026-11-30 (Nathan: "there's no back button when watching someone" / "how do i get out of it"): ✕ and the sound button also sit
     at the start of the bottom bar, which is solid and in the page's own flow, so nothing in the game can cover them */
  #scWatch .bar button.wx{flex:0 0 auto;min-width:44px;padding:8px 11px;background:rgba(236,230,247,.14);color:var(--ink);font-size:17px;border:1px solid var(--line)}
  #scWatch .bar input{min-width:0}
  #scWatch .top button[data-sc="back"]{background:rgba(5,4,10,.82);border-color:rgba(236,230,247,.45);font-weight:600}
  body.ehWatch #g3pause,body.ehWatch .g3dil{visibility:hidden}
  body.ehWatch #g3sup{display:none}
  #scWatch.mir .note{color:#fff;font-weight:600;text-shadow:0 2px 8px #000}
  #scWatch.mir.done .pic{background:rgba(5,4,10,.82)}
  body.ehWall #scWatch .emo,body.ehWall #scWatch form.bar,body.ehWall #scWatch [data-sc="back"],body.ehWall #scWatch [data-sc="wsnd"],body.ehWall #scWNext,body.ehWall #scBtn{display:none!important}
  body.ehWall #scWatch .top span{margin-left:auto}
  body.ehWall #scWSnd{display:none!important}
  #scWallSnd{position:fixed;left:10px;bottom:10px;z-index:90;font-size:20px;opacity:.75;text-shadow:0 1px 4px #000;pointer-events:none}
  #scWatch.mir .emo,#scWatch.mir .bar{background:rgba(5,4,10,.95)}
  #scWatch .bar{display:flex;gap:6px;padding:4px 8px calc(8px + env(safe-area-inset-bottom));background:rgba(5,4,10,.92)}
  #scWatch .bar button{border-radius:999px;padding:8px 14px;border:0;background:var(--disk);color:#1a0d00;font-weight:600;font-size:14px}
  [data-sc="open"] i{display:block;font-style:normal;color:var(--disk);font-size:12px;line-height:1.2}
  [data-sc="open"] i:empty{display:none}
  .lb li[data-sc="row"]{cursor:pointer}
  #start #lbBtn,#start #scBtn,#start #hsBtn{background:rgba(5,4,10,.62)}
  .lb .cup{color:var(--disk);font-size:13px;margin-left:5px}
  `;
  document.head.appendChild(css);

  /* ---- the feed: a few faint lines that fade out by themselves ---- */
  /* cheers: the watchers' emoji bar scrolls sideways; 'turd' is a drawn picture, the rest are plain emoji (the server keeps the same list) */
  const EMOS = ['🔥', '👏', '😂', '🤣', '😱', '🤯', '💀', '❤️', '🚀', '🐐', '💯', '🎉', '🙏', '🫡', '🥶', '🥵', '😭', '🫠', '🤡', '🥴', '🗿', '🐔', '🦍', '😈', '👹', '🤢', '🤮', '💩', 'turd', '💨', '🦨', '🧻', '🍆', '💦', '🍑', '🍌', '🌭', '🖕', '🪦', '⚰️'];
  const TURD = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="a" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#9a6a3a"/><stop offset=".55" stop-color="#5e3a1a"/><stop offset="1" stop-color="#2e1a08"/></radialGradient></defs><ellipse cx="32" cy="58" rx="26" ry="4" fill="#000" opacity=".35"/><path d="M8 52c0-7 7-9 13-9h22c7 0 13 2 13 9 0 4-4 6-9 6H17c-5 0-9-2-9-6z" fill="url(#a)"/><path d="M14 43c0-6 6-8 11-8h15c6 0 10 2 10 8 0 3-4 5-8 5H21c-4 0-7-2-7-5z" fill="url(#a)"/><path d="M20 35c0-5 5-7 9-7h7c5 0 8 3 7 7-1 2-3 3-6 3H25c-3 0-5-1-5-3z" fill="url(#a)"/><path d="M28 28c-1-5 2-9 6-12 1 3 5 5 5 9 0 2-2 4-5 4h-3c-2 0-3 0-3-1z" fill="url(#a)"/><g fill="#c9925a" opacity=".55"><ellipse cx="20" cy="47" rx="6" ry="1.3"/><ellipse cx="24" cy="38" rx="5" ry="1.1"/><ellipse cx="30" cy="31" rx="3" ry=".9"/><circle cx="44" cy="53" r="1"/><circle cx="38" cy="45" r=".8"/></g><g fill="none" stroke="#9fbf3a" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M12 30c-3-4 3-6 0-10"/><path d="M52 28c-3-4 3-6 0-10"/><path d="M33 12c-3-3 2-5 0-8"/></g><g fill="#111"><ellipse cx="47" cy="17" rx="3" ry="2"/><ellipse cx="45" cy="15" rx="2" ry="1.2" fill="#cfe" opacity=".7"/><ellipse cx="49" cy="15" rx="2" ry="1.2" fill="#cfe" opacity=".7"/></g></svg>');
  const emH = e => e === 'turd' ? `<img class="scE" src="${TURD}" alt="turd">` : esc(e);
  function feedAdd(box, name, text, html) {
    if (!box) return; const d = document.createElement('div'); d.innerHTML = (name ? `<b>${esc(name)}</b> ` : '') + (html || esc(text)); box.appendChild(d);
    for (let l = box.querySelectorAll(':scope>div:not(.rx)'); l.length > 5; l = box.querySelectorAll(':scope>div:not(.rx)')) l[0].remove();   // 5 chat lines + the one emoji line
    setTimeout(() => d.classList.add('old'), 15000); setTimeout(() => d.remove(), 16400);
  }
  /* All emoji on the player's screen share ONE line in the chat corner, so they never push chat off (tested 2026-11-29:
     at 1 emoji a second as separate lines, chat lines lasted under 5 s and some were never seen). The line shows the
     last 5, at most one new one every 0.8 s, and counts the rest; it fades 6 s after the last cheer. */
  const RX = { el: null, list: [], n: 0, shownAt: 0, t: 0, hide: 0 };
  function reactAdd(em) {
    const now = Date.now(); RX.n++;
    if (now - RX.shownAt >= 800) { RX.shownAt = now; RX.list.push(em); RX.list = RX.list.slice(-5); }
    if (!RX.el || !RX.el.isConnected) { RX.el = document.createElement('div'); RX.el.className = 'rx'; feed.appendChild(RX.el); RX.n = 1; }
    RX.el.classList.remove('old'); RX.el.innerHTML = RX.list.map(emH).join('') + (RX.n > RX.list.length ? `<small>×${RX.n}</small>` : '');
    clearTimeout(RX.t); clearTimeout(RX.hide);
    RX.t = setTimeout(() => RX.el && RX.el.classList.add('old'), 6000);
    RX.hide = setTimeout(() => { if (RX.el) RX.el.remove(); RX.el = null; RX.list = []; RX.n = 0; }, 7300);
  }
  const fx = document.createElement('div'); fx.id = 'scFx'; document.body.appendChild(fx);
  const feed = document.createElement('div'); feed.id = 'scFeed'; feed.className = 'scFeed'; document.body.appendChild(feed);
  function cheerFx(e, from) {
    if (fx.children.length >= 6) return;          // a flood of cheers: the extra ones are not drawn
    const s = document.createElement('span'); s.style.left = (12 + Math.random() * 70) + '%'; s.innerHTML = emH(e) + (from ? `<small>${esc(from)}</small>` : '');
    fx.appendChild(s); setTimeout(() => s.remove(), 2500);
  }

  /* ---- what everybody sees: chat, who is playing, the tournament, the dares ---- */
  let last = 0, msgs = [], liveNow = [], cup = null, past = null, dares = [], best = 0, firstLoad = true, pollT = 0, err = '', polledAt = 0;
  const ui = { cupForm: false, kind: 'time', mins: 30, dare: false, board: null, note: '' };
  const seen = () => +(ls.get('eh-chat-seen') || 0);
  const viewOpen = () => { const v = E('scView'); return !!v && !v.hidden; };
  async function poll() {
    clearTimeout(pollT); const open = viewOpen(), watching = !!W;
    if (on() && !playing() && !document.hidden) {
      try {
        const j = await call('/chat?since=' + last + '&pid=' + pid); err = '';
        for (const m of j.msgs) { if (m.id <= last) continue; msgs.push(m); if (watching && !firstLoad) feedAdd(E('scWFeed'), m.name, m.text); }
        msgs = msgs.slice(-200); last = Math.max(last, j.last || 0); liveNow = j.live || []; cup = j.cup || null; past = (j.past || [])[0] || null; dares = j.dares || []; best = j.best || 0;
        firstLoad = false; polledAt = Date.now();
        if (open) { draw(); ls.set('eh-chat-seen', last); }
        badge();
      } catch (e) { err = e.message; if (open) draw(); }
    }
    pollT = setTimeout(poll, (open || watching) ? 2500 : 25000);
  }
  function badge() {
    const n = msgs.filter(m => m.id > seen()).length, p = liveNow.filter(x => !x.me).length, d = dares.filter(x => x.you).length;
    const t = [cup ? '🏁' : '', d ? '⚔️' + d : '', n ? n + ' new' : '', p ? p + ' playing' : ''].filter(Boolean).join(' · ');
    document.querySelectorAll('[data-sc="open"] i').forEach(i => { i.textContent = t; });
  }
  async function send(text) {
    try { const j = await call('/chat', { pid, name: myName(), text }); if (j.msg && j.msg.id > last) { msgs.push(j.msg); last = j.msg.id; if (W) feedAdd(E('scWFeed'), j.msg.name, j.msg.text); } err = ''; }
    catch (e) { err = e.message; if (/name/i.test(err)) ls.set('eh-name', ''); if (W) feedAdd(E('scWFeed'), '', err); }
    if (viewOpen()) draw();
  }
  function submit(inp) {
    const v = (inp.value || '').trim(); if (!v) { inp.focus(); return; }
    inp.value = '';
    if (!myName()) { ls.set('eh-name', v.slice(0, 16)); inp.placeholder = 'Say something'; err = ''; if (viewOpen()) draw(); return; }
    send(v);
  }
  function needName() { if (myName()) return false; err = 'Type your name in the box at the bottom first.'; draw(); const i = E('scText'); if (i) i.focus(); return true; }
  async function act(path, body, okNote) {
    try { const j = await call(path, Object.assign({ pid, name: myName() }, body)); err = ''; ui.note = okNote || j.text || ''; }
    catch (e) { err = e.message; }
    await poll(); if (viewOpen()) draw();
  }
  const ago = at => { const s = Math.max(0, Date.now() / 1000 - at); return s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : Math.floor(s / 86400) + 'd'; };

  /* ---- 💬 the screen (start screen and end screen) ---- */
  function cupHTML() {
    if (cup) {
      const k = KINDS[cup.kind], l = Math.max(0, cup.left - Math.round((Date.now() - polledAt) / 1000));
      const rows = cup.rows.length ? cup.rows.map(r => `<div class="row ${r.me ? 'me' : ''}"><span>${r.rank === 1 ? '🏆' : '#' + r.rank}</span><span class="nm">${charE(r.char)} ${esc(r.name)}${r.me ? ' (you)' : ''}</span><span class="st"><b>${fmtV(cup.kind, r.v)}</b></span>${r.live && !r.me ? `<button data-sc="watch" data-id="${esc(r.live)}" data-name="${esc(r.name)}">👀</button>` : '<span></span>'}</div>`).join('')
        : `<p class="msg">Nobody has a score yet. Be the first.</p>`;
      return `<div class="box"><div class="hd">🏁 ${k[0]} ${k[1]} · ${left(l)} left<small>${k[2]} Started by ${esc(cup.by)}.</small></div><div class="rows">${rows}</div>
        <p class="msg">Every run you start before the clock runs out counts. Your best one is your score.${cup.mine ? ` <button class="link" data-sc="cupstop">End it now</button>` : ''}</p></div>`;
    }
    if (ui.cupForm) {
      return `<div class="box"><div class="hd">🏁 New tournament<small>${KINDS[ui.kind][2]}</small></div>
        <div class="pick">${Object.keys(KINDS).map(k => `<button data-sc="kind" data-k="${k}" aria-pressed="${k === ui.kind}">${KINDS[k][0]} ${KINDS[k][1]}</button>`).join('')}</div>
        <div class="pick">${LENS.map(([m, t]) => `<button data-sc="mins" data-m="${m}" aria-pressed="${m === ui.mins}">${t}</button>`).join('')}</div>
        <div class="pick"><button class="gold" data-sc="cupgo" style="background:var(--disk);color:#1a0d00;border:0;font-weight:600">Start it</button><button data-sc="cupform">Cancel</button></div></div>`;
    }
    const p = past && past.rows.length ? `<p class="msg">Last tournament (${esc(past.label)}): ${past.trophy ? '🏆 ' : ''}<b>${esc(past.rows[0].name)}</b> ${fmtV(past.kind, past.rows[0].v)}</p>` : '';
    return `<div class="pick"><button data-sc="cupform">🏁 Start a tournament</button><button data-sc="dare">⚔️ Challenge someone</button></div>${p}`;
  }
  function daresHTML() {
    let h = '';
    if (dares.length) h += `<div class="rows">` + dares.map(d => {
      const what = d.chase ? `<b>${esc(d.by)}</b> is chasing ${esc(d.owner)}’s <b>${tm(d.target)}</b>` : `<b>${esc(d.by)}</b> challenges ${d.all ? 'everyone' : (d.you ? 'you' : esc(d.rname))}: beat <b>${tm(d.target)}</b>`;
      return `<div class="row ${d.you && !d.chase ? 'me' : ''}"><span>⚔️</span><span class="nm" style="white-space:normal">${what}</span><span class="st">${left(d.left)} left</span>${d.mine ? `<button class="alt" data-sc="daredrop" data-id="${d.id}">✕</button>` : '<span></span>'}</div>`;
    }).join('') + `</div>`;
    if (ui.dare) {
      const b = ui.board;
      if (!b) h += `<p class="msg">Loading the leaderboard…</p>`;
      else {
        const others = b.top.filter(r => !r.me);
        h += `<div class="box"><div class="hd">⚔️ Challenge someone<small>${best ? `Challenge = they have 24 hours to beat your ${tm(best)}. ` : 'Put a time on the leaderboard and you can challenge people to beat it. '}Chase = you promise to beat theirs.</small></div>
          ${best ? `<div class="pick"><button data-sc="daresend" data-to="all" data-kind="beat">⚔️ Challenge everyone to beat ${tm(best)}</button></div>` : ''}
          <div class="rows">${others.length ? others.map(r => `<div class="row"><span>${charE(r.char)}</span><span class="nm">${esc(r.name)} <span class="st">${tm(r.t)}</span></span>${best ? `<button data-sc="daresend" data-to="${esc(r.id)}" data-kind="beat">Challenge</button>` : '<span></span>'}${r.t > best ? `<button class="alt" data-sc="daresend" data-to="${esc(r.id)}" data-kind="chase">Chase</button>` : '<span></span>'}</div>`).join('') : `<p class="msg">Nobody else is on the leaderboard yet.</p>`}</div>
          <div class="pick"><button data-sc="dare">Close</button></div></div>`;
      }
    }
    return h;
  }
  function draw() {
    const v = E('scView'); if (!v) return; const c = v.querySelector('.card');
    const inp = E('scText'), keep = inp ? inp.value : '', had = document.activeElement === inp, ul0 = c.querySelector('ul'), atEnd = !ul0 || ul0.scrollHeight - ul0.scrollTop - ul0.clientHeight < 40, top0 = c.scrollTop;
    const lv = liveNow.filter(p => !p.me);
    const rows = lv.length ? lv.map(p => `<div class="row"><span>${charE(p.char)}</span><span class="nm">${p.bot ? '🤖 ' : ''}${esc(p.name)}${p.bot ? ' (bot)' + (BOTSTY[String(p.name).toLowerCase()] ? ' · ' + BOTSTY[String(p.name).toLowerCase()] : '') : ''}</span><span class="st">${tm(p.t)} · LV ${p.lvl}${p.watch ? ' · 👀' + p.watch : ''}</span><button data-sc="watch" data-id="${esc(p.id)}" data-name="${esc(p.name)}">👀 Watch</button></div>`).join('')
      : `<p class="msg">Nobody else is playing right now.</p>`;
    const list = msgs.length ? msgs.slice(-80).map(m => m.sys ? `<li class="sys">${esc(m.text)}<i>${ago(m.at)}</i></li>` : `<li><b>${esc(m.name)}</b> ${esc(m.text)}<i>${ago(m.at)}</i></li>`).join('') : `<li style="color:var(--dim)">No messages yet. Say hi.</li>`;
    c.innerHTML = `<h3>💬 Chat · Watch · Tournaments</h3>${cupHTML()}${daresHTML()}
      ${ui.note ? `<p class="msg" style="color:var(--disk)">${esc(ui.note)}</p>` : ''}${err ? `<p class="msg" style="color:var(--danger)">${esc(err)}</p>` : ''}
      <h4>Playing now</h4><div class="rows">${rows}</div><h4>Chat</h4><ul>${list}</ul>
      <form class="ask" data-sc="say"><input id="scText" maxlength="140" autocomplete="off" enterkeyhint="send" placeholder="${myName() ? 'Say something' : 'Your name first'}"><button type="submit">${myName() ? 'Send' : 'OK'}</button></form>
      <p class="msg">${myName() ? `You are <b>${esc(myName())}</b> · <button class="link" data-sc="rename">change name</button>` : 'Your name stays on this phone.'}</p>
      <button class="ghost" data-sc="close">Close</button>`;
    const ul = c.querySelector('ul'); if (atEnd) ul.scrollTop = ul.scrollHeight; else if (ul0) ul.scrollTop = ul0.scrollTop;
    c.scrollTop = top0; const i2 = E('scText'); i2.value = keep; if (had) i2.focus();
  }
  function openView(dareNow) {
    let v = E('scView');
    if (!v) { v = document.createElement('div'); v.id = 'scView'; v.className = 'overlay dim-bg'; v.style.zIndex = 72; v.innerHTML = `<div class="card sc"></div>`; document.body.appendChild(v); }
    v.hidden = false; ui.note = ''; err = ''; if (dareNow) openDare(true); draw(); const ul = v.querySelector('ul'); if (ul) ul.scrollTop = ul.scrollHeight; poll();
  }
  function openDare(force) {
    ui.dare = force || !ui.dare; ui.cupForm = false; if (!ui.dare) return;
    ui.board = null; call('/top?pid=' + pid).then(b => { ui.board = b; best = b.me ? b.me.t : best; if (viewOpen()) draw(); }).catch(e => { err = e.message; ui.dare = false; if (viewOpen()) draw(); });
  }

  /* ---- 👀 watching somebody's game ---- */
  let W = null;
  let wHist = false;      // a history step for the watch screen, so the phone's own Back closes it
  addEventListener('popstate', () => { if (wHist && W) { wHist = false; closeWatch(true); } });
  function openWatch(id, name) {
    closeWatch(true);
    if (!SEE && !wHist) { try { history.pushState({ ehw: 1 }, ''); wHist = true; } catch (e) {} }
    const v = document.createElement('div'); v.id = 'scWatch';
    v.innerHTML = `<div class="pic"><div class="top"><button data-sc="back">◀ Back</button><span id="scWTop">${esc(name)}</span><button data-sc="next" id="scWNext" hidden>Next ▶</button></div><img id="scWImg" alt=""><img id="scWImg2" alt=""><div class="note" id="scWNote">Getting the picture…</div><div class="scFeed" id="scWFeed"></div></div>
      <div class="emo">${EMOS.map(e => `<button data-sc="cheer" data-e="${e}">${emH(e)}</button>`).join('')}</div>
      <form class="bar" data-sc="say"><button type="button" class="wx" data-sc="back" aria-label="Stop watching">✕</button><button type="button" class="wx" data-sc="wsnd" id="scWSnd" hidden></button><input id="scWText" maxlength="140" autocomplete="off" enterkeyhint="send" placeholder="${myName() ? 'Say something' : 'Your name first'}"><button type="submit">Send</button></form>`;
    document.body.appendChild(v); W = { id, name, url: '', bot: !!(liveNow.find(p => p.id === id) || {}).bot };
    /* Same game version on both phones: redraw the game here from its movements (sharp, 30 pictures a second or more, with
       sound). This has to start inside the tap, or the phone will not let the sound play. Anything else: pictures. */
    const lp = liveNow.find(p => p.id === id), M = mir();
    if (M && lp && lp.v && lp.v === window.EHG.v && !Q.get('watch')) {
      let ok = false; try { ok = M.open(); } catch (e) {}
      if (ok) { W.mir = true; W.how = 'redraw'; v.classList.add('mir'); document.body.classList.add('ehWatch'); wsndLab(); const sv = E('scView'); if (sv && !sv.hidden) { sv.hidden = true; W.list = true; } const me = W; setTimeout(() => { if (W === me && me.mir && !M.stat().ready) { mirOff(me); if (me.abort) me.abort(); } }, 7000); }
    }
    call('/cheer', { to: id, e: '👀', name: myName(), w: wid }).catch(() => {});
    loop(W); poll();
  }
  const mir = () => { try { return window.EHG && window.EHG.mirror; } catch (e) { return null; } };
  const dwOn = () => { try { return !!(window.EH_DW && window.EH_DW().shown); } catch (e) { return false; } };
  /* 2026-11-30: watching is silent unless the watcher turns the sound on here (Nathan: "the music kept playing. it wouldn't stop").
     Only the redrawn game has sound; the picture fallback never had any, so the button hides there. */
  function wsndLab() { const b = E('scWSnd'), M = mir(); if (!b) return; const can = !!(W && W.mir && M && M.snd); b.hidden = !can; if (!can) return; const on = !!M.snd(); b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-label', on ? 'Sound is on. Tap to turn it off.' : 'Sound is off. Tap to turn it on.'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  /* ---- one tile of the wall: open that game by itself, no buttons, silent until the tile is clicked ---- */
  if (SEE) {
    document.body.classList.add('ehWall'); let snd = false;
    const quiet = () => { try { window.Tone.Destination.mute = !snd; } catch (e) {} let b = E('scWallSnd'); if (!b) { b = document.createElement('div'); b.id = 'scWallSnd'; document.body.appendChild(b); } b.textContent = snd ? '🔊' : '🔇'; };
    addEventListener('pointerdown', () => { snd = !snd; try { if (snd) window.Tone.start(); } catch (e) {} quiet(); }, true);
    setInterval(() => {
      quiet(); if (W) return;
      const lp = liveNow.find(p => p.id === SEE), m = mode();
      if (lp && (m === 'title' || m === 'end')) openWatch(lp.id, lp.name); else if (Date.now() - polledAt > 1500) poll();
    }, 700);
  }
  function mirOff(me) { try { mir().close(); } catch (e) {} document.body.classList.remove('ehWatch'); me.mir = false; me.how = 'stream'; const v = E('scWatch'); if (v) v.classList.remove('mir'); wsndLab(); }   // back to pictures
  function closeWatch(keep) { if (!keep && wHist) { wHist = false; try { if (history.state && history.state.ehw) history.back(); } catch (e) {} }
    const w = W; W = null; if (w) { if (w.mir) mirOff(w); if (w.list && E('scView')) E('scView').hidden = false; if (w.abort) w.abort(); if (w.url) URL.revokeObjectURL(w.url); } const v = E('scWatch'); if (v) v.remove(); }
  /* The pictures are pushed on one connection as they arrive (smooth, about 10 a second). If that connection does not
     deliver (an in-between box holding the data back, or an old browser), ask for one picture at a time instead. */
  function showPic(me, blob) {
    const a = E('scWImg'), b = E('scWImg2'); if (!a || !b || me.loading) return;       // still showing the last one: skip, never queue up and fall behind
    const u = URL.createObjectURL(blob), top = me.front === a ? b : a, under = me.front; me.loading = true;
    top.style.transition = 'none'; top.style.opacity = 0; top.style.zIndex = 2; if (under) under.style.zIndex = 1;
    top.onload = () => {
      void top.offsetWidth; top.style.transition = 'opacity 70ms linear'; top.style.opacity = 1;   // each picture melts into the next
      const old = me.url; me.url = u; me.front = top; me.loading = false; me.shown = (me.shown || 0) + 1; E('scWNote').hidden = true;
      if (old) setTimeout(() => URL.revokeObjectURL(old), 300);
    };
    top.onerror = () => { me.loading = false; URL.revokeObjectURL(u); };
    top.src = u;
  }
  function topLine(me, info) {
    if (info && info.ch) for (const [n, em, fr, w] of info.ch) {           // cheers on this game: every watcher sees them, not only the player
      if (n <= (me.chN || 0)) continue; me.chN = n; if (w === wid) continue;
      if (em === '👀') feedAdd(E('scWFeed'), '', '👀 ' + (fr || 'Someone') + ' is watching'); else cheerFx(em, fr);
    }
    if (info && info.name) me.last = `${tm(info.t || 0)} · LV ${info.lvl || 1} · ${Number(info.kills || 0).toLocaleString()} 💀`;
    if (me.mir && Date.now() - svLast > (svS.length < 4 ? 400 : 2000)) svPing();
    let dl = ''; if (me.mir) { let g = null; try { g = window.EH_GW && window.EH_GW(); } catch (e) {} if (g && g.delN > 3 && SV.ok) dl = ` · ${Math.max(0, g.delay).toFixed(1)} s behind`; }
    if (info && info.bot) me.bot = true;
    if (info && info.name) E('scWTop').textContent = me.mir ? `👀 ${me.bot ? '🤖 ' : ''}${info.name}${me.bot ? ' (bot)' + (BOTSTY[String(info.name).toLowerCase()] ? ' · ' + BOTSTY[String(info.name).toLowerCase()] : '') : ''}` + (info.watch > 1 ? ` · ${info.watch} watching` : '') + dl
      : `${info.name} · ${tm(info.t || 0)} · LV ${info.lvl || 1} · ${Number(info.kills || 0).toLocaleString()} 💀` + (info.watch > 1 ? ` · 👀 ${info.watch}` : '');
    if (me.mir && !me.over) { let st = null; try { st = mir().stat(); } catch (e) {} const n = E('scWNote');
      if (st && n) { const h = st.hold; if (h !== me.h) { me.h = h; me.hAt = Date.now(); } const t = !st.ready ? 'Getting the game…' : Date.now() - me.hAt < 600 ? '' : h === 'g3level' ? me.name + ' is choosing an upgrade…' : h === 'g3chest' ? me.name + ' is opening treasure…' : h === 'g3pause' ? me.name + ' paused the game' : h === 'g3duel' ? (dwOn() ? '' : me.name + ' is in a boss duel…') : ''; n.hidden = !t; n.textContent = t; } }
    const nx = E('scWNext'); if (nx) nx.hidden = liveNow.filter(p => !p.me && p.id !== me.id).length === 0;
  }
  function botNote(me) { const n = E('scWNote'); if (!n || me.over || me.bn) return; me.bn = true; n.hidden = false;
    n.innerHTML = `<div class="endc"><b>🤖 ${esc(me.name)} is a computer player.</b><div>It can only be watched on the newest version of the game.</div><div class="eb"><button data-sc="upd">Update the game</button><button data-sc="back">Back</button></div></div>`; }
  function over(me) { me.over = true; const n = E('scWNote'); if (!n) return; n.hidden = false;
    n.innerHTML = `<div class="endc"><b>${esc(me.name)}’s run is over.</b>${me.last ? `<div>${esc(me.last)}</div>` : ''}<div class="eb"><button data-sc="next2">Watch someone else</button><button data-sc="play">Play</button><button data-sc="back">◀ Back</button></div></div>`; const sw = E('scWatch'); if (sw) sw.classList.add('done'); ['scWImg', 'scWImg2'].forEach(i => { if (E(i)) E(i).style.filter = 'brightness(.35)'; }); topLine(me, null); }
  async function stream(me) {
    const ctl = new AbortController(); me.abort = () => ctl.abort(); let lastData = Date.now(), frames = 0;
    const guard = setInterval(() => { if (Date.now() - lastData > (frames ? 6000 : 3500)) ctl.abort(); }, 500);
    try {
      const r = await fetch(API + '/live/stream?id=' + encodeURIComponent(me.id) + '&w=' + wid + (me.mir ? '&m=1' : ''), { cache: 'no-store', signal: ctl.signal }), asMir = !!me.mir;
      if (r.status === 404 && (await r.json().catch(() => ({}))).error === 'gone') return 'over';
      if (!r.ok || !r.body || !r.body.getReader) return 'fail';
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = new Uint8Array(0);
      for (;;) {
        const { done, value } = await rd.read(); if (done) return frames ? 'again' : 'fail';
        if (W !== me) { ctl.abort(); return 'closed'; }
        lastData = Date.now(); const nb = new Uint8Array(buf.length + value.length); nb.set(buf); nb.set(value, buf.length); buf = nb;
        while (buf.length >= 8) {
          const jl = (buf[0] << 24 | buf[1] << 16 | buf[2] << 8 | buf[3]) >>> 0, bl = (buf[4] << 24 | buf[5] << 16 | buf[6] << 8 | buf[7]) >>> 0;
          if (jl > 4096 || bl > 200000) { ctl.abort(); return 'fail'; }
          if (buf.length < 8 + jl + bl) break;
          let info = {}; try { info = JSON.parse(dec.decode(buf.subarray(8, 8 + jl))); } catch (e) {}
          if (info.end) return 'over';
          if (asMir !== !!me.mir) { ctl.abort(); return 'again'; }                 // switched between redraw and pictures: ask again the other way
          if (bl && asMir) { frames++; try { mir().feed(buf.slice(8 + jl, 8 + jl + bl).buffer); if (mir().failed()) { mirOff(me); ctl.abort(); return 'again'; } } catch (e) { mirOff(me); ctl.abort(); return 'again'; } }
          else if (bl) { frames++; showPic(me, new Blob([buf.slice(8 + jl, 8 + jl + bl)], { type: 'image/jpeg' })); }
          topLine(me, info); buf = buf.subarray(8 + jl + bl);
        }
      }
    } catch (e) { return W !== me ? 'closed' : frames ? 'again' : 'fail'; }
    finally { clearInterval(guard); me.abort = null; }
  }
  async function loop(me) {
    let how = Q.get('watch') === 'one' ? 'one' : 'stream'; if (!me.mir) me.how = how;
    setTimeout(() => { if (W === me && !me.shown && !me.bot) { E('scWNote').hidden = false; E('scWNote').textContent = 'Waiting for ' + me.name + '’s picture…'; } }, 7000);
    while (W === me) {
      if (me.bot && !me.mir) botNote(me);
      if (how === 'stream') {
        const r = await stream(me);
        if (r === 'closed' || W !== me) return; if (r === 'over') return over(me);
        if (r === 'fail') { if (me.mir) mirOff(me); me.how = how = 'one'; } else { if (!me.mir) me.how = how; await sleep(me.mir ? 60 : 250); }
        continue;
      }
      try {
        const r = await fetch(API + '/live/frame?id=' + encodeURIComponent(me.id) + '&w=' + wid, { cache: 'no-store' });
        if (W !== me) return;
        if (r.status === 404) return over(me);
        let info = {};
        if (r.status === 200) { try { info = JSON.parse(r.headers.get('X-Live') || '{}'); } catch (e) {} showPic(me, await r.blob()); }
        else info = await r.json().catch(() => ({}));
        topLine(me, info);
      } catch (e) { await sleep(1200); }
      await sleep(70);
    }
  }

  /* ---- while I play: tell the server every few seconds, show chat and cheers, send pictures only if somebody watches ---- */
  let watched = 0, watchedP = 0, watchedS = 0, wasPlaying = false, hbBusy = false, lastBeat = 0, runId = '', k3 = 0, goals = [], passed = {}, told = {}, lastRank = 0;
  function stats() {
    let s = null; try { s = window.EHG.live(); } catch (e) {}
    if (!s) { let r = null; try { r = window.EHG.run(); } catch (e) {} s = { t: r ? r.t : 0, lvl: 1, kills: 0 }; }
    return { t: +s.t || 0, lvl: +s.lvl || 1, kills: +s.kills || 0 };
  }
  const me = () => ({ pid, name: myName() || '', char: ls.get('eh-char') || '', run: runId, k3, v: (window.EHG && window.EHG.v) || '' });
  async function beat() {
    if (hbBusy) return; hbBusy = true; lastBeat = Date.now();
    try {
      const j = await call('/live', Object.assign(me(), stats(), { wait: 1, wn: watched }));
      watched = j.watchers || 0; watchedP = j.wp === undefined ? watched : j.wp || 0; watchedS = j.ws || 0;
      for (const m of j.msgs || []) feedAdd(feed, m.name, m.text);
      for (const c of j.cheers || []) { if (c.e === '👀') feedAdd(feed, '', '👀 ' + (c.from || 'Someone') + ' is watching'); else reactAdd(c.e); }   // one shared emoji line in the chat corner, never over the game (the game's pickups are emoji too)
      goals = j.goals || [];
      if (goals.length && !told.goal) { told.goal = 1; feedAdd(feed, '', `⚔️ Beat ${goals[0].owner}’s ${tm(goals[0].t)}`); }
      if (j.cup) {
        if (!told.cup) { told.cup = 1; feedAdd(feed, '', `🏁 Tournament: ${j.cup.label} · ${left(j.cup.left)} left`); }
        if (j.cup.rank && j.cup.n > 1 && j.cup.rank !== lastRank) { feedAdd(feed, '', `🏁 You are #${j.cup.rank} of ${j.cup.n}`); }
        if (j.cup.rank) lastRank = j.cup.rank;
      }
      if (Date.now() - lastBeat > 1500 && playing()) setTimeout(beat, 60);      // the server held it open: ask again at once, so the next chat line or watcher is not missed
    } catch (e) {}
    hbBusy = false;
  }
  setInterval(() => {
    const p = on() && playing();
    if (p && !wasPlaying) { wasPlaying = true; runId = rnd(6).slice(0, 10); k3 = 0; goals = []; passed = {}; told = {}; lastRank = 0; feed.textContent = ''; lastBeat = 0; }
    if (!p && wasPlaying) { wasPlaying = false; watched = watchedP = watchedS = 0; call('/live', Object.assign(me(), stats(), { end: true })).catch(() => {}).then(() => poll()); }
    if (!p) return;
    const s = stats(); if (s.t <= 180) k3 = s.kills;
    for (const g of goals) if (s.t > g.t && !passed[g.t]) { passed[g.t] = 1; feedAdd(feed, '', `⚔️ You passed ${g.owner}’s ${tm(g.t)}!`); }
    if (Date.now() - lastBeat >= (watched ? 2400 : 4900)) beat();
    if (watchedS && mode() !== 'g3') stSend(true);          // paused or choosing: tell the watchers why nothing moves
  }, 1000);
  /* Pictures of my game for the people watching: about 10 a second, and only while somebody watches. The snapshot is one
     quick copy on the graphics card; shrinking it, making the JPEG and sending it happen on a helper thread, so the game's
     own frames are not held up. Phones without that helper thread send 4 a second from the page itself. If the game is
     short of frames, or the uploads are slow, fewer pictures go out. */
  const CAPW = "let oc,cx;onmessage=async e=>{const d=e.data;try{if(!oc||oc.width!==d.w||oc.height!==d.h){oc=new OffscreenCanvas(d.w,d.h);cx=oc.getContext('2d')}cx.drawImage(d.bmp,0,0,d.w,d.h);d.bmp.close();const b=await oc.convertToBlob({type:'image/jpeg',quality:d.q});const r=await fetch(d.url,{method:'POST',body:b,headers:{'Content-Type':'text/plain'}});const j=await r.json();postMessage({ok:true,watchers:j.watchers,bytes:b.size})}catch(err){postMessage({ok:false,err:String(err)})}}";
  let worker = null, useWorker = typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function' && typeof Worker !== 'undefined' && Q.get('cap') !== 'page';
  let inflight = 0, lastCap = 0, hooked = false, lastTick = 0, ft = 16, fails = 0; const cap = document.createElement('canvas'); let cx2 = null;
  const capStat = window.EH_CAP = { sent: 0, bytes: 0, how: '' };
  function sent(j) { inflight = Math.max(0, inflight - 1); if (j) { capStat.sent++; capStat.bytes += j.bytes || 0; if (j.watchers === 0) watchedP = 0; } }
  /* For people watching by redraw: what is where in my game, as numbers, about 10 times a second (the monster list every
     other time). Much lighter than pictures: no copy off the graphics card, no JPEG. */
  let stIn = 0, lastSt = 0, stN = 0; const stStat = window.EH_ST = { sent: 0, bytes: 0 };
  /* Job A: both phones keep the board server's clock (best of the last ten round trips), so the player can stamp each
     update and the watcher can show how far behind it really is. The game reads window.EH_SV. */
  const svS = [], SV = window.EH_SV = { ok: false, off: 0, rtt: 0 }; let svLast = 0;
  function svAdd(t0, t1, now) { if (!(now > 0)) return; svS.push([t1 - t0, now - (t0 + t1) / 2]); if (svS.length > 10) svS.shift(); const b = svS.reduce((a, x) => x[0] < a[0] ? x : a); SV.off = b[1]; SV.rtt = b[0]; SV.ok = true; }
  function svPing() { const t0 = Date.now(); svLast = t0; fetch(API + '/clock', { cache: 'no-store' }).then(r => r.json()).then(j => svAdd(t0, Date.now(), j.now)).catch(() => {}); }
  // nothing leaves this phone outside play: not during the trip into the hole, the wake-up, the ending films or the end screen
  const canSend = () => /^(g3|g3level|g3chest|g3pause)$/.test(mode());
  function stSend(full) {
    const M = mir(); if (!M || !canSend()) return; let b = null;
    try { b = M.snap(full || (stN & 1) === 0); } catch (e) {} if (!b) return;
    stN++; stIn++; stStat.sent++; stStat.bytes += b.byteLength; const t0 = Date.now();
    fetch(API + '/live/state?pid=' + pid + '&n=' + stN, { method: 'POST', body: b, headers: { 'Content-Type': 'text/plain' } })
      .then(r => r.json()).then(j => { stIn = Math.max(0, stIn - 1); svAdd(t0, Date.now(), j.now); if (j.ws === 0) watchedS = 0; }).catch(() => { stIn = Math.max(0, stIn - 1); });
  }
  function stTick(now) {
    const m = mode(); if (m !== 'g3' && m !== 'g3level' && m !== 'g3chest') return;
    if (stIn && now - lastSt > 4000) stIn = 0;
    if (now - lastSt < 95 * (ft > 26 ? 1.6 : 1) || stIn >= 3) return;
    lastSt = now; stSend(false);
  }
  function startWorker() {
    try { worker = new Worker(URL.createObjectURL(new Blob([CAPW], { type: 'text/javascript' }))); } catch (e) { worker = null; useWorker = false; return; }
    worker.onmessage = e => { if (e.data.ok) { fails = 0; sent(e.data); } else { sent(null); if (++fails >= 3) useWorker = false; } };
    worker.onerror = () => { useWorker = false; inflight = 0; };
  }
  function tick() {
    const now = performance.now(); if (lastTick) ft += (Math.min(100, now - lastTick) - ft) * .05; lastTick = now;   // how the game itself is doing
    if (watchedS) stTick(now);
    if (!watchedP || mode() !== 'g3' || !canSend()) return;
    if (inflight && now - lastCap > 4000) inflight = 0;
    if (now - lastCap < (useWorker ? 95 : 240) * (ft > 26 ? 2.2 : 1) || inflight >= (useWorker ? 2 : 1)) return;
    const g = E('g'); if (!g || g.hidden || !g.width) return;
    const k = 432 / Math.max(g.width, g.height), w = Math.round(g.width * k), h = Math.round(g.height * k);
    const url = API + '/live/frame?pid=' + pid + '&n=' + Date.now(); lastCap = now; inflight++;
    if (useWorker && !worker) startWorker();
    if (useWorker && worker) {
      capStat.how = 'helper thread';
      createImageBitmap(g, { resizeWidth: w, resizeHeight: h, resizeQuality: 'low' }).then(bmp => worker.postMessage({ bmp, w, h, url, q: .5 }, [bmp])).catch(() => { useWorker = false; sent(null); });
      return;
    }
    capStat.how = 'page';
    try { if (!cx2) cx2 = cap.getContext('2d'); if (cap.width !== w || cap.height !== h) { cap.width = w; cap.height = h; } cx2.drawImage(g, 0, 0, w, h); } catch (e) { sent(null); return; }
    cap.toBlob(b => {
      if (!b) return sent(null);
      fetch(url, { method: 'POST', body: b, headers: { 'Content-Type': 'text/plain' } }).then(r => r.json()).then(j => sent(Object.assign({ bytes: b.size }, j))).catch(() => sent(null));
    }, 'image/jpeg', .5);
  }
  // the picture has to be taken right after the game draws a frame. The game can call window.EH_onRender() itself;
  // until it does, every animation-frame callback is followed by a check (one cheap test per frame unless somebody is watching).
  window.EH_onRender = () => { hooked = true; tick(); };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(t => { cb(t); if (!hooked) tick(); });

  /* ---- buttons, forms, the pause-menu switch ---- */
  document.addEventListener('submit', e => { if (!e.target.matches('[data-sc="say"]')) return; e.preventDefault(); submit(e.target.querySelector('input')); });
  document.addEventListener('keydown', e => { if (e.target && (e.target.id === 'scText' || e.target.id === 'scWText')) e.stopPropagation(); }, true);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-sc]'); if (!a || a.tagName === 'FORM') return; const k = a.dataset.sc, d = a.dataset;
    if (k === 'open') openView();
    if (k === 'close') { E('scView').hidden = true; ui.cupForm = ui.dare = false; badge(); }
    if (k === 'rename') { ls.set('eh-name', ''); draw(); E('scText').focus(); }
    if (k === 'watch') openWatch(d.id, d.name);
    if (k === 'back') { closeWatch(); if (viewOpen()) draw(); }
    if (k === 'wsnd') { const M = mir(); if (M && M.setSnd && W && W.mir) { M.setSnd(!M.snd()); wsndLab(); } }
    if (k === 'upd') { let q; try { q = new URLSearchParams(location.search); } catch (err) { q = new URLSearchParams(); } q.set('u', String(Date.now())); location.replace(location.pathname + '?' + q.toString()); }
    if (k === 'next2') { const cur = W && W.id, l = liveNow.filter(p => !p.me && p.id !== cur); closeWatch(l.length > 0); if (l.length) openWatch(l[0].id, l[0].name); else openView(); }
    if (k === 'play') { closeWatch(); if (E('scView')) E('scView').hidden = true; const sb = E('startBtn'); if (sb) sb.click(); }
    if (k === 'next' && W) { const l = liveNow.filter(p => !p.me), i = l.findIndex(p => p.id === W.id), n = l[(i + 1) % l.length]; if (n) openWatch(n.id, n.name); }
    if (k === 'cheer' && W) {                       // one cheer every 1.5 s per watcher (the bar dims while it waits)
      const bar = a.parentNode; if (bar.classList.contains('cool')) return; bar.classList.add('cool'); setTimeout(() => bar.classList.remove('cool'), 1500);
      cheerFx(d.e, ''); call('/cheer', { to: W.id, e: d.e, name: myName(), w: wid }).catch(() => {});
    }
    if (k === 'cupform') { ui.cupForm = !ui.cupForm; ui.dare = false; ui.note = ''; draw(); }
    if (k === 'kind') { ui.kind = d.k; draw(); }
    if (k === 'mins') { ui.mins = +d.m; draw(); }
    if (k === 'cupgo' && !needName()) { ui.cupForm = false; act('/cup', { kind: ui.kind, mins: ui.mins }, 'Tournament started. Go play!'); }
    if (k === 'cupstop') act('/cup/stop', {}, 'Tournament ended.');
    if (k === 'dare') { ui.note = ''; openDare(); draw(); }
    if (k === 'daresend' && !needName()) { ui.dare = false; act('/dare', { to: d.to, kind: d.kind }); }
    if (k === 'daredrop') act('/dare/drop', { id: +d.id }, 'Challenge taken back.');
    if (k === 'row' && d.id && !a.classList.contains('me')) { const v = E('lbView'); if (v) v.hidden = true; openView(true); }
    if (k === 'dareall') { a.disabled = true; call('/dare', { pid, name: myName(), to: 'all', kind: 'beat' }).then(j => { a.textContent = 'Challenge sent ⚔️'; }).catch(er => { a.textContent = er.message; }); }
  });
  const mk = () => { const b = document.createElement('button'); b.className = 'ghost'; b.dataset.sc = 'open'; b.innerHTML = '💬 Chat · Watch · Tournaments<i></i>'; return b; };
  const after = E('lbBtn') || E('startBtn'); if (after) { const b = mk(); b.id = 'scBtn'; after.insertAdjacentElement('afterend', b); }
  const again = E('againBtn'); if (again) again.insertAdjacentElement('afterend', mk());
  const tg = document.querySelector('#pause .toggles');
  if (tg) {
    const b = document.createElement('button'); b.className = 'ghost'; b.id = 'scTog';
    const lab = () => { b.textContent = 'Chat & watching: ' + (on() ? 'on' : 'off'); };
    b.onclick = () => { ls.set('eh-social', on() ? 'off' : 'on'); lab(); if (!on()) { feed.textContent = ''; wasPlaying = false; call('/live', { pid, end: true }).catch(() => {}); } }; lab(); tg.appendChild(b);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  window.EH_SOCIAL = true; window.EH_WATCH = () => W ? { shown: W.mir ? mir().stat().drawn : W.shown || 0, how: W.how, mir: W.mir ? mir().stat() : null } : null;
  if (on()) setTimeout(poll, 1500);
})();
