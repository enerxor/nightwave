// distro.kids ne šalje CORS zaglavlja, pa ga preglednik smije čitati samo preko ovoga. Ključ dolazi iz appa i ne sprema se.
const ORIGIN = 'https://nightwave.cekistudio.com';
const PATHS = ['/api/account/api-key', '/api/track/licensor-metadata', '/api/v2/track/info', '/api/track/credits', '/api/track/stream-stats'];
const cors = { 'access-control-allow-origin': ORIGIN, 'access-control-allow-headers': 'content-type, x-api-key', 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400', vary: 'Origin' };

export default async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const path = new URL(req.url).pathname, key = req.headers.get('x-api-key');
  if (!PATHS.includes(path)) return Response.json({ error: 'not found' }, { status: 404, headers: cors });
  if (!key) return Response.json({ error: 'missing key' }, { status: 401, headers: cors });
  try {
    const r = await fetch('https://distro.kids' + path, { method: req.method, redirect: 'manual', signal: AbortSignal.timeout(25000),
      headers: { 'x-api-key': key, 'content-type': 'application/json' }, body: req.method === 'POST' ? await req.text() : undefined });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'content-type': r.headers.get('content-type') || 'application/json' } });
  } catch { return Response.json({ error: 'DistroKids is not responding' }, { status: 502, headers: cors }); }
};

export const config = { path: '/api/*', method: ['GET', 'POST', 'OPTIONS'] };
