// Tela travada numa posição só + prévia do texto acima do teclado
(function(){
  const css = document.createElement('style');
  css.textContent = `@media (orientation:portrait){
    #epicosOfflineOverlay{inset:auto!important;left:50%!important;top:50%!important;width:100vh!important;height:100vw!important;transform:translate(-50%,-50%) rotate(90deg)!important;box-sizing:border-box}
  }
  #digitando{position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:2147483500;display:none;width:min(70vw,520px);box-sizing:border-box;padding:7px 14px;border-radius:10px;background:#020617;border:2px solid #f59e0b;color:#fff;font:700 15px 'Exo 2',system-ui,sans-serif;white-space:nowrap;overflow:hidden;pointer-events:none;text-align:left}`;
  document.head.appendChild(css);

  const SEL = 'input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]),textarea';
  const isField = el => !!(el && el.matches && el.matches(SEL) && !el.readOnly && !el.disabled);

  // Sempre a mesma posição: o jogo não gira e o teclado abre no mesmo sentido.
  // O navegador só permite travar em tela cheia ou app instalado.
  function lock(){
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape-primary').catch(() => {}); } catch(e){}
  }
  document.addEventListener('pointerup', () => {
    if (!matchMedia('(pointer:coarse)').matches) return;
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(lock).catch(() => {});
    else lock();
  }, true);
  document.addEventListener('fullscreenchange', lock);

  let bar = null;
  function show(el){
    if (!bar) { bar = document.createElement('div'); bar.id = 'digitando'; document.body.appendChild(bar); }
    const v = el.type === 'password' ? '•'.repeat(el.value.length) : el.value;
    bar.textContent = v || el.placeholder || '';
    bar.style.opacity = v ? '1' : '.6';
    bar.style.display = 'block';
    bar.scrollLeft = bar.scrollWidth;
  }
  document.addEventListener('focusin', ev => {
    if (!isField(ev.target) || !matchMedia('(pointer:coarse)').matches) return;
    ev.target.setAttribute('autocomplete', 'off');
    show(ev.target);
  });
  document.addEventListener('input', ev => { if (ev.target === document.activeElement && isField(ev.target)) show(ev.target); });
  document.addEventListener('focusout', () => { if (bar) bar.style.display = 'none'; });
  // o botão Enviar limpa o campo por código, sem disparar "input"
  setInterval(() => { const a = document.activeElement; if (bar && bar.style.display === 'block' && isField(a)) show(a); }, 300);

  lock();
})();
