// Вход в панела: потребителско име + парола. Сесията е в D1, бисквитката е HttpOnly.
const enc = new TextEncoder();
const ITER = 100000;               // максимумът, който Workers позволява за PBKDF2
const COOKIE = 'adm_s';
const SESSION_DAYS = 30;
const MAX_FAILS = 8;               // грешни опита за 15 минути (за потребител или IP)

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

export const normUser = u => String(u || '').trim().slice(0, 64);

export async function ipHash(req) {
  return sha256('ip:' + (req.headers.get('cf-connecting-ip') || ''));
}
export async function tooManyFails(env, user, ip) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ok = 0 AND at > ? AND (username = ? OR ip_hash = ?)')
    .bind(now() - 15 * 60, user, ip).first();
  return (r?.n || 0) >= MAX_FAILS;
}
export async function logAttempt(env, user, ip, ok) {
  await env.DB.prepare('INSERT INTO login_attempts (username, ip_hash, ok, at) VALUES (?, ?, ?, ?)').bind(user, ip, ok ? 1 : 0, now()).run();
}

export async function startSession(env, username) {
  const token = b64u(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare('INSERT INTO sessions (token_hash, username, expires) VALUES (?, ?, ?)')
    .bind(await sha256(token), username, now() + SESSION_DAYS * 86400).run();
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`;
}
function cookieToken(req) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return m ? m[1] : null;
}
// Връща { username, password_hash, must_change } или null
export async function currentUser(req, env) {
  const t = cookieToken(req);
  if (!t) return null;
  return env.DB.prepare(
    'SELECT u.username, u.password_hash, u.must_change FROM sessions s JOIN users u ON u.username = s.username WHERE s.token_hash = ? AND s.expires > ?'
  ).bind(await sha256(t), now()).first();
}
export async function endSession(req, env) {
  const t = cookieToken(req);
  if (t) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(t)).run();
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}
export async function endOtherSessions(req, env, username) {
  const t = cookieToken(req);
  await env.DB.prepare('DELETE FROM sessions WHERE username = ? AND token_hash != ?').bind(username, t ? await sha256(t) : '').run();
}
export async function cleanup(env) {
  const n = now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(n),
    env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(n - 86400),
  ]);
}
