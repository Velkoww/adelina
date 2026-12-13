# Панел за статии

**Адрес (скрит, не се споделя публично):** `https://adelina-demo.pages.dev/vhod-8wsdnx9p44cu3x/`
(адресът се сменя в `lib/admin-auth.js` → `PANEL` и в името на папката `functions/vhod-…`.)

Вход с имейл и парола. Първоначалната парола е зададена от разработчика. След първия вход
системата задължително иска нова парола (поне 10 знака). После паролата се сменя от бутона
„Смяна на парола“ долу вляво в панела. При смяна всички други отворени сесии отпадат.
След 8 грешни опита входът от същия IP се блокира за 15 минути.

Статиите се пазят като файлове в `content/statii/*.md`. При „Публикувай“ панелът прави commit в GitHub
(през сървърен посредник – истинският GitHub ключ никога не стига до браузъра), Cloudflare Pages пуска
`npm run build` и сайтът се обновява сам: страница на статията, списък /statii/, трите най-нови на
началната страница и sitemap.xml.

## Еднократна настройка в Cloudflare и GitHub

1. **Cloudflare Pages → проектът → Settings → Build**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Проектът трябва да е свързан с GitHub хранилището (Git integration), production branch `main`.
2. **GitHub ключ за записване:** GitHub → Settings → Developer settings → Personal access tokens →
   **Fine-grained tokens** → Generate new token
   - Repository access: *Only select repositories* → `Velkoww/adelina-demo`
   - Permissions → Repository → **Contents: Read and write** (Metadata: Read се добавя сам)
   - Изберете срок на валидност (при изтичане панелът спира да записва – тогава се прави нов ключ).
3. **Cloudflare → Storage & Databases → KV → Create namespace** (напр. `adelina-admin`).
   После Pages проектът → Settings → **Bindings** → Add → KV namespace, име на променливата: `ADMIN_KV`.
4. **Pages проектът → Settings → Variables and Secrets** (Production):
   - `ADMIN_EMAIL` – имейлът на Аделина (Text)
   - `GITHUB_TOKEN` – ключът от стъпка 2 (**Secret**)
   - (по желание) `SITE_URL` – истинският домейн при пускане, напр. `https://example.bg`
5. Пуснете нов deploy (Deployments → Retry deployment) или слейте промените в `main`.

Ако паролата бъде забравена: изтрийте ключа `auth` в KV namespace-а. Тогава отново важи
първоначалната парола и след вход системата ще поиска нова.

## Локално

```
npm install
npm run build      # резултатът е в dist/
# пробен сървър с функциите (по желание):
npx wrangler pages dev dist --kv ADMIN_KV   # с .dev.vars: ADMIN_EMAIL=..., GITHUB_TOKEN=...
```
