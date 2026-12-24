// Audit actual accepted trilingual ranges for every reader page.
// Run: node scripts/audit-alignments.mjs [--strict]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = new URL('../', import.meta.url);
const read = p => readFileSync(fileURLToPath(new URL(p, root)), 'utf8');
const app = read('app.js');
const start = app.indexOf('function trilingualRanges(p)');
const end = app.indexOf('function linkThreeLanguages', start);
if (start < 0 || end <= start) throw Error('Cannot locate trilingualRanges in reader');
const ranges = vm.runInNewContext('(' + app.slice(start, end).trim() + ')');
const works = JSON.parse(read("data/index.json")).map(a=>[a.key,a.menu_title]);
const target=process.argv.find(x=>x.startsWith("--article="))?.slice(10);
if(target&&!works.some(([id])=>id===target))throw Error("Unknown article: "+target);
const pageSize = Number(app.match(/const pageSize=(\d+)/)[1]);
if (!Number.isSafeInteger(pageSize) || pageSize < 1) throw Error('Invalid reader page size');
const words = s => (s.match(/[\p{L}\p{M}\p{N}\u200c]+/gu) || []).length;
function sections(a) {
  if (a.chapters?.length) return a.chapters.filter(c => c.id && Array.isArray(c.paragraphs));
  let groups = [], group;
  for (const [i,p] of (a.paragraphs || []).entries()) {
    const marker = p.section || String(p.de || '').match(/^\s*(I{1,3}|IV|V|VI{0,3}|IX|X)\s*\n/)?.[1];
    if (!group || marker && marker !== group.id) {
      group = {id: marker || 'I', paragraphs: []};
      groups.push(group);
    }
    group.paragraphs.push({...p, originalNumber:i+1});
  }
  return groups.length > 1 || (a.paragraphs || []).some(p => p.section || /^\s*[IVX]+\s*\n/.test(p.de || '')) ? groups : [{id:'',paragraphs:a.paragraphs || []}];
}
const rows = [];
for (const [id] of works.filter(([id])=>!target||id===target)) {
  const a = JSON.parse(read('data/' + id + '.json'));
  let page = 0;
  for (const section of sections(a)) {
    for(let i=0;i<section.paragraphs.length;i+=pageSize) {
      const paras = section.paragraphs.slice(i,i+pageSize);
      let total=0, linked=0, rejected=0, missing=0;
      for(const p of paras) {
        const texts = ['de','fa','en'].map(k => typeof p[k]==='string'?p[k]:'');
        total += texts.reduce((n,t)=>n+words(t),0);
        const accepted=ranges(p);
        rejected += (p.trilingual?.length || 0) - accepted.length;
        if(texts.some(t=>!t.trim())) missing++;
        for(const group of accepted) group.forEach((v,j)=>linked+=words(texts[j].slice(v.start,v.end)));
      }
      const percent = total ? 100*linked/total : 0;
      rows.push({id,page:++page,section:section.id,linked,total,percent:Number(percent.toFixed(2)),rejected,missing,pass:percent>=60 && rejected===0 && missing===0});
    }
  }
}
console.table(rows);
const failed=rows.filter(r=>!r.pass);
console.log(`${rows.length-failed.length}/${rows.length} pages meet the 60% minimum with valid groups and all three texts.`);
if(process.argv.includes('--strict') && failed.length) process.exitCode=1;
