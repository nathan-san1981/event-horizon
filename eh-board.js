/* Event Horizon leaderboard: longest survival times, most kills and most points, shared by everyone who plays.
   Points (2026-11-29): kills x10 + seconds x5 + bosses x500 + level x100 + 5,000 for a win; shown live under the 💀 count.
   Tabs: ⏱ Time / 💀 Kills / 🏅 Points. Endings stay on time only.
   🏆 Leaderboard button on the start screen; the board is shown at the very end (end card) with your place,
   even when you are not in the top 20. Posting needs a name typed once; "Leaderboard: on/off" in the pause menu. */
(function () {
  const testB = (new URLSearchParams(location.search).get('board') || '');
  const API = (/^http:\/\/127\.0\.0\.1:\d+$/.test(testB) ? testB : (window.EH_BOARD || 'https://beelink.tailcc6b31.ts.net/eh-board')) + '/api';
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  let pid = ls.get('eh-pid');
  if (!pid) { pid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 20); ls.set('eh-pid', pid); }
  const on = () => ls.get('eh-lb') !== 'off';
  const E = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tm = t => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const charE = id => { try { const c = window.EHG.chars.find(c => c.id === id); return c ? c.e : ''; } catch (e) { return ''; } };
  const PTS = r => (r.kills | 0) * 10 + Math.floor(r.t || 0) * 5 + (r.bosses | 0) * 500 + (r.lvl | 0) * 100 + (r.won ? 5000 : 0);   // same as pts() in eh-board.py
  const nf = n => Number(n || 0).toLocaleString('en-US');
  const BYL = { t: '⏱ Time', k: '💀 Kills', p: '🏅 Points' }, BYD = { t: 'Longest time alive in the black hole.', k: 'Most monsters killed in one run.', p: 'Most points in one run.' };
  const val = (r, by) => by === 'k' ? nf(r.k) + ' 💀' : by === 'p' ? nf(r.p) + ' pts' : tm(r.t);
  const tabs = (by, where) => `<div class="lbTabs">${Object.keys(BYL).map(k => `<button data-lb="tab" data-by="${k}" data-at="${where}" class="${k === by ? 'on' : ''}">${BYL[k]}</button>`).join('')}</div>`;
  async function call(path, body) {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(API + path, body ? { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain' }, signal: ctl.signal } : { signal: ctl.signal, cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'The leaderboard is not answering.');
      return j;
    } catch (e) { throw new Error(e.name === 'AbortError' || e instanceof TypeError ? 'The leaderboard is offline right now.' : e.message); }
    finally { clearTimeout(to); }
  }

  const css = document.createElement('style');
  css.textContent = `
  .lb{display:flex;flex-direction:column;gap:10px;text-align:left}
  .lb h3{font-family:var(--display);font-weight:800;font-size:20px;margin:0;text-align:center}
  .lb ol{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:rgba(255,255,255,.03)}
  .lb li{display:grid;grid-template-columns:2.6em 1.6em 1fr auto;gap:6px;align-items:center;padding:7px 12px;font-size:15px;border-top:1px solid rgba(236,230,247,.07)}
  .lb li:first-child{border-top:0}
  .lb li .rk{color:var(--dim);font-variant-numeric:tabular-nums}
  .lb li .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .lb li .t{font-weight:600;font-variant-numeric:tabular-nums;text-align:right}
  .lb li .t small{display:block;font-weight:400;font-size:11px;color:var(--dim);white-space:nowrap}
  .lbTabs{display:flex;gap:6px;justify-content:center}
  .lbTabs button{flex:1;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--dim);padding:7px 6px;font-size:13px;font-weight:600;white-space:nowrap}
  .lbTabs button.on{background:var(--cold);color:#06121a;border-color:var(--cold)}
  #ehPts{position:fixed;right:calc(12px + env(safe-area-inset-right));top:calc(58px + env(safe-area-inset-top));z-index:40;pointer-events:none;font:700 15px/1 'Chakra Petch',monospace;color:#ffd77a;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.6);font-variant-numeric:tabular-nums}
  body.ehWatch #ehPts{top:calc(104px + env(safe-area-inset-top))}
  .lb li.r1 .rk,.lb li.r1 .t{color:var(--disk)}
  .lb li.me{background:rgba(127,227,255,.14);box-shadow:inset 3px 0 0 var(--cold)}
  .lb ol.bots{border-style:dashed}.lb ol.bots li{font-size:14px;padding:5px 12px}.lb ol.bots .t{font-weight:500}.lb .msg.bots{font-size:12px;margin-top:4px}
  .lb li.gap{display:block;text-align:center;color:var(--dim);padding:2px;font-size:13px}
  .lb .msg{font-size:14px;color:var(--dim);margin:0;text-align:center;line-height:1.45}
  .lb .msg b{color:var(--ink)}
  .lb .ask{display:flex;gap:8px}
  .lb input{flex:1;min-width:0;font:inherit;font-size:16px;color:var(--ink);background:rgba(255,255,255,.06);border:1px solid var(--line);border-radius:999px;padding:11px 16px;-webkit-user-select:text;user-select:text}
  .lb input:focus{outline:2px solid var(--cold);outline-offset:1px}
  .lb .ask button{border-radius:999px;padding:11px 16px;border:0;background:var(--disk);color:#1a0d00;font-weight:600;font-size:15px}
  .lb .link{background:none;border:0;color:var(--cold);font-size:13px;padding:2px;text-decoration:underline}
  #end{overflow-y:auto;-webkit-overflow-scrolling:touch}
  #end .card{margin:auto 0;padding:24px 0}
  #lbView{background:rgba(5,4,10,.94)}
  #lbView .card{max-height:calc(100dvh - 40px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y}
  /* 2026-12-01 (Nathan: "make it where i can scroll the leaderboard" / "it kind of shows it but not"): the card is a flex column with a
     height limit, so the list was squeezed and its bottom rows cut off instead of the card scrolling. Nothing in it may shrink now. */
  #lbView .card>*,#end .card>*,.lb>*{flex-shrink:0}
  #lbView .card{justify-content:flex-start}
  `;
  document.head.appendChild(css);

  function listHTML(b, opts = {}) {
    if (!b.top.length) return `<p class="msg">Nobody is on the board yet. ${opts.cta || ''}</p>`;
    const by = b.by || 't', sub = r => ['t', 'k', 'p'].filter(k => k !== by && (k === 't' || r[k])).map(k => val(r, k)).join(' · ');
    const row = r => `<li class="${r.me ? 'me' : ''} ${r.rank === 1 ? 'r1' : ''}" data-sc="row" data-id="${esc(r.id || '')}"><span class="rk">${r.rank === 1 ? '🏆' : '#' + r.rank}</span><span>${charE(r.char)}</span><span class="nm">${esc(r.name)}${r.me ? ' (you)' : ''}${r.cups ? `<span class="cup">🏆${r.cups > 1 ? '×' + r.cups : ''}</span>` : ''}</span><span class="t">${val(r, by)}<small>${sub(r)}</small></span></li>`;
    let h = '<ol>' + b.top.map(row).join('');
    if (b.me && b.me.rank > b.top.length) h += `<li class="gap">⋯</li>` + row(b.me);
    return h + '</ol>';
  }
  function standLine(b) {
    return (b.me ? `<p class="msg">Your best: <b>${val(b.me, b.by || 't')}</b>, <b>#${b.me.rank}</b> of ${b.total} player${b.total === 1 ? '' : 's'}.</p>` : '') + botsHTML(b);
  }
  /* Job B: the four computer players, in their own strip under the board (never on it, never in tournaments or dares) */
  function botsHTML(b) {
    if (!b.bots || !b.bots.length) return '';
    const by = b.by || 't', rows = b.bots.slice().sort((x, y) => (y[by] || 0) - (x[by] || 0));
    return `<p class="msg bots">🤖 Computer players · same game, same luck, not on the board</p><ol class="bots">` + rows.map(r => `<li><span class="rk">🤖</span><span>${charE(r.char)}</span><span class="nm">${esc(r.name)} (bot)${({nova:' · all-out attack',comet:' · gem chaser',halo:' · careful survivor',orbit:' · circles the swarm'})[String(r.name).toLowerCase()] || ''}</span><span class="t">${val(r, by)}<small>${nf(r.runs)} run${r.runs === 1 ? '' : 's'} · usually ${tm(r.avg)}</small></span></li>`).join('') + '</ol>';
  }

  /* ---- a run ticket when a run starts (a posted time can't be longer than its ticket is old) ---- */
  let ticket = null;
  function newTicket() { ticket = null; if (!on()) return; call('/start', {}).then(j => { ticket = j.run; }).catch(() => {}); }
  ['startBtn', 'againBtn'].forEach(id => { const b = E(id); if (b) b.addEventListener('click', newTicket); });

  /* ---- the very end: post the run, show the board and your place ---- */
  let posted = null;
  function endBox() {
    const card = E('end') && E('end').querySelector('.card'); if (!card) return null;
    let box = E('lbEnd');
    if (!box) { box = document.createElement('div'); box.id = 'lbEnd'; box.className = 'lb'; card.insertBefore(box, E('againBtn')); }
    return box;
  }
  function run() { try { return window.EHG.run(); } catch (e) { return null; } }
  async function atEnd() {
    const box = endBox(); if (!box) return;
    if (!on()) { box.innerHTML = `<p class="msg">Leaderboard is off (turn it on in the pause menu). <button class="link" data-lb="view">See the board</button></p>`; return; }
    const r = run(); const key = ticket + ':' + (r && r.t);
    if (!r || !ticket) {
      box.innerHTML = `<h3>Leaderboard</h3><p class="msg">Loading…</p>`;
      try { const b = await call('/top?pid=' + pid); box.innerHTML = `<h3>Leaderboard</h3>${listHTML(b)}${standLine(b)}<p class="msg">${ticket === null && r ? 'This run started while the leaderboard was offline, so it was not posted.' : ''}</p>`; }
      catch (e) { box.innerHTML = `<h3>Leaderboard</h3><p class="msg">${esc(e.message)}</p>`; }
      return;
    }
    const name = ls.get('eh-name');
    if (!name) { askName(box, r); return; }
    if (posted && posted.key === key) { show(box, posted.b); return; }
    box.innerHTML = `<h3>Leaderboard</h3><p class="msg">Posting your time…</p>`;
    try {
      const b = await call('/score', { run: ticket, pid, name, t: r.t, won: r.won, char: r.char, kills: r.kills, lvl: r.lvl, bosses: r.bosses, by: endBy });
      posted = { key, b }; show(box, b);
    } catch (e) { box.innerHTML = `<h3>Leaderboard</h3><p class="msg">${esc(e.message)}</p>`; if (/name/i.test(e.message)) askName(box, r, e.message); }
  }
  let endBy = 't';
  function show(box, b) {
    const R = b.run || (posted && posted.b && posted.b.run);
    const nb = R ? [R.newbest && 'time', R.newk && 'kills', R.newp && 'points'].filter(Boolean) : [];
    const head = R ? `<p class="msg">This run: <b>${tm(R.t)}</b> (#${R.rank}) · <b>${nf(R.k)} 💀</b> (#${R.krank}) · <b>${nf(R.p)} pts</b> (#${R.prank})${nb.length ? `<br>New best ${nb.join(', ')}!` : ''}</p>` : '';
    box.innerHTML = `<h3>Leaderboard</h3>${head}${tabs(b.by || 't', 'end')}${listHTML(b)}${standLine(b)}<p class="msg">Playing as <b>${esc(ls.get('eh-name') || '')}</b> · <button class="link" data-lb="rename">change name</button>${window.EH_SOCIAL && b.me ? ` · <button class="link" data-sc="dareall">⚔️ challenge everyone to beat your best</button>` : ''}</p>`;
  }
  function askName(box, r, err) {
    box.innerHTML = `<h3>Leaderboard</h3><p class="msg">You lived <b>${tm(r.t)}</b> · <b>${nf(r.kills)} 💀</b> · <b>${nf(PTS(r))} points</b>. Put your name on the board?</p>
      <form class="ask" data-lb="form"><input id="lbName" maxlength="16" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Your name" value="${esc(ls.get('eh-name') || '')}"><button type="submit">Post</button></form>
      ${err ? `<p class="msg" style="color:var(--danger)">${esc(err)}</p>` : ''}<p class="msg">Your name stays on this phone for next time. <button class="link" data-lb="view">See the board</button></p>`;
  }
  document.addEventListener('submit', e => {
    if (!e.target.matches('[data-lb="form"]')) return; e.preventDefault();
    const v = (E('lbName').value || '').trim(); if (!v) { E('lbName').focus(); return; }
    ls.set('eh-name', v.slice(0, 16)); E('lbName').blur(); atEnd();
  });
  document.addEventListener('keydown', e => { if (e.target && e.target.id === 'lbName') e.stopPropagation(); }, true);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-lb]'); if (!a || a.tagName === 'FORM') return;
    if (a.dataset.lb === 'view') openView();
    if (a.dataset.lb === 'tab') {
      const by = a.dataset.by;
      if (a.dataset.at === 'view') openView(by);
      else { endBy = by; const box = endBox(); call('/top?pid=' + pid + '&by=' + by).then(b => { if (posted) posted.b = Object.assign({}, b, { run: posted.b.run }); show(box, posted ? posted.b : b); }).catch(() => {}); }
    }
    if (a.dataset.lb === 'close') E('lbView').hidden = true;
    if (a.dataset.lb === 'rename') { const r = run(); const box = endBox(); if (r && box) { posted = null; askName(box, r); const i = E('lbName'); i.focus(); i.select(); } }
  });
  const endEl = E('end');
  if (endEl) new MutationObserver(() => { if (!endEl.hidden) atEnd(); }).observe(endEl, { attributes: true, attributeFilter: ['hidden'] });

  /* ---- 🏆 Leaderboard on the start screen ---- */
  async function openView(by) {
    by = BYL[by] ? by : 't';
    let v = E('lbView');
    if (!v) { v = document.createElement('div'); v.id = 'lbView'; v.className = 'overlay dim-bg'; v.style.zIndex = 70; v.innerHTML = `<div class="card lb"></div>`; document.body.appendChild(v); }
    const c = v.querySelector('.card'); v.hidden = false;
    c.innerHTML = `<h3>🏆 Leaderboard</h3>${tabs(by, 'view')}<p class="msg">${BYD[by]} Loading…</p>`;
    let inner;
    try { const b = await call('/top?pid=' + pid + '&by=' + by); inner = `${tabs(by, 'view')}<p class="msg">${BYD[by]}</p>${listHTML(b, { cta: 'Be the first!' })}${standLine(b)}${window.EH_SOCIAL && b.top.length > 1 ? '<p class="msg">Tap a name to challenge them ⚔️ · 🏆 = tournament wins</p>' : ''}`; }
    catch (e) { inner = `<p class="msg">${esc(e.message)}</p>`; }
    c.innerHTML = `<h3>🏆 Leaderboard</h3>${inner}<button class="ghost" data-lb="close">Close</button>`;
  }
  const sb = E('startBtn');
  if (sb) { const b = document.createElement('button'); b.className = 'ghost'; b.id = 'lbBtn'; b.dataset.lb = 'view'; b.textContent = '🏆 Leaderboard'; sb.insertAdjacentElement('afterend', b); }

  /* ---- live points under the 💀 count (playing, and while watching) ---- */
  const ptsEl = document.createElement('div'); ptsEl.id = 'ehPts'; ptsEl.hidden = true; document.body.appendChild(ptsEl);
  setInterval(() => {
    let m = '', L = null; try { m = window.EHG.mode(); L = window.EHG.live(); } catch (e) {}
    const show = L && /^(g3|g3level|g3chest|g3pause|watch)$/.test(m);
    ptsEl.hidden = !show; if (show) ptsEl.textContent = nf(PTS(L)) + ' PTS';   // no ⭐: that is a pickup in the game
  }, 250);
  /* ---- Leaderboard: on/off in the pause menu ---- */
  const tg = document.querySelector('#pause .toggles');
  if (tg) {
    const b = document.createElement('button'); b.className = 'ghost'; b.id = 'lbTog';
    const lab = () => { b.textContent = 'Leaderboard: ' + (on() ? 'on' : 'off'); };
    b.onclick = () => { ls.set('eh-lb', on() ? 'off' : 'on'); lab(); }; lab(); tg.appendChild(b);
  }
})();
