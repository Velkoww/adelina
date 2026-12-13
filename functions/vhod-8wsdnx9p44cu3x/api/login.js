import { PANEL, getAuth, checkPassword, makeSessionCookie, tooManyFails, noteFail, clearFails, sameOrigin, loginPage, redirect } from '../../../lib/admin-auth.js';

export const onRequestGet = () => redirect(PANEL + '/');

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 });
  const form = await request.formData();
  const email = String(form.get('email') || '').trim();
  const password = String(form.get('password') || '');

  if (await tooManyFails(request, env)) return loginPage('Твърде много неуспешни опити. Опитайте отново след 15 минути.', email);

  const auth = await getAuth(env);
  const emailOk = email.toLowerCase() === String(env.ADMIN_EMAIL).trim().toLowerCase();
  const passOk = await checkPassword(auth, password);   // проверява се винаги, за да не се издава кой от двата е грешен
  if (!emailOk || !passOk) {
    await noteFail(request, env);
    return loginPage('Грешен имейл или парола.', email);
  }
  await clearFails(request, env);
  return redirect(auth.initial ? `${PANEL}/parola` : `${PANEL}/`, { 'Set-Cookie': await makeSessionCookie(env, auth.v) });
}
