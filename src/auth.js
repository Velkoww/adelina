// Вход в панела: парола или еднократен код по имейл (като в Гаражът). Сесията е в D1, бисквитката е HttpOnly.
const enc = new TextEncoder();
const ITER = 100000;               // максимумът, който Workers позволява за PBKDF2
const COOKIE = 'adm_s';
const SESSION_DAYS = 30;
const CODE_MINUTES = 10;
const MAX_FAILS = 8;               // грешни опита за 15 минути (имейл или IP)

const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const now = () => Math.floor(Date.now() / 1000);

export async function sha256(s) {
  return b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a[i] ^ b[i];
  return r === 0;
}
async function pbkdf2(pw, salt, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}
export async function hashPassword(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2-sha256$${ITER}$${b64u(salt)}$${b64u(await pbkdf2(pw, salt, ITER))}`;
}
export async function verifyPassword(pw, stored) {
  if (!stored) { await pbkdf2(String(pw || ''), new Uint8Array(16), ITER); return false; }
  const [alg, iter, salt, hash] = stored.split('$');
  if (alg !== 'pbkdf2-sha256') return false;
  return same(await pbkdf2(String(pw || ''), unb64u(salt), Number(iter)), unb64u(hash));
}

export const allowedEmails = env => String(env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
export const normEmail = e => String(e || '').trim().toLowerCase();

export async function ipHash(req) {
  return sha256('ip:' + (req.headers.get('cf-connecting-ip') || ''));
}
export async function tooManyFails(env, email, ip) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ok = 0 AND at > ? AND (email = ? OR ip_hash = ?)')
    .bind(now() - 15 * 60, email, ip).first();
  return (r?.n || 0) >= MAX_FAILS;
}
export async function logAttempt(env, email, ip, ok) {
  await env.DB.prepare('INSERT INTO login_attempts (email, ip_hash, ok, at) VALUES (?, ?, ?, ?)').bind(email, ip, ok ? 1 : 0, now()).run();
}

export async function createCode(env, email) {
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  await env.DB.prepare('DELETE FROM login_codes WHERE email = ?').bind(email).run();
  await env.DB.prepare('INSERT INTO login_codes (email, code_hash, expires) VALUES (?, ?, ?)')
    .bind(email, await sha256(email + ':' + code), now() + CODE_MINUTES * 60).run();
  return code;
}
export async function checkCode(env, email, code) {
  const row = await env.DB.prepare('SELECT code_hash, expires FROM login_codes WHERE email = ?').bind(email).first();
  if (!row || row.expires < now()) return false;
  const ok = same(enc.encode(row.code_hash), enc.encode(await sha256(email + ':' + String(code || '').trim())));
  if (ok) await env.DB.prepare('DELETE FROM login_codes WHERE email = ?').bind(email).run();
  return ok;
}

export async function startSession(env, email) {
  const token = b64u(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare('INSERT INTO sessions (token_hash, email, expires) VALUES (?, ?, ?)')
    .bind(await sha256(token), email, now() + SESSION_DAYS * 86400).run();
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`;
}
function cookieToken(req) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return m ? m[1] : null;
}
export async function currentUser(req, env) {
  const t = cookieToken(req);
  if (!t) return null;
  const row = await env.DB.prepare('SELECT email, expires FROM sessions WHERE token_hash = ?').bind(await sha256(t)).first();
  if (!row || row.expires < now() || !allowedEmails(env).includes(row.email)) return null;
  return row.email;
}
export async function endSession(req, env) {
  const t = cookieToken(req);
  if (t) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(t)).run();
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}
export async function endOtherSessions(req, env, email) {
  const t = cookieToken(req);
  await env.DB.prepare('DELETE FROM sessions WHERE email = ? AND token_hash != ?').bind(email, t ? await sha256(t) : '').run();
}
export async function cleanup(env) {
  const n = now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(n),
    env.DB.prepare('DELETE FROM login_codes WHERE expires < ?').bind(n),
    env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(n - 86400),
  ]);
}

export async function sendEmail(env, { to, subject, text }) {
  if (!env.EMAIL || !env.MAIL_FROM) { console.warn('email not configured'); return false; }
  try {
    await env.EMAIL.send({ to, from: { email: env.MAIL_FROM, name: env.MAIL_FROM_NAME || 'Сайт' }, subject, text });
    return true;
  } catch (e) {
    console.error('email send failed', e?.message);
    return false;
  }
}
