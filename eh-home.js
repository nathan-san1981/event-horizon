/* Event Horizon on the phone's home screen. A "📲 Save to your phone screen" button on the start screen with the steps for
   this phone, the black-hole icon, and (iPhone) the player's name and leaderboard place carried over into the saved copy.
   Loaded before eh-board.js so a carried-over player is in place before the leaderboard reads it. */
(function () {
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const ua = navigator.userAgent, iOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua), iChrome = /CriOS|FxiOS|EdgiOS/.test(ua);
  const standalone = navigator.standalone === true || (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches));
  let framed = false; try { framed = window.top !== window.self; } catch (e) { framed = true; }
  const clean = () => { const u = new URL(location.href); if (u.searchParams.has('me')) { u.searchParams.delete('me'); history.replaceState(null, '', u.pathname + u.search + u.hash); } };

  // a saved iPhone copy keeps its own storage: the link it was saved from carries who you are (only that link, only on your phone)
  try {
    const me = new URLSearchParams(location.search).get('me');
    if (me) {
      const [p, n, c] = me.split('~');
      if (/^[A-Za-z0-9_-]{8,40}$/.test(p) && !ls.get('eh-pid')) { ls.set('eh-pid', p); if (n && !ls.get('eh-name')) ls.set('eh-name', decodeURIComponent(n).slice(0, 16)); if (c && !ls.get('eh-char')) ls.set('eh-char', c.replace(/[^a-z]/g, '').slice(0, 12)); }
      if (!standalone) clean();
    }
  } catch (e) {}
  // iPhones use the page's own address and icon when there is no app file, which is what lets the link above come along
  if (iOS) { const m = document.querySelector('link[rel="manifest"]'); if (m) m.remove(); }
  if (standalone || framed) return;

  let offer = null;                                    // Android: the browser's own install box, when it offers one
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; const b = document.getElementById('hsGo'); if (b) b.hidden = false; });
  window.addEventListener('appinstalled', () => { const b = document.getElementById('hsBtn'); if (b) b.remove(); close(); });

  const css = document.createElement('style');
  css.textContent = `
  #hsView{background:rgba(5,4,10,.94);z-index:71}
  #hsView .card{display:flex;flex-direction:column;gap:12px;text-align:left;max-height:calc(100dvh - 40px);overflow-y:auto}
  #hsView h3{font-family:var(--display);font-weight:800;font-size:20px;margin:0;text-align:center}
  #hsView img{width:84px;height:84px;border-radius:19px;align-self:center;box-shadow:0 0 0 1px var(--line),0 8px 30px rgba(255,170,80,.25)}
  #hsView ol{margin:0;padding-left:1.4em;display:flex;flex-direction:column;gap:9px;font-size:16px;line-height:1.4}
  #hsView ol b{color:var(--disk)}
  #hsView .msg{font-size:14px;color:var(--dim);margin:0;text-align:center;line-height:1.45}
  #hsView .link{background:none;border:0;color:var(--cold);font-size:13px;padding:2px;text-decoration:underline}
  #hsView .ico{display:inline-block;vertical-align:-4px;width:20px;height:20px}
  `;
  document.head.appendChild(css);
  const share = `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>`;
  const STEPS = {
    ios: [`Tap the <b>Share</b> button ${share} ${iChrome ? 'at the top right, next to the address' : 'at the bottom of Safari'}.`, `Scroll down and tap <b>Add to Home Screen</b>.`, `Tap <b>Add</b>. The black hole is now on your phone screen.`],
    android: [`Tap the <b>⋮</b> menu at the top right of Chrome.`, `Tap <b>Add to Home screen</b> (it may say <b>Install app</b>).`, `Tap <b>Add</b> or <b>Install</b>. The black hole is now on your phone screen.`],
    other: [`On a phone, open this page in Safari (iPhone) or Chrome (Android) and come back to this button.`, `On a computer, use the install button at the right end of the address bar, or bookmark this page.`],
  };
  let which = iOS ? 'ios' : android ? 'android' : 'other';
  function draw() {
    const c = document.querySelector('#hsView .card');
    c.innerHTML = `<h3>📲 Save it to your phone</h3><img src="icon-180.png" alt="">
      <p class="msg">Put Event Horizon on your phone screen like an app. It opens full screen, with no address bar in the way.</p>
      <button class="go" id="hsGo" ${offer && which === 'android' ? '' : 'hidden'}>Install it now</button>
      <ol>${STEPS[which].map(s => `<li>${s}</li>`).join('')}</ol>
      <p class="msg">${which === 'ios' ? `<button class="link" data-hs="android">I have an Android phone</button>` : which === 'android' ? `<button class="link" data-hs="ios">I have an iPhone</button>` : `<button class="link" data-hs="ios">iPhone steps</button> · <button class="link" data-hs="android">Android steps</button>`}</p>
      <button class="ghost" data-hs="close">Close</button>`;
  }
  function open() {
    let v = document.getElementById('hsView');
    if (!v) { v = document.createElement('div'); v.id = 'hsView'; v.className = 'overlay dim-bg'; v.innerHTML = `<div class="card"></div>`; document.body.appendChild(v); }
    v.hidden = false; draw(); ls.set('eh-hs-seen', '1'); const b = document.getElementById('hsBtn'); if (b) b.classList.remove('new');
    if (iOS) {                                        // while the steps are showing, the address carries who you are into the saved copy
      const p = ls.get('eh-pid'); if (p) { const u = new URL(location.href); u.searchParams.set('me', [p, encodeURIComponent(ls.get('eh-name') || ''), ls.get('eh-char') || ''].join('~')); history.replaceState(null, '', u.pathname + u.search + u.hash); }
    }
  }
  function close() { const v = document.getElementById('hsView'); if (v) v.hidden = true; clean(); }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-hs],#hsBtn,#hsGo'); if (!a) return;
    if (a.id === 'hsBtn') return open();
    if (a.id === 'hsGo') { if (offer) { offer.prompt(); offer.userChoice.then(() => { offer = null; close(); }).catch(() => {}); } return; }
    if (a.dataset.hs === 'close') return close();
    which = a.dataset.hs; draw();
  });
  window.addEventListener('pagehide', clean);
  function add() {
    const sb = document.getElementById('startBtn'); if (!sb || document.getElementById('hsBtn')) return;
    const b = document.createElement('button'); b.className = 'ghost'; b.id = 'hsBtn'; b.textContent = '📲 Save to your phone screen';
    const line = document.getElementById('bestLine'); (line || sb).insertAdjacentElement(line ? 'beforebegin' : 'afterend', b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(add, 0)); else setTimeout(add, 0);
})();
