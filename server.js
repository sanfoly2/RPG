const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// 1. Força HTTPS em produção (Render)
app.use((req, res, next) => {
  const proto = req.headers['x-forwarded-proto'];
  if (proto && proto !== 'https' && req.hostname !== 'localhost') {
    return res.redirect(301, 'https://' + req.headers.host + req.originalUrl);
  }
  next();
});

// 2. Cabeçalhos de Segurança Máxima (CSP, HSTS, Anti-Clickjacking, Anti-Sniff)
app.use((req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(self)');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://unpkg.com; worker-src 'self' blob: https://unpkg.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://*.googleusercontent.com; connect-src 'self' https://rpg-xi0v.onrender.com https://www.googleapis.com https://accounts.google.com https://graph.facebook.com https://unpkg.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://accounts.google.com;"
  );
  next();
});

// 3. CORS restrito ao domínio oficial
const ALLOWED_ORIGINS = new Set(['https://rpg-xi0v.onrender.com', 'http://localhost:3000', 'http://127.0.0.1:3000']);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || ALLOWED_ORIGINS.has(origin)) return cb(null, true);
    return cb(new Error('Origem não autorizada'));
  }
}));

// 4. Proteção contra requisições abusivas (Rate Limit simples em memória)
const _rateHits = new Map();
app.use((req, res, next) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  let rec = _rateHits.get(ip);
  if (!rec || now - rec.t > 60000) {
    rec = { t: now, count: 0 };
    _rateHits.set(ip, rec);
  }
  rec.count++;
  if (rec.count > 240) {
    return res.status(429).json({ error: 'Muitas requisições. Aguarde alguns segundos.' });
  }
  next();
});

app.use(express.json({ limit: '512kb' }));

// 5. Bloqueia acesso público a arquivos internos do servidor e banco de dados
app.use((req, res, next) => {
  const p = (req.path || '').toLowerCase();
  if (
    p === '/server.js' ||
    p === '/players_db.json' ||
    p === '/package.json' ||
    p === '/package-lock.json' ||
    p.startsWith('/.') ||
    p.endsWith('.log')
  ) {
    return res.status(403).send('Acesso negado.');
  }
  next();
});

app.use(express.static(__dirname, {
  dotfiles: 'deny',
  index: 'index.html',
  setHeaders: (res, filePath) => {
    if (/\.(html|js|css|json)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    } else if (/\.(fbx|glb)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  }
}));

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
app.get('/online/ping', (req, res) => {
  res.json({ ok: true, ts: Date.now() });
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
      return res.status(mpRes.status).json({ error: data.message || 'Erro ao criar PIX.' });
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
const DB_RESET_EPOCH = 3;
const onlinePlayers = new Map();
const usedNames = new Map(); // lowercaseName -> playerId
const cloudSaves = new Map(); // playerId -> full save object
const clans = new Map(); // clanId -> { id, name, tag, leaderId, members: [playerId], createdAt }
const clanInvites = new Map(); // targetPlayerId -> [ { clanId, clanName, clanTag, fromName, ts } ]
const onlineChat = [
  { name: 'Sistema', text: 'Servidor Online conectado!', ts: Date.now() }
];

// Criptografia AES-256-GCM para proteção máxima dos saves dos usuários em disco
const DATA_SECRET = crypto.createHash('sha256').update(process.env.DATA_SECRET || process.env.MP_ACCESS_TOKEN || 'FOLY_GAMES_EPICOS_RPG_AES256_KEY').digest();

function encryptSavePayload(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', DATA_SECRET, iv);
  const plain = JSON.stringify(obj);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return { _enc: true, iv: iv.toString('hex'), tag: tag.toString('hex'), data: enc.toString('hex') };
}

function decryptSavePayload(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!raw._enc) return raw;
  try {
    const iv = Buffer.from(raw.iv, 'hex');
    const tag = Buffer.from(raw.tag, 'hex');
    const data = Buffer.from(raw.data, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', DATA_SECRET, iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
    return JSON.parse(dec);
  } catch (e) {
    return null;
  }
}

function loadPlayersDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      ensureRankingBots();
      savePlayersDb();
      return;
    }
    const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (raw.dbVersion !== DB_RESET_EPOCH) {
      onlinePlayers.clear();
      usedNames.clear();
      cloudSaves.clear();
      clans.clear();
      clanInvites.clear();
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
        const dec = decryptSavePayload(sv);
        if (id && dec) {
          cloudSaves.set(id, dec);
          if (!onlinePlayers.has(id) && (dec.charName || dec.playerName)) {
            const pName = String(dec.charName || dec.playerName).trim().slice(0, 24);
            onlinePlayers.set(id, {
              id,
              name: pName,
              cls: ['tank', 'archer', 'mage'].includes(dec.cls) ? dec.cls : 'tank',
              level: Math.max(1, Number(dec.level) || 1),
              xp: Math.max(0, Number(dec.xp) || 0),
              power: Math.max(0, Number(dec.power) || 0),
              towerFloor: Math.max(1, Number(dec.towerFloor) || 1),
              equippedSkin: String(dec.equippedSkin || 'default').slice(0, 32),
              duelWins: Math.max(0, Number(dec.duelWins) || 0),
              inDuelLobby: false,
              lastSeen: dec.updatedAt || Date.now(),
              updatedAt: dec.updatedAt || Date.now()
            });
            if (pName) usedNames.set(pName.toLowerCase(), id);
          }
        }
      }
    }
    if (Array.isArray(raw.clans)) {
      for (const c of raw.clans) {
        if (c && c.id && Array.isArray(c.members) && c.members.length > 0) clans.set(c.id, c);
      }
    }
    if (raw.clanInvites && typeof raw.clanInvites === 'object') {
      for (const [tid, list] of Object.entries(raw.clanInvites)) {
        if (tid && Array.isArray(list)) clanInvites.set(tid, list);
      }
    }
  } catch (err) {
    console.error('Erro ao carregar players_db.json:', err.message);
  }
  pruneEmptyClans();
  ensureRankingBots();
}

const RANKING_BOTS = [
  { id: 'g_108472910538274619204', name: 'KaelenBR',  cls: 'tank',   level: 30, xp: 0, power: 24500, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true },
  { id: 'g_114920384716253948102', name: 'LyraArco',  cls: 'archer', level: 28, xp: 0, power: 22800, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true },
  { id: 'g_103847291048572910384', name: 'VexisMago', cls: 'mage',   level: 26, xp: 0, power: 21400, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true },
  { id: 'g_119283746501928374650', name: 'Thorek',    cls: 'tank',   level: 25, xp: 0, power: 20500, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true },
  { id: 'g_106574839201928374615', name: 'Aurelia',   cls: 'mage',   level: 23, xp: 0, power: 19200, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true },
  { id: 'g_112039485761029384756', name: 'DravenBR',  cls: 'tank',   level: 20, xp: 0, power: 17800, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true },
  { id: 'g_109485726153849201746', name: 'Sylvi',     cls: 'archer', level: 18, xp: 0, power: 16100, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true },
  { id: 'g_117483920164738291045', name: 'Zephira',   cls: 'mage',   level: 15, xp: 0, power: 14400, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true },
  { id: 'g_101928374655647382910', name: 'Ronan',     cls: 'tank',   level: 12, xp: 0, power: 12900, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true },
  { id: 'g_115647382910293847561', name: 'NyxArrow',  cls: 'archer', level: 10, xp: 0, power: 11200, towerFloor: 1, equippedSkin: 'default', duelWins: 0, inDuelLobby: false, isBot: true }
];

function ensureRankingBots() {
  const now = Date.now();
  for (let i = 1; i <= 10; i++) onlinePlayers.delete('bot_' + i);
  for (const bot of RANKING_BOTS) {
    onlinePlayers.set(bot.id, Object.assign({}, bot, { lastSeen: now, updatedAt: now }));
    usedNames.set(bot.name.toLowerCase(), bot.id);
  }
}

function pruneEmptyClans() {
  let changed = false;
  for (const [id, c] of Array.from(clans.entries())) {
    if (!c || !Array.isArray(c.members)) {
      clans.delete(id);
      changed = true;
      continue;
    }
    const cleanMembers = Array.from(new Set(c.members.map(m => String(m || '').trim()).filter(Boolean)));
    if (cleanMembers.length !== c.members.length) {
      c.members = cleanMembers;
      changed = true;
    }
    if (c.members.length === 0) {
      clans.delete(id);
      changed = true;
      continue;
    }
    if (!c.members.includes(c.leaderId)) {
      const nextVice = Array.isArray(c.viceLeaderIds) && c.viceLeaderIds.find(v => c.members.includes(v));
      c.leaderId = nextVice || c.members[0];
      changed = true;
    }
  }
  if (changed) savePlayersDb();
  return changed;
}

let _dbSaveTimer = null;
let _dbSaving = false;
function buildPlayersDbPayload() {
  const savesObj = {};
  for (const [id, sv] of cloudSaves.entries()) savesObj[id] = encryptSavePayload(sv);
  const invitesObj = {};
  for (const [tid, list] of clanInvites.entries()) invitesObj[tid] = list;
  return JSON.stringify({
    dbVersion: DB_RESET_EPOCH,
    players: Array.from(onlinePlayers.values()),
    saves: savesObj,
    clans: Array.from(clans.values()),
    clanInvites: invitesObj
  });
}
function scheduleSavePlayersDb() {
  if (_dbSaveTimer) return;
  _dbSaveTimer = setTimeout(async () => {
    _dbSaveTimer = null;
    if (_dbSaving) { scheduleSavePlayersDb(); return; }
    _dbSaving = true;
    try {
      const payload = buildPlayersDbPayload();
      await fs.promises.writeFile(DB_FILE, payload, 'utf8');
    } catch (err) {
      console.error('Erro ao salvar players_db.json:', err.message);
    } finally {
      _dbSaving = false;
    }
  }, 4000);
}
function savePlayersDb() {
  scheduleSavePlayersDb();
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
  const saveName = String(sv.charName || sv.playerName || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  if (saveName.length >= 2) {
    const existing = onlinePlayers.get(id) || {};
    onlinePlayers.set(id, Object.assign({}, existing, {
      id,
      name: existing.name || saveName,
      cls: ['tank', 'archer', 'mage'].includes(sv.cls) ? sv.cls : (existing.cls || 'tank'),
      level: Math.max(1, Number(sv.level) || existing.level || 1),
      xp: Math.max(0, Number(sv.xp) || existing.xp || 0),
      power: Math.max(0, Number(sv.power) || existing.power || 0),
      towerFloor: Math.max(1, Number(sv.towerFloor) || existing.towerFloor || 1),
      equippedSkin: String(sv.equippedSkin || existing.equippedSkin || 'default').slice(0, 32),
      duelWins: Math.max(0, Number(sv.duelWins) || existing.duelWins || 0),
      updatedAt: sv.updatedAt
    }));
  }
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

  const mergedFriends = Array.from(new Set([
    ...(Array.isArray(existing && existing.friends) ? existing.friends : []),
    ...(Array.isArray(b.friends) ? b.friends.map(x => String(x || '').trim()).filter(Boolean) : [])
  ]));
  onlinePlayers.set(id, Object.assign({}, existing || {}, {
    id,
    name: cleanName,
    cls: ['tank', 'archer', 'mage'].includes(b.cls) ? b.cls : 'tank',
    level: Math.max(1, Number(b.level) || 1),
    xp: Math.max(0, Number(b.xp) || 0),
    power: Math.max(0, Number(b.power) || 0),
    towerFloor: Math.max(1, Number(b.towerFloor) || 1),
    equippedSkin: String(b.equippedSkin || 'default').slice(0, 32),
    duelWins: Math.max(0, Number(b.duelWins) || 0),
    inDuelLobby: Boolean(b.inDuelLobby),
    clanDailyKills: Math.max(0, Number(b.clanDailyKills) || 0),
    clanDailyDate: String(b.clanDailyDate || '').slice(0, 16),
    clanTotalCoinsEarned: Math.max(Number(existing && existing.clanTotalCoinsEarned) || 0, Number(b.clanTotalCoinsEarned) || 0, Number(b.clanCoins) || 0),
    clanCoins: Math.max(0, Number(b.clanCoins) || 0),
    friends: mergedFriends,
    lastSeen: Date.now(),
    updatedAt: Date.now()
  }));
  savePlayersDb();

  res.json({ ok: true });
});

app.post('/online/reset-all', (req, res) => {
  const adminSecret = process.env.ADMIN_SECRET || '';
  const provided = String(req.headers['x-admin-secret'] || '');
  if (!adminSecret || provided.length !== adminSecret.length ||
      !crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(adminSecret))) {
    return res.status(403).json({ ok: false, error: 'Acesso negado.' });
  }
  onlinePlayers.clear();
  usedNames.clear();
  cloudSaves.clear();
  savePlayersDb();
  res.json({ ok: true, cleared: true });
});

app.get('/online/ranking', (req, res) => {
  const sortMode = String((req.query && req.query.sort) || 'power');
  const players = Array.from(onlinePlayers.values())
    .sort((a, b) => {
      if (sortMode === 'level') {
        return ((b.level || 1) - (a.level || 1)) || ((b.xp || 0) - (a.xp || 0)) || ((b.power || 0) - (a.power || 0));
      }
      return ((b.power || 0) - (a.power || 0)) || ((b.duelWins || 0) - (a.duelWins || 0));
    })
    .slice(0, 5000);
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
    if (now - inv.createdAt > 120000) duelInvites.delete(k);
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
  for (const [k, oldInv] of duelInvites.entries()) {
    if (oldInv && ((oldInv.fromId === fromId && oldInv.toId === toId) || (oldInv.fromId === toId && oldInv.toId === fromId))) {
      duelInvites.delete(k);
    }
  }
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
    if (inv.status === 'pending' && inv.toId === id && (now - inv.createdAt < 120000)) {
      incoming = inv;
    } else if (inv.status === 'accepted' && inv.fromId === id && !inv.consumedByFrom && (now - (inv.respondedAt || inv.createdAt) < 30000)) {
      inv.consumedByFrom = true;
      accepted = {
        inviteId: inv.id,
        matchId: inv.matchId || ('DUEL-' + inv.id),
        opponent: onlinePlayers.get(inv.toId) || { id: inv.toId, name: 'Rival', cls: 'tank', level: 10, power: 20000 }
      };
    } else if (inv.status === 'declined' && inv.fromId === id && !inv.consumedByFrom && (now - (inv.respondedAt || inv.createdAt) < 20000)) {
      inv.consumedByFrom = true;
      declined = inv;
    }
  }
  res.json({ ok: true, incoming, accepted, declined });
});

const duelMatches = new Map();
function cleanupDuelMatches() {
  const now = Date.now();
  for (const [k, m] of duelMatches.entries()) {
    if (now - (m.updatedAt || m.createdAt || 0) > 600000) duelMatches.delete(k);
  }
}

app.post('/online/duel/respond', (req, res) => {
  cleanupDuelInvites();
  cleanupDuelMatches();
  const b = req.body || {};
  const inv = duelInvites.get(String(b.inviteId || ''));
  if (!inv || inv.status !== 'pending') {
    return res.status(404).json({ ok: false, error: 'Convite expirado ou não encontrado.' });
  }
  inv.status = b.accept ? 'accepted' : 'declined';
  inv.respondedAt = Date.now();
  const matchId = 'DUEL-' + inv.id;
  if (b.accept) {
    inv.matchId = matchId;
    duelMatches.set(matchId, {
      id: matchId,
      playerIds: [inv.fromId, inv.toId],
      readyIds: [],
      goAt: null,
      states: {},
      actions: [],
      seq: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
  }
  const challenger = onlinePlayers.get(inv.fromId) || {
    id: inv.fromId, name: inv.fromName, cls: inv.fromCls, level: inv.fromLevel, power: inv.fromPower, equippedSkin: inv.fromSkin
  };
  res.json({ ok: true, status: inv.status, challenger, matchId });
});

function resolveDuelMatch(matchId, playerId, rivalId, createIfMissing) {
  let m = matchId ? duelMatches.get(matchId) : null;
  const pairKey = (playerId && rivalId) ? ('PAIR_' + [playerId, rivalId].sort().join('_')) : '';
  if (!m && pairKey) m = duelMatches.get(pairKey) || null;
  if (!m && createIfMissing && (matchId || pairKey)) {
    const id = matchId || pairKey;
    m = { id, playerIds: [playerId, rivalId].filter(Boolean), readyIds: [], goAt: null, states: {}, actions: [], seq: 0, createdAt: Date.now(), updatedAt: Date.now() };
    duelMatches.set(id, m);
  }
  if (m && pairKey && !duelMatches.has(pairKey)) duelMatches.set(pairKey, m);
  if (m && matchId && !duelMatches.has(matchId)) duelMatches.set(matchId, m);
  return m;
}

app.post('/online/duel/ready', (req, res) => {
  cleanupDuelMatches();
  const b = req.body || {};
  const matchId = String(b.matchId || '').trim();
  const playerId = String(b.playerId || '').trim();
  const rivalId = String(b.rivalId || '').trim();
  if (!playerId || (!matchId && !rivalId)) return res.status(400).json({ ok: false });
  const m = resolveDuelMatch(matchId, playerId, rivalId, true);
  if (!m.readyIds.includes(playerId)) m.readyIds.push(playerId);
  if (m.readyIds.length >= 2 && !m.goAt) {
    m.goAt = Date.now() + 5000;
  }
  m.updatedAt = Date.now();
  res.json({ ok: true, allReady: m.readyIds.length >= 2, activeCount: m.readyIds.length, totalCount: 2, goAt: m.goAt || null, remainingMs: m.goAt ? Math.max(0, m.goAt - Date.now()) : 5000 });
});

app.post('/online/duel/sync', (req, res) => {
  cleanupDuelMatches();
  const b = req.body || {};
  const matchId = String(b.matchId || '').trim();
  const playerId = String(b.playerId || '').trim();
  const rivalId = String(b.rivalId || '').trim();
  const m = resolveDuelMatch(matchId, playerId, rivalId, false);
  if (!m || !playerId) return res.json({ ok: false });
  m.states[playerId] = {
    x: Number(b.x) || 0,
    y: Number(b.y) || 0,
    vx: Number(b.vx) || 0,
    vy: Number(b.vy) || 0,
    facing: Number(b.facing) || 0,
    walkAnim: Number(b.walkAnim) || 0,
    atkAnim: Number(b.atkAnim) || 0,
    hp: Number(b.hp) || 0,
    maxHp: Number(b.maxHp) || 1,
    ts: Date.now()
  };
  if (Array.isArray(b.actions)) {
    for (const act of b.actions.slice(0, 10)) {
      m.seq += 1;
      m.actions.push(Object.assign({}, act, { seq: m.seq, fromId: playerId, ts: Date.now() }));
    }
    if (m.actions.length > 80) m.actions = m.actions.slice(-80);
  }
  const sinceSeq = Number(b.sinceSeq) || 0;
  const oppId = Object.keys(m.states).find(id => id !== playerId) || null;
  const oppActions = m.actions.filter(a => a.fromId !== playerId && a.seq > sinceSeq);
  m.updatedAt = Date.now();
  res.json({
    ok: true,
    opponent: oppId ? m.states[oppId] : null,
    oppActions,
    lastSeq: m.seq
  });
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
    <p>O <strong>Épicos RPG</strong> (Foly Games) utiliza o <strong>Login com o Google</strong> apenas para identificar sua conta de jogador de forma única e salvar seu progresso na nuvem.</p>
    <h2>1. Dados coletados</h2>
    <p>Coletamos somente o identificador público da conta Google (sub/ID), o nome exibido no perfil e os dados de progresso dentro do jogo (personagem, nível, equipamentos, diamantes, ouro, ranking e vitórias em duelos). Pagamentos opcionais via PIX são processados exclusivamente pelo Mercado Pago; nunca armazenamos senhas ou dados de cartão.</p>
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

app.get('/termos', (req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Termos de Uso e Direitos Autorais - Foly Games</title>
  <style>
    body { font-family: Arial, sans-serif; background: #0f172a; color: #e2e8f0; max-width: 720px; margin: 40px auto; padding: 0 18px; line-height: 1.6; }
    h1, h2 { color: #fbbf24; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Termos de Uso &amp; Direitos Autorais — Épicos RPG</h1>
    <p><strong>© 2026 Foly Games. Todos os direitos reservados.</strong></p>
    <p>Todo o código-fonte, arte, mecânicas, nomes, personagens e interface do jogo <strong>Épicos RPG</strong> pertencem exclusivamente à <strong>Foly Games</strong>.</p>
    <h2>Proteção de Dados (LGPD)</h2>
    <p>Os dados de progresso dos jogadores são armazenados com criptografia AES-256-GCM e trafegam exclusivamente por conexão HTTPS segura.</p>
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
      <li>Acesse as configurações da sua <strong>Conta Google</strong> (myaccount.google.com/permissions).</li>
      <li>Localize <strong>Épicos RPG</strong> na lista de aplicativos conectados e clique em <strong>Remover acesso</strong>.</li>
    </ol>
    <p>Para apagar imediatamente o progresso salvo no servidor (personagem, inventário e ranking), envie seu ID de jogador exibido no perfil do jogo para o suporte do jogo.</p>
  </div>
</body>
</html>`);
});

// === SALAS DA ARENA 3v3 (ID DA SALA, CONVITE NO CHAT E PAREAMENTO) ===
const arenaRooms = new Map();

function cleanupArenaRooms() {
  const now = Date.now();
  for (const [id, r] of arenaRooms.entries()) {
    if (now - r.updatedAt > 1800000) arenaRooms.delete(id);
  }
}

app.post('/online/arena/create', (req, res) => {
  cleanupArenaRooms();
  const b = req.body || {};
  const player = b.player;
  if (!player || !player.id) return res.status(400).json({ ok: false, error: 'Jogador inválido.' });
  let roomId = '';
  for (let i = 0; i < 10; i++) {
    const code = Math.floor(1000 + Math.random() * 9000);
    const candidate = 'ARENA-' + code;
    if (!arenaRooms.has(candidate)) { roomId = candidate; break; }
  }
  if (!roomId) roomId = 'ARENA-' + String(Date.now()).slice(-4);
  const room = {
    id: roomId,
    leaderId: player.id,
    status: 'waiting',
    members: [{
      id: String(player.id),
      name: String(player.name || 'Herói').slice(0, 24),
      cls: ['tank', 'archer', 'mage'].includes(player.cls) ? player.cls : 'tank',
      level: Math.max(1, Number(player.level) || 1),
      power: Math.max(0, Number(player.power) || 0),
      equippedSkin: String(player.equippedSkin || 'default')
    }],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  arenaRooms.set(roomId, room);
  res.json({ ok: true, room });
});

function getArenaQueueStats() {
  const now = Date.now();
  let total = 0;
  for (const r of arenaRooms.values()) {
    if (r.status === 'searching' && (now - (r.updatedAt || 0) < 120000)) {
      total += (r.members || []).length;
    }
  }
  return total;
}

function tryPairArena3v3Rooms() {
  const now = Date.now();
  const searching = Array.from(arenaRooms.values())
    .filter(r => r.status === 'searching' && (now - (r.updatedAt || 0) < 120000))
    .sort((a, b) => (a.searchStartedAt || a.updatedAt) - (b.searchStartedAt || b.updatedAt));

  // 1) Se houver duas salas com 3 jogadores cada, pareia diretamente 3v3 sem restrição de poder
  const fullTrios = searching.filter(r => (r.members || []).length === 3);
  if (fullTrios.length >= 2) {
    const rA = fullTrios[0];
    const rB = fullTrios[1];
    const matchId = 'MATCH-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900);
    rA.status = 'matched';
    rB.status = 'matched';
    rA.matchData = { matchId, blueTeam: rA.members.slice(0, 3), redTeam: rB.members.slice(0, 3) };
    rB.matchData = { matchId, blueTeam: rB.members.slice(0, 3), redTeam: rA.members.slice(0, 3) };
    rA.updatedAt = now;
    rB.updatedAt = now;
    return true;
  }

  // 2) Se houver pelo menos 6 jogadores reais na fila (mesmo em salas menores/solo), forma 2 times de 3 automaticamente
  const pool = [];
  const usedRooms = [];
  for (const r of searching) {
    if (pool.length >= 6) break;
    if ((r.members || []).length <= 3 && pool.length + r.members.length <= 6) {
      for (const m of r.members) pool.push({ member: m, room: r });
      usedRooms.push(r);
    }
  }
  if (pool.length === 6) {
    const teamA = pool.slice(0, 3).map(x => x.member);
    const teamB = pool.slice(3, 6).map(x => x.member);
    const matchId = 'MATCH-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900);
    for (const r of usedRooms) {
      const inA = teamA.some(m => (r.members || []).some(rm => rm.id === m.id));
      r.status = 'matched';
      r.matchData = inA
        ? { matchId, blueTeam: teamA, redTeam: teamB }
        : { matchId, blueTeam: teamB, redTeam: teamA };
      r.updatedAt = now;
    }
    return true;
  }
  return false;
}

app.get('/online/arena/room/:id', (req, res) => {
  cleanupArenaRooms();
  const roomId = String(req.params.id || '').trim().toUpperCase();
  const room = arenaRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Sala não encontrada ou expirada.' });
  if (room.status === 'searching') tryPairArena3v3Rooms();
  res.json({ ok: true, room, queueCount: getArenaQueueStats() });
});

app.post('/online/arena/join', (req, res) => {
  cleanupArenaRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const player = b.player;
  if (!roomId || !player || !player.id) return res.status(400).json({ ok: false, error: 'Dados inválidos.' });
  const room = arenaRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Sala ' + roomId + ' não encontrada.' });
  const existingIdx = room.members.findIndex(m => m.id === String(player.id));
  const entry = {
    id: String(player.id),
    name: String(player.name || 'Herói').slice(0, 24),
    cls: ['tank', 'archer', 'mage'].includes(player.cls) ? player.cls : 'tank',
    level: Math.max(1, Number(player.level) || 1),
    power: Math.max(0, Number(player.power) || 0),
    equippedSkin: String(player.equippedSkin || 'default')
  };
  if (existingIdx >= 0) {
    room.members[existingIdx] = entry;
  } else {
    if (room.members.length >= 3) return res.status(409).json({ ok: false, error: 'Sala já está cheia (3/3).' });
    room.members.push(entry);
  }
  room.updatedAt = Date.now();
  res.json({ ok: true, room });
});

app.post('/online/arena/leave', (req, res) => {
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '');
  const room = arenaRooms.get(roomId);
  if (room && playerId) {
    const leaving = room.members.find(m => m.id === playerId);
    room.members = room.members.filter(m => m.id !== playerId);
    if (Array.isArray(room.readyIds)) room.readyIds = room.readyIds.filter(id => id !== playerId);
    if (leaving) {
      room.lastLeft = { id: playerId, name: leaving.name || 'Jogador', ts: Date.now() };
    }
    if (room.members.length === 0) arenaRooms.delete(roomId);
    else {
      if (room.leaderId === playerId) room.leaderId = room.members[0].id;
      room.updatedAt = Date.now();
    }
  }
  res.json({ ok: true });
});

app.post('/online/arena/ready', (req, res) => {
  cleanupArenaRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const room = arenaRooms.get(roomId);
  if (!room) return res.json({ ok: true, allReady: true, activeCount: 1, totalCount: 1, goAt: Date.now() + 5000 });
  if (!Array.isArray(room.readyIds)) room.readyIds = [];
  if (playerId && !room.readyIds.includes(playerId)) room.readyIds.push(playerId);
  if (!room.gatherStartedAt) room.gatherStartedAt = Date.now();
  const totalCount = Math.max(1, (room.members || []).length);
  const activeCount = room.readyIds.length;
  const elapsed = Date.now() - room.gatherStartedAt;
  const allReady = activeCount >= totalCount || elapsed >= 3000;
  if (allReady && !room.goAt) {
    room.goAt = Date.now() + 5000;
  }
  room.updatedAt = Date.now();
  res.json({ ok: true, allReady, activeCount, totalCount, goAt: room.goAt || null });
});

app.post('/online/arena/rematch', (req, res) => {
  cleanupArenaRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const playerName = String(b.playerName || 'Herói').trim().slice(0, 24);
  const action = String(b.action || 'invite').trim();
  const room = arenaRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Sala expirada.' });
  if (action === 'leave') {
    room.members = room.members.filter(m => m.id !== playerId);
    room.lastLeft = { id: playerId, name: playerName, ts: Date.now() };
    if (room.members.length === 0) {
      arenaRooms.delete(roomId);
      return res.json({ ok: true, room: null });
    }
    if (room.leaderId === playerId) room.leaderId = room.members[0].id;
    room.updatedAt = Date.now();
    return res.json({ ok: true, room });
  }
  if (action === 'invite') {
    room.readyIds = [];
    room.gatherStartedAt = null;
    room.goAt = null;
    room.rematch = {
      fromId: playerId,
      fromName: playerName,
      acceptedIds: [playerId],
      ts: Date.now(),
      ready: room.members.length <= 1
    };
  } else if (action === 'accept' && room.rematch) {
    if (!room.rematch.acceptedIds.includes(playerId)) {
      room.rematch.acceptedIds.push(playerId);
    }
    if (room.rematch.acceptedIds.length >= Math.min(2, room.members.length)) {
      room.rematch.ready = true;
    }
  }
  room.updatedAt = Date.now();
  res.json({ ok: true, room, rematch: room.rematch || null });
});


app.post('/online/arena/chat', (req, res) => {
  cleanupArenaRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const room = arenaRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Sala não encontrada.' });
  const text = String(b.text || '').trim().slice(0, 220);
  if (!text) return res.json({ ok: true, chat: room.chat || [] });
  if (!Array.isArray(room.chat)) room.chat = [];
  room.chat.push({
    id: String(b.id || ''),
    name: String(b.name || 'Herói').slice(0, 24),
    text,
    ts: Date.now()
  });
  if (room.chat.length > 40) room.chat = room.chat.slice(-40);
  room.updatedAt = Date.now();
  res.json({ ok: true, chat: room.chat });
});

app.post('/online/arena/matchmake', (req, res) => {
  cleanupArenaRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  let room = arenaRooms.get(roomId);
  if (!room && Array.isArray(b.members) && b.members.length > 0) {
    const newId = roomId || ('ARENA-' + Math.floor(1000 + Math.random() * 9000));
    room = {
      id: newId,
      leaderId: b.members[0].id,
      status: 'waiting',
      members: b.members.slice(0, 3),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    arenaRooms.set(newId, room);
  }
  if (!room) return res.status(400).json({ ok: false, error: 'Sala inválida para pareamento.' });

  if (room.status !== 'matched') {
    room.status = 'searching';
    room.matchData = null;
    if (!room.searchStartedAt) room.searchStartedAt = Date.now();
    room.updatedAt = Date.now();
    tryPairArena3v3Rooms();
  }

  const matched = room.status === 'matched' && !!room.matchData;
  res.json({
    ok: true,
    matched,
    room,
    matchData: room.matchData || null,
    queueCount: getArenaQueueStats()
  });
});

app.post('/online/arena/cancel', (req, res) => {
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const room = arenaRooms.get(roomId);
  if (room && room.status === 'searching') {
    room.status = 'waiting';
    room.searchStartedAt = null;
    room.updatedAt = Date.now();
  }
  res.json({ ok: true, room: room || null });
});

// === SISTEMA DE CLÃS (CRIAR, ENTRAR, CONVIDAR, RESTAURAR, MEMBROS, RANKING POR PODER TOTAL) ===
const MAX_CLAN_MEMBERS = 80;
function buildClanDetails(c) {
  const viceList = Array.isArray(c.viceLeaderIds) ? c.viceLeaderIds : [];
  const reqList = (Array.isArray(c.joinRequests) ? c.joinRequests : []).map(r => {
    const pid = String(r.id || '').trim();
    const p = onlinePlayers.get(pid);
    const sv = !p ? cloudSaves.get(pid) : null;
    return {
      id: pid,
      name: p ? p.name : (sv && (sv.charName || sv.playerName)) ? (sv.charName || sv.playerName) : (r.name || ('Herói_' + pid.slice(-4))),
      level: p ? (p.level || 1) : (sv && sv.level ? sv.level : (r.level || 1)),
      power: p ? (p.power || 0) : (r.power || 0),
      cls: p ? p.cls : (sv && sv.cls ? sv.cls : (r.cls || 'tank')),
      ts: r.ts || Date.now()
    };
  });
  const membersDetail = (c.members || []).map(pid => {
    const p = onlinePlayers.get(pid);
    const sv = !p ? cloudSaves.get(pid) : null;
    const role = pid === c.leaderId ? 'leader' : (viceList.includes(pid) ? 'vice' : 'member');
    return {
      id: pid,
      name: p ? p.name : (sv && (sv.charName || sv.playerName)) ? (sv.charName || sv.playerName) : ('Herói_' + String(pid).slice(-4)),
      level: p ? (p.level || 1) : (sv && sv.level ? sv.level : 1),
      power: p ? (p.power || 0) : 0,
      cls: p ? p.cls : (sv && sv.cls ? sv.cls : 'tank'),
      role
    };
  }).sort((a, b) => {
    const rw = (r) => r === 'leader' ? 2 : (r === 'vice' ? 1 : 0);
    return (rw(b.role) - rw(a.role)) || ((b.power || 0) - (a.power || 0));
  });
  const totalPower = membersDetail.reduce((sum, m) => sum + (m.power || 0), 0);
  const leaderObj = membersDetail.find(m => m.id === c.leaderId) || membersDetail[0] || null;
  return {
    id: c.id,
    name: c.name,
    tag: c.tag,
    leaderId: c.leaderId,
    leaderName: leaderObj ? leaderObj.name : (c.leaderName || 'Líder'),
    viceLeaderIds: viceList,
    memberCount: membersDetail.length,
    maxMembers: MAX_CLAN_MEMBERS,
    totalPower,
    members: membersDetail,
    joinRequests: reqList,
    createdAt: c.createdAt
  };
}

function getClanRankingList() {
  pruneEmptyClans();
  return Array.from(clans.values())
    .map(buildClanDetails)
    .filter(c => c.memberCount > 0)
    .sort((a, b) => (b.totalPower - a.totalPower) || (b.memberCount - a.memberCount));
}

function findPlayerClan(playerId) {
  for (const c of clans.values()) {
    if (Array.isArray(c.members) && c.members.includes(playerId)) return c;
  }
  return null;
}

function getPendingRequestClanIds(playerId) {
  if (!playerId) return [];
  const ids = [];
  for (const c of clans.values()) {
    if (Array.isArray(c.joinRequests) && c.joinRequests.some(r => r.id === playerId)) {
      ids.push(c.id);
    }
  }
  return ids;
}

function getClanActivityStats(todayParam) {
  const brNow = new Date(Date.now() - 3 * 3600 * 1000);
  const todayStr = String(todayParam || '').trim() || brNow.toISOString().slice(0, 10);
  let totalDailyCoinsAll = 0;
  let totalCoinsAll = 0;
  const coinRanking = [];
  const seenIds = new Set();

  for (const p of onlinePlayers.values()) {
    if (!p || !p.id) continue;
    seenIds.add(p.id);
    const daily = (p.clanDailyDate === todayStr) ? (Number(p.clanDailyKills) || 0) : 0;
    const total = Math.max(Number(p.clanTotalCoinsEarned) || 0, Number(p.clanCoins) || 0, daily);
    totalDailyCoinsAll += daily;
    totalCoinsAll += total;
    const pc = findPlayerClan(p.id);
    coinRanking.push({
      id: p.id,
      name: p.name || ('Herói_' + String(p.id).slice(-4)),
      level: p.level || 1,
      cls: p.cls || 'tank',
      clanName: pc ? pc.name : '',
      dailyCoins: daily,
      totalCoins: total
    });
  }

  for (const [pid, sv] of cloudSaves.entries()) {
    if (!pid || seenIds.has(pid) || !sv) continue;
    const daily = (sv.clanDailyDate === todayStr) ? (Number(sv.clanDailyKills) || 0) : 0;
    const total = Math.max(Number(sv.clanTotalCoinsEarned) || 0, Number(sv.clanCoins) || 0, daily);
    if (total <= 0 && daily <= 0) continue;
    totalDailyCoinsAll += daily;
    totalCoinsAll += total;
    const pc = findPlayerClan(pid);
    coinRanking.push({
      id: pid,
      name: sv.charName || sv.playerName || ('Herói_' + String(pid).slice(-4)),
      level: sv.level || 1,
      cls: sv.cls || 'tank',
      clanName: pc ? pc.name : '',
      dailyCoins: daily,
      totalCoins: total
    });
  }

  coinRanking.sort((a, b) => (b.totalCoins - a.totalCoins) || (b.dailyCoins - a.dailyCoins) || (b.level - a.level));
  return {
    todayStr,
    totalDailyCoinsAll,
    totalCoinsAll,
    coinRanking: coinRanking.slice(0, 50)
  };
}

app.get('/online/clan/state', (req, res) => {
  const playerId = String((req.query && req.query.playerId) || '').trim();
  const todayParam = String((req.query && req.query.today) || '').trim();
  const myClanRaw = playerId ? findPlayerClan(playerId) : null;
  const myClan = myClanRaw ? buildClanDetails(myClanRaw) : null;
  const invites = playerId ? (clanInvites.get(playerId) || []) : [];
  const pendingRequests = getPendingRequestClanIds(playerId);
  const ranking = getClanRankingList().slice(0, 50);
  const activity = getClanActivityStats(todayParam);
  res.json({ ok: true, clan: myClan, invites, pendingRequests, ranking, activity });
});

app.post('/online/clan/create', (req, res) => {
  const b = req.body || {};
  const playerId = String(b.playerId || '').trim();
  const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 22);
  let tag = String(b.tag || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
  if (!tag) tag = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'CLAN';
  if (tag.length < 2) tag = (tag + 'X').slice(0, 2);
  if (!playerId) return res.status(400).json({ ok: false, error: 'playerId obrigatório' });
  if (name.length < 3) return res.status(400).json({ ok: false, error: 'Nome do clã precisa ter ao menos 3 letras.' });
  if (findPlayerClan(playerId)) return res.status(400).json({ ok: false, error: 'Você já pertence a um clã.' });
  for (const c of clans.values()) {
    if (c.name.toLowerCase() === name.toLowerCase()) {
      return res.status(409).json({ ok: false, error: 'Já existe um clã com esse nome.' });
    }
  }
  const leaderName = String(b.leaderName || '').trim().slice(0, 24);
  const clanId = 'CLAN-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const newClan = { id: clanId, name, tag, leaderId: playerId, leaderName, members: [playerId], createdAt: Date.now() };
  clans.set(clanId, newClan);
  savePlayersDb();
  res.json({ ok: true, clan: buildClanDetails(newClan), ranking: getClanRankingList().slice(0, 50) });
});

app.post('/online/clan/invite', (req, res) => {
  const b = req.body || {};
  const fromId = String(b.fromId || '').trim();
  const fromName = String(b.fromName || 'Jogador').trim().slice(0, 24);
  const targetId = String(b.targetId || '').trim();
  if (!fromId || !targetId) return res.status(400).json({ ok: false, error: 'ID inválido.' });
  if (fromId === targetId) return res.status(400).json({ ok: false, error: 'Você não pode convidar a si mesmo.' });
  const clan = findPlayerClan(fromId);
  if (!clan) return res.status(400).json({ ok: false, error: 'Você não está em um clã.' });
  if (clan.members.length >= MAX_CLAN_MEMBERS) return res.status(400).json({ ok: false, error: `Este clã atingiu o limite máximo de ${MAX_CLAN_MEMBERS} membros.` });
  if (clan.members.includes(targetId)) return res.status(400).json({ ok: false, error: 'Esse jogador já está no clã.' });
  if (findPlayerClan(targetId)) return res.status(400).json({ ok: false, error: 'Esse jogador já pertence a outro clã.' });
  const list = clanInvites.get(targetId) || [];
  if (!list.some(inv => inv.clanId === clan.id)) {
    list.push({ clanId: clan.id, clanName: clan.name, clanTag: clan.tag, fromName, ts: Date.now() });
    clanInvites.set(targetId, list.slice(-10));
    savePlayersDb();
  }
  res.json({ ok: true });
});

app.post('/online/clan/respond', (req, res) => {
  const b = req.body || {};
  const playerId = String(b.playerId || '').trim();
  const clanId = String(b.clanId || '').trim();
  const accept = Boolean(b.accept);
  if (!playerId || !clanId) return res.status(400).json({ ok: false, error: 'Dados inválidos.' });
  const list = (clanInvites.get(playerId) || []).filter(inv => inv.clanId !== clanId);
  clanInvites.set(playerId, list);
  if (accept) {
    if (findPlayerClan(playerId)) return res.status(400).json({ ok: false, error: 'Você já está em um clã.' });
    const clan = clans.get(clanId);
    if (!clan) return res.status(404).json({ ok: false, error: 'Clã não encontrado.' });
    if (clan.members.length >= MAX_CLAN_MEMBERS && !clan.members.includes(playerId)) {
      return res.status(400).json({ ok: false, error: `Este clã atingiu o limite máximo de ${MAX_CLAN_MEMBERS} membros.` });
    }
    if (!clan.members.includes(playerId)) clan.members.push(playerId);
  }
  savePlayersDb();
  const myClan = findPlayerClan(playerId);
  res.json({ ok: true, clan: myClan ? buildClanDetails(myClan) : null, invites: list, ranking: getClanRankingList().slice(0, 50) });
});

app.post('/online/clan/leave', (req, res) => {
  const b = req.body || {};
  const playerId = String(b.playerId || '').trim();
  const clan = findPlayerClan(playerId);
  if (clan) {
    clan.members = clan.members.filter(m => m !== playerId);
    if (Array.isArray(clan.viceLeaderIds)) {
      clan.viceLeaderIds = clan.viceLeaderIds.filter(v => v !== playerId);
    }
    if (clan.members.length === 0) {
      clans.delete(clan.id);
    } else if (clan.leaderId === playerId) {
      const nextVice = Array.isArray(clan.viceLeaderIds) && clan.viceLeaderIds.find(v => clan.members.includes(v));
      clan.leaderId = nextVice || clan.members[0];
      if (Array.isArray(clan.viceLeaderIds)) {
        clan.viceLeaderIds = clan.viceLeaderIds.filter(v => v !== clan.leaderId);
      }
    }
    savePlayersDb();
  }
  res.json({ ok: true, ranking: getClanRankingList().slice(0, 50) });
});

app.post('/online/clan/join', (req, res) => {
  const b = req.body || {};
  const playerId = String(b.playerId || '').trim();
  const clanId = String(b.clanId || '').trim();
  if (!playerId || !clanId) return res.status(400).json({ ok: false, error: 'Dados inválidos.' });
  const existing = findPlayerClan(playerId);
  if (existing) {
    if (existing.id === clanId) {
      return res.json({ ok: true, clan: buildClanDetails(existing), ranking: getClanRankingList().slice(0, 50) });
    }
    return res.status(400).json({ ok: false, error: 'Você já pertence a um clã.' });
  }
  const clan = clans.get(clanId);
  if (!clan) return res.status(404).json({ ok: false, error: 'Clã não encontrado.' });
  if (clan.members.length >= MAX_CLAN_MEMBERS) {
    return res.status(400).json({ ok: false, error: `Este clã atingiu o limite máximo de ${MAX_CLAN_MEMBERS} membros.` });
  }
  if (!Array.isArray(clan.joinRequests)) clan.joinRequests = [];
  if (!clan.joinRequests.some(r => r.id === playerId)) {
    const p = onlinePlayers.get(playerId);
    clan.joinRequests.push({
      id: playerId,
      name: String(b.name || (p && p.name) || 'Jogador').trim().slice(0, 24),
      level: Number(b.level || (p && p.level) || 1) || 1,
      power: Number(b.power || (p && p.power) || 0) || 0,
      cls: String(b.cls || (p && p.cls) || 'tank'),
      ts: Date.now()
    });
    if (clan.joinRequests.length > 50) clan.joinRequests = clan.joinRequests.slice(-50);
    savePlayersDb();
  }
  res.json({
    ok: true,
    status: 'requested',
    clanName: clan.name,
    pendingRequests: getPendingRequestClanIds(playerId),
    ranking: getClanRankingList().slice(0, 50)
  });
});

app.post('/online/clan/join-respond', (req, res) => {
  const b = req.body || {};
  const fromId = String(b.fromId || '').trim();
  const targetId = String(b.targetId || '').trim();
  const accept = Boolean(b.accept);
  const clan = findPlayerClan(fromId);
  if (!clan) return res.status(400).json({ ok: false, error: 'Você não está em um clã.' });
  const viceList = Array.isArray(clan.viceLeaderIds) ? clan.viceLeaderIds : [];
  if (clan.leaderId !== fromId && !viceList.includes(fromId)) {
    return res.status(403).json({ ok: false, error: 'Apenas o Líder ou Vice-Líder pode aceitar solicitações.' });
  }
  if (!targetId) return res.status(400).json({ ok: false, error: 'Jogador inválido.' });
  if (!Array.isArray(clan.joinRequests)) clan.joinRequests = [];
  clan.joinRequests = clan.joinRequests.filter(r => r.id !== targetId);
  if (accept) {
    const other = findPlayerClan(targetId);
    if (other && other.id !== clan.id) {
      savePlayersDb();
      return res.status(400).json({ ok: false, error: 'Esse jogador já entrou em outro clã.' });
    }
    if (clan.members.length >= MAX_CLAN_MEMBERS && !clan.members.includes(targetId)) {
      savePlayersDb();
      return res.status(400).json({ ok: false, error: `Este clã atingiu o limite máximo de ${MAX_CLAN_MEMBERS} membros.` });
    }
    if (!clan.members.includes(targetId)) clan.members.push(targetId);
    if (Array.isArray(clan.kickedIds)) clan.kickedIds = clan.kickedIds.filter(k => k !== targetId);
  }
  savePlayersDb();
  res.json({ ok: true, clan: buildClanDetails(clan), ranking: getClanRankingList().slice(0, 50) });
});

app.post('/online/clan/restore', (req, res) => {
  const b = req.body || {};
  if (Array.isArray(b.members) && b.members.length === 0) {
    return res.status(400).json({ ok: false, error: 'Clã vazio não pode ser restaurado.' });
  }
  const playerId = String(b.playerId || '').trim();
  const clanId = String(b.clanId || '').trim();
  const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 22);
  let tag = String(b.tag || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
  if (!tag) tag = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'CLAN';
  if (tag.length < 2) tag = (tag + 'X').slice(0, 2);
  if (!playerId || !clanId || name.length < 3) return res.status(400).json({ ok: false, error: 'Dados inválidos.' });

  let clan = clans.get(clanId) || findPlayerClan(playerId);
  if (!clan) {
    const leaderId = String(b.leaderId || playerId).trim() || playerId;
    const leaderName = String(b.leaderName || '').trim().slice(0, 24);
    const members = leaderId === playerId ? [playerId] : [leaderId, playerId];
    clan = {
      id: clanId,
      name,
      tag,
      leaderId,
      leaderName,
      members,
      createdAt: Number(b.createdAt) || Date.now()
    };
    clans.set(clanId, clan);
    savePlayersDb();
  } else if (!clan.members.includes(playerId)) {
    return res.json({ ok: true, kicked: true, clan: null, ranking: getClanRankingList().slice(0, 50) });
  }
  res.json({ ok: true, clan: buildClanDetails(clan), ranking: getClanRankingList().slice(0, 50) });
});

app.post('/online/clan/role', (req, res) => {
  const b = req.body || {};
  const fromId = String(b.fromId || '').trim();
  const targetId = String(b.targetId || '').trim();
  const role = String(b.role || '').trim();
  const clan = findPlayerClan(fromId);
  if (!clan) return res.status(400).json({ ok: false, error: 'Você não está em um clã.' });
  if (clan.leaderId !== fromId) return res.status(403).json({ ok: false, error: 'Apenas o Líder pode nomear ou rebaixar Vice-Líder.' });
  if (!targetId || targetId === clan.leaderId || !clan.members.includes(targetId)) {
    return res.status(400).json({ ok: false, error: 'Membro inválido.' });
  }
  if (!Array.isArray(clan.viceLeaderIds)) clan.viceLeaderIds = [];
  if (role === 'vice') {
    if (!clan.viceLeaderIds.includes(targetId)) clan.viceLeaderIds.push(targetId);
  } else {
    clan.viceLeaderIds = clan.viceLeaderIds.filter(v => v !== targetId);
  }
  savePlayersDb();
  res.json({ ok: true, clan: buildClanDetails(clan), ranking: getClanRankingList().slice(0, 50) });
});

app.post('/online/clan/kick', (req, res) => {
  const b = req.body || {};
  const fromId = String(b.fromId || '').trim();
  const targetId = String(b.targetId || '').trim();
  const clan = findPlayerClan(fromId);
  if (!clan) return res.status(400).json({ ok: false, error: 'Você não está em um clã.' });
  const viceList = Array.isArray(clan.viceLeaderIds) ? clan.viceLeaderIds : [];
  const isLeader = clan.leaderId === fromId;
  const isVice = !isLeader && viceList.includes(fromId);
  if (!isLeader && !isVice) return res.status(403).json({ ok: false, error: 'Apenas o Líder ou Vice-Líder pode expulsar membros.' });
  if (!targetId || targetId === fromId || targetId === clan.leaderId || !clan.members.includes(targetId)) {
    return res.status(400).json({ ok: false, error: 'Membro inválido para expulsão.' });
  }
  if (isVice && viceList.includes(targetId)) {
    return res.status(403).json({ ok: false, error: 'Vice-Líder não pode expulsar outro Vice-Líder.' });
  }
  clan.members = clan.members.filter(m => m !== targetId);
  if (Array.isArray(clan.viceLeaderIds)) {
    clan.viceLeaderIds = clan.viceLeaderIds.filter(v => v !== targetId);
  }
  if (Array.isArray(clan.joinRequests)) {
    clan.joinRequests = clan.joinRequests.filter(r => r.id !== targetId);
  }
  if (!Array.isArray(clan.kickedIds)) clan.kickedIds = [];
  if (!clan.kickedIds.includes(targetId)) clan.kickedIds.push(targetId);
  savePlayersDb();
  res.json({ ok: true, clan: buildClanDetails(clan), ranking: getClanRankingList().slice(0, 50) });
});

app.post('/online/clan/add', (req, res) => {
  const b = req.body || {};
  const fromId = String(b.fromId || '').trim();
  const targetId = String(b.targetId || '').trim();
  const clan = findPlayerClan(fromId);
  if (!clan) return res.status(400).json({ ok: false, error: 'Você não está em um clã.' });
  const viceList = Array.isArray(clan.viceLeaderIds) ? clan.viceLeaderIds : [];
  if (clan.leaderId !== fromId && !viceList.includes(fromId)) {
    return res.status(403).json({ ok: false, error: 'Apenas o Líder ou Vice-Líder pode adicionar membros.' });
  }
  if (!targetId || targetId === fromId) return res.status(400).json({ ok: false, error: 'ID inválido.' });
  if (clan.members.length >= MAX_CLAN_MEMBERS) {
    return res.status(400).json({ ok: false, error: `Este clã atingiu o limite máximo de ${MAX_CLAN_MEMBERS} membros.` });
  }
  if (clan.members.includes(targetId)) return res.status(400).json({ ok: false, error: 'Esse jogador já está no clã.' });
  if (findPlayerClan(targetId)) return res.status(400).json({ ok: false, error: 'Esse jogador já pertence a outro clã.' });
  clan.members.push(targetId);
  const invList = (clanInvites.get(targetId) || []).filter(inv => inv.clanId !== clan.id);
  clanInvites.set(targetId, invList);
  savePlayersDb();
  res.json({ ok: true, clan: buildClanDetails(clan), ranking: getClanRankingList().slice(0, 50) });
});


// === MASMORRA EM GRUPO (3 JOGADORES • 20 ONDAS • NORMAL E ÉPICA) ===
const dungeonRooms = new Map();

function cleanupDungeonRooms() {
  const now = Date.now();
  for (const [id, r] of dungeonRooms.entries()) {
    if (now - (r.updatedAt || r.createdAt || 0) > 1800000) dungeonRooms.delete(id);
  }
}

function getDungeonBossServerMaxHp(difficulty, wave) {
  const w = Math.max(1, Math.min(20, Number(wave) || 1));
  if (difficulty === 'epic') {
    return Math.round(750000 * Math.pow(1.50, w - 1));
  }
  return Math.round(350000 * Math.pow(1.18, w - 1));
}

function sanitizeDungeonMember(p) {
  return {
    id: String(p.id),
    name: String(p.name || 'Herói').slice(0, 24),
    cls: ['tank', 'archer', 'mage'].includes(p.cls) ? p.cls : 'tank',
    level: Math.max(1, Number(p.level) || 1),
    power: Math.max(0, Number(p.power) || 0),
    equippedSkin: String(p.equippedSkin || 'default'),
    equippedMount: p.equippedMount ? String(p.equippedMount) : null,
    equippedWing: p.equippedWing ? String(p.equippedWing) : null,
    gender: p.gender === 'female' ? 'female' : 'male'
  };
}

app.post('/online/dungeon/create', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const player = b.player;
  if (!player || !player.id) return res.status(400).json({ ok: false, error: 'Jogador inválido.' });
  const difficulty = b.difficulty === 'epic' ? 'epic' : 'normal';
  let roomId = '';
  for (let i = 0; i < 12; i++) {
    const code = Math.floor(1000 + Math.random() * 9000);
    const candidate = 'MASM-' + code;
    if (!dungeonRooms.has(candidate)) { roomId = candidate; break; }
  }
  if (!roomId) roomId = 'MASM-' + String(Date.now()).slice(-4);
  const room = {
    id: roomId,
    leaderId: String(player.id),
    difficulty,
    status: 'waiting',
    members: [sanitizeDungeonMember(player)],
    wave: 1,
    bossMaxHp: getDungeonBossServerMaxHp(difficulty, 1),
    bossHp: getDungeonBossServerMaxHp(difficulty, 1),
    readyIds: [],
    goAt: null,
    states: {},
    deadIds: [],
    actions: [],
    seq: 0,
    chestsEarned: 0,
    finished: false,
    victory: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  dungeonRooms.set(roomId, room);
  res.json({ ok: true, room });
});


app.post('/online/dungeon/pair', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const player = b.player;
  if (!player || !player.id) return res.status(400).json({ ok: false, error: 'Jogador inválido.' });
  const difficulty = b.difficulty === 'epic' ? 'epic' : 'normal';
  const entry = sanitizeDungeonMember(player);

  // If already in a waiting room, check if there's another waiting room with space to merge into
  let currentRoom = null;
  for (const r of dungeonRooms.values()) {
    if (r.status === 'waiting' && r.members.some(m => m.id === entry.id)) {
      currentRoom = r;
      break;
    }
  }

  let targetRoom = null;
  for (const r of dungeonRooms.values()) {
    if (r.status === 'waiting' && r.difficulty === difficulty && r.members.length < 3) {
      if (currentRoom && r.id === currentRoom.id) continue;
      targetRoom = r;
      break;
    }
  }

  if (targetRoom) {
    if (currentRoom) {
      currentRoom.members = currentRoom.members.filter(m => m.id !== entry.id);
      if (currentRoom.members.length === 0) dungeonRooms.delete(currentRoom.id);
      else if (currentRoom.leaderId === entry.id) currentRoom.leaderId = currentRoom.members[0].id;
    }
    const idx = targetRoom.members.findIndex(m => m.id === entry.id);
    if (idx >= 0) targetRoom.members[idx] = entry;
    else targetRoom.members.push(entry);
    targetRoom.updatedAt = Date.now();
    return res.json({ ok: true, room: targetRoom, paired: true });
  }

  if (currentRoom) {
    currentRoom.difficulty = difficulty;
    currentRoom.bossMaxHp = getDungeonBossServerMaxHp(difficulty, 1);
    currentRoom.bossHp = currentRoom.bossMaxHp;
    currentRoom.updatedAt = Date.now();
    return res.json({ ok: true, room: currentRoom, paired: false });
  }

  let roomId = '';
  for (let i = 0; i < 12; i++) {
    const code = Math.floor(1000 + Math.random() * 9000);
    const candidate = 'MASM-' + code;
    if (!dungeonRooms.has(candidate)) { roomId = candidate; break; }
  }
  if (!roomId) roomId = 'MASM-' + String(Date.now()).slice(-4);
  const room = {
    id: roomId,
    leaderId: entry.id,
    difficulty,
    status: 'waiting',
    members: [entry],
    wave: 1,
    bossMaxHp: getDungeonBossServerMaxHp(difficulty, 1),
    bossHp: getDungeonBossServerMaxHp(difficulty, 1),
    readyIds: [],
    goAt: null,
    states: {},
    deadIds: [],
    actions: [],
    seq: 0,
    chestsEarned: 0,
    finished: false,
    victory: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  dungeonRooms.set(roomId, room);
  res.json({ ok: true, room, paired: false });
});

app.get('/online/dungeon/room/:id', (req, res) => {
  cleanupDungeonRooms();
  const roomId = String(req.params.id || '').trim().toUpperCase();
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo da Masmorra não encontrado ou expirado.' });
  res.json({ ok: true, room });
});

app.post('/online/dungeon/join', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const player = b.player;
  if (!roomId || !player || !player.id) return res.status(400).json({ ok: false, error: 'Dados inválidos.' });
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo ' + roomId + ' não encontrado.' });
  if (room.status === 'playing') {
    const isMember = room.members.some(m => m.id === String(player.id));
    if (!isMember) return res.status(409).json({ ok: false, error: 'Esta masmorra já começou!' });
  }
  const entry = sanitizeDungeonMember(player);
  const idx = room.members.findIndex(m => m.id === entry.id);
  if (idx >= 0) {
    room.members[idx] = entry;
  } else {
    if (room.members.length >= 3) return res.status(409).json({ ok: false, error: 'Grupo já está cheio (3/3).' });
    room.members.push(entry);
  }
  room.updatedAt = Date.now();
  res.json({ ok: true, room });
});

app.post('/online/dungeon/leave', (req, res) => {
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const room = dungeonRooms.get(roomId);
  if (room && playerId) {
    room.members = room.members.filter(m => m.id !== playerId);
    room.readyIds = (room.readyIds || []).filter(id => id !== playerId);
    if (room.states) delete room.states[playerId];
    if (room.members.length === 0) {
      dungeonRooms.delete(roomId);
    } else {
      if (room.leaderId === playerId) room.leaderId = room.members[0].id;
      room.updatedAt = Date.now();
    }
  }
  res.json({ ok: true });
});

app.post('/online/dungeon/difficulty', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const difficulty = b.difficulty === 'epic' ? 'epic' : 'normal';
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo não encontrado.' });
  if (room.leaderId !== playerId) return res.status(403).json({ ok: false, error: 'Apenas o líder pode mudar a dificuldade.' });
  if (room.status !== 'waiting') return res.status(400).json({ ok: false, error: 'A masmorra já está em andamento.' });
  room.difficulty = difficulty;
  room.bossMaxHp = getDungeonBossServerMaxHp(difficulty, 1);
  room.bossHp = room.bossMaxHp;
  room.updatedAt = Date.now();
  res.json({ ok: true, room });
});


app.post('/online/dungeon/chat', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo não encontrado.' });
  const text = String(b.text || '').trim().slice(0, 220);
  if (!text) return res.json({ ok: true, chat: room.chat || [] });
  if (!Array.isArray(room.chat)) room.chat = [];
  room.chat.push({
    id: String(b.id || ''),
    name: String(b.name || 'Herói').slice(0, 24),
    text,
    ts: Date.now()
  });
  if (room.chat.length > 40) room.chat = room.chat.slice(-40);
  room.updatedAt = Date.now();
  res.json({ ok: true, chat: room.chat });
});

app.post('/online/dungeon/start', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo não encontrado.' });
  if (room.leaderId !== playerId) return res.status(403).json({ ok: false, error: 'Apenas o líder pode iniciar a masmorra.' });
  if (room.members.length < 1) {
    return res.status(400).json({ ok: false, error: 'Grupo vazio.' });
  }
  room.status = 'playing';
  room.wave = 1;
  room.bossMaxHp = getDungeonBossServerMaxHp(room.difficulty, 1);
  room.bossHp = room.bossMaxHp;
  room.readyIds = [];
  room.goAt = null;
  room.states = {};
  room.deadIds = [];
  room.actions = [];
  room.seq = 0;
  room.chestsEarned = 0;
  room.waiting = false;
  room.finished = false;
  room.victory = false;
  room.updatedAt = Date.now();
  res.json({ ok: true, room });
});

app.post('/online/dungeon/ready', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const room = dungeonRooms.get(roomId);
  if (!room) return res.json({ ok: true, allReady: true, activeCount: 3, totalCount: 3, remainingMs: 0 });
  if (!Array.isArray(room.readyIds)) room.readyIds = [];
  if (playerId && !room.readyIds.includes(playerId)) room.readyIds.push(playerId);
  const totalCount = Math.max(1, (room.members || []).length);
  const activeCount = room.readyIds.length;
  const allReady = activeCount >= totalCount;
  if (allReady && !room.goAt) {
    room.goAt = Date.now() + 5000;
  }
  room.updatedAt = Date.now();
  res.json({
    ok: true,
    allReady,
    activeCount,
    totalCount,
    goAt: room.goAt || null,
    remainingMs: room.goAt ? Math.max(0, room.goAt - Date.now()) : 5000
  });
});

app.post('/online/dungeon/sync', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const room = dungeonRooms.get(roomId);
  if (!room || !playerId) return res.json({ ok: false });

  const isDead = !!b.dead || (Number(b.hp) <= 0);
  room.states[playerId] = {
    id: playerId,
    x: Number(b.x) || 0,
    y: Number(b.y) || 0,
    vx: Number(b.vx) || 0,
    vy: Number(b.vy) || 0,
    facing: Number(b.facing) || 0,
    walkAnim: Number(b.walkAnim) || 0,
    atkAnim: Number(b.atkAnim) || 0,
    hp: Math.max(0, Number(b.hp) || 0),
    maxHp: Math.max(1, Number(b.maxHp) || 1),
    dead: isDead,
    ts: Date.now()
  };

  if (!Array.isArray(room.deadIds)) room.deadIds = [];
  if (isDead && !room.deadIds.includes(playerId)) {
    room.deadIds.push(playerId);
  } else if (!isDead && room.deadIds.includes(playerId)) {
    room.deadIds = room.deadIds.filter(id => id !== playerId);
  }

  const dmg = Math.max(0, Number(b.damageDealt) || 0);
  const clientWave = Number(b.wave) || 1;
  if (playerId === room.leaderId && b.bossState && clientWave === room.wave && !room.finished) {
    room.bossState = {
      x: Number(b.bossState.x) || 0,
      y: Number(b.bossState.y) || 0,
      vx: Number(b.bossState.vx) || 0,
      vy: Number(b.bossState.vy) || 0,
      facing: Number(b.bossState.facing) || 0,
      ts: Date.now()
    };
  }
  if (!room.finished && dmg > 0 && !room.waiting && clientWave === room.wave) {
    room.bossHp = Math.max(0, room.bossHp - dmg);
    if (room.bossHp <= 0) {
      room.chestsEarned = Math.max(room.chestsEarned || 0, room.wave);
      room.bossState = null;
      if (room.wave >= 20) {
        room.finished = true;
        room.victory = true;
        room.status = 'finished';
      } else {
        room.wave += 1;
        room.waiting = true;
        room.nextReady = [];
        room.bossMaxHp = getDungeonBossServerMaxHp(room.difficulty, room.wave);
        room.bossHp = room.bossMaxHp;
      }
    }
  }

  const vivos = room.members.filter(m => !room.deadIds.includes(m.id) && room.states[m.id] && Date.now() - room.states[m.id].ts < 10000);
  if (room.waiting) {
    if (b.nextReady && clientWave === room.wave && !room.nextReady.includes(playerId)) room.nextReady.push(playerId);
    if (vivos.length && vivos.every(m => room.nextReady.includes(m.id))) room.waiting = false;
  }

  if (!room.finished && room.members.length > 0) {
    const allDead = room.members.every(m => room.deadIds.includes(m.id));
    if (allDead) {
      room.finished = true;
      room.victory = false;
      room.status = 'finished';
    }
  }

  if (Array.isArray(b.actions)) {
    for (const act of b.actions.slice(0, 10)) {
      room.seq += 1;
      room.actions.push(Object.assign({}, act, { seq: room.seq, fromId: playerId, ts: Date.now() }));
    }
    if (room.actions.length > 100) room.actions = room.actions.slice(-100);
  }

  const sinceSeq = Number(b.sinceSeq) || 0;
  const allies = {};
  for (const m of room.members) {
    if (m.id !== playerId && room.states[m.id]) allies[m.id] = room.states[m.id];
  }
  const allyActions = room.actions.filter(a => a.fromId !== playerId && a.seq > sinceSeq);
  room.updatedAt = Date.now();

  res.json({
    ok: true,
    isLeader: playerId === room.leaderId,
    leaderId: room.leaderId,
    wave: room.wave,
    waiting: !!room.waiting,
    readyCount: vivos.filter(m => (room.nextReady || []).includes(m.id)).length,
    readyTotal: vivos.length,
    bossHp: room.bossHp,
    bossMaxHp: room.bossMaxHp,
    bossState: room.bossState || null,
    chestsEarned: room.chestsEarned || 0,
    finished: !!room.finished,
    victory: !!room.victory,
    allDead: room.finished && !room.victory,
    deadIds: room.deadIds,
    allies,
    allyActions,
    lastSeq: room.seq
  });
});


// === AMIGOS SALVOS E CONVITES EM TEMPO REAL (MASMORRA & ARENA 3V3) ===
const roomInvites = new Map();

function cleanupRoomInvites() {
  const now = Date.now();
  for (const [tid, list] of roomInvites.entries()) {
    const filtered = (list || []).filter(inv => now - (inv.ts || 0) < 300000);
    if (filtered.length > 0) roomInvites.set(tid, filtered);
    else roomInvites.delete(tid);
  }
}

function getFriendsListForPlayer(playerId) {
  const me = onlinePlayers.get(playerId);
  const fids = Array.isArray(me && me.friends) ? me.friends : [];
  const now = Date.now();
  return fids.map(fid => {
    const p = onlinePlayers.get(fid);
    if (!p) return { id: fid, name: fid, cls: 'tank', level: 1, power: 0, equippedSkin: 'default', online: false };
    return {
      id: p.id,
      name: p.name || 'Herói',
      cls: p.cls || 'tank',
      level: p.level || 1,
      power: p.power || 0,
      equippedSkin: p.equippedSkin || 'default',
      equippedMount: p.equippedMount || null,
      equippedWing: p.equippedWing || null,
      gender: p.gender === 'female' ? 'female' : 'male',
      online: !p.isBot && (now - (p.lastSeen || 0) < 30000)
    };
  });
}

function getFriendRequestsForPlayer(playerId) {
  const me = onlinePlayers.get(playerId);
  const reqs = Array.isArray(me && me.friendRequests) ? me.friendRequests : [];
  const now = Date.now();
  return reqs.map(fid => {
    const p = onlinePlayers.get(fid);
    if (!p) return { id: fid, name: fid, cls: 'tank', level: 1, power: 0, equippedSkin: 'default', online: false };
    return {
      id: p.id,
      name: p.name || 'Herói',
      cls: p.cls || 'tank',
      level: p.level || 1,
      power: p.power || 0,
      equippedSkin: p.equippedSkin || 'default',
      equippedMount: p.equippedMount || null,
      equippedWing: p.equippedWing || null,
      gender: p.gender === 'female' ? 'female' : 'male',
      online: !p.isBot && (now - (p.lastSeen || 0) < 30000)
    };
  });
}

app.get('/online/friends', (req, res) => {
  const playerId = String(req.query.playerId || '').trim();
  if (!playerId) return res.json({ ok: true, friends: [], friendRequests: [] });
  res.json({ ok: true, friends: getFriendsListForPlayer(playerId), friendRequests: getFriendRequestsForPlayer(playerId) });
});

app.post('/online/friends/add', (req, res) => {
  const b = req.body || {};
  const playerId = String(b.playerId || '').trim();
  const targetId = String(b.targetId || '').trim();
  if (!playerId || !targetId) return res.status(400).json({ ok: false, error: 'ID inválido.' });
  if (playerId === targetId) return res.status(400).json({ ok: false, error: 'Você não pode adicionar a si mesmo.' });
  const target = onlinePlayers.get(targetId);
  if (!target) return res.status(404).json({ ok: false, error: 'Jogador não encontrado. Peça para ele entrar no jogo primeiro.' });
  if (target.isBot) return res.status(400).json({ ok: false, error: 'Bots não aceitam solicitações de amizade.' });
  let me = onlinePlayers.get(playerId);
  if (!me) {
    me = { id: playerId, name: 'Herói', cls: 'tank', level: 1, power: 0, friends: [], friendRequests: [], lastSeen: Date.now() };
    onlinePlayers.set(playerId, me);
  }
  if (!Array.isArray(me.friends)) me.friends = [];
  if (!Array.isArray(me.friendRequests)) me.friendRequests = [];
  if (!Array.isArray(target.friends)) target.friends = [];
  if (!Array.isArray(target.friendRequests)) target.friendRequests = [];

  if (me.friends.includes(targetId) && target.friends.includes(playerId)) {
    return res.json({ ok: true, status: 'already_friends', friends: getFriendsListForPlayer(playerId), friendRequests: getFriendRequestsForPlayer(playerId) });
  }
  if (me.friendRequests.includes(targetId)) {
    me.friendRequests = me.friendRequests.filter(id => id !== targetId);
    if (!me.friends.includes(targetId)) me.friends.push(targetId);
    if (!target.friends.includes(playerId)) target.friends.push(playerId);
    savePlayersDb();
    return res.json({ ok: true, status: 'accepted', friends: getFriendsListForPlayer(playerId), friendRequests: getFriendRequestsForPlayer(playerId) });
  }
  if (!target.friendRequests.includes(playerId)) {
    target.friendRequests.push(playerId);
    savePlayersDb();
  }
  res.json({ ok: true, status: 'requested', friends: getFriendsListForPlayer(playerId), friendRequests: getFriendRequestsForPlayer(playerId) });
});

app.post('/online/friends/respond', (req, res) => {
  const b = req.body || {};
  const playerId = String(b.playerId || '').trim();
  const requesterId = String(b.requesterId || '').trim();
  const accept = Boolean(b.accept);
  const me = onlinePlayers.get(playerId);
  if (!me) return res.status(404).json({ ok: false, error: 'Jogador não encontrado.' });
  if (!Array.isArray(me.friendRequests)) me.friendRequests = [];
  if (!Array.isArray(me.friends)) me.friends = [];
  me.friendRequests = me.friendRequests.filter(id => id !== requesterId);
  if (accept) {
    const reqPlayer = onlinePlayers.get(requesterId);
    if (reqPlayer && !reqPlayer.isBot) {
      if (!me.friends.includes(requesterId)) me.friends.push(requesterId);
      if (!Array.isArray(reqPlayer.friends)) reqPlayer.friends = [];
      if (!reqPlayer.friends.includes(playerId)) reqPlayer.friends.push(playerId);
    }
  }
  savePlayersDb();
  res.json({ ok: true, friends: getFriendsListForPlayer(playerId), friendRequests: getFriendRequestsForPlayer(playerId) });
});


const friendMessages = new Map();
const friendUnread = new Map();

function getDmKey(a, b) {
  return [String(a), String(b)].sort().join('__');
}

app.get('/online/friends/messages', (req, res) => {
  const playerId = String(req.query.playerId || '').trim();
  const friendId = String(req.query.friendId || '').trim();
  if (!playerId || !friendId) return res.json({ ok: true, messages: [] });
  const uMap = friendUnread.get(playerId);
  if (uMap) {
    uMap.delete(friendId);
    if (uMap.size === 0) friendUnread.delete(playerId);
  }
  const list = friendMessages.get(getDmKey(playerId, friendId)) || [];
  res.json({ ok: true, messages: list });
});

app.post('/online/friends/send', (req, res) => {
  const b = req.body || {};
  const fromId = String(b.fromId || '').trim();
  const fromName = String(b.fromName || 'Herói').slice(0, 24);
  const toId = String(b.toId || '').trim();
  const text = String(b.text || '').trim().slice(0, 240);
  if (!fromId || !toId || !text) return res.status(400).json({ ok: false, error: 'Mensagem inválida.' });
  const senderPlayer = onlinePlayers.get(fromId);
  const targetPlayer = onlinePlayers.get(toId);
  const isMutual = !!(
    senderPlayer && Array.isArray(senderPlayer.friends) && senderPlayer.friends.includes(toId) &&
    targetPlayer && Array.isArray(targetPlayer.friends) && targetPlayer.friends.includes(fromId)
  );
  if (!isMutual) {
    return res.json({ ok: false, notMutual: true, error: 'Vocês precisam se adicionar como amigos para conversar no PV.' });
  }
  const isTargetOnline = !!(targetPlayer && !targetPlayer.isBot && (Date.now() - (targetPlayer.lastSeen || 0) < 30000));
  if (!isTargetOnline) {
    return res.json({ ok: false, offline: true, error: 'Usuário offline — mensagem não enviada.' });
  }
  const key = getDmKey(fromId, toId);
  const list = friendMessages.get(key) || [];
  list.push({
    id: 'DM-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900),
    fromId,
    fromName,
    text,
    ts: Date.now()
  });
  if (list.length > 50) list.splice(0, list.length - 50);
  friendMessages.set(key, list);

  let uMap = friendUnread.get(toId);
  if (!uMap) { uMap = new Map(); friendUnread.set(toId, uMap); }
  uMap.set(fromId, (uMap.get(fromId) || 0) + 1);
  res.json({ ok: true, messages: list });
});

app.post('/online/friends/remove', (req, res) => {
  const b = req.body || {};
  const playerId = String(b.playerId || '').trim();
  const targetId = String(b.targetId || '').trim();
  const me = onlinePlayers.get(playerId);
  const target = onlinePlayers.get(targetId);
  if (me && Array.isArray(me.friends)) {
    me.friends = me.friends.filter(id => id !== targetId);
  }
  if (target && Array.isArray(target.friends)) {
    target.friends = target.friends.filter(id => id !== playerId);
  }
  savePlayersDb();
  res.json({ ok: true, friends: getFriendsListForPlayer(playerId), friendRequests: getFriendRequestsForPlayer(playerId) });
});

app.post('/online/invite/send', (req, res) => {
  cleanupRoomInvites();
  const b = req.body || {};
  const fromId = String(b.fromId || '').trim();
  const fromName = String(b.fromName || 'Herói').slice(0, 24);
  const fromPower = Number(b.fromPower) || 0;
  const targetId = String(b.targetId || '').trim();
  const type = b.type === 'arena3v3' ? 'arena3v3' : 'dungeon';
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const difficulty = b.difficulty === 'epic' ? 'epic' : 'normal';
  if (!fromId || !targetId || !roomId) return res.status(400).json({ ok: false, error: 'Convite inválido.' });
  const list = roomInvites.get(targetId) || [];
  const filtered = list.filter(i => !(i.roomId === roomId && i.type === type));
  filtered.push({
    id: 'INV-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900),
    type,
    roomId,
    difficulty,
    fromId,
    fromName,
    fromPower,
    ts: Date.now()
  });
  roomInvites.set(targetId, filtered.slice(-10));
  res.json({ ok: true });
});

app.get('/online/invites', (req, res) => {
  cleanupRoomInvites();
  const playerId = String(req.query.playerId || '').trim();
  if (!playerId) return res.json({ ok: true, roomInvites: [] });
  const p = onlinePlayers.get(playerId);
  if (p) p.lastSeen = Date.now();
  const uMap = friendUnread.get(playerId);
  const unreadFriendIds = uMap ? Array.from(uMap.keys()) : [];
  let unreadMessageTotal = 0;
  if (uMap) { for (const c of uMap.values()) unreadMessageTotal += c; }
  const friendRequestCount = (p && Array.isArray(p.friendRequests)) ? p.friendRequests.length : 0;
  res.json({ ok: true, roomInvites: roomInvites.get(playerId) || [], unreadFriendIds, unreadMessageTotal, friendRequestCount });
});

app.post('/online/invite/dismiss', (req, res) => {
  const b = req.body || {};
  const playerId = String(b.playerId || '').trim();
  const inviteId = String(b.inviteId || '').trim();
  if (playerId && inviteId && roomInvites.has(playerId)) {
    const rest = (roomInvites.get(playerId) || []).filter(i => i.id !== inviteId);
    if (rest.length > 0) roomInvites.set(playerId, rest);
    else roomInvites.delete(playerId);
  }
  res.json({ ok: true });
});


// === SANTUÁRIO (MINI MUNDO ABERTO ONLINE) ===
const sanctuaryPlayers = new Map();

function cleanupSanctuaryPlayers() {
  const now = Date.now();
  for (const [id, p] of sanctuaryPlayers.entries()) {
    if (now - (p.ts || 0) > 15000) sanctuaryPlayers.delete(id);
  }
}

app.post('/online/sanctuary/sync', (req, res) => {
  cleanupSanctuaryPlayers();
  const b = req.body || {};
  const playerId = String(b.id || '').trim();
  if (!playerId) return res.status(400).json({ ok: false });
  sanctuaryPlayers.set(playerId, {
    id: playerId,
    name: String(b.name || 'Herói').slice(0, 24),
    cls: ['tank', 'archer', 'mage'].includes(b.cls) ? b.cls : 'tank',
    level: Math.max(1, Number(b.level) || 1),
    power: Math.max(0, Number(b.power) || 0),
    equippedSkin: String(b.equippedSkin || 'default'),
    equippedMount: b.equippedMount ? String(b.equippedMount) : null,
    equippedWing: b.equippedWing ? String(b.equippedWing) : null,
    gender: b.gender === 'female' ? 'female' : 'male',
    x: Number(b.x) || 0,
    y: Number(b.y) || 0,
    vx: Number(b.vx) || 0,
    vy: Number(b.vy) || 0,
    facing: Number(b.facing) || 0,
    walkAnim: Number(b.walkAnim) || 0,
    atkAnim: Number(b.atkAnim) || 0,
    ts: Date.now()
  });
  const others = [];
  for (const [id, p] of sanctuaryPlayers.entries()) {
    if (id !== playerId) others.push(p);
  }
  const latestChatTs = onlineChat.length ? onlineChat[onlineChat.length - 1].ts : 0;
  const clientChatTs = Number(b.chatTs) || 0;
  res.json({
    ok: true,
    others,
    chatTs: latestChatTs,
    chat: latestChatTs > clientChatTs ? onlineChat.slice(-15) : null
  });
});

app.post('/online/sanctuary/leave', (req, res) => {
  const playerId = String((req.body && req.body.id) || '').trim();
  if (playerId) sanctuaryPlayers.delete(playerId);
  res.json({ ok: true });
});

app.get(['/', '/index.html'], (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use((req, res) => {
  const isGetHtml = req.method === 'GET' && req.accepts('html') && !/\.[a-z0-9]{1,6}$/i.test(req.path);
  const isApiPath = /^\/(online|pix|save|auth|api|health|webhooks)(\/|$)/i.test(req.path);
  if (isGetHtml && !isApiPath) {
    return res.redirect('/');
  }
  res.status(404).send('Não encontrado.');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor Épicos RPG rodando na porta ${PORT}`));