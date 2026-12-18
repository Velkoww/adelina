// Run from the repository root before deployment: node scripts/check-seo.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
const site = 'https://adelinastaneva.com';
const urls = [...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const pages = new Map(), titles = new Set(), descriptions = new Set();
for (const url of urls) {
  const {pathname,origin} = new URL(url);
  assert(origin===site && pathname.endsWith('/') && !pages.has(pathname),url);
  const html = fs.readFileSync('.'+pathname+'index.html','utf8');
  pages.set(pathname,html);
  assert(html.includes('rel="canonical" href="'+url+'"'),url+' canonical');
  assert.equal((html.match(/<h1\b/g)||[]).length,1,url);
  for(const [seen,pattern] of [[titles,/<title>(.*?)<\/title>/],[descriptions,/<meta name="description" content="([^"]+)"/]]){
    const value=html.match(pattern)?.[1]?.trim();
    assert(value && !seen.has(value),url+' missing or duplicate metadata');
    seen.add(value);
  }
  for(const [,raw] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(raw);
}
for (const [path,html] of pages) {
  for (const [,href] of html.matchAll(/<a\b[^>]*?\bhref="([/#][^"]*)"/g)) {
    const url=new URL(href,site+path);
    if(url.origin!==site)continue;
    const target=pages.get(url.pathname);
    assert(target && (!url.hash || target.includes('id="'+decodeURIComponent(url.hash.slice(1))+'"')),path+' → '+href);
  }
  for (const [,url] of html.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)"/g)) {
    const other=pages.get(new URL(url).pathname);
    assert(other && [...other.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)"/g)].some(m=>m[1]===site+path),path+' alternate '+url);
  }
}
console.log(pages.size+' pages checked, '+[...pages.values()].filter(h=>h.includes('content="noindex"')).length+' marked noindex');
