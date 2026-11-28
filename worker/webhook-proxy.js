/**
 * Cloudflare Worker — Secure Discord Webhook Proxy untuk The Old Norse Armory
 *
 * Cara Deploy (Gratis di Cloudflare Workers):
 * 1. Buat Worker baru di https://dash.cloudflare.com -> Workers & Pages.
 * 2. Paste kode ini ke Worker.
 * 3. Tambahkan Environment Variables (Secret) di Settings -> Variables:
 *    - WEBHOOK_LOGS
 *    - WEBHOOK_ORDERS
 *    - WEBHOOK_PROFILE
 *    - WEBHOOK_VAULT_LOGS
 *    - WEBHOOK_METAL_SCRAP
 *    - WEBHOOK_LAUNDRY
 *    - ALLOWED_ORIGIN (contoh: https://tonvault.my.id)
 * 4. Masukkan URL Worker ke `WEBHOOK_PROXY_URL` di `assets/js/config.js`,
 *    lalu kosongkan URL webhook langsung di `assets/js/config.js`.
 */

const CHANNEL_ENV_MAP = {
  logs: 'WEBHOOK_LOGS',
  orders: 'WEBHOOK_ORDERS',
  profile: 'WEBHOOK_PROFILE',
  vault_logs: 'WEBHOOK_VAULT_LOGS',
  metal_scrap: 'WEBHOOK_METAL_SCRAP',
  laundry: 'WEBHOOK_LAUNDRY'
};

function corsHeaders(origin, allowedOrigin) {
  const allow = allowedOrigin && origin === allowedOrigin ? origin : (allowedOrigin || '*');
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = corsHeaders(origin, env.ALLOWED_ORIGIN);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
    }

    if (env.ALLOWED_ORIGIN && origin && origin !== env.ALLOWED_ORIGIN) {
      return new Response(JSON.stringify({ error: 'Forbidden origin' }), { status: 403, headers });
    }

    try {
      const url = new URL(request.url);
      const channel = (url.searchParams.get('channel') || 'logs').toLowerCase();
      const envKey = CHANNEL_ENV_MAP[channel];
      const targetWebhook = envKey ? env[envKey] : null;

      if (!targetWebhook) {
        return new Response(JSON.stringify({ error: 'Webhook channel not configured' }), { status: 400, headers });
      }

      const contentType = request.headers.get('Content-Type') || '';
      const upstream = await fetch(targetWebhook, {
        method: 'POST',
        headers: contentType.includes('multipart/form-data') ? { 'Content-Type': contentType } : { 'Content-Type': 'application/json' },
        body: request.body
      });

      return new Response(JSON.stringify({ ok: upstream.ok, status: upstream.status }), {
        status: upstream.ok ? 200 : 502,
        headers: { ...headers, 'Content-Type': 'application/json' }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: 'Proxy error' }), { status: 500, headers });
    }
  }
};
