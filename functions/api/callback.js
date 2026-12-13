// Връщане от GitHub: разменя кода за ключ и го предава на панела /admin/ (протокол на Decap CMS).
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookie = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)cms_oauth_state=([^;]+)/);

  let status = 'error';
  let payload = { message: 'Входът не беше успешен. Опитайте отново.' };

  if (!code || !state || !cookie || cookie[1] !== state) {
    payload = { message: 'Невалидна или изтекла заявка за вход. Опитайте отново.' };
  } else {
    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'site-cms-auth' },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/callback`,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.access_token) {
      status = 'success';
      payload = { token: data.access_token, provider: 'github' };
    } else {
      payload = { message: data.error_description || payload.message };
    }
  }

  const msg = `authorization:github:${status}:${JSON.stringify(payload)}`;
  const origin = url.origin;
  const html = `<!DOCTYPE html><html lang="bg"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Вход…</title></head>
<body><p>${status === 'success' ? 'Влизане…' : 'Грешка при вход. Можете да затворите този прозорец.'}</p>
<script>
(function () {
  var msg = ${JSON.stringify(msg).replace(/</g, '\\u003c')};
  var origin = ${JSON.stringify(origin)};
  if (!window.opener) return;
  window.addEventListener('message', function (e) {
    if (e.origin !== origin) return;
    window.opener.postMessage(msg, origin);
    setTimeout(function () { window.close(); }, 300);
  }, false);
  window.opener.postMessage('authorizing:github', origin);
})();
</script></body></html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Set-Cookie': 'cms_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
    },
  });
}
