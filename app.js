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


// Explicit bilingual alignment; never guess by word position.
const bilingualLexicon=[
["hypnotische Suggestion","تلقین هیپنوتیزمی"],["hypnotischer Suggestion","تلقین هیپنوتیزمی"],["Hypnose","هیپنوز"],["Suggestion","تلقین"],["Heilung","درمان"],["Heilerfolge","موفقیت‌های درمانی"],["Störung","اختلال"],["Therapie","درمان"],["psychischen Mechanismus","سازوکار روانی"],["Nervenpathologie","آسیب‌شناسی عصبی"],["Neurasthenie","نوراستنی"],["Neurosen","روان‌نژندی‌ها"],["Ätiologie","سبب‌شناسی"],["hereditäre Disposition","آمادگی ارثی"],["hystérique d'occasion","هیستریکِ موقعیتی"],["Katalepsie","کاتالپسی"],["Somnambulismus","خواب‌گردی هیپنوتیزمی"],["Symptomkomplex","مجموعه‌ی نشانه‌ها"],["Willen","اراده"],["Symptome","نشانه‌ها"],["objektiven Zeichen","نشانه‌های عینی"],["Appetit","اشتها"],["Erbrechen","استفراغ"],["Magen","معده"],["Kind","کودک"],["Mutter","مادر"],["Wöchnerin","زن تازه‌زا"],["Kranke","بیمار"],["Kranken","بیمار"],["Patientin","بیمار"],["Amme","دایه"],["Milch","شیر"],["Schlaf","خواب"],["Frau","زن"],["Mann","شوهر"],["Breuer","بروئر"],["Lott","لوت"],["Charcot","شارکو"],["Gegenwille","ضداراده"],["Hysterie","هیستری"],["Neuropathologie","نوروپاتولوژی"],["Salpêtrière","سالپتری‌یر"],["Dyspepsie","سوءهاضمه"],["Gonorrhoe","سوزاک"],["Stuhlverstopfung","یبوست"],["Epigastrium","ناحیه‌ی بالای شکم"],["Widerwille","بیزاری"],["Befürchtungen","بیم‌ها"],["Empfindungen","احساس‌هایی"],["amnestisch","فراموشی"],["Erfolg","موفقیت"],["Krankengeschichte","شرح‌حال بالینی"],["Forceps","فورسپس"],["Laktationsversuch","کوشش برای شیردهی"],["Geburt","تولد"],["Geburtsakt","زایمان"],["Unfähigkeit","ناتوانی"],["Wohlbefinden","آسایش"],["Nahrung","غذا"],["Mittagsmahlzeit","ناهار"],["Ärzte","پزشک"],["Arzt","پزشک"],["Angst","ترس"],["Wangen","گونه‌هایی"],["Bette","بستر"],["Aufstoßen","آروغ‌های"],["Munde","دهان"],["Hand","دست"],["Druck","فشار"],["Gesichtsausdruck","حالت چهره‌ی"],["Nerven","اعصاب"],["Angehörigen","نزدیکان"],["Vorabend","شب پیش"],["Behandlung","درمان"],["Schwierigkeiten","دشواری‌ای"],["Vorwürfe","سرزنش"],["Eßabneigung","بیزاری از خوردن"]
];
function linkGermanPersian(de,fa,p){
 const texts=[p.de,p.fa], ranges=[[],[]], groups=[];
 function occurrences(t,w){const out=[];let i=0;while((i=t.indexOf(w,i))!==-1){const end=i+w.length;const letter=c=>!!c&&/[\p{L}\p{M}\u200c]/u.test(c);if(!letter(t[i-1])&&!letter(t[end]))out.push({start:i,end});i=end;}return out;}
 function add(a,b){if(!a||!b||[a,b].some((r,i)=>ranges[i].some(x=>r.start<x.end&&x.start<r.end)))return;const g={nodes:[]};groups.push(g);[a,b].forEach((r,i)=>ranges[i].push({...r,g}));}
 for(const pair of p.alignments||[]){const a=occurrences(texts[0],pair.de)[(pair.deOccurrence||1)-1],b=occurrences(texts[1],pair.fa)[(pair.faOccurrence||1)-1];add(a,b);}
 for(const [a,b] of bilingualLexicon.slice().sort((x,y)=>y[0].length-x[0].length)){const aa=occurrences(texts[0],a).filter(r=>!ranges[0].some(x=>r.start<x.end&&x.start<r.end)),bb=occurrences(texts[1],b).filter(r=>!ranges[1].some(x=>r.start<x.end&&x.start<r.end));if(aa.length===1&&bb.length===1)add(aa[0],bb[0]);}
 [de,fa].forEach((el,i)=>{let pos=0;el.replaceChildren();for(const r of ranges[i].sort((a,b)=>a.start-b.start)){el.append(document.createTextNode(texts[i].slice(pos,r.start)));const s=document.createElement("span");s.textContent=texts[i].slice(r.start,r.end);s.tabIndex=0;r.g.nodes.push(s);const on=()=>r.g.nodes.forEach(n=>n.style.textDecoration="underline"),off=()=>r.g.nodes.forEach(n=>n.style.textDecoration="none");s.addEventListener("mouseenter",on);s.addEventListener("mouseleave",off);s.addEventListener("focus",on);s.addEventListener("blur",off);el.append(s);pos=r.end;}el.append(document.createTextNode(texts[i].slice(pos)));});
}

function renderArticle(a){document.getElementById("article-title").textContent=a.title_fa;document.getElementById("article-status").textContent=a.status;content.replaceChildren();const total=Math.max(1,Math.ceil(a.paragraphs.length/pageSize));currentPage=Math.min(currentPage,total-1);a.paragraphs.slice(currentPage*pageSize,(currentPage+1)*pageSize).forEach((p,i)=>{const row=document.createElement("article");row.className="text-row";row.id=p.id;const num=document.createElement("div");num.className="paragraph-number";num.textContent=new Intl.NumberFormat("fa-IR").format(currentPage*pageSize+i+1);const de=document.createElement("section");de.className="language german";de.lang="de";de.dir="ltr";de.textContent=p.de;const fa=document.createElement("section");fa.className="language persian";fa.lang="fa";fa.dir="rtl";fa.textContent=p.fa;const en=document.createElement("section");en.className="language english";en.lang="en";en.dir=typeof p.en==="string"?"ltr":"rtl";en.lang=typeof p.en==="string"?"en":"fa";en.textContent=p.en??p.en_note;if(typeof p.en==="string"){en.style.fontFamily="var(--latin-font)";en.style.fontSize="var(--reader-size)";en.style.textAlign="left";en.style.color="var(--ink)";}linkTerms(fa,en,p);if(typeof p.en!=="string")linkGermanPersian(de,fa,p);else if(!Array.isArray(p.terms)||!p.terms.length)linkGermanPersian(de,fa,p);row.append(num,de,fa,en);content.append(row)});nav.replaceChildren();const makeButton=(label,delta,disabled)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;b.style.cssText="font:inherit;padding:6px 12px;border:1px solid var(--rule);background:var(--paper);color:var(--ink);border-radius:3px;";b.onclick=()=>{currentPage+=delta;renderArticle(a);window.scrollTo(0,0)};return b};const indicator=document.createElement("span");indicator.textContent="صفحه‌ی "+fmt.format(currentPage+1)+" از "+fmt.format(total);nav.append(makeButton("صفحه‌ی قبل",-1,currentPage===0),indicator,makeButton("صفحه‌ی بعد",1,currentPage===total-1));document.querySelector(".source-note").textContent="متن آلمانی: "+a.source+(a.english_reference?" | "+a.english_reference:"");}
const works=[["hypnotic-cure","موردی از درمان هیپنوتیزمی"],["report-paris-berlin","گزارش سفر مطالعاتی من به پاریس و برلین"]];workSelect.replaceChildren();for(const [id,title] of works){const o=document.createElement("option");o.value=id;o.textContent=title;workSelect.append(o);}let loadId=0;async function loadWork(){const id=++loadId;currentPage=0;try{const r=await fetch("data/"+workSelect.value+".json");if(!r.ok)throw Error();const a=await r.json();if(id===loadId)renderArticle(a);}catch{if(id===loadId)document.getElementById("article-status").textContent="بارگذاری متن با خطا روبه‌رو شد.";}}workSelect.addEventListener("change",loadWork);loadWork();