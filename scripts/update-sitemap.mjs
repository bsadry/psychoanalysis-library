// Generate the sitemap from the current reader's work list and JSON data.
import {readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve,dirname} from "node:path";
const dir=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const app=readFileSync(resolve(dir,"app.js"),"utf8");
const works=JSON.parse(app.match(/const works=(\[\[.*?\]\]);workSelect/s)?.[1]||"null");
const pageSize=Number(app.match(/const pageSize=(\d+)/)?.[1]);
if(!Array.isArray(works)||!Number.isSafeInteger(pageSize)||pageSize<1)throw Error("Reader work list or page size not found");
function sections(a){if(a.chapters)return a.chapters.filter(c=>c.id&&Array.isArray(c.paragraphs));if(!Array.isArray(a.paragraphs))return [];let groups=[],group=null;for(const p of a.paragraphs){const marker=p.section||String(p.de||"").match(/^\s*(I{1,3}|IV|V|VI{0,3}|IX|X)\s*\n/)?.[1];if(!group||marker&&marker!==group.id){group={id:marker||"I",paragraphs:[]};groups.push(group);}group.paragraphs.push(p);}return groups.length>1||a.paragraphs.some(p=>p.section||/^\s*[IVX]+\s*\n/.test(p.de||""))?groups:[{id:"",paragraphs:a.paragraphs}];}
const base="https://psychelib.ir/";
const urls=[base,base+"publication-report.html"];
for(const [id] of works){
  const data=JSON.parse(readFileSync(resolve(dir,"data",id+".json"),"utf8"));
  for(const section of sections(data)){
    for(let page=0;page<Math.max(1,Math.ceil(section.paragraphs.length/pageSize));page++){
      const params=new URLSearchParams({article:id});
      if(section.id)params.set("section",section.id);
      if(page)params.set("page",String(page+1));
      urls.push(base+"?"+params.toString());
    }
  }
}
if(new Set(urls).size!==urls.length)throw Error("Duplicate URLs");
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>"  <url><loc>"+u.replace(/&/g,"&amp;")+"</loc></url>").join("\n")+"\n</urlset>\n";
writeFileSync(resolve(dir,"sitemap.xml"),xml,"utf8");
console.log("Sitemap:",urls.length,"URLs");
