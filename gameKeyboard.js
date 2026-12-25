// Tela na vertical + teclado do celular virado igual ao jogo
(function(){
  const css = document.createElement('style');
  css.textContent = `@media (orientation:portrait){
    #epicosOfflineOverlay{inset:auto!important;left:50%!important;top:50%!important;width:100vh!important;height:100vw!important;transform:translate(-50%,-50%) rotate(90deg)!important;box-sizing:border-box}
  }`;
  document.head.appendChild(css);

  const SEL = 'input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]),textarea';
  const isField = el => !!(el && el.matches && el.matches(SEL) && !el.readOnly && !el.disabled);

  // Digitando: deita o sistema para o teclado abrir no mesmo sentido do jogo.
  // Fora disso: vertical. O navegador só permite em tela cheia ou app instalado.
  function lock(){
    const alvo = isField(document.activeElement) ? 'landscape-primary' : 'portrait';
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock(alvo).catch(() => {}); } catch(e){}
  }
  function fullscreenAndLock(){
    if (!matchMedia('(pointer:coarse)').matches) return;
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(lock).catch(() => {});
    else lock();
  }
  document.addEventListener('pointerup', fullscreenAndLock, true);
  document.addEventListener('fullscreenchange', lock);

  let volta = null;
  document.addEventListener('focusin', ev => {
    if (!isField(ev.target)) return;
    clearTimeout(volta);
    fullscreenAndLock();
    setTimeout(() => { if (document.activeElement === ev.target) ev.target.scrollIntoView({ block: 'center' }); }, 700);
  });
  // espera um pouco para o toque em "Enviar" não se perder na rotação
  document.addEventListener('focusout', () => { clearTimeout(volta); volta = setTimeout(lock, 600); });

  lock();
})();
