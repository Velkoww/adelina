# Панел за статии (/admin/)

Статиите се пазят като файлове в `content/statii/*.md`. При всяка промяна от панела се прави commit в GitHub,
Cloudflare Pages пуска `npm run build` и сайтът се обновява сам: страницата на статията, списъкът в /statii/,
трите най-нови статии на началната страница и sitemap.xml.

## Еднократна настройка

1. **Cloudflare Pages → проектът → Settings → Build**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Production branch: `main`
   - Проектът трябва да е свързан с GitHub хранилището (Git integration), за да се обновява сам след всеки commit.
2. **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**
   - Homepage URL: `https://adelina-demo.pages.dev`
   - Authorization callback URL: `https://adelina-demo.pages.dev/api/callback`
   - Генерирайте Client secret.
3. **Cloudflare Pages → Settings → Variables and Secrets** (Production):
   - `GITHUB_CLIENT_ID` – от OAuth приложението
   - `GITHUB_CLIENT_SECRET` – като **Secret**
   - (по желание) `SITE_URL` – истинският домейн при пускане, напр. `https://example.bg`
   След това пуснете нов deploy.
4. **Достъп за Аделина**: тя си прави безплатен GitHub акаунт и се добавя като collaborator
   (с права за писане) в хранилището. Влиза на `/admin/` с бутона „Вход с GitHub“.

При смяна на домейна: сменете адреса в OAuth приложението (callback URL), `site_url`/`display_url`
в `admin/config.yml` и задайте `SITE_URL`.

## Локално

```
npm install
npm run build      # резултатът е в dist/
```
