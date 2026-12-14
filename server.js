const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');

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

// === MODO ONLINE: RANKING + CHAT GLOBAL ===
const onlinePlayers = new Map();
const onlineChat = [
  { name: 'Sistema', text: 'Servidor Online conectado!', ts: Date.now() }
];

app.post('/online/sync', (req, res) => {
  const b = req.body || {};
  const id = String(b.id || '').slice(0, 48);
  if (!id) return res.status(400).json({ error: 'id obrigatório' });

  onlinePlayers.set(id, {
    id,
    name: String(b.name || 'Herói').slice(0, 24),
    cls: ['tank', 'archer', 'mage'].includes(b.cls) ? b.cls : 'tank',
    level: Math.max(1, Number(b.level) || 1),
    power: Math.max(0, Number(b.power) || 0),
    towerFloor: Math.max(1, Number(b.towerFloor) || 1),
    equippedSkin: String(b.equippedSkin || 'default').slice(0, 32),
    duelWins: Math.max(0, Number(b.duelWins) || 0),
    updatedAt: Date.now()
  });

  res.json({ ok: true });
});

app.get('/online/ranking', (req, res) => {
  const players = Array.from(onlinePlayers.values())
    .sort((a, b) => b.power - a.power)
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

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor Épicos RPG rodando na porta ${PORT}`)); 