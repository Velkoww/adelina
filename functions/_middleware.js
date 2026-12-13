// Служебните папки на хранилището никога не се показват публично (важи и ако сайтът се сервира без сборка).
const BLOCKED = /^\/(lib|content|scripts|docs|admin|functions|_templates|node_modules|dist)(\/|$)|^\/(package(-lock)?\.json|README\.md|CLAUDE\.md|\.gitignore)$/i;

export async function onRequest({ request, next, env }) {
  const { pathname } = new URL(request.url);
  if (BLOCKED.test(pathname)) {
    const nf = await env.ASSETS.fetch(new URL('/404.html', request.url));
    return new Response(nf.body, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  return next();
}
