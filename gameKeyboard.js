// Teclado próprio do jogo + tela travada na vertical
(function(){
  const css = document.createElement('style');
  css.textContent = `
  #gkbWrap{position:fixed;inset:0;z-index:2147483500;pointer-events:none;display:none;flex-direction:column;justify-content:flex-end}
  #gkbWrap.show{display:flex}
  @media (orientation:portrait){
    #gkbWrap,#epicosOfflineOverlay{inset:auto!important;left:50%!important;top:50%!important;width:100vh!important;height:100vw!important;transform:translate(-50%,-50%) rotate(90deg)!important;box-sizing:border-box}
  }
  #gkb{pointer-events:auto;background:#0b1220;border-top:2px solid #f59e0b;padding:5px 6px 7px;display:flex;flex-direction:column;gap:4px;font-family:'Exo 2',system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none}
  #gkbView{color:#fff;background:#020617;border-radius:8px;padding:5px 10px;font-size:14px;white-space:nowrap;overflow:hidden;display:flex;justify-content:flex-end;min-height:20px}
  #gkbView span{margin-right:auto;white-space:pre}
  .gkbRow{display:flex;gap:4px;justify-content:center}
  .gkbRow button{flex:1;max-width:64px;height:min(36px,10vmin);border:0;border-radius:7px;background:#1e293b;color:#fff;font:700 15px 'Exo 2',system-ui,sans-serif;padding:0}
  .gkbRow button:active{background:#f59e0b;color:#111}
  .gkbRow button.wide{flex:1.8;max-width:110px;background:#334155}
  .gkbRow button.space{flex:5;max-width:320px}
  .gkbRow button.ok{background:#f59e0b;color:#111}`;
  document.head.appendChild(css);

  const SEL = 'input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]),textarea';
  const isField = el => el && el.matches && el.matches(SEL) && !el.readOnly && !el.disabled;
  const LAYOUTS = {
    abc: ['qwertyuiop', 'asdfghjklç', 'zxcvbnm', 'áéíóúãõâêô'],
    num: ['1234567890', '@#$_&-+()/', '*"\':;!?,.', '%=<>[]{}\\|']
  };
  let target = null, mode = 'abc', shift = false, wrap, view, rows;

  // impede o teclado do Android/Google de abrir
  function mute(root){
    if (!root.querySelectorAll) return;
    if (isField(root)) root.setAttribute('inputmode', 'none');
    root.querySelectorAll(SEL).forEach(el => { if (isField(el)) el.setAttribute('inputmode', 'none'); });
  }

  function refresh(){
    const v = target.type === 'password' ? '•'.repeat(target.value.length) : target.value;
    view.firstChild.textContent = v || target.placeholder || '';
    view.firstChild.style.opacity = v ? '1' : '.45';
  }

  function setValue(v){
    const max = target.maxLength;
    target.value = max > 0 ? v.slice(0, max) : v;
    target.dispatchEvent(new Event('input', { bubbles: true }));
    refresh();
  }

  function press(k){
    if (!target) return;
    if (k === 'shift') { shift = !shift; return draw(); }
    if (k === 'mode') { mode = mode === 'abc' ? 'num' : 'abc'; return draw(); }
    if (k === 'back') return setValue(target.value.slice(0, -1));
    if (k === 'ok') {
      const el = target;
      ['keydown', 'keypress', 'keyup'].forEach(t => el.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true })));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return close();
    }
    setValue(target.value + (shift ? k.toUpperCase() : k));
    if (shift) { shift = false; draw(); }
  }

  function button(label, key, cls){
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.dataset.k = key;
    if (cls) b.className = cls;
    return b;
  }

  function draw(){
    rows.textContent = '';
    LAYOUTS[mode].forEach((line, i) => {
      const r = document.createElement('div'); r.className = 'gkbRow';
      if (i === 2) r.appendChild(button('⇧', 'shift', 'wide' + (shift ? ' ok' : '')));
      for (const c of line) r.appendChild(button(shift ? c.toUpperCase() : c, c));
      if (i === 2) r.appendChild(button('⌫', 'back', 'wide'));
      rows.appendChild(r);
    });
    const r = document.createElement('div'); r.className = 'gkbRow';
    r.append(button(mode === 'abc' ? '123' : 'ABC', 'mode', 'wide'), button(',', ','), button('espaço', ' ', 'space'), button('.', '.'), button('OK', 'ok', 'wide ok'));
    rows.appendChild(r);
  }

  function build(){
    wrap = document.createElement('div'); wrap.id = 'gkbWrap';
    const kb = document.createElement('div'); kb.id = 'gkb';
    view = document.createElement('div'); view.id = 'gkbView';
    view.appendChild(document.createElement('span'));
    rows = document.createElement('div'); rows.style.cssText = 'display:flex;flex-direction:column;gap:4px';
    kb.append(view, rows); wrap.appendChild(kb); document.body.appendChild(wrap);
    kb.addEventListener('pointerdown', ev => {
      ev.preventDefault(); ev.stopPropagation();
      const b = ev.target.closest('button');
      if (b) press(b.dataset.k);
    });
    ['click', 'mousedown', 'touchstart'].forEach(t => kb.addEventListener(t, ev => ev.stopPropagation(), { passive: true }));
  }

  function open(el){
    if (!wrap) build();
    target = el; mode = 'abc'; shift = false;
    draw(); refresh(); wrap.classList.add('show');
  }

  function close(){
    if (!wrap || !target) return;
    const el = target; target = null;
    wrap.classList.remove('show');
    el.blur();
  }

  document.addEventListener('focusin', ev => { if (isField(ev.target)) { ev.target.setAttribute('inputmode', 'none'); open(ev.target); } });
  document.addEventListener('pointerdown', ev => {
    if (isField(ev.target)) { ev.target.setAttribute('inputmode', 'none'); if (document.activeElement === ev.target) open(ev.target); return; }
    if (target && !(ev.target.closest && ev.target.closest('#gkbWrap'))) close();
  }, true);
  setInterval(() => { if (target && !target.getClientRects().length) close(); }, 400);

  // trava na vertical (o navegador só permite em tela cheia ou app instalado)
  function lockPortrait(){
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait').catch(() => {}); } catch(e){}
  }
  document.addEventListener('pointerup', () => {
    if (!matchMedia('(pointer:coarse)').matches) return;
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(lockPortrait).catch(() => {});
    else lockPortrait();
  }, true);
  document.addEventListener('fullscreenchange', lockPortrait);

  function start(){
    mute(document.body);
    new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(mute))).observe(document.body, { childList: true, subtree: true });
    lockPortrait();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
