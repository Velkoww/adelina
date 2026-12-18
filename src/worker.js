import { editable, renderCopy, publishedCopy } from './pages.js';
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

const clip = (v, n) => String(v ?? '').trim().slice(0, n);

async function sendMail(env, { to, subject, text, replyTo }) {
  if (!env.EMAIL || !env.MAIL_FROM || !to.length) return false;
  try {
    for (const t of to) {
      await env.EMAIL.send({ to: t, from: { email: env.MAIL_FROM, name: env.MAIL_FROM_NAME || 'Сайт' }, subject, text, ...(replyTo ? { replyTo } : {}) });
    }
    return true;
  } catch (e) {
    console.error('email send failed', e?.message);
    return false;
  }
}

// Формата за записване: запис в базата + имейл до Аделина
async function newRequest(req, env, ctx) {
  const d = await body(req);
  if (clip(d.website, 100)) return json({ ok: true });            // honeypot – бот
  const en = d.lang === 'en';
  const t = (bg, e) => (en ? e : bg);
  const r = {
    name: clip(d.name, 120), phone: clip(d.phone, 40), email: clip(d.email, 160),
    format: clip(d.format, 40), preferred: clip(d.preferred, 120), message: clip(d.message, 3000),
  };
  if (!r.name) return json({ error: t('Моля, попълнете вашето име.', 'Please enter your name.') }, 422);
  if (r.phone.replace(/\D/g, '').length < 9) return json({ error: t('Моля, въведете валиден телефон.', 'Please enter a valid phone number.') }, 422);
  if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return json({ error: t('Имейлът не изглежда валиден.', 'The email address does not look valid.') }, 422);
  if (d.consent !== true) return json({ error: t('Моля, отбележете съгласието за обработка на данните.', 'Please tick the consent box.') }, 422);
  const ip = await A.ipHash(req);
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM requests WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')").bind(ip).first();
  if ((recent?.n || 0) >= 5) return json({ error: t('Изпратихте няколко заявки за кратко време. Моля, обадете се на 088 507 0842.', 'You sent several requests in a short time. Please call +359 88 507 0842.') }, 429);

  const ins = await env.DB.prepare('INSERT INTO requests (name, phone, email, format, preferred, message, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(r.name, r.phone, r.email, r.format, r.preferred, r.message, ip).run();
  const id = ins.meta.last_row_id;
  const when = new Intl.DateTimeFormat('bg-BG', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Sofia' }).format(new Date());
  const text = [
    `Нова заявка за консултация от сайта (${when}).`, '',
    `Име: ${r.name}`, `Телефон: ${r.phone}`, `Имейл: ${r.email || '—'}`, `Вид среща: ${r.format || '—'}`,
    `Удобен ден и час: ${r.preferred || 'не е посочен'}`, ...(en ? ['Език: английски (заявката е от английската версия на сайта)'] : []), '', 'Съобщение:', r.message || '—', '',
    `Всички заявки: ${site(env, req)}${PANEL}/`,
  ].join('\n');
  const to = String(env.NOTIFY_EMAILS || '').split(',').map(x => x.trim()).filter(Boolean);
  ctx.waitUntil(sendMail(env, { to, subject: `Нова заявка${en ? ' (EN)' : ''}: ${r.name} (${r.format || 'консултация'})`, text, replyTo: r.email || undefined })
    .then(sent => sent && env.DB.prepare('UPDATE requests SET emailed = 1 WHERE id = ?').bind(id).run()));
  return json({ ok: true });
}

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
// Отзив от сайта: записва се като „чака одобрение“ и Аделина получава имейл
async function newReview(req, env, ctx) {
  const d = await body(req);
  if (clip(d.website, 100)) return json({ ok: true });            // honeypot – бот
  const en = d.lang === 'en';
  const t = (bg, e) => (en ? e : bg);
  const name = clip(d.name, 60), text = clip(d.text, 1500), rating = Math.round(Number(d.rating));
  if (name.length < 2) return json({ error: t('Моля, напишете име или инициали.', 'Please enter a name or initials.') }, 422);
  if (!(rating >= 1 && rating <= 5)) return json({ error: t('Моля, изберете оценка от 1 до 5.', 'Please choose a rating from 1 to 5.') }, 422);
  if (text.length < 10) return json({ error: t('Отзивът е твърде кратък.', 'The review is too short.') }, 422);
  if (d.consent !== true) return json({ error: t('Моля, отбележете съгласието за публикуване.', 'Please tick the consent box.') }, 422);
  const ip = await A.ipHash(req);
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM reviews WHERE ip_hash = ? AND created_at > datetime('now', '-1 day')").bind(ip).first();
  if ((recent?.n || 0) >= 3) return json({ error: t('Вече изпратихте отзив днес. Благодарим!', 'You have already sent a review today. Thank you!') }, 429);
  await env.DB.prepare('INSERT INTO reviews (name, rating, text, lang, ip_hash) VALUES (?, ?, ?, ?, ?)').bind(name, rating, text, en ? 'en' : 'bg', ip).run();
  const to = String(env.NOTIFY_EMAILS || '').split(',').map(x => x.trim()).filter(Boolean);
  ctx.waitUntil(sendMail(env, { to, subject: `Нов отзив (${rating}/5) от ${name}`,
    text: [`Нов отзив от сайта чака одобрение.`, '', `Име: ${name}`, `Оценка: ${rating}/5`, '', text, '', `Одобрете или скрийте го в панела: ${site(env, req)}${PANEL}/`].join('\n') }));
  return json({ ok: true });
}

async function publicRoute(req, env, url) {
  const p = url.pathname;
  if (req.method !== 'GET' && req.method !== 'HEAD') return null;

  if (p === '/' || p === '/statii/') {
    const [page, posts] = await Promise.all([asset(env, req, p), published(env)]);
    if (!page.ok) return page;
    const raw = await page.text();
    const copy = p === '/' ? await publishedCopy(env.DB,p,raw) : raw;
    return html(injectList(copy, p === '/' ? posts.slice(0, 3) : posts));
  }
  if (p === '/statii') return Response.redirect(url.origin + '/statii/', 301);

  const m = p.match(/^\/statii\/([a-z0-9-]+)(\/?)$/);
  if (m) {
    if (!m[2]) return Response.redirect(`${url.origin}/statii/${m[1]}/`, 301);
    const post = await env.DB.prepare('SELECT * FROM articles WHERE slug = ? AND draft = 0').bind(m[1]).first();
    if (!post) return notFound(env, req);
    const all = await published(env);
    const pos = all.findIndex(o => o.slug === post.slug);
    const others = all.filter(o => o.slug !== post.slug);
    if (pos >= 0) post.neighbors = [all[pos+1],all[pos-1]];
    return html(articlePage(post, others, site(env, req)));
  }
  if (p === '/api/otzivi') {
    const { results } = await env.DB.prepare("SELECT id, name, rating, text, created_at FROM reviews WHERE status = 'approved' ORDER BY id DESC LIMIT 50").all();
    return json(results, 200, { 'cache-control': 'public, max-age=300' });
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
  if (p === '/login' && req.method === 'POST') {
    const d = await body(req);
    const user = A.normUser(d.username);
    const ip = await A.ipHash(req);
    if (await A.tooManyFails(env, user, ip)) return json({ error: 'Твърде много опити. Опитайте след 15 минути.' }, 429);
    const u = user ? await env.DB.prepare('SELECT username, password_hash FROM users WHERE username = ?').bind(user).first() : null;
    const ok = await A.verifyPassword(d.password, u?.password_hash);
    await A.logAttempt(env, user, ip, ok);
    if (!ok) return json({ error: 'Грешно потребителско име или парола.' }, 401);
    return json({ ok: true }, 200, { 'set-cookie': await A.startSession(env, u.username) });
  }

  // --- всичко нататък иска вход ---
  const me = await A.currentUser(req, env);
  if (!me) return json({ error: 'unauthorized' }, 401);

  if (p === '/logout' && req.method === 'POST') return json({ ok: true }, 200, { 'set-cookie': await A.endSession(req, env) });
  if (p === '/me') return json({ username: me.username, mustChange: !!me.must_change });
  if (p === '/password' && req.method === 'POST') {
    const d = await body(req);
    const pw = String(d.password || '');
    if (!me.must_change && !(await A.verifyPassword(d.current, me.password_hash))) return json({ error: 'Текущата парола е грешна.' }, 403);
    if (pw.length < 10) return json({ error: 'Новата парола трябва да е поне 10 знака.' }, 422);
    if (await A.verifyPassword(pw, me.password_hash)) return json({ error: 'Новата парола трябва да е различна от старата.' }, 422);
    await env.DB.prepare('UPDATE users SET password_hash = ?, must_change = 0 WHERE username = ?').bind(await A.hashPassword(pw), me.username).run();
    await A.endOtherSessions(req, env, me.username);
    return json({ ok: true });
  }
  // Докато не смени първоначалната парола, нищо друго не е позволено
  if (me.must_change) return json({ error: 'Първо сменете паролата си.' }, 403);

  if (p === '/pages' && ['GET','POST'].includes(req.method)) {
    const path = url.searchParams.get('path') || '';
    if (!editable.test(path)) return json({error:'Неподдържана страница.'},400);
    const page = await env.ASSETS.fetch(new URL(path,req.url).href);
    if (!page.ok || !page.headers.get('content-type')?.includes('text/html')) return json({error:'Липсва страница.'},404);
    const {fields} = renderCopy(await page.text());
    const {results} = await env.DB.prepare('SELECT id,created,editor,published FROM page_revisions WHERE path=? ORDER BY id DESC LIMIT 25').bind(path).all();
    const latest = results[0]?.id || 0;
    if(req.method==='GET'){
      const id=Number(url.searchParams.get('id') || latest);
      const row = id ? await env.DB.prepare('SELECT edits FROM page_revisions WHERE id=? AND path=?').bind(id,path).first() : null;
      return json({fields,latest,history:results,edits:row ? JSON.parse(row.edits) : {}});
    }
    const data=await body(req);
    if (!data?.edits || typeof data.edits!=='object' || Object.keys(data.edits).length>300) return json({error:'Невалидни данни.'},422);
    const edits={};
    for(const [key,value] of Object.entries(data.edits)){
      if(!Object.hasOwn(fields,key) || typeof value!=='string' || !value.trim() || value.length>5000) return json({error:'Невалидно поле или променена версия.'},422);
      if(value.trim()!==fields[key]) edits[key]=value.trim();
    }
    const payload=JSON.stringify(edits);
    if(payload.length>100000) return json({error:'Твърде много текст.'},413);
    const result=await env.DB.prepare('INSERT INTO page_revisions(path,edits,published,editor) SELECT ?,?,?,? WHERE COALESCE((SELECT MAX(id) FROM page_revisions WHERE path=?),0)=?')
      .bind(path,payload,data.publish===true?1:0,me.username,path,Number(data.latest)).run();
    if(!result.meta.changes) return json({error:'Има по-нова версия. Презаредете страницата.'},409);
    return json({ok:true});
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

  // --- заявки ---
  if (p === '/requests' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, name, phone, email, format, preferred, message, status, emailed, created_at FROM requests ORDER BY id DESC LIMIT 500').all();
    return json(results);
  }
  const rm = p.match(/^\/requests\/(\d+)$/);
  if (rm && req.method === 'PUT') {
    const st = (await body(req)).status === 'done' ? 'done' : 'new';
    await env.DB.prepare('UPDATE requests SET status = ? WHERE id = ?').bind(st, Number(rm[1])).run();
    return json({ ok: true });
  }
  if (rm && req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM requests WHERE id = ?').bind(Number(rm[1])).run();
    return json({ ok: true });
  }

  // --- отзиви ---
  if (p === '/reviews' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, name, rating, text, lang, status, created_at FROM reviews ORDER BY id DESC LIMIT 500').all();
    return json(results);
  }
  const vm = p.match(/^\/reviews\/(\d+)$/);
  if (vm && req.method === 'PUT') {
    const st = (await body(req)).status;
    if (!['pending', 'approved', 'hidden'].includes(st)) return json({ error: 'bad_status' }, 422);
    await env.DB.prepare('UPDATE reviews SET status = ? WHERE id = ?').bind(st, Number(vm[1])).run();
    return json({ ok: true });
  }
  if (vm && req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(Number(vm[1])).run();
    return json({ ok: true });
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
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname === '/api/zayavka') {
        if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
        if (!sameOrigin(req, url)) return json({ error: 'bad_origin' }, 403);
        return await newRequest(req, env, ctx);
      }
      if (url.pathname === '/api/otziv') {
        if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
        if (!sameOrigin(req, url)) return json({ error: 'bad_origin' }, 403);
        return await newReview(req, env, ctx);
      }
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
      if (editable.test(url.pathname) && ['GET','HEAD'].includes(req.method)) {
        const original=await env.ASSETS.fetch(new URL(url.pathname,req.url).href);
        if (!original.ok || !original.headers.get('content-type')?.includes('text/html')) return original;
        const output=html(await publishedCopy(env.DB,url.pathname,await original.text()));
        return req.method==='HEAD' ? new Response(null,{headers:output.headers}) : output;
      }
      const res = await env.ASSETS.fetch(req);
      // Английска 404 страница за адреси под /en/
      if (res.status === 404 && url.pathname.startsWith('/en/')) {
        const nf = await asset(env, req, '/en/404.html');
        return html(await nf.text(), 404);
      }
      return res;
    } catch (e) {
      console.error(e?.stack || e);
      return (url.pathname.startsWith(API) || url.pathname.startsWith('/api/')) ? json({ error: 'Грешка в сървъра.' }, 500) : html('Временна грешка. Опитайте отново след малко.', 500);
    }
  },
  async scheduled(_ev, env) {
    await A.cleanup(env);
    // Заявките се пазят 12 месеца (както е написано в Политиката за поверителност)
    await env.DB.prepare("DELETE FROM requests WHERE created_at < datetime('now', '-12 months')").run();
  },
};
