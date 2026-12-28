// Deploy sebagai Cloudflare Worker. Set TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
// dan WEBHOOK_SECRET di Worker Settings > Variables/Secrets.
// Hubungkan Supabase Database Webhook (INSERT orders / payments) ke URL Worker.
// Supabase webhook harus mengirim header x-webhook-secret dengan nilai WEBHOOK_SECRET.
export default {
 async fetch(request, env) {
  if (request.method !== "POST") return new Response("DEZXKYU notification endpoint", {status:200});
  if (request.headers.get("x-webhook-secret") !== env.WEBHOOK_SECRET) return new Response("Unauthorized", {status:401});
  let payload; try { payload = await request.json(); } catch { return new Response("Bad JSON",{status:400}); }
  const row = payload.record || {};
  const table = payload.table || "event";
  const msg = table === "orders"
   ? `🛒 PESANAN BARU\\nID: ${row.id}\\nMember: ${row.user_id}\\nProduk ID: ${row.product_id}\\nTotal: Rp${Number(row.amount||0).toLocaleString("id-ID")}\\nStatus: ${row.status}`
   : `💳 UPDATE PEMBAYARAN\\nOrder: ${row.order_id}\\nMember: ${row.user_id}\\nStatus: ${row.status}`;
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
   method:"POST", headers:{"content-type":"application/json"},
   body:JSON.stringify({chat_id:env.TELEGRAM_CHAT_ID,text:msg})
  });
  return new Response(res.ok?"sent":"telegram error",{status:res.ok?200:502});
 }
};