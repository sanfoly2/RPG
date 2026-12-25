const CATALOG = {
  first_recharge_f: { title: 'Épicos RPG - 1ª Recarga (Fúria Foly)', price: 15.99 },
  dia100:           { title: 'Épicos RPG - 100 Diamantes',           price: 2.99 },
  dia250:           { title: 'Épicos RPG - 250 Diamantes',           price: 6.99 },
  dia500:           { title: 'Épicos RPG - 500 Diamantes',           price: 12.99 },
  dia1200:          { title: 'Épicos RPG - 1.200 Diamantes',         price: 29.99 },
  dia2800:          { title: 'Épicos RPG - 2.800 Diamantes',         price: 64.99 },
};

export async function onRequestPost(context) {
  try {
    const MP_ACCESS_TOKEN = context.env.MP_ACCESS_TOKEN || '';
    if (!MP_ACCESS_TOKEN) {
      return new Response(JSON.stringify({ error: 'MP_ACCESS_TOKEN não configurado.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let body = {};
    try {
      body = await context.request.json();
    } catch (e) {}

    const { item, user, email } = body || {};
    const product = CATALOG[item];
    if (!product) {
      return new Response(JSON.stringify({ error: 'Pacote inválido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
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
      return new Response(JSON.stringify({ error: data.message || 'Erro ao criar PIX.' }), {
        status: mpRes.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const tx = data.point_of_interaction && data.point_of_interaction.transaction_data;
    return new Response(JSON.stringify({
      payment_id: data.id,
      status: data.status,
      qr_code: tx ? tx.qr_code : null,
      qr_code_base64: tx ? tx.qr_code_base64 : null,
      ticket_url: tx ? tx.ticket_url : null
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Erro interno no servidor.', message: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
