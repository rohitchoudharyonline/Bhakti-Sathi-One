import app from './cms-auth-wrapper';

const PUBLIC_API_PREFIXES = [
  '/api/contents',
  '/api/destinations',
  '/api/city-pages',
  '/sitemap.xml',
  '/llms.txt',
  '/llms-full.txt',
  '/robots.txt',
];

const LONG_TTL_PATHS = new Set(['/sitemap.xml', '/llms.txt', '/llms-full.txt', '/robots.txt']);

type EdgeCacheStorage = {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
};

function hasAuthCookie(request: Request): boolean {
  const cookieHeader = request.headers.get('Cookie') || '';
  if (!cookieHeader) return false;
  return /(?:^|;\s*)(?:bs_cms_session|bs_cms_pin|bs_user_session)=/.test(cookieHeader);
}

function isPublicCacheable(request: Request) {
  const url = new URL(request.url);
  if (request.method !== 'GET') return false;
  if (!PUBLIC_API_PREFIXES.some((prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`))) return false;
  // Never share-cache requests carrying active auth/session credentials on /api/ routes.
  // Ignore unrelated third-party cookies (e.g. analytics) so public visitors stay cacheable.
  if (url.pathname.startsWith('/api/') && (
    request.headers.has('Authorization') ||
    request.headers.has('X-CMS-Token') ||
    request.headers.has('X-PIN-Token') ||
    hasAuthCookie(request)
  )) {
    return false;
  }
  // Never cache explicitly non-cached requests
  if (url.searchParams.has('_nocache') || url.searchParams.has('nocache') || url.searchParams.has('_t')) return false;
  const cc = (request.headers.get('Cache-Control') || '').toLowerCase();
  if (cc.includes('no-store') || cc.includes('no-cache')) return false;
  return true;
}

function cacheKey(request: Request) {
  const url = new URL(request.url);
  // Public content is independent of Origin; keep one cache object per URL/query.
  return new Request(url.toString(), { method: 'GET' });
}

function withEdgeCacheHeaders(request: Request, response: Response) {
  const url = new URL(request.url);
  const headers = new Headers(response.headers);
  const isVersionedCityPages = url.pathname === '/api/city-pages' && url.searchParams.has('v');
  const isLongTtl = LONG_TTL_PATHS.has(url.pathname) || isVersionedCityPages;
  if (isLongTtl) {
    headers.set('Cache-Control', 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800');
    headers.set('Cloudflare-CDN-Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    headers.set('CDN-Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
  } else {
    // Browsers always revalidate so CMS tour updates show immediately; Cloudflare edge
    // shields D1/Worker CPU for 60s and is purged automatically on CMS writes.
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate, s-maxage=60, stale-while-revalidate=60');
    headers.set('Cloudflare-CDN-Cache-Control', 'public, max-age=60, stale-while-revalidate=60');
    headers.set('CDN-Cache-Control', 'public, max-age=60, stale-while-revalidate=60');
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

const BLOCKED_SCRAPER_UA = /Meta-ExternalAgent|Bytespider|CCBot|MJ12bot|DotBot|BLEXBot|PetalBot|DataForSeoBot/i;

export default {
  async fetch(request: Request, env: any, ctx: any): Promise<Response> {
    const reqUrl = new URL(request.url);
    const ua = request.headers.get('User-Agent') || '';
    if (reqUrl.pathname !== '/robots.txt' && BLOCKED_SCRAPER_UA.test(ua)) {
      return new Response('Forbidden', {
        status: 403,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }

    if (!isPublicCacheable(request)) return app.fetch(request, env, ctx);

    const key = cacheKey(request);
    const cache = (caches as unknown as { default: EdgeCacheStorage }).default;
    const hit = await cache.match(key);
    if (hit) {
      const headers = new Headers(hit.headers);
      headers.set('X-Bhakti-Cache', 'HIT');
      return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers });
    }

    const response = await app.fetch(request, env, ctx);
    if (response.ok) {
      const cached = withEdgeCacheHeaders(request, response);
      ctx.waitUntil(cache.put(key, cached.clone()));
      const headers = new Headers(cached.headers);
      headers.set('X-Bhakti-Cache', 'MISS');
      return new Response(cached.body, { status: cached.status, statusText: cached.statusText, headers });
    }
    return response;
  },
};
