// Вход в панела за статии: имейл + парола, сесия в подписана бисквитка.
// Нужни настройки в Cloudflare Pages (Settings → Variables and Secrets / Bindings):
//   ADMIN_EMAIL   – имейлът за вход (текстова променлива)
//   GITHUB_TOKEN  – fine-grained GitHub token с права Contents: Read and write само за това хранилище (Secret)
//   ADMIN_KV      – KV namespace binding (пази паролата и броя неуспешни опити)

export const PANEL = '/vhod-8wsdnx9p44cu3x';
export const REPO = 'Velkoww/adelina-demo';

// Потребители. Първоначалните пароли са само PBKDF2 хешове и важат, докато паролата не бъде сменена.
//   adelina – влиза с имейла от ADMIN_EMAIL; след първия вход смяната на паролата е задължителна.
//   admin   – служебен вход за тестване/поддръжка (потребителско име „admin“). Махнете го от списъка, когато не е нужен.
const USERS = {
  adelina: { login: env => String(env.ADMIN_EMAIL || '').trim().toLowerCase(), forceChange: true,
    initial: { salt: 'q6NrCCgW7ib8LnY0aORIdg==', hash: 'cBaa6+UFoZj3h1GjmgluR42ZLmHNX9JqqzLB/aBM9I8=' } },
  admin: { login: () => 'admin', forceChange: false,
    initial: { salt: 'xzsIFZ33Q1ArVJgwqz/zIQ==', hash: 'fJkRiAwvzZFqvhKKWB07eFy2+vnqpDiFW95gFD6AtuM=' } },
};

// Кой потребител отговаря на въведения имейл/потребителско име
export function findUser(env, login) {
  const l = String(login || '').trim().toLowerCase();
  if (!l) return null;
  return Object.keys(USERS).find(id => USERS[id].login(env) === l) || null;
}
// Фиктивен запис, за да отнема проверката еднакво време и при несъществуващ потребител
export const DUMMY_AUTH = { salt: 'AAAAAAAAAAAAAAAAAAAAAA==', hash: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', iter: 100000, v: 0 };

const COOKIE = 'adm_s';
const SESSION_SECONDS = 7 * 24 * 3600;
const MAX_FAILS = 8;
const FAIL_WINDOW = 15 * 60;

const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64url = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = s => atob(s.replace(/-/g, '+').replace(/_/g, '/'));

function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a[i] ^ b[i];
  return r === 0;
}

async function pbkdf2(password, saltBytes, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: iter }, key, 256));
}

export function configError(env) {
  const miss = [];
  if (!env.ADMIN_EMAIL) miss.push('ADMIN_EMAIL');
  if (!env.GITHUB_TOKEN) miss.push('GITHUB_TOKEN');
  if (!env.ADMIN_KV) miss.push('ADMIN_KV (KV binding)');
  return miss.length ? `Панелът още не е настроен. Липсва в Cloudflare: ${miss.join(', ')}.` : null;
}

export const mustChangeFor = (uid, auth) => !!auth.initial && USERS[uid].forceChange;

export async function getAuth(env, uid) {
  const saved = await env.ADMIN_KV.get('auth:' + uid, 'json');
  return saved || { ...USERS[uid].initial, iter: 100000, v: 0, initial: true };
}

export async function checkPassword(auth, password) {
  const got = await pbkdf2(password, unb64(auth.salt), auth.iter);
  return sameBytes(got, unb64(auth.hash));
}

export async function setPassword(env, uid, password, prevV) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, 100000);
  const rec = { salt: b64(salt), hash: b64(hash), iter: 100000, v: (prevV || 0) + 1 };
  await env.ADMIN_KV.put('auth:' + uid, JSON.stringify(rec));
  return rec;
}

async function hmacKey(env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode('admin-session:' + env.GITHUB_TOKEN));
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function makeSessionCookie(env, uid, v) {
  const body = b64url(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS, u: uid, v }));
  const sig = b64(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body)));
  return `${COOKIE}=${body}.${encodeURIComponent(sig)}; Path=${PANEL}; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`;
}

export const clearSessionCookie = () => `${COOKIE}=; Path=${PANEL}; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

// Връща { ok, mustChange } или null
export async function readSession(request, env) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const [body, sigEnc] = m[1].split('.');
  if (!body || !sigEnc) return null;
  let data;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(env), unb64(decodeURIComponent(sigEnc)), enc.encode(body));
    if (!ok) return null;
    data = JSON.parse(unb64url(body));
  } catch { return null; }
  if (!data || data.exp < Date.now() / 1000) return null;
  if (!USERS[data.u]) return null;
  const auth = await getAuth(env, data.u);
  if (data.v !== auth.v) return null;            // паролата е сменена → старите сесии отпадат
  return { ok: true, uid: data.u, mustChange: mustChangeFor(data.u, auth), auth };
}

// Ограничение на опитите за вход (по IP)
const ipKey = request => 'fail:' + (request.headers.get('CF-Connecting-IP') || 'unknown');
export async function tooManyFails(request, env) {
  return Number((await env.ADMIN_KV.get(ipKey(request))) || 0) >= MAX_FAILS;
}
export async function noteFail(request, env) {
  const k = ipKey(request);
  const n = Number((await env.ADMIN_KV.get(k)) || 0) + 1;
  await env.ADMIN_KV.put(k, String(n), { expirationTtl: FAIL_WINDOW });
}
export async function clearFails(request, env) {
  await env.ADMIN_KV.delete(ipKey(request));
}

export function sameOrigin(request) {
  const o = request.headers.get('Origin');
  return !o || o === new URL(request.url).origin;
}

/* ---------- Страници ---------- */
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function page(title, inner, status = 200, extraHeaders = {}) {
  const html = `<!DOCTYPE html>
<html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${esc(title)} | Аделина Станева</title>
<link rel="stylesheet" href="/assets/fonts.css">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f6f1ea;color:#2a1c2d;font:16px/1.5 Manrope,system-ui,sans-serif}
.box{width:100%;max-width:400px;background:#fffdf9;border:1px solid #e6dccf;border-radius:24px;padding:34px 30px;box-shadow:0 30px 60px -30px rgba(61,39,64,.35)}
.logo{display:flex;align-items:center;gap:10px;font:600 18px Literata,Georgia,serif;margin-bottom:22px}
.logo i{display:grid;place-items:center;width:38px;height:38px;border-radius:10px;background:#c99a4a;font-style:normal;font-family:Georgia,serif}
h1{font:600 26px/1.2 Literata,Georgia,serif;margin:0 0 8px}p{margin:0 0 18px;color:#6b5a6e}
label{display:block;font-weight:700;font-size:14px;margin:14px 0 6px}
input{width:100%;padding:12px 14px;border:1px solid #d9ccbd;border-radius:12px;font:inherit;background:#fff;color:inherit}
input:focus{outline:2px solid #c99a4a;outline-offset:1px;border-color:#c99a4a}
button{margin-top:22px;width:100%;padding:13px;border:0;border-radius:999px;background:#3d2740;color:#fff;font:700 16px Manrope,sans-serif;cursor:pointer}
button:hover{background:#563a59}
.err{background:#fbe9e7;color:#8a2c1f;border-radius:12px;padding:10px 14px;margin-bottom:6px;font-size:15px}
.ok{background:#e8f3ea;color:#24542d;border-radius:12px;padding:10px 14px;margin-bottom:6px;font-size:15px}
.links{margin-top:18px;font-size:14px;text-align:center}.links a{color:#6b5a6e}
</style></head><body><main class="box"><div class="logo"><i>Ψ</i>Аделина Станева</div>${inner}</main></body></html>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY', ...extraHeaders } });
}

export function loginPage(error, email = '') {
  return page('Вход', `<h1>Вход в панела</h1><p>Влезте, за да пишете и редактирате статиите.</p>
${error ? `<div class="err" role="alert">${esc(error)}</div>` : ''}
<form method="post" action="${PANEL}/api/login">
<label for="e">Имейл или потребителско име</label><input id="e" name="email" type="text" autocapitalize="none" spellcheck="false" autocomplete="username" required value="${esc(email)}">
<label for="p">Парола</label><input id="p" name="password" type="password" autocomplete="current-password" required>
<button type="submit">Вход</button></form>`, error ? 401 : 200);
}

export function passwordPage({ error, forced, done } = {}) {
  return page('Смяна на парола', `<h1>Смяна на парола</h1>
<p>${forced ? 'Това е първото ви влизане – моля, изберете своя парола.' : 'Изберете нова парола за вход в панела.'}</p>
${error ? `<div class="err" role="alert">${esc(error)}</div>` : ''}${done ? '<div class="ok" role="status">Паролата е сменена.</div>' : ''}
<form method="post" action="${PANEL}/parola">
<label for="c">Сегашна парола</label><input id="c" name="current" type="password" autocomplete="current-password" required>
<label for="n">Нова парола (поне 10 знака)</label><input id="n" name="password" type="password" autocomplete="new-password" minlength="10" required>
<label for="r">Повторете новата парола</label><input id="r" name="repeat" type="password" autocomplete="new-password" minlength="10" required>
<button type="submit">Запази паролата</button></form>
<div class="links">${forced ? '' : `<a href="${PANEL}/">← Към статиите</a> · `}<a href="${PANEL}/api/logout">Изход</a></div>`, error ? 400 : 200);
}

export const redirect = (to, headers = {}) => new Response(null, { status: 303, headers: { Location: to, 'Cache-Control': 'no-store', ...headers } });
