// Shared consultation terms for the static pages. Run with node scripts/consultations.mjs
// after changing terms, then commit the updated HTML alongside this file.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const terms = [
  {
    paths: ['uslugi', 'tseni', 'kontakt'],
    title: 'Индивидуални консултации за възрастни над 18 години',
    session: '40 € за 60 минути · В кабинет в София, ул. „Гургулят“ № 2 (до НДК), или онлайн. С предварително уговорен ден и час.',
    payment: 'Плащане в брой при присъствена среща, чрез банков превод или Revolut. За отмяна или пренасрочване се свържете с мен най-малко 12 часа предварително.'
  },
  {
    paths: ['en/services', 'en/prices', 'en/contact'],
    title: 'Individual sessions for adults over 18',
    session: '€40 for 60 minutes · In Sofia at 2 Gurgulyat St (near NDK) or online. By appointment only.',
    payment: 'Pay in cash at the office, by bank transfer or via Revolut. Please give at least 12 hours’ notice to cancel or reschedule.'
  }
];

for (const { paths, title, session, payment } of terms) {
  const block = `<div class="terms"><strong>${title}</strong><p>${session}</p><p>${payment}</p></div>`;
  for (const dir of paths) {
    const file = path.join(root, dir, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    const pattern = /<div class="terms">[\s\S]*?<\/div>/g;
    if (html.match(pattern)?.length !== 1) throw new Error('Expected one terms block in ' + dir);
    const updated = html.replace(pattern, () => block);
    if (html !== updated) fs.writeFileSync(file, updated);
  }
}
