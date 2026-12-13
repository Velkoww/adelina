// Посредник към GitHub API: панелът пише статиите през него, а истинският ключ (GITHUB_TOKEN) остава на сървъра.
// Достъпът минава само през сесия за вход (проверява се в _middleware.js) и само до това хранилище.
import { PANEL, REPO } from '../../../../lib/admin-auth.js';

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const path = url.pathname.slice(`${PANEL}/api/github`.length) || '/';
  const repoPath = `/repos/${REPO}`.toLowerCase();
  const p = path.toLowerCase();
  if (!(p === '/user' || p === repoPath || p.startsWith(repoPath + '/'))) {
    return new Response(JSON.stringify({ message: 'Not allowed' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
  }

  const headers = new Headers();
  headers.set('Authorization', `Bearer ${env.GITHUB_TOKEN}`);
  headers.set('Accept', request.headers.get('Accept') || 'application/vnd.github+json');
  headers.set('User-Agent', 'site-admin-panel');
  headers.set('X-GitHub-Api-Version', '2022-11-28');
  const ct = request.headers.get('Content-Type');
  if (ct) headers.set('Content-Type', ct);

  const init = { method: request.method, headers };
  if (!['GET', 'HEAD'].includes(request.method)) init.body = await request.arrayBuffer();

  const res = await fetch(`https://api.github.com${path}${url.search}`, init);
  const out = new Headers();
  for (const h of ['Content-Type', 'ETag', 'Link', 'Last-Modified']) {
    const v = res.headers.get(h);
    if (v) out.set(h, v);
  }
  out.set('Cache-Control', 'no-store');
  return new Response(res.body, { status: res.status, headers: out });
}
