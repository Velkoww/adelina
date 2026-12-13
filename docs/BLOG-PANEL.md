# Панел за статии

**Адрес (скрит – няма връзка към него никъде в сайта, не е в sitemap, страниците са noindex; отваря се само с ръчно въвеждане):** `https://adelina-demo.pages.dev/admin1311/`
(адресът се сменя в `lib/admin-auth.js` → `PANEL` и в името на папката `functions/admin1311`.)

Потребители (списъкът е в `lib/admin-auth.js` → `USERS`):
- **Аделина** – влиза с имейла от `ADMIN_EMAIL`. След първия вход системата задължително иска нова парола (поне 10 знака).
- **admin** – служебен вход за тестване и поддръжка (потребителско име `admin`). Не се иска смяна на паролата,
  но може да се смени от същия бутон. Махнете го от `USERS`, когато вече не е нужен.

Всеки потребител има своя парола; смяната на едната не засяга другата. После паролата се сменя от бутона
„Смяна на парола“ долу вляво в панела. При смяна всички други отворени сесии отпадат.
След 8 грешни опита входът от същия IP се блокира за 15 минути.

Статиите се пазят като файлове в `content/statii/*.md`. При „Публикувай“ панелът прави commit в GitHub
(през сървърен посредник – истинският GitHub ключ никога не стига до браузъра), Cloudflare Pages пуска
`npm run build` и сайтът се обновява сам: страница на статията, списък /statii/, трите най-нови на
началната страница и sitemap.xml.

## Публикуване като Cloudflare Worker (препоръчително)

Конфигурацията е в `wrangler.jsonc`, а кодът на Worker-а е в `worker/index.js`. Той използва същите
обработчици като Pages Functions. Само адресите `/admin1311…` минават през Worker-а, всичко друго
е статичен файл от `dist/`.

1. **Cloudflare → Workers & Pages → Create → Import a repository** → изберете `Velkoww/adelina-demo`.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy` (по подразбиране)
   - Production branch: `main`
   KV хранилището `ADMIN_KV` се създава **автоматично** при първото публикуване.
2. **GitHub ключ за записване:** GitHub → Settings → Developer settings → Personal access tokens →
   **Fine-grained tokens** → Generate new token
   - Repository access: *Only select repositories* → `Velkoww/adelina-demo`
   - Permissions → Repository → **Contents: Read and write**
   - Изберете срок на валидност (при изтичане панелът спира да записва – тогава се прави нов ключ).
3. **Worker-ът → Settings → Variables and Secrets**:
   - `ADMIN_EMAIL` – имейлът на Аделина (Text)
   - `GITHUB_TOKEN` – ключът от стъпка 2 (**Secret**)
   (`keep_vars: true` в `wrangler.jsonc` пази тези настройки при всяко публикуване.)
4. **Build variable** (Settings → Build → Variables): `SITE_URL` = адресът на сайта, например
   `https://adelina-demo.<вашият-поддомейн>.workers.dev` или истинският домейн. Адресът `adelina-demo.pages.dev`
   **не се пренася** към Worker. Канoничните адреси в статичните страници (`index.html`, `za-men/` …)
   също трябва да се сменят при пускане на истинския домейн.
5. Свържете истинския домейн към Worker-а (Settings → Domains & Routes). Едва след като всичко работи,
   изключете стария Pages проект.

### (Алтернатива) Cloudflare Pages
Build command `npm run build`, output `dist`, KV binding `ADMIN_KV` (създава се ръчно), променливи
`ADMIN_EMAIL` и `GITHUB_TOKEN`. Pages използва `functions/`; `functions/_middleware.js` + `_routes.json`
пазят служебните папки от публичен достъп дори без сборка.

Ако парола бъде забравена: изтрийте ключа `auth:adelina` (или `auth:admin`) в KV хранилището `ADMIN_KV` (Storage & Databases → KV). Тогава отново важи
първоначалната парола и след вход системата ще поиска нова.

## Локално

```
npm install
npm run build      # резултатът е в dist/
# пробен сървър с функциите (по желание):
npm run dev        # Worker локално на http://localhost:8787 (с .dev.vars: ADMIN_EMAIL=..., GITHUB_TOKEN=...)
```

## Бележки
- Worker-ът сервира само `dist/`, затова служебните папки (`lib/`, `content/`, `docs/` …) не са публични.
- `statii/<адрес>/index.html` в хранилището са резервни копия на първите статии (за случай без сборка).
  При сборка те се генерират наново от `content/statii/*.md` – редактират се само през панела.
