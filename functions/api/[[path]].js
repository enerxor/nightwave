// Cloudflare Pages funkcija za DistroKids: distro.kids ne šalje CORS zaglavlja, pa preglednik ide preko ovoga. Ključ dolazi iz appa i ne sprema se.
const PATHS = ['/api/account/api-key', '/api/track/licensor-metadata', '/api/v2/track/info', '/api/track/credits', '/api/track/stream-stats'];

export const onRequest = async ({ request: req }) => {
  const path = new URL(req.url).pathname, key = req.headers.get('x-api-key');
  if (!PATHS.includes(path)) return Response.json({ error: 'not found' }, { status: 404 });
  if (!['GET', 'POST'].includes(req.method)) return Response.json({ error: 'method not allowed' }, { status: 405 });
  if (!key) return Response.json({ error: 'missing key' }, { status: 401 });
  try {
    const r = await fetch('https://distro.kids' + path, { method: req.method, redirect: 'manual', signal: AbortSignal.timeout(25000),
      headers: { 'x-api-key': key, 'content-type': 'application/json' }, body: req.method === 'POST' ? await req.text() : undefined });
    return new Response(r.body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' } });
  } catch { return Response.json({ error: 'DistroKids is not responding' }, { status: 502 }); }
};
