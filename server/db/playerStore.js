const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const DB_FILE = path.join(__dirname, '..', 'players_db.json');
const DB_RESET_EPOCH = 3;
const onlinePlayers = new Map();
const usedNames = new Map(); // lowercaseName -> playerId
const cloudSaves = new Map(); // playerId -> full save object
const clans = new Map(); // clanId -> { id, name, tag, leaderId, members: [playerId], createdAt }
const clanInvites = new Map(); // targetPlayerId -> [ { clanId, clanName, clanTag, fromName, ts } ]

const DATA_SECRET = crypto.createHash('sha256').update(process.env.DATA_SECRET || process.env.MP_ACCESS_TOKEN || 'FOLY_GAMES_EPICOS_RPG_AES256_KEY').digest();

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

module.exports = {
  DB_FILE,
  DB_RESET_EPOCH,
  onlinePlayers,
  usedNames,
  cloudSaves,
  clans,
  clanInvites,
  encryptSavePayload,
  decryptSavePayload,
  loadPlayersDb,
  ensureRankingBots,
  pruneEmptyClans,
  buildPlayersDbPayload,
  scheduleSavePlayersDb,
  savePlayersDb
};
