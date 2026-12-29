import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8', maxBuffer:64*1024*1024, stdio:['ignore','pipe','ignore']}).trim();
const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
const parseWorks = text => {const m=text.match(/const works=(\[\[.*?\]\]);workSelect/s);return m?JSON.parse(m[1]):[]};
function sections(a) {
  if(Array.isArray(a.chapters))return a.chapters.filter(c=>c.id&&Array.isArray(c.paragraphs));
  const groups=[];let g;
  for(const [i,p] of (a.paragraphs||[]).entries()){
    const marker=p.section||String(p.de||'').match(/^\s*(I{1,3}|IV|V|VI{0,3}|IX|X)\s*\n/)?.[1];
    if(!g||marker&&marker!==g.id){g={id:marker||'I',paragraphs:[]};groups.push(g)}
    g.paragraphs.push({...p,originalNumber:i+1});
  }
  return groups.length>1||(a.paragraphs||[]).some(p=>p.section||/^\s*[IVX]+\s*\n/.test(p.de||''))?groups:[{id:'',paragraphs:a.paragraphs||[]}];
}
function paragraphs(a,size){
  const result=new Map();let total=0;
  for(const s of sections(a))for(const [i,p] of s.paragraphs.entries()){
    total++;if(!p.id)continue;
    const hash=createHash('sha256').update(JSON.stringify([p.de,p.fa,p.en,p.en_note,p.notes])).digest('hex');
    result.set(p.id,{id:p.id,number:p.originalNumber??i+1,section:s.id,page:Math.floor(i/size)+1,hash});
  }
  return result;
}
const app=read('app.js'), works=parseWorks(app), size=Number(app.match(/const pageSize=(\d+)/)?.[1]);
if(!works.length||!size)throw Error('Reader configuration missing');
const cat=JSON.parse(read('data/gw-catalog.json')), volumes=new Map();
function mapEntries(entries,v){for(const e of entries||[]){if(e.key)volumes.set(e.key,String(v));mapEntries(e.children,v);mapEntries(e.sections,v);}}
for(const v of cat.volumes)mapEntries(v.entries,v.volume);
mapEntries(cat.additional,'1');
const info={}, current=new Map(), previous=new Map(), seen=new Map(), events=[];
for(const [key,title] of works){
  const a=JSON.parse(read('data/'+key+'.json'));
  info[key]={title:a.title_fa||title,volume:volumes.get(key)||'',year:a.year||''};
  current.set(key,paragraphs(a,size));
}
const paths=['app.js',...works.map(([k])=>'data/'+k+'.json')];
const history=git('log','--first-parent','--reverse','--format=%H%x09%cI','--',...paths).split('\n').filter(Boolean);
let prior='',active=new Set(),cache=new Map();
for(const line of history){
  const [sha,time]=line.split('\t');
  const changed=new Set((prior?git('diff','--name-only',prior,sha,'--',...paths):git('ls-tree','-r','--name-only',sha,'--',...paths)).split('\n'));
  prior=sha;
  if(changed.has('app.js')){
    active=new Set(parseWorks(git('show',sha+':app.js')).map(([k])=>k));
  }
  for(const [key] of works){
    const path='data/'+key+'.json';
    if(changed.has(path)){
      let raw;try{raw=git('show',sha+':'+path)}catch{cache.delete(key)}
      if(raw)cache.set(key,paragraphs(JSON.parse(raw),size));
    }
    const now=active.has(key)?cache.get(key)||new Map():new Map();
    const before=previous.get(key)||new Map();
    if(!seen.has(key))seen.set(key,new Set());
    const ever=seen.get(key), added=[], edited=[];
    for(const [id,p] of now){
      if(!ever.has(id)){added.push({id,number:p.number});ever.add(id)}
      else if(before.has(id)&&before.get(id).hash!==p.hash)edited.push({id,number:p.number});
    }
    for(const [type,items] of [['publish',added],['edit',edited]])if(items.length)events.push({key,time,commit:sha,type,items});
    previous.set(key,now);
  }
}
for(const [key,rows] of current){
  const actual=previous.get(key)||new Map();
  if(rows.size!==actual.size||[...rows.keys()].some(id=>!actual.has(id)))throw Error('History does not match current work: '+key);
}
const data={version:1,works:info,events:events.reverse().map(e=>({...e,items:e.items.map(p=>{const row=current.get(e.key)?.get(p.id);return {...p,link:row?{section:row.section,page:row.page,number:row.number}:null}})}))};
writeFileSync(new URL('../data/publication-report.json',import.meta.url),JSON.stringify(data)+'\n');
console.log('Publication events:',events.length);
