// Смяна на паролата (задължителна след първия вход)
import { PANEL, checkPassword, setPassword, makeSessionCookie, sameOrigin, passwordPage, redirect } from '../../lib/admin-auth.js';

export const onRequestGet = ({ request, data }) =>
  passwordPage({ forced: data.session.mustChange, done: new URL(request.url).searchParams.has('ok') });

export async function onRequestPost({ request, env, data }) {
  if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 });
  const { uid, auth, mustChange } = data.session;
  const form = await request.formData();
  const current = String(form.get('current') || '');
  const password = String(form.get('password') || '');
  const repeat = String(form.get('repeat') || '');

  if (!(await checkPassword(auth, current))) return passwordPage({ forced: mustChange, error: 'Сегашната парола не е вярна.' });
  if (password.length < 10) return passwordPage({ forced: mustChange, error: 'Новата парола трябва да е поне 10 знака.' });
  if (password !== repeat) return passwordPage({ forced: mustChange, error: 'Двете нови пароли не съвпадат.' });
  if (password === current) return passwordPage({ forced: mustChange, error: 'Новата парола трябва да е различна от сегашната.' });

  const rec = await setPassword(env, uid, password, auth.v);
  // Новата сесия е с новата версия на паролата; всички други сесии отпадат
  return redirect(mustChange ? `${PANEL}/` : `${PANEL}/parola?ok`, { 'Set-Cookie': await makeSessionCookie(env, uid, rec.v) });
}
