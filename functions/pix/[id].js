export async function onRequestGet(context) {
  try {
    const MP_ACCESS_TOKEN = context.env.MP_ACCESS_TOKEN || '';
    if (!MP_ACCESS_TOKEN) {
      return new Response(JSON.stringify({ error: 'MP_ACCESS_TOKEN não configurado.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const id = context.params.id;
    if (!id) {
      return new Response(JSON.stringify({ error: 'ID de pagamento não fornecido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(id)}`, {
      headers: { 'Authorization': `Bearer ${MP_ACCESS_TOKEN}` }
    });
    const data = await mpRes.json();
    if (!mpRes.ok) {
      return new Response(JSON.stringify({ error: data.message || 'Pagamento não encontrado' }), {
        status: mpRes.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({
      payment_id: data.id,
      status: data.status,
      item: data.metadata ? data.metadata.item : null,
      user: data.metadata ? data.metadata.user : null
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Erro ao consultar pagamento.', message: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
