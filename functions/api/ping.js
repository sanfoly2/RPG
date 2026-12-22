export async function onRequest(context) {
  return new Response(JSON.stringify({ ok: true, timestamp: Date.now() }), {
    headers: { 
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}
