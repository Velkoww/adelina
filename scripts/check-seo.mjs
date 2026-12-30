// Run from the repository root before deployment: npm run check:seo
// The site is launched: public pages must be indexable. Use --demo to check for noindex instead.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const site = 'https://adelinastaneva.com';
const launch = !process.argv.includes('--demo');
const urls = [...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const pages = new Map(), titles = new Set(), descriptions = new Set(), alternateSets = new Map();
assert(urls.length > 0, 'empty sitemap');
const one = (html, pattern, message) => {
  const matches = [...html.matchAll(pattern)];
  assert.equal(matches.length, 1, message);
  return matches[0][1].trim();
};
for (const url of urls) {
  const {pathname,origin} = new URL(url);
  assert(origin===site && pathname.endsWith('/') && !pages.has(pathname),url);
  const html = fs.readFileSync('.'+pathname+'index.html','utf8');
  pages.set(pathname,html);
  assert.equal(one(html, /<link rel="canonical" href="([^"]+)"/g, url+' canonical'),url);
  assert.equal(one(html, /<meta property="og:url" content="([^"]+)"/g, url+' og:url'),url);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,url);
  const lang = one(html, /<html\b[^>]*\blang="([^"]+)"/g, url+' html lang');
  assert.equal(lang, pathname.startsWith('/en/') ? 'en' : 'bg', url+' lang');
  const noindex = /<meta name="robots" content="[^"]*\bnoindex\b/i.test(html);
  assert.equal(noindex,!launch,url+' demo/launch robots');
  for(const [seen,pattern] of [[titles,/<title>(.*?)<\/title>/g],[descriptions,/<meta name="description" content="([^"]+)"/g]]){
    const value=one(html,pattern,url+' metadata');
    assert(value && !seen.has(value),url+' missing or duplicate metadata');
    seen.add(value);
  }
  for(const tag of ['og:title','og:description','og:image','twitter:title','twitter:description','twitter:image']){
    assert(one(html,new RegExp('<meta (?:name|property)="'+tag+'" content="([^"]+)"','g'),url+' '+tag),url+' '+tag);
  }
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert(schemas.length,url+' missing JSON-LD');
  for(const [,raw] of schemas) JSON.parse(raw);
  for(const [img] of html.matchAll(/<img\b[^>]*>/g)) {
    assert(/\balt="[^"]*"/.test(img),url+' image missing alt');
    const src=img.match(/\bsrc="(\/[^"]+)"/)?.[1];
    if(src) assert(fs.existsSync('.'+new URL(src,site).pathname),url+' missing image '+src);
  }
  const alts = new Map();
  for(const [,language,target] of html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)){
    assert(['bg','en','x-default'].includes(language) && !alts.has(language), url+' duplicate/invalid hreflang '+language);
    alts.set(language,target);
  }
  if(alts.size){
    assert.equal(alts.size,3,url+' incomplete hreflang set');
    assert.equal(alts.get(lang),url,url+' missing self hreflang');
    assert.equal(alts.get('x-default'),alts.get('bg'),url+' x-default mismatch');
  } else assert.equal(lang,'bg',url+' missing EN language pair');
  alternateSets.set(pathname,alts);
}
for (const [path,html] of pages) {
  for (const [,href] of html.matchAll(/<a\b[^>]*?\bhref="([/#][^"]*)"/g)) {
    const url=new URL(href,site+path);
    if(url.origin!==site)continue;
    const target=pages.get(url.pathname);
    assert(target && (!url.hash || target.includes('id="'+decodeURIComponent(url.hash.slice(1))+'"')),path+' → '+href);
  }
  for (const [language,url] of alternateSets.get(path)) {
    const parsed=new URL(url);
    assert.equal(parsed.origin,site,path+' foreign hreflang');
    const other=alternateSets.get(parsed.pathname);
    assert(other,path+' alternate '+url);
    for(const [code,target] of alternateSets.get(path)) assert.equal(other.get(code),target,path+' non-reciprocal alternate '+language);
  }
}
// Explicitly verify that the launch switch must not expose error pages or the panel.
for(const path of ['404.html','en/404.html','admin/index.html','_templates/statiya.html']){
  const html=fs.readFileSync(path,'utf8');
  if(path==='_templates/statiya.html' && launch) assert(!/<meta name="robots" content="[^"]*\bnoindex\b/i.test(html),path);
  else assert(/<meta name="robots" content="[^"]*\bnoindex\b/i.test(html),path+' must be noindex');
}
const robots=fs.readFileSync('robots.txt','utf8');
assert(robots.includes('Sitemap: '+site+'/sitemap.xml') && !/^Disallow:\s*\/\s*$/m.test(robots),'robots must permit crawling of noindex directives');
console.log(pages.size+' pages checked, '+(launch?'launch mode':'all marked noindex')+'; canonical, OG, schema, hreflang, images and internal links OK');
