const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const MP_ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN || '';

// Tabela oficial de preços no servidor (evita alteração de valor pelo navegador)
const CATALOG = {
  first_recharge_f: { title: 'Épicos RPG - 1ª Recarga (Fúria Foly)', price: 15.99 },
  dia100:           { title: 'Épicos RPG - 100 Diamantes',           price: 2.99 },
  dia250:           { title: 'Épicos RPG - 250 Diamantes',           price: 6.99 },
  dia500:           { title: 'Épicos RPG - 500 Diamantes',           price: 12.99 },
  dia1200:          { title: 'Épicos RPG - 1.200 Diamantes',         price: 29.99 },
  dia2800:          { title: 'Épicos RPG - 2.800 Diamantes',         price: 64.99 },
};

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'Épicos RPG PIX API', configured: Boolean(MP_ACCESS_TOKEN) });
});

// Cria um pagamento PIX no Mercado Pago e devolve o QR Code + Copia e Cola
app.post('/pix', async (req, res) => {
  try {
    if (!MP_ACCESS_TOKEN) {
      return res.status(500).json({ error: 'MP_ACCESS_TOKEN não configurado no Render.' });
    }
    const { item, user, email } = req.body || {};
    const product = CATALOG[item];
    if (!product) {
      return res.status(400).json({ error: 'Pacote inválido.' });
    }

    const idempotencyKey = crypto.randomUUID();
    const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': idempotencyKey
      },
      body: JSON.stringify({
        transaction_amount: product.price,
        description: `${product.title} (${user || 'Jogador'})`,
        payment_method_id: 'pix',
        payer: {
          email: email || 'jogador@epicosrpg.com'
        },
        metadata: {
          user: user || 'Jogador',
          item
        }
      })
    });

    const data = await mpRes.json();
    if (!mpRes.ok) {
      return res.status(mpRes.status).json({ error: data.message || 'Erro ao criar PIX no Mercado Pago', details: data });
    }

    const tx = data.point_of_interaction && data.point_of_interaction.transaction_data;
    res.json({
      payment_id: data.id,
      status: data.status,
      qr_code: tx ? tx.qr_code : null,
      qr_code_base64: tx ? tx.qr_code_base64 : null,
      ticket_url: tx ? tx.ticket_url : null
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro interno no servidor.', message: err.message });
  }
});

// Consulta se o PIX já foi aprovado
app.get('/pix/:id', async (req, res) => {
  try {
    if (!MP_ACCESS_TOKEN) {
      return res.status(500).json({ error: 'MP_ACCESS_TOKEN não configurado no Render.' });
    }
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(req.params.id)}`, {
      headers: { 'Authorization': `Bearer ${MP_ACCESS_TOKEN}` }
    });
    const data = await mpRes.json();
    if (!mpRes.ok) {
      return res.status(mpRes.status).json({ error: data.message || 'Pagamento não encontrado' });
    }
    res.json({
      payment_id: data.id,
      status: data.status,
      item: data.metadata ? data.metadata.item : null
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao consultar pagamento.', message: err.message });
  }
});

// === MODO ONLINE: BANCO DE DADOS (NOMES ÚNICOS + RANKING + CHAT) ===
const DB_FILE = path.join(__dirname, 'players_db.json');
const DB_RESET_EPOCH = 2;
const onlinePlayers = new Map();
const usedNames = new Map(); // lowercaseName -> playerId
const cloudSaves = new Map(); // playerId -> full save object
const onlineChat = [
  { name: 'Sistema', text: 'Servidor Online conectado!', ts: Date.now() }
];

function loadPlayersDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      savePlayersDb();
      return;
    }
    const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (raw.dbVersion !== DB_RESET_EPOCH) {
      onlinePlayers.clear();
      usedNames.clear();
      cloudSaves.clear();
      savePlayersDb();
      console.log('players_db.json zerado para nova temporada (epoch ' + DB_RESET_EPOCH + ').');
      return;
    }
    if (Array.isArray(raw.players)) {
      for (const p of raw.players) {
        if (p && p.id) {
          onlinePlayers.set(p.id, p);
          if (p.name) usedNames.set(String(p.name).trim().toLowerCase(), p.id);
        }
      }
    }
    if (raw.saves && typeof raw.saves === 'object') {
      for (const [id, sv] of Object.entries(raw.saves)) {
        if (id && sv) cloudSaves.set(id, sv);
      }
    }
  } catch (err) {
    console.error('Erro ao carregar players_db.json:', err.message);
  }
}

function savePlayersDb() {
  try {
    const savesObj = {};
    for (const [id, sv] of cloudSaves.entries()) savesObj[id] = sv;
    const payload = JSON.stringify({ dbVersion: DB_RESET_EPOCH, players: Array.from(onlinePlayers.values()), saves: savesObj }, null, 2);
    fs.writeFileSync(DB_FILE, payload, 'utf8');
  } catch (err) {
    console.error('Erro ao salvar players_db.json:', err.message);
  }
}

loadPlayersDb();

app.get('/online/check-name', (req, res) => {
  const cleanName = String(req.query.name || '').replace(/\s+/g, ' ').trim().slice(0, 16);
  const id = String(req.query.id || '').slice(0, 48);
  if (cleanName.length < 3) {
    return res.json({ available: false, error: 'Nome muito curto (mín. 3 letras).' });
  }
  const key = cleanName.toLowerCase();
  const owner = usedNames.get(key);
  const available = !owner || (id && owner === id);
  res.json({ available, error: available ? null : 'Esse nome já está em uso por outro jogador!' });
});

app.post('/online/register-name', (req, res) => {
  const b = req.body || {};
  const id = String(b.id || '').slice(0, 48);
  const cleanName = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!id) return res.status(400).json({ ok: false, error: 'ID obrigatório.' });
  if (cleanName.length < 3) return res.status(400).json({ ok: false, error: 'Nome muito curto (mín. 3 letras).' });

  const key = cleanName.toLowerCase();
  const owner = usedNames.get(key);
  if (owner && owner !== id) {
    return res.status(409).json({ ok: false, error: 'Esse nome já está em uso por outro jogador!' });
  }

  const existing = onlinePlayers.get(id);
  if (existing && existing.name) {
    const oldKey = String(existing.name).trim().toLowerCase();
    if (oldKey !== key && usedNames.get(oldKey) === id) {
      usedNames.delete(oldKey);
    }
  }

  usedNames.set(key, id);
  onlinePlayers.set(id, Object.assign({
    id,
    name: cleanName,
    cls: 'tank',
    level: 1,
    power: 0,
    towerFloor: 1,
    equippedSkin: 'default',
    duelWins: 0
  }, existing || {}, { id, name: cleanName, updatedAt: Date.now() }));
  savePlayersDb();

  res.json({ ok: true, id, name: cleanName });
});

app.get('/online/save/:id', (req, res) => {
  const id = String(req.params.id || '').slice(0, 64);
  if (!id) return res.status(400).json({ ok: false, error: 'id obrigatório' });
  const sv = cloudSaves.get(id) || null;
  res.json({ ok: true, save: sv });
});

app.post('/online/save', (req, res) => {
  const b = req.body || {};
  const id = String(b.id || '').slice(0, 64);
  const sv = b.save;
  if (!id || !sv || typeof sv !== 'object') {
    return res.status(400).json({ ok: false, error: 'dados inválidos' });
  }
  sv.updatedAt = Date.now();
  cloudSaves.set(id, sv);
  savePlayersDb();
  res.json({ ok: true, updatedAt: sv.updatedAt });
});

app.post('/online/sync', (req, res) => {
  const b = req.body || {};
  const id = String(b.id || '').slice(0, 48);
  if (!id) return res.status(400).json({ error: 'id obrigatório' });

  let cleanName = String(b.name || 'Herói').replace(/\s+/g, ' ').trim().slice(0, 24);
  const key = cleanName.toLowerCase();
  const owner = usedNames.get(key);
  const existing = onlinePlayers.get(id);
  if (owner && owner !== id) {
    cleanName = existing && existing.name ? existing.name : ('Herói_' + id.slice(-4));
  } else if (cleanName.length >= 3) {
    if (existing && existing.name) {
      const oldKey = String(existing.name).trim().toLowerCase();
      if (oldKey !== key && usedNames.get(oldKey) === id) usedNames.delete(oldKey);
    }
    usedNames.set(key, id);
  }

  onlinePlayers.set(id, {
    id,
    name: cleanName,
    cls: ['tank', 'archer', 'mage'].includes(b.cls) ? b.cls : 'tank',
    level: Math.max(1, Number(b.level) || 1),
    power: Math.max(0, Number(b.power) || 0),
    towerFloor: Math.max(1, Number(b.towerFloor) || 1),
    equippedSkin: String(b.equippedSkin || 'default').slice(0, 32),
    duelWins: Math.max(0, Number(b.duelWins) || 0),
    inDuelLobby: Boolean(b.inDuelLobby),
    lastSeen: Date.now(),
    updatedAt: Date.now()
  });
  savePlayersDb();

  res.json({ ok: true });
});

app.post('/online/reset-all', (req, res) => {
  onlinePlayers.clear();
  usedNames.clear();
  cloudSaves.clear();
  savePlayersDb();
  res.json({ ok: true, cleared: true });
});

app.get('/online/ranking', (req, res) => {
  const players = Array.from(onlinePlayers.values())
    .sort((a, b) => (b.power - a.power) || (b.duelWins - a.duelWins))
    .slice(0, 50);
  res.json({ players });
});

app.get('/online/chat', (req, res) => {
  res.json({ messages: onlineChat.slice(-50) });
});

app.post('/online/chat', (req, res) => {
  const b = req.body || {};
  const name = String(b.name || 'Herói').trim().slice(0, 24);
  const text = String(b.text || '').trim().slice(0, 120);
  if (!text) return res.status(400).json({ error: 'mensagem vazia' });

  onlineChat.push({ name, text, ts: Date.now() });
  if (onlineChat.length > 50) onlineChat.shift();
  res.json({ ok: true });
});


// === SALA DE DUELO ONLINE (CONVITE E ACEITE) ===
const duelInvites = new Map();

function cleanupDuelInvites() {
  const now = Date.now();
  for (const [k, inv] of duelInvites.entries()) {
    if (now - inv.createdAt > 60000) duelInvites.delete(k);
  }
}

app.get('/online/duel-lobby', (req, res) => {
  const now = Date.now();
  const players = Array.from(onlinePlayers.values())
    .filter(p => p.inDuelLobby && (now - (p.lastSeen || p.updatedAt || 0) < 90000))
    .sort((a, b) => (b.power - a.power) || (b.duelWins - a.duelWins));
  res.json({ players });
});

app.post('/online/duel/challenge', (req, res) => {
  cleanupDuelInvites();
  const b = req.body || {};
  const fromId = String(b.fromId || '').slice(0, 64);
  const toId = String(b.toId || '').slice(0, 64);
  if (!fromId || !toId || fromId === toId) {
    return res.status(400).json({ ok: false, error: 'Jogadores inválidos.' });
  }
  const fromPlayer = onlinePlayers.get(fromId);
  const invId = 'duel_' + fromId + '_' + toId + '_' + Date.now();
  const inv = {
    id: invId,
    fromId,
    fromName: (fromPlayer && fromPlayer.name) || String(b.fromName || 'Desafiante').slice(0, 24),
    fromPower: (fromPlayer && fromPlayer.power) || Number(b.fromPower) || 0,
    fromCls: (fromPlayer && fromPlayer.cls) || 'tank',
    fromLevel: (fromPlayer && fromPlayer.level) || 1,
    fromSkin: (fromPlayer && fromPlayer.equippedSkin) || 'default',
    toId,
    status: 'pending',
    createdAt: Date.now()
  };
  duelInvites.set(invId, inv);
  res.json({ ok: true, inviteId: invId });
});

app.get('/online/duel/poll', (req, res) => {
  cleanupDuelInvites();
  const id = String(req.query.id || '').slice(0, 64);
  if (!id) return res.status(400).json({ ok: false });
  const now = Date.now();
  let incoming = null;
  let accepted = null;
  let declined = null;
  for (const inv of duelInvites.values()) {
    if (inv.status === 'pending' && inv.toId === id && (now - inv.createdAt < 45000)) {
      incoming = inv;
    } else if (inv.status === 'accepted' && inv.fromId === id && !inv.consumedByFrom && (now - (inv.respondedAt || inv.createdAt) < 30000)) {
      inv.consumedByFrom = true;
      accepted = {
        inviteId: inv.id,
        opponent: onlinePlayers.get(inv.toId) || { id: inv.toId, name: 'Rival', cls: 'tank', level: 10, power: 20000 }
      };
    } else if (inv.status === 'declined' && inv.fromId === id && !inv.consumedByFrom && (now - (inv.respondedAt || inv.createdAt) < 20000)) {
      inv.consumedByFrom = true;
      declined = inv;
    }
  }
  res.json({ ok: true, incoming, accepted, declined });
});

app.post('/online/duel/respond', (req, res) => {
  cleanupDuelInvites();
  const b = req.body || {};
  const inv = duelInvites.get(String(b.inviteId || ''));
  if (!inv || inv.status !== 'pending') {
    return res.status(404).json({ ok: false, error: 'Convite expirado ou não encontrado.' });
  }
  inv.status = b.accept ? 'accepted' : 'declined';
  inv.respondedAt = Date.now();
  const challenger = onlinePlayers.get(inv.fromId) || {
    id: inv.fromId, name: inv.fromName, cls: inv.fromCls, level: inv.fromLevel, power: inv.fromPower, equippedSkin: inv.fromSkin
  };
  res.json({ ok: true, status: inv.status, challenger });
});

// === PÁGINAS LEGAIS PARA LOGIN DO FACEBOOK (PRIVACIDADE E EXCLUSÃO DE DADOS) ===
app.get('/privacidade', (req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Política de Privacidade - Épicos RPG</title>
  <style>
    body { font-family: Arial, sans-serif; background: #0f172a; color: #e2e8f0; max-width: 720px; margin: 40px auto; padding: 0 18px; line-height: 1.6; }
    h1, h2 { color: #fbbf24; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; }
    a { color: #38bdf8; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Política de Privacidade — Épicos RPG</h1>
    <p>O <strong>Épicos RPG</strong> utiliza o Login com o Facebook apenas para identificar sua conta de jogador de forma única e salvar seu progresso no jogo.</p>
    <h2>1. Dados coletados</h2>
    <p>Coletamos somente o identificador público da conta do Facebook (ID), o nome exibido no perfil e os dados de progresso dentro do jogo (personagem, nível, equipamentos, diamantes, ouro, ranking e vitórias em duelos).</p>
    <h2>2. Uso das informações</h2>
    <p>Essas informações são usadas exclusivamente para manter seu progresso salvo na nuvem, exibir o ranking mundial e permitir partidas de duelo e chat entre jogadores.</p>
    <h2>3. Compartilhamento</h2>
    <p>Não vendemos, alugamos ou compartilhamos seus dados pessoais com terceiros.</p>
    <h2>4. Exclusão de dados</h2>
    <p>Você pode solicitar a remoção completa dos seus dados seguindo as instruções na página <a href="/exclusao">/exclusao</a>.</p>
  </div>
</body>
</html>`);
});

app.get('/exclusao', (req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Exclusão de Dados - Épicos RPG</title>
  <style>
    body { font-family: Arial, sans-serif; background: #0f172a; color: #e2e8f0; max-width: 720px; margin: 40px auto; padding: 0 18px; line-height: 1.6; }
    h1, h2 { color: #fbbf24; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; }
    code { background: #0f172a; padding: 2px 6px; border-radius: 4px; color: #38bdf8; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Exclusão de Dados do Usuário — Épicos RPG</h1>
    <p>Para remover sua conta e todos os dados salvos no <strong>Épicos RPG</strong>:</p>
    <ol>
      <li>Abra as <strong>Configurações e privacidade</strong> da sua conta do Facebook.</li>
      <li>Acesse <strong>Configurações → Aplicativos e sites</strong>.</li>
      <li>Selecione <strong>Épico RPG</strong> e clique em <strong>Remover</strong>.</li>
    </ol>
    <p>Para apagar imediatamente o progresso salvo no servidor (personagem, inventário e ranking), envie seu ID de jogador exibido no perfil do jogo para o suporte do jogo.</p>
  </div>
</body>
</html>`);
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor Épicos RPG rodando na porta ${PORT}`));