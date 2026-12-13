// Пази всичко под скрития адрес на панела: без валидна сесия се показва страницата за вход.
import { PANEL, configError, readSession, loginPage, page, redirect } from '../../lib/admin-auth.js';

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const err = configError(env);
  if (err) return page('Настройка', `<h1>Панелът не е настроен</h1><p>${err}</p>`, 503);

  if (url.pathname === PANEL) return redirect(PANEL + '/');
  if (url.pathname === `${PANEL}/api/login` || url.pathname === `${PANEL}/api/logout`) return next();

  const s = await readSession(request, env);
  if (!s) {
    if (request.method === 'GET' && !url.pathname.startsWith(`${PANEL}/api/`)) return loginPage();
    return new Response(JSON.stringify({ message: 'Сесията е изтекла. Презаредете страницата и влезте отново.' }),
      { status: 401, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  }
  // След първия вход първо трябва да се смени паролата
  if (s.mustChange && url.pathname !== `${PANEL}/parola` && url.pathname !== `${PANEL}/api/logout`) {
    return request.method === 'GET' ? redirect(`${PANEL}/parola`) : new Response('Сменете паролата.', { status: 403 });
  }
  context.data.session = s;
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', 'no-store');
  out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return out;
}
