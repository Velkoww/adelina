// Plain text only. Keys include the original copy so later source changes invalidate stale edits.
const text = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const decode = s => s.replace(/&quot;/g,'"').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&');
export const editable = /^\/(?:en\/)?(?:(?:za-men|about|kontakt|contact|tseni|prices|vaprosnik|questionnaire)\/|(?:uslugi|services)\/(?:[a-z0-9-]+\/)?)?$/;
export function renderCopy(source, edits = {}) {
  const fields = Object.create(null);
  const substitutions = new Map();
  function field(group, raw) {
    const clean = decode(raw.trim());
    const key = group + '|' + clean;
    fields[key] = clean;
    const value = edits[key];
    if (typeof value !== 'string' || !value.trim() || value === clean) return raw;
    substitutions.set(clean,value);
    return text(value);
  }
  let html = source.replace(/<main\b[^>]*>[\s\S]*?<\/main>/, main =>
    main.replace(/<(h[123]|p|summary|strong)(\s[^>]*)?>([^<>]+)<\/\1>/g,(all,tag,attrs,raw)=>{
      if (!raw.trim() || /\bid=|role=|note112|hint|demo|sr-only/.test(attrs||'')) return all;
      return '<'+tag+(attrs||'')+'>'+field(tag,raw)+'</'+tag+'>';
    }));
  html = html.replace(/<title>([^<]+)<\/title>/,(_,title)=>'<title>'+field('SEO title',title)+'</title>')
    .replace(/(<meta name="description" content=")([^"]+)"/,(_,start,desc)=>start+field('SEO description',desc)+'"')
    .replace(/(<meta (?:name|property)="(?:twitter|og):(?:title|description)" content=")([^"]+)"/g,(all,start,v)=>
      substitutions.has(decode(v)) ? start+text(substitutions.get(decode(v)))+'"' : all);
  html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)<\/script>/g,(all,start,raw)=>{
    const data=JSON.parse(raw);
    for(const entry of data['@graph'] || [data]){
      if(entry['@type']!=='FAQPage') continue;
      for(const q of entry.mainEntity){
        const original=q.acceptedAnswer.text;
        q.name=substitutions.get(q.name)||q.name;
        q.acceptedAnswer.text=original;
        for(const [a,b] of substitutions) if(original.includes(a)) q.acceptedAnswer.text=q.acceptedAnswer.text.replace(a,()=>b);
      }
    }
    return start+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>';
  });
  return {html,fields};
}
export async function publishedCopy(db,path,source) {
  try {
    const row=await db.prepare('SELECT edits FROM page_revisions WHERE path=? AND published=1 ORDER BY id DESC LIMIT 1').bind(path).first();
    return row ? renderCopy(source,JSON.parse(row.edits)).html : source;
  } catch { console.warn('Using static page copy'); return source; }
}
