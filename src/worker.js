// Worker на сайта: статичните страници идват от dist/, статиите – от D1, панелът е на скрит адрес.
import { articlePage, injectList, injectSitemap, renderBody, slugify, readtime } from './render.js';
import * as A from './auth.js';

const PANEL = '/admin1311';
const API = PANEL + '/api';
const MAX_IMAGE = 1_500_000;   // байта (снимките се смаляват в браузъра преди качване)

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const html = (body, status = 200) =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
const site = (env, req) => (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '');

const PUBLIC_COLS = 'slug, title, seo_title, description, excerpt, lead, color, tema, image, image_alt, date, updated_at';
async function published(env) {
  const { results } = await env.DB.prepare(`SELECT ${PUBLIC_COLS}, length(body) AS blen FROM articles WHERE draft = 0 ORDER BY date DESC, title`).all();
  return results.map(p => ({ ...p, readtime: Math.max(1, Math.ceil((p.blen || 0) / 1100)) }));
}

async function asset(env, req, path) {
  return env.ASSETS.fetch(new Request(new URL(path, req.url), { headers: req.headers }));
}
async function notFound(env, req) {
  const r = await asset(env, req, '/404.html');
  return html(await r.text(), 404);
}

/* ---------- Публична част ---------- */
async function publicRoute(req, env, url) {
  const p = url.pathname;
  if (req.method !== 'GET' && req.method !== 'HEAD') return null;

  if (p === '/' || p === '/statii/') {
    const [page, posts] = await Promise.all([asset(env, req, p), published(env)]);
    if (!page.ok) return page;
    return html(injectList(await page.text(), p === '/' ? posts.slice(0, 3) : posts));
  }
  if (p === '/statii') return Response.redirect(url.origin + '/statii/', 301);

  const m = p.match(/^\/statii\/([a-z0-9-]+)(\/?)$/);
  if (m) {
    if (!m[2]) return Response.redirect(`${url.origin}/statii/${m[1]}/`, 301);
    const post = await env.DB.prepare('SELECT * FROM articles WHERE slug = ? AND draft = 0').bind(m[1]).first();
    if (!post) return notFound(env, req);
    const others = (await published(env)).filter(o => o.slug !== post.slug);
    return html(articlePage(post, others, site(env, req)));
  }
  if (p === '/sitemap.xml') {
    const [sm, posts] = await Promise.all([asset(env, req, '/sitemap.xml'), published(env)]);
    return new Response(injectSitemap(await sm.text(), posts, site(env, req)), { headers: { 'content-type': 'application/xml; charset=utf-8' } });
  }
  const im = p.match(/^\/media\/(\d+)$/);
  if (im) {
    const row = await env.DB.prepare('SELECT mime, data FROM images WHERE id = ?').bind(Number(im[1])).first();
    if (!row) return notFound(env, req);
    return new Response(new Uint8Array(row.data), { headers: { 'content-type': row.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  }
  return null;
}

/* ---------- Панел ---------- */
async function body(req) {
  try { return await req.json(); } catch { return {}; }
}
function sameOrigin(req, url) {
  const o = req.headers.get('origin');
  return !o || o === url.origin;
}

const ARTICLE_FIELDS = ['title', 'slug', 'seo_title', 'description', 'excerpt', 'lead', 'color', 'tema', 'image', 'image_alt', 'body', 'date', 'draft'];
function cleanArticle(d) {
  const a = {};
  for (const k of ARTICLE_FIELDS) a[k] = d[k] == null ? '' : String(d[k]).trim();
  a.slug = slugify(a.slug || a.title);
  a.draft = d.draft === true || d.draft === 1 || d.draft === '1' ? 1 : 0;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date)) a.date = new Date().toISOString().slice(0, 10);
  if (!['roza', 'slivova', 'zlatna', 'tamna'].includes(a.color)) a.color = 'roza';
  if (a.image && !/^(\/media\/\d+|https:\/\/)/.test(a.image)) a.image = '';
  return a;
}

async function api(req, env, url) {
  const p = url.pathname.slice(API.length);
  if (req.method !== 'GET' && !sameOrigin(req, url)) return json({ error: 'bad_origin' }, 403);

  // --- вход ---
  if (p === '/login/code' && req.method === 'POST') {
    const email = A.normEmail((await body(req)).email);
    const ip = await A.ipHash(req);
    if (await A.tooManyFails(env, email, ip)) return json({ error: 'Твърде много опити. Опитайте след 15 минути.' }, 429);
    if (A.allowedEmails(env).includes(email)) {
      const code = await A.createCode(env, email);
      const sent = await A.sendEmail(env, { to: email, subject: `Код за вход: ${code}`,
        text: `Кодът ви за вход в панела на сайта е ${code}.\n\nВалиден е 10 минути. Ако не сте го поискали, просто игнорирайте този имейл.` });
      if (!sent) return json({ error: 'Имейлът не можа да бъде изпратен. Влезте с парола или опитайте по-късно.' }, 502);
    }
    return json({ ok: true });   // същият отговор и за непознат имейл
  }
  if (p === '/login/verify' && req.method === 'POST') {
    const d = await body(req);
    const email = A.normEmail(d.email);
    const ip = await A.ipHash(req);
    if (await A.tooManyFails(env, email, ip)) return json({ error: 'Твърде много опити. Опитайте след 15 минути.' }, 429);
    const ok = A.allowedEmails(env).includes(email) && await A.checkCode(env, email, d.code);
    await A.logAttempt(env, email, ip, ok);
    if (!ok) return json({ error: 'Грешен или изтекъл код.' }, 401);
    return json({ ok: true }, 200, { 'set-cookie': await A.startSession(env, email) });
  }
  if (p === '/login/password' && req.method === 'POST') {
    const d = await body(req);
    const email = A.normEmail(d.email);
    const ip = await A.ipHash(req);
    if (await A.tooManyFails(env, email, ip)) return json({ error: 'Твърде много опити. Опитайте след 15 минути.' }, 429);
    const u = await env.DB.prepare('SELECT password_hash FROM users WHERE email = ?').bind(email).first();
    const ok = (await A.verifyPassword(d.password, u?.password_hash)) && A.allowedEmails(env).includes(email);
    await A.logAttempt(env, email, ip, ok);
    if (!ok) return json({ error: 'Грешен имейл или парола. Ако още нямате парола, влезте с код по имейл.' }, 401);
    return json({ ok: true }, 200, { 'set-cookie': await A.startSession(env, email) });
  }

  // --- всичко нататък иска вход ---
  const email = await A.currentUser(req, env);
  if (!email) return json({ error: 'unauthorized' }, 401);

  if (p === '/logout' && req.method === 'POST') return json({ ok: true }, 200, { 'set-cookie': await A.endSession(req, env) });
  if (p === '/me') {
    const u = await env.DB.prepare('SELECT password_hash FROM users WHERE email = ?').bind(email).first();
    return json({ email, hasPassword: !!u?.password_hash });
  }
  if (p === '/password' && req.method === 'POST') {
    const pw = String((await body(req)).password || '');
    if (pw.length < 10) return json({ error: 'Паролата трябва да е поне 10 знака.' }, 422);
    await env.DB.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?) ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash')
      .bind(email, await A.hashPassword(pw)).run();
    await A.endOtherSessions(req, env, email);
    return json({ ok: true });
  }

  // --- статии ---
  if (p === '/articles' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, slug, title, date, draft, updated_at FROM articles ORDER BY date DESC, id DESC').all();
    return json(results);
  }
  const am = p.match(/^\/articles\/(\d+)$/);
  if (am && req.method === 'GET') {
    const a = await env.DB.prepare('SELECT * FROM articles WHERE id = ?').bind(Number(am[1])).first();
    return a ? json(a) : json({ error: 'not_found' }, 404);
  }
  if ((p === '/articles' && req.method === 'POST') || (am && req.method === 'PUT')) {
    const a = cleanArticle(await body(req));
    if (!a.title) return json({ error: 'Липсва заглавие.' }, 422);
    if (!a.slug) return json({ error: 'Невалиден адрес на статията.' }, 422);
    if (!a.body) return json({ error: 'Липсва текст на статията.' }, 422);
    const id = am ? Number(am[1]) : null;
    const clash = await env.DB.prepare('SELECT id FROM articles WHERE slug = ? AND id != ?').bind(a.slug, id ?? -1).first();
    if (clash) return json({ error: 'Вече има статия с този адрес. Сменете адреса.' }, 409);
    const vals = ARTICLE_FIELDS.map(k => a[k]);
    if (id) {
      const r = await env.DB.prepare(`UPDATE articles SET ${ARTICLE_FIELDS.map(k => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`).bind(...vals, id).run();
      if (!r.meta.changes) return json({ error: 'not_found' }, 404);
      return json({ ok: true, id, slug: a.slug });
    }
    const r = await env.DB.prepare(`INSERT INTO articles (${ARTICLE_FIELDS.join(', ')}) VALUES (${ARTICLE_FIELDS.map(() => '?').join(', ')})`).bind(...vals).run();
    return json({ ok: true, id: r.meta.last_row_id, slug: a.slug });
  }
  if (am && req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM articles WHERE id = ?').bind(Number(am[1])).run();
    return json({ ok: true });
  }
  if (p === '/preview' && req.method === 'POST') {
    const d = await body(req);
    const { html: h, tocHtml } = renderBody(d.body, site(env, req));
    return json({ html: tocHtml + h, readtime: readtime({ body: d.body }) });
  }

  // --- снимки ---
  if (p === '/images' && req.method === 'POST') {
    const type = req.headers.get('content-type') || '';
    if (!/^image\/(jpeg|png|webp)$/.test(type)) return json({ error: 'Позволени са JPG, PNG и WebP.' }, 415);
    const buf = await req.arrayBuffer();
    if (buf.byteLength > MAX_IMAGE) return json({ error: 'Снимката е твърде голяма.' }, 413);
    const r = await env.DB.prepare('INSERT INTO images (mime, data) VALUES (?, ?)').bind(type, buf).run();
    return json({ ok: true, url: `/media/${r.meta.last_row_id}` });
  }

  return json({ error: 'not_found' }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith(API + '/')) return await api(req, env, url);
      if (url.pathname === PANEL) return Response.redirect(url.origin + PANEL + '/', 301);
      if (url.pathname.startsWith(PANEL + '/')) {
        const r = await asset(env, req, PANEL + '/');
        const h = new Headers(r.headers);
        h.set('cache-control', 'no-store');
        h.set('x-robots-tag', 'noindex, nofollow');
        return new Response(r.body, { status: r.status, headers: h });
      }
      const r = await publicRoute(req, env, url);
      if (r) return r;
      return env.ASSETS.fetch(req);
    } catch (e) {
      console.error(e?.stack || e);
      return url.pathname.startsWith(API) ? json({ error: 'Грешка в сървъра.' }, 500) : html('Временна грешка. Опитайте отново след малко.', 500);
    }
  },
  async scheduled(_ev, env) {
    await A.cleanup(env);
  },
};
