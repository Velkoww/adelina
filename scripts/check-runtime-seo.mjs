// Node 22.15+ (node:sqlite, module hooks). Uses an in-memory local D1 analogue.
// No Cloudflare login, remote writes, requests, or email.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.html')) return { format: 'module', shortCircuit: true,
      source: 'export default '+JSON.stringify(fs.readFileSync(new URL(url),'utf8')) };
    return next(url,context);
  },
});
const {default: worker} = await import('../src/worker.js');
const {articlePage} = await import('../src/render.js');
const site = 'https://adelinastaneva.com';
const db = new DatabaseSync(':memory:');
const migrations=fs.readdirSync('migrations').filter(x=>x.endsWith('.sql')).sort();
for(const m of migrations) db.exec(fs.readFileSync('migrations/'+m,'utf8'));
const row=()=>db.prepare("SELECT * FROM articles WHERE slug = 'parva-sreshta-s-psiholog'").get();
assert(row().body.includes('Срещата продължава 60 минути.'));
assert(row().body.includes('кабинета до НДК'));
assert(!row().body.includes('Петте кьошета'));
const before=row();
db.exec(fs.readFileSync('migrations/0006_article_consultation_details.sql','utf8'));
assert.deepEqual(row(),before,'migration must be idempotent');
const env={
  SITE_URL:site,
  DB:{prepare(sql){
    const query=db.prepare(sql);
    const bound=(args)=>({first:async()=>query.get(...args),all:async()=>({results:query.all(...args)})});
    return {...bound([]),bind:(...args)=>bound(args)};
  }},
  ASSETS:{async fetch(req){
    const path=new URL(req.url).pathname;
    const filename='.'+path+(path.endsWith('/')?'index.html':'');
    if(!fs.existsSync(filename)) return new Response('Not found',{status:404});
    return new Response(fs.readFileSync(filename,'utf8'),{headers:{'content-type':path.endsWith('.xml')?'application/xml':'text/html'}});
  }},
};
const req=path=>worker.fetch(new Request(site+path),env,{});
const schema=html=>[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([,raw])=>{
  const data=JSON.parse(raw);return data['@graph']||[data];
});
const safe=async(path,status=200)=>{
  const response=await req(path);assert.equal(response.status,status,path);
  for(const name of ['strict-transport-security','x-content-type-options','x-frame-options','referrer-policy','permissions-policy'])
    assert(response.headers.get(name),path+' missing '+name);
  if(response.headers.get('content-type').includes('html')) assert.equal(!!response.headers.get('x-robots-tag')?.includes('noindex'),status>=400,path+' noindex header');
  return response.text();
};
const home=await safe('/');
assert(!home.includes('content="noindex"'));
assert.equal((await req('/statii/parva-sreshta-s-psiholog/')).status,302);
const sample=articlePage(row(),[],site);
const ordered=['trevozhnostta','dostatachen-sam','lyubov-ili-zavisimost','lichni-granitsi','kogato-umat-ne-namira-pokoy','svobodata-da-badesh-sebe-si','sled-bolkata'];
const orderedPhotos=["05","12","90","80","40","52","60"];
const index=await safe('/statii/');
assert.deepEqual(schema(index).find(x=>x['@type']==='CollectionPage').hasPart.map(x=>x.url),ordered.map(x=>site+'/statii/'+x+'/'));
for(const slug of ordered){
  const page=await safe('/statii/'+slug+'/');
  assert(page.includes('href="'+site+'/statii/'+slug+'/"'));
  assert(schema(page).some(x=>x['@type']==='BlogPosting' && x.image===site+'/assets/journal/'+slug+'-'+orderedPhotos[ordered.indexOf(slug)]+'.webp'));
}
assert(sample.includes('60 минути') && sample.includes('кабинета до НДК'));
assert(!sample.includes('50 минути') && !sample.includes('Петте кьошета'));
assert(schema(sample).some(x=>x['@type']==='BlogPosting' && x.author['@id']===site+'/#adelina'));
assert(sample.includes('<meta property="og:image:width" content="1200">'));
assert(!sample.includes('{{'));
await safe('/statii/not-a-real-page/',404);
await safe('/en/not-a-real-page/',404);
assert.equal((await req('/statii/parva-sreshta-s-psiholog')).status,301);
const count=x=>[...x.matchAll(/<loc>/g)].length;
const sitemap=await safe('/sitemap.xml');
assert.equal(count(sitemap),46);
db.prepare("UPDATE articles SET draft = 1 WHERE slug='trevozhnostta'").run();
const newIndex=await safe('/statii/');
const collection=schema(newIndex).find(x=>x['@type']==='CollectionPage');
assert.equal(collection.hasPart.length,6);
assert(!newIndex.includes('/statii/trevozhnostta/'),'draft post escaped into index');
assert(! (await safe('/sitemap.xml')).includes('/statii/trevozhnostta/'));
await safe('/statii/trevozhnostta/',404);
const custom=articlePage({...row(),seo_title:'Статия | Аделина Станева',image:'/media/111',image_alt:'Описание на снимката'},[],site);
assert(custom.includes('<title>Статия | Аделина Станева</title>'));
assert(custom.includes('og:image:alt" content="Описание на снимката"'));
assert(!custom.includes('og:image:width')&&!custom.includes('og:image:type'));
assert(schema(custom).some(x=>x.image===site+'/media/111'));
console.log('Worker SEO checks passed: migration, live-generated HTML, headers, canonical/noindex, sitemap, draft exclusion, custom image metadata and 404/301 paths.');
