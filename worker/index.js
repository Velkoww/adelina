// Cloudflare Worker: сервира сайта от dist/ (статични файлове) и обслужва скрития панел /admin1311.
// Worker-ът се извиква само за адресите на панела (assets.run_worker_first в wrangler.jsonc);
// всички останали заявки се обслужват директно като статични файлове.
// Използва същите обработчици като Pages Functions (functions/admin1311/…), за да има един код.
import { PANEL } from '../lib/admin-auth.js';
import * as guard from '../functions/admin1311/_middleware.js';
import * as login from '../functions/admin1311/api/login.js';
import * as logout from '../functions/admin1311/api/logout.js';
import * as parola from '../functions/admin1311/parola.js';
import * as github from '../functions/admin1311/api/github/[[path]].js';

function pickRoute(pathname) {
  if (pathname === `${PANEL}/api/login`) return login;
  if (pathname === `${PANEL}/api/logout`) return logout;
  if (pathname === `${PANEL}/parola`) return parola;
  if (pathname === `${PANEL}/api/github` || pathname.startsWith(`${PANEL}/api/github/`)) return github;
  return null;
}

function callHandler(mod, context) {
  const m = context.request.method;
  const fn = (m === 'GET' && mod.onRequestGet) || (m === 'POST' && mod.onRequestPost) || mod.onRequest;
  return fn ? fn(context) : new Response('Method Not Allowed', { status: 405 });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== PANEL && !url.pathname.startsWith(PANEL + '/')) return env.ASSETS.fetch(request);

    const context = { request, env, data: {}, waitUntil: ctx.waitUntil.bind(ctx), params: {} };
    context.next = async () => {
      const route = pickRoute(url.pathname);
      if (route) return callHandler(route, context);
      if (url.pathname.startsWith(`${PANEL}/api/`)) return new Response('Not Found', { status: 404 });
      return env.ASSETS.fetch(request);          // index.html и config.yml на панела
    };
    return guard.onRequest(context);
  },
};
