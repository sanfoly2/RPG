# Uma conta por e-mail Google + save protegido no Worker. Rodar dentro de ~/RPG
import re, sys, time

arq = {p: open(p, encoding='utf-8').read() for p in ('game.js', 'worker-online/index.js', 'index.html', 'sw.js')}

def troca(p, velho, novo):
    n = arq[p].count(velho)
    if n != 1:
        sys.exit(f'PAREI, nada foi alterado. Trecho encontrado {n}x em {p}: {velho[:60]}')
    arq[p] = arq[p].replace(velho, novo)

def bloco(p, ini, fim, novo):
    a = arq[p].find(ini); b = arq[p].find(fim, a + 1)
    if a < 0 or b < 0:
        sys.exit(f'PAREI, nada foi alterado. Não achei o bloco em {p}: {ini}')
    arq[p] = arq[p][:a] + novo + arq[p][b:]

W = 'worker-online/index.js'
troca(W, "  if (path === 'sync') {\n    const id = str(b.id);", r"""  if (path === 'login') {
    const tk = String(b.token || '');
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(tk));
    const info = r.ok ? await r.json() : null;
    if (!info || !info.sub || info.aud !== '284078753071-vpqp5kf268i6cjg7oql7jkj40v52o4ni.apps.googleusercontent.com') return fail('Login Google inválido.', 401);
    const id = 'g_' + info.sub, session = crypto.randomUUID() + crypto.randomUUID();
    await storage.put('s:' + id, session);
    return json({ ok: true, id, session });
  }
  if (path === 'save') {
    const [id, session] = String(req.headers.get('Authorization') || '').replace('Bearer ', '').split(':');
    if (!id || !session || (await storage.get('s:' + id)) !== session) return fail('Sessão expirada.', 401);
    const atual = await storage.get('sv:' + id);
    if (req.method === 'GET') return json({ ok: true, save: atual || null });
    const sv = b.save;
    if (b.id !== id || !sv || !sv.cls || JSON.stringify(sv).length > 500000) return fail('Dados inválidos.');
    if (atual && atual.createdAt !== sv.createdAt) return fail('Esta conta já tem personagem.', 409);
    await storage.put('sv:' + id, sv);
    return json({ ok: true });
  }

  if (path === 'sync') {
    const id = str(b.id);""")

G = 'game.js'
bloco(G, 'function syncCloudSave(immediate){', 'function persist(){', r"""const SESSION_KEY = 'epicos_session';
function getSession(){ try { return localStorage.getItem(SESSION_KEY) || ''; } catch(e){ return ''; } }
function syncCloudSave(immediate){
  const key = getSaveStorageKey();
  if(!key.startsWith('g_') || !save || !save.cls || !getSession()) return;
  const snapshot = () => JSON.stringify({ id: key, save: save });
  const doSend = (body) => {
    fetch(ARENA_API_URL + '/online/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getSession() },
      body: body
    }).then(r => {
      if(r.status === 401) { try { localStorage.removeItem(SESSION_KEY); } catch(e){} }
      if(r.status === 401 || r.status === 409) window.location.reload();
    }).catch(()=>{});
    if(typeof scheduleOnlineRankSync === 'function') scheduleOnlineRankSync();
  };
  if(immediate){
    if(_cloudSaveTimer){ clearTimeout(_cloudSaveTimer); _cloudSaveTimer = null; }
    const body = snapshot();
    setTimeout(() => doSend(body), 80);
    return;
  }
  if(_cloudSaveTimer) return;
  _cloudSaveTimer = setTimeout(() => { _cloudSaveTimer = null; doSend(snapshot()); }, 2000);
}
async function loadCloudSave(userKey){
  if(!String(userKey).startsWith('g_')) return null;
  const session = getSession();
  if(!session.startsWith(userKey + ':')) throw new Error('sem sessao');
  const res = await fetch(ARENA_API_URL + '/online/save', {
    headers: { 'Authorization': 'Bearer ' + session }, signal: AbortSignal.timeout(8000)
  });
  const data = await res.json();
  if(!res.ok || !data.ok) throw new Error('falha ao carregar');
  return data.save ? normalizeSaveData(data.save) : null;
}
""")
troca(G, "async function completeSocialSession(provider, rawId, rawName, email){", "async function completeSocialSession(provider, rawId, rawName, email, token){")
troca(G, "  const accounts = loadAccounts();\n  const isNewAccount = !accounts[u];", r"""  let cloud = null;
  if(isGoogle){
    try {
      const res = await fetch(ARENA_API_URL + '/online/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token }), signal: AbortSignal.timeout(8000)
      });
      const data = await res.json();
      if(!res.ok || data.id !== u) throw new Error('login recusado');
      localStorage.setItem(SESSION_KEY, u + ':' + data.session);
      cloud = await loadCloudSave(u);
    } catch(e) {
      toast('Não foi possível verificar sua conta. Confira a internet e tente de novo.', '#ff6b6b');
      openModal('authModal');
      return;
    }
  }
  const accounts = loadAccounts();
  const isNewAccount = !accounts[u];""")
troca(G, """  const cloud = await loadCloudSave(u);
  if(cloud && cloud.cls){
    if(!save.cls || (cloud.updatedAt || 0) > (save.updatedAt || 0)){
      save = cloud;
    }
  }
""", "  if(cloud && cloud.cls) save = cloud;\n")
troca(G, "profile.email ? profile.email.split('@')[0] : ''), profile.email);", "profile.email ? profile.email.split('@')[0] : ''), profile.email, token);")
troca(G, """      if(cloud && cloud.cls){
        if(!save.cls || (cloud.updatedAt || 0) > (save.updatedAt || 0)) save = cloud;
      }
""", "      if(cloud && cloud.cls) save = cloud;\n")

arq['index.html'], a = re.subn(r'game\.js\?v=\d+', 'game.js?v=' + time.strftime('%Y%m%d%H%M%S'), arq['index.html'])
arq['sw.js'], c = re.subn(r'epicos-core-v(\d+)', lambda m: f'epicos-core-v{int(m[1])+1}', arq['sw.js'], count=1)
if a != 1 or c != 1:
    sys.exit('PAREI, nada foi alterado. Não achei a versão no index.html/sw.js')
for p, s in arq.items():
    open(p, 'w', encoding='utf-8').write(s)
print('OK: conta única aplicada.')
