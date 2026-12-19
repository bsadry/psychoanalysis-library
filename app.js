const root=document.documentElement,faFont=document.getElementById("fa-font"),latinFont=document.getElementById("latin-font"),size=document.getElementById("font-size"),sizeValue=document.getElementById("font-size-value"),content=document.getElementById("article-content"),workSelect=document.getElementById("work-select");faFont.addEventListener("change",()=>root.style.setProperty("--fa-font",'"'+faFont.value+'",Tahoma,sans-serif'));latinFont.addEventListener("change",()=>root.style.setProperty("--latin-font",'"'+latinFont.value+'",serif'));size.addEventListener("input",()=>{root.style.setProperty("--reader-size",size.value+"px");sizeValue.value=new Intl.NumberFormat("fa-IR").format(size.value)});const pageSize=6;let currentPage=0;const fmt=new Intl.NumberFormat("fa-IR");const nav=document.createElement("nav");nav.setAttribute("aria-label","صفحه‌بندی");nav.style.cssText="display:flex;justify-content:center;align-items:center;gap:16px;padding:20px;";content.after(nav);
// Each paragraph may contain terms: [{fa:"...",en:"...",faOccurrence:1,enOccurrence:1}].
function linkTerms(fa,en,p){
  if(typeof p.en!=="string"||!Array.isArray(p.terms))return;
  function locate(text,word,occurrence){
    if(typeof word!=="string"||!word)return null;
    let pos=-1;
    for(let i=0;i<(occurrence||1);i++){pos=text.indexOf(word,pos<0?0:pos+word.length);if(pos<0)return null;}
    return {start:pos,end:pos+word.length};
  }
  const pairs=[];
  for(const term of p.terms){
    const a=locate(p.fa,term.fa,term.faOccurrence),b=locate(p.en,term.en,term.enOccurrence);
    if(!a||!b||pairs.some(q=>a.start<q.a.end&&q.a.start<a.end||b.start<q.b.end&&q.b.start<b.end))continue;
    pairs.push({a,b,nodes:[]});
  }
  function mark(el,text,key){
    const sorted=pairs.slice().sort((x,y)=>x[key].start-y[key].start);
    el.replaceChildren();let cursor=0;
    for(const pair of sorted){
      const r=pair[key];el.append(document.createTextNode(text.slice(cursor,r.start)));
      const span=document.createElement("span");span.textContent=text.slice(r.start,r.end);
      span.style.cursor="default";span.tabIndex=0;pair.nodes.push(span);
      const sync=()=>{const active=pair.nodes.some(n=>n.matches(":hover")||n===document.activeElement);pair.nodes.forEach(n=>n.style.textDecoration=active?"underline":"none");};
      span.addEventListener("mouseenter",sync);span.addEventListener("mouseleave",sync);
      span.addEventListener("focus",sync);span.addEventListener("blur",()=>pair.nodes.forEach(n=>n.style.textDecoration="none"));
      el.append(span);cursor=r.end;
    }
    el.append(document.createTextNode(text.slice(cursor)));
  }
  mark(fa,p.fa,"a");mark(en,p.en,"b");
}

function renderArticle(a){document.getElementById("article-title").textContent=a.title_fa;document.getElementById("article-status").textContent=a.status;content.replaceChildren();const total=Math.max(1,Math.ceil(a.paragraphs.length/pageSize));currentPage=Math.min(currentPage,total-1);a.paragraphs.slice(currentPage*pageSize,(currentPage+1)*pageSize).forEach((p,i)=>{const row=document.createElement("article");row.className="text-row";row.id=p.id;const num=document.createElement("div");num.className="paragraph-number";num.textContent=new Intl.NumberFormat("fa-IR").format(currentPage*pageSize+i+1);const de=document.createElement("section");de.className="language german";de.lang="de";de.dir="ltr";de.textContent=p.de;const fa=document.createElement("section");fa.className="language persian";fa.lang="fa";fa.dir="rtl";fa.textContent=p.fa;const en=document.createElement("section");en.className="language english";en.lang="en";en.dir=typeof p.en==="string"?"ltr":"rtl";en.lang=typeof p.en==="string"?"en":"fa";en.textContent=p.en??p.en_note;if(typeof p.en==="string"){en.style.fontFamily="var(--latin-font)";en.style.fontSize="var(--reader-size)";en.style.textAlign="left";en.style.color="var(--ink)";}linkTerms(fa,en,p);row.append(num,de,fa,en);content.append(row)});nav.replaceChildren();const makeButton=(label,delta,disabled)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;b.style.cssText="font:inherit;padding:6px 12px;border:1px solid var(--rule);background:var(--paper);color:var(--ink);border-radius:3px;";b.onclick=()=>{currentPage+=delta;renderArticle(a);window.scrollTo(0,0)};return b};const indicator=document.createElement("span");indicator.textContent="صفحهٔ "+fmt.format(currentPage+1)+" از "+fmt.format(total);nav.append(makeButton("صفحهٔ قبل",-1,currentPage===0),indicator,makeButton("صفحهٔ بعد",1,currentPage===total-1));document.querySelector(".source-note").textContent="متن آلمانی: "+a.source+(a.english_reference?" | "+a.english_reference:"");}
const works=[["hypnotic-cure","موردی از درمان هیپنوتیزمی"],["report-paris-berlin","گزارش سفر مطالعاتی من به پاریس و برلین"]];workSelect.replaceChildren();for(const [id,title] of works){const o=document.createElement("option");o.value=id;o.textContent=title;workSelect.append(o);}let loadId=0;async function loadWork(){const id=++loadId;currentPage=0;try{const r=await fetch("data/"+workSelect.value+".json");if(!r.ok)throw Error();const a=await r.json();if(id===loadId)renderArticle(a);}catch{if(id===loadId)document.getElementById("article-status").textContent="بارگذاری متن با خطا روبه‌رو شد.";}}workSelect.addEventListener("change",loadWork);loadWork();