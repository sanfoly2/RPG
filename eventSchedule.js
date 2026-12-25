window.TEST_UNLOCK_ARENA = true;
(function(){
  const style = document.createElement('style');
  style.textContent = `
    @keyframes evWiggle { 0%,100%{transform:rotate(0)} 20%{transform:rotate(-8deg) scale(1.06)} 40%{transform:rotate(8deg) scale(1.06)} 60%{transform:rotate(-5deg)} 80%{transform:rotate(5deg)} }
    .ev-badge { position:absolute; top:6px; right:6px; z-index:5; font-size:10px; font-weight:800; padding:3px 7px; border-radius:999px; pointer-events:none; box-shadow:0 2px 6px rgba(0,0,0,.45); }
    .ev-live { background:#ef4444; color:#fff; animation:evWiggle 1.1s infinite; }
    .ev-soon { background:#f59e0b; color:#111; animation:evWiggle 2s infinite; }
    .ev-lock { background:rgba(15,23,42,.92); color:#cbd5e1; border:1px solid #475569; }
    .ev-locked { opacity:0.62; filter:grayscale(0.45); }
  `;
  document.head.appendChild(style);

  function brNow(){
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone:'America/Sao_Paulo', hour:'2-digit', minute:'2-digit', hour12:false }).formatToParts(new Date());
    const h = Number(parts.find(p => p.type === 'hour').value) % 24;
    const m = Number(parts.find(p => p.type === 'minute').value);
    return { h, m, mins: h * 60 + m };
  }

  function getStatus(){
    if (window.TEST_UNLOCK_ARENA) return { state:'live', label:'⚔️ AO VIVO!' };
    const { mins } = brNow();
    const wins = [[720, 780], [1260, 1320]];
    for (const [s, e] of wins) {
      if (mins >= s && mins < e) return { state:'live', label:'⚔️ AO VIVO!' };
    }
    let next = wins.find(([s]) => s > mins);
    let diff = next ? next[0] - mins : (1440 - mins + wins[0][0]);
    const hh = next ? String(next[0] / 60).padStart(2, '0') + ':00' : '12:00';
    if (diff <= 15) return { state:'soon', label:'⏰ ' + diff + ' min', next: hh };
    return { state:'lock', label:'🔒 ' + hh, next: hh };
  }

  window.eventSchedule={getStatus};

  function apply(){
    const st = getStatus();
    document.querySelectorAll('.om-duel1, .om-duel3').forEach(el => {
      el.style.position = 'relative';
      let b = el.querySelector('.ev-badge');
      if (!b) { b = document.createElement('span'); el.appendChild(b); }
      b.className = 'ev-badge ' + (st.state === 'live' ? 'ev-live' : st.state === 'soon' ? 'ev-soon' : 'ev-lock');
      b.textContent = st.label;
      el.classList.toggle('ev-locked', st.state !== 'live');
      if (!el.dataset.evBound) {
        el.dataset.evBound = '1';
        el.addEventListener('click', (ev) => {
          const cur = getStatus();
          if (cur.state !== 'live') {
            ev.stopImmediatePropagation();
            ev.preventDefault();
            if (window.TEST_UNLOCK_ARENA) { /* liberado para teste */ } else { (typeof toast === 'function' ? toast('⏳ Evento fechado! Horários: 12h às 13h e 21h às 22h (Brasília)', '#ffd166') : console.log('Evento fechado: 12h-13h e 21h-22h')); }
          }
        }, true);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
  setInterval(apply, 10000);
})();
