// Задава парола на потребител на панела. Отпечатва SQL, който се пуска в базата:
//   node scripts/set-password.mjs Adelina 'НоваПарола' --must-change > /tmp/p.sql
//   npx wrangler d1 execute adelina --remote --file /tmp/p.sql
import { webcrypto as crypto } from 'node:crypto';
const [user, pw] = process.argv.slice(2);
const must = process.argv.includes('--must-change') ? 1 : 0;
if (!user || !pw) { console.error('Употреба: node scripts/set-password.mjs <потребител> <парола> [--must-change]'); process.exit(1); }
const ITER = 100000;
const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
const hash = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256));
const h = `pbkdf2-sha256$${ITER}$${b64u(salt)}$${b64u(hash)}`;
const q = s => `'${s.replace(/'/g, "''")}'`;
console.log(`INSERT INTO users (username, password_hash, must_change) VALUES (${q(user)}, ${q(h)}, ${must}) ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, must_change = excluded.must_change;\nDELETE FROM sessions WHERE username = ${q(user)};`);
