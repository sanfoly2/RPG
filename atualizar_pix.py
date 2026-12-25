# Entrega de PIX conferida no Worker, uma unica vez. Rodar dentro de ~/RPG
import re, sys, time

W, G, F = 'worker-online/index.js', 'game.js', 'functions/pix/[id].js'
arq = {p: open(p, encoding='utf-8').read() for p in (W, G, F, 'index.html', 'sw.js')}

def troca(p, velho, novo):
    n = arq[p].count(velho)
    if n != 1:
        sys.exit(f'PAREI, nada foi alterado. Trecho encontrado {n}x em {p}: {velho[:60]}')
    arq[p] = arq[p].replace(velho, novo)

# 1) a consulta do pagamento passa a informar a conta compradora
troca(F, "item: data.metadata ? data.metadata.item : null",
         "item: data.metadata ? data.metadata.item : null,\n      user: data.metadata ? data.metadata.user : null")

# 2) Worker: confere o pagamento e libera uma unica vez, so para o dono
A = "const atual = await storage.get('sv:' + id);"
troca(W, A, r"""if (b.paymentId) {
      const pid = String(b.paymentId).replace(/\D/g, '');
      const r = await fetch('https://rpg-5fg.pages.dev/pix/' + pid);
      const pg = r.ok ? await r.json().catch(() => null) : null;
      if (!pg || pg.user !== id) return fail('Pagamento não encontrado nesta conta.');
      if (['cancelled', 'rejected', 'refunded', 'charged_back'].includes(pg.status)) return json({ ok: false, done: true });
      if (pg.status !== 'approved') return json({ ok: false });
      if (await storage.get('pay:' + pid)) return json({ ok: false, done: true });
      await storage.put('pay:' + pid, { id, item: pg.item, at: Date.now() });
      return json({ ok: true, item: pg.item });
    }
    """ + A)

# 3) jogo: compra ligada a conta, pendencias guardadas
troca(G, "async function startPixCheckout(itemCode, label){",
         "async function startPixCheckout(itemCode, label){\n  if(!getSession()){ toast('Entre com o Google para comprar.', '#ffd54f'); return; }")
troca(G, "user: save.playerName || 'Jogador' })", "user: save.playerId })")
troca(G, "activePix.id = data.payment_id;",
         "activePix.id = data.payment_id;\n    gravarPix(lerPix().concat(String(data.payment_id)));")
troca(G, "async function checkPixNow(){", r"""const PIX_PEND = 'epicos_pix_pendente';
function lerPix(){ try { return JSON.parse(localStorage.getItem(PIX_PEND)) || []; } catch(e){ return []; } }
function gravarPix(l){ try { localStorage.setItem(PIX_PEND, JSON.stringify(l.slice(-10))); } catch(e){} }
const pixResgatando = new Set();
async function resgatarPix(id){
  id = String(id);
  if(!getSession() || !save.cls || pixResgatando.has(id)) return;
  pixResgatando.add(id);
  try {
    const r = await fetch(ARENA_API_URL + '/online/save', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getSession() },
      body: JSON.stringify({ paymentId: id }) });
    const d = await r.json();
    if(d.ok) grantPurchasedItem(d.item);
    if(d.ok || d.done) gravarPix(lerPix().filter(x => x !== id));
  } catch(e){} finally { pixResgatando.delete(id); }
}
setInterval(() => lerPix().forEach(resgatarPix), 20000);
async function checkPixNow(){""")

arq[G], n = re.subn(r"const itemCode = activePix\.item;\s*closePixModal\(\);\s*try \{ grantPurchasedItem\(itemCode\); \} catch\(err\)\{ console\.error\(err\); \}",
                    "const pid = activePix.id;\n      closePixModal();\n      await resgatarPix(pid);", arq[G])
arq['index.html'], a = re.subn(r'game\.js\?v=\d+', 'game.js?v=' + time.strftime('%Y%m%d%H%M%S'), arq['index.html'])
arq['sw.js'], c = re.subn(r'epicos-core-v(\d+)', lambda m: f'epicos-core-v{int(m[1])+1}', arq['sw.js'], count=1)
if (n, a, c) != (1, 1, 1):
    sys.exit(f'PAREI, nada foi alterado: {(n, a, c)}')
for p, s in arq.items():
    open(p, 'w', encoding='utf-8').write(s)
print('OK: entrega do PIX protegida.')
