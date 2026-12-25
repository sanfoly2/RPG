// Medidor temporario de travadas. Nao muda o jogo.
(function(){
  let soma = {}, last = performance.now(), box = null;
  const linhas = [];
  function medir(obj, nome, rotulo){
    if(!obj || typeof obj[nome] !== 'function') return;
    const f = obj[nome];
    obj[nome] = function(){
      const t = performance.now();
      try { return f.apply(this, arguments); }
      finally {
        const d = performance.now() - t;
        const k = rotulo || nome;
        const s = soma[k] || (soma[k] = { ms: 0, n: 0 });
        s.ms += d; s.n++;
      }
    };
  }
  for(const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]){
    if(!C) continue;
    for(const n of ['compileShader','linkProgram','getProgramParameter','getProgramInfoLog','getUniformLocation','texImage2D','texSubImage2D','texStorage2D','generateMipmap','bufferData','readPixels','deleteProgram']) medir(C.prototype, n, 'webgl.' + n);
  }
  medir(window.Storage && Storage.prototype, 'setItem', 'salvar.localStorage');
  medir(JSON, 'stringify', 'JSON.stringify');
  medir(JSON, 'parse', 'JSON.parse');
  medir(window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, 'getImageData', 'canvas.getImageData');
  medir(window.HTMLCanvasElement && HTMLCanvasElement.prototype, 'toDataURL', 'canvas.toDataURL');
  medir(window.HTMLMediaElement && HTMLMediaElement.prototype, 'play', 'audio.play');
  const AC = window.AudioContext || window.webkitAudioContext;
  if(AC) for(const n of ['createBuffer','decodeAudioData','resume']) medir(window.BaseAudioContext ? BaseAudioContext.prototype : AC.prototype, n, 'audio.' + n);

  function mostrar(){
    if(!document.body) return;
    if(!box){
      box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:8px;top:8px;max-width:92vw;z-index:2147483647;background:#000;color:#0f0;font:11px monospace;padding:8px;border:1px solid #0f0;white-space:pre-wrap;pointer-events:none;opacity:.75';
      box.onclick = () => { box.remove(); box = null; };
      document.body.appendChild(box);
    }
    box.textContent = 'TRAVADAS \n' + linhas.join('\n');
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); soma = {}; });
  function tick(){
    const agora = performance.now(), gap = agora - last;
    last = agora;
    const jogo = document.getElementById('game');
    const fim = !!(window.state && window.state.transitioning);
    if(gap > (fim ? 50 : 150) && !document.hidden && jogo && jogo.classList.contains('in-battle')){
      const top = Object.entries(soma).sort((a, b) => b[1].ms - a[1].ms).slice(0, 4)
        .map(([k, v]) => k + ' ' + Math.round(v.ms) + 'ms x' + v.n).join(', ');
      const modo = (window.state && window.state.mode) || '?';
      linhas.push(Math.round(gap) + 'ms [' + modo + (fim ? ' FIM' : '') + '] ' + (top || 'nada medido'));
      if(linhas.length > 6) linhas.shift();
      mostrar();
    }
    soma = {};
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
