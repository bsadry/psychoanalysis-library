const root=document.documentElement,size=document.getElementById("font-size"),sizeValue=document.getElementById("font-size-value"),content=document.getElementById("article-content"),workSelect=document.getElementById("work-select");size.addEventListener("input",()=>{root.style.setProperty("--reader-size",size.value+"px");sizeValue.value=new Intl.NumberFormat("fa-IR").format(size.value)});const pageSize=6;let currentPage=0;const fmt=new Intl.NumberFormat("fa-IR");const nav=document.createElement("nav");nav.setAttribute("aria-label","صفحه‌بندی");nav.style.cssText="display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:8px;padding:20px;";content.after(nav);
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


/* Project rule: explicitly link only meaningful specialist terms, named entities,
   and specific concepts in each of the three languages; never whole sentences.
   Prefer single words or the shortest semantic phrase. */
function trilingualRanges(p) {
 const keys=["de","fa","en"], used=[[],[],[]], groups=[];
 const letter=c=>!!c&&/[\p{L}\p{M}\u200c]/u.test(c);
 function all(t,w){
  const found=[];let start=0;
  while((start=t.indexOf(w,start))!==-1){
   const end=start+w.length;
   if((!letter(w[0])||!letter(t[start-1]))&&(!letter(w[w.length-1])||!letter(t[end])))found.push({start,end});
   start=end;
  }
  return found;
 }
 for (const pair of p.trilingual || []) {
  const ranges=keys.map((key,i)=>{
   const term=pair[key], full=p[key];
   if(typeof full!=="string"||typeof term!=="string"||!term.trim())return null;
   const candidates=all(full,term);
   const free=r=>r&&!used[i].some(x=>r.start<x.end&&x.start<r.end);
   const explicit=pair[key+"Occurrence"];
   return explicit? (free(candidates[explicit-1])?candidates[explicit-1]:null):candidates.find(free);
  });
  if(ranges.some(r=>!r))continue;
  ranges.forEach((r,i)=>used[i].push(r));
  groups.push(ranges);
 }
 return groups;
}
function linkThreeLanguages(de,fa,en,p) {
 const groups=trilingualRanges(p);
 if(!groups.length)return false;
 const nodes=groups.map(()=>[]);
 [de,fa,en].forEach((el,k)=>{
  const raw=p[["de","fa","en"][k]];
  el.replaceChildren();
  let pos=0;
  const ordered=groups.map((ranges,j)=>({r:ranges[k],j})).sort((a,b)=>a.r.start-b.r.start);
  ordered.forEach(({r,j})=>{
   el.append(document.createTextNode(raw.slice(pos,r.start)));
   const span=document.createElement("span");
   span.textContent=raw.slice(r.start,r.end);
   span.tabIndex=0;
   nodes[j].push(span);
   const set=active=>nodes[j].forEach(n=>n.style.textDecoration=active?"underline":"none");
   span.addEventListener("mouseenter",()=>set(true));
   span.addEventListener("mouseleave",()=>set(nodes[j].some(n=>n===document.activeElement)));
   span.addEventListener("focus",()=>set(true));
   span.addEventListener("blur",()=>set(nodes[j].some(n=>n.matches(":hover"))));
   el.append(span);pos=r.end;
  });
  el.append(document.createTextNode(raw.slice(pos)));
 });
 return true;
}
function localizePersianFootnoteRefs(root){const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);for(const node of nodes){if(!/[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(node.data))continue;const fragment=document.createDocumentFragment();for(const part of node.data.split(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/)){if(!part)continue;if(/^[⁰¹²³⁴⁵⁶⁷⁸⁹]+$/.test(part)){const sup=document.createElement("sup");sup.textContent=part.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,c=>"۰۱۲۳۴۵۶۷۸۹"["⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)]);fragment.append(sup);}else fragment.append(document.createTextNode(part));}node.replaceWith(fragment);}}

// Search engine metadata: each readable section/page has its own canonical URL.
const siteName="کتابخانه‌ی مجازی روان‌کاوی";
const siteDescription="کتابخانه‌ی سه‌زبانه‌ی روان‌کاوی؛ مطالعه‌ی آثار زیگموند فروید با متن اصلی، ترجمه‌ی فارسی و ترجمه‌ی انگلیسی.";
function updateSearchMetadata(a=null,globalPage=0,totalPages=1){
  const canonical=new URL("https://psychelib.ir/");
  let title=siteName+" | آثار زیگموند فروید";
  let description=siteDescription;
  if(a){
    const section=!chapterSelect.disabled?activeWork?.chapters?.find(c=>c.id===chapterSelect.value):null;
    canonical.searchParams.set("article",workSelect.value);
    if(section?.id)canonical.searchParams.set("section",section.id);
    if(currentPage>0)canonical.searchParams.set("page",String(currentPage+1));
    const year=a.year?" ("+String(a.year).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)])+")":"";
    const label=(a.title_fa||a.title)+year;
    const pageLabel=totalPages>1?" — صفحه‌ی "+fmt.format(globalPage+1):"";
    title=label+pageLabel+" | "+siteName;
    const sectionLabel=section?.title_fa||section?.title||"";
    const excerpt=String(a.paragraphs[currentPage*pageSize]?.fa||"").replace(/\s+/g," ").trim();
    const prefix=label+"؛ "+(sectionLabel?sectionLabel+"؛ ":"")+"اثر زیگموند فروید. ";
    const room=Math.max(0,170-prefix.length);
    description=prefix+(room&&excerpt?(excerpt.length>room?excerpt.slice(0,room).replace(/\s+\S*$/,"")+"…":excerpt):"متن اصلی و ترجمه‌ی فارسی و انگلیسی.");
  }
  document.title=title;
  document.querySelector('meta[name="description"]').content=description;
  let link=document.querySelector('link[rel="canonical"]');
  if(!link){link=document.createElement("link");link.rel="canonical";document.head.append(link);}
  link.href=canonical.href;
}

function renderArticle(a){const french=a.source_lang==="fr";const heads=document.querySelectorAll(".column-headings h3");heads[1].textContent=french?"متنِ فرانسویِ فروید":"متن آلمانی فروید";heads[2].textContent=french?"ترجمه‌ی فارسی از متنِ فرانسوی":"ترجمه فارسی هوشواره از متن آلمانی";const heading=document.getElementById("article-title");heading.replaceChildren();for(const [label,lang,dir] of [[a.title_fa,"fa","rtl"],[a.title,a.source_lang||"de","ltr"],[a.title_en,"en","ltr"]]){if(!label)continue;const line=document.createElement("span");line.lang=lang;line.dir=dir;line.style.cssText="display:block;text-align:"+ (lang==="fa"?"right":"left")+";line-height:1.6;margin:4px 0;"+(lang==="fa"?"font-family:var(--fa-font);":"font-family:var(--latin-font);");const year=a.year?(lang==="fa"?String(a.year).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]):a.year):"";line.textContent=label+(year?" ("+year+")":"");heading.append(line);}document.getElementById("article-status").textContent=a.status;content.replaceChildren();const total=Math.max(1,Math.ceil(a.paragraphs.length/pageSize));currentPage=Math.min(currentPage,total-1);a.paragraphs.slice(currentPage*pageSize,(currentPage+1)*pageSize).forEach((p,i)=>{const row=document.createElement("article");row.className="text-row";row.id=p.id;const num=document.createElement("div");num.className="paragraph-number";num.textContent=new Intl.NumberFormat("fa-IR").format(p.originalNumber??(currentPage*pageSize+i+1));const de=document.createElement("section");de.className="language german";de.lang=a.source_lang||"de";de.dir="ltr";de.textContent=p.de;const fa=document.createElement("section");fa.className="language persian";fa.lang="fa";fa.dir="rtl";fa.textContent=p.fa;const en=document.createElement("section");en.className="language english";en.lang="en";en.dir=typeof p.en==="string"?"ltr":"rtl";en.lang=typeof p.en==="string"?"en":"fa";en.textContent=p.en??p.en_note;if(typeof p.en==="string"){en.style.fontFamily="var(--latin-font)";en.style.fontSize="var(--reader-size)";en.style.textAlign="left";en.style.color="var(--ink)";}if(!linkThreeLanguages(de,fa,en,p)){linkTerms(fa,en,p);if(french||typeof p.en!=="string")linkGermanPersian(de,fa,p);else if(!Array.isArray(p.terms)||!p.terms.length)linkGermanPersian(de,fa,p);}localizePersianFootnoteRefs(fa);if(p.notes?.length){const d=document.createElement("details");d.style.cssText="font-size:0.8em;margin-top:12px;border-top:1px solid var(--rule);padding-top:6px;";const summary=document.createElement("summary");summary.textContent="پانویس‌ها و توضیحاتِ منبع ("+fmt.format(p.notes.length)+")";d.append(summary);const list=document.createElement("ol");list.style.listStyleType="persian";for(const note of p.notes){const li=document.createElement("li");li.textContent=note;list.append(li);}d.append(list);fa.append(d);}row.append(num,de,fa,en);row.dataset.article=workSelect.value;row.dataset.section=chapterSelect.value;content.append(row)});nav.replaceChildren();const makeButton=(label,delta,disabled)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;b.style.cssText="font:inherit;padding:6px 12px;border:1px solid var(--rule);background:var(--paper);color:var(--ink);border-radius:3px;";b.onclick=()=>{currentPage+=delta;renderArticle(a);syncReaderUrl();window.scrollTo(0,0)};return b};const sections=activeWork?.chapters?.length?activeWork.chapters:[{id:"",paragraphs:a.paragraphs}];const allPages=sections.flatMap(c=>Array.from({length:Math.max(1,Math.ceil(c.paragraphs.length/pageSize))},(_,page)=>({id:c.id,page})));const globalPage=Math.max(0,allPages.findIndex(p=>p.id===(chapterSelect.disabled?"":chapterSelect.value)&&p.page===currentPage));const goGlobal=(label,index,disabled)=>{const b=makeButton(label,0,disabled);b.onclick=()=>{const target=allPages[index];if(!target)return;if(!chapterSelect.disabled)chapterSelect.value=target.id;currentPage=target.page;renderArticle(chapterView(activeWork,sections.find(c=>c.id===target.id&&target.id)));syncReaderUrl();window.scrollTo(0,0);if(index!==globalPage)animatePageTurn(index>globalPage?1:-1);};return b;};const indicator=document.createElement("span");indicator.textContent="صفحه‌ی "+fmt.format(globalPage+1)+" از "+fmt.format(allPages.length);nav.append(goGlobal("صفحه‌ی قبل",globalPage-1,globalPage===0));for(let i=0;i<allPages.length;i++){const b=goGlobal(fmt.format(i+1),i,false);b.className="page-number-button";b.setAttribute("aria-label","صفحه‌ی "+fmt.format(i+1));b.style.minWidth="36px";b.style.cursor="pointer";if(i===globalPage){b.setAttribute("aria-current","page");b.style.background="var(--ink)";b.style.color="var(--paper)";b.style.fontWeight="bold";}nav.append(b);}nav.append(goGlobal("صفحه‌ی بعد",globalPage+1,globalPage===allPages.length-1));const sourceNote=document.querySelector(".reader .source-note");sourceNote.textContent=[a.source?((french?"متن فرانسوی: ":"متن آلمانی: ")+a.source):"",a.english_reference?("نسخه‌ی انگلیسی: "+a.english_reference):""].filter(Boolean).join(" | ");updateSearchMetadata(a,globalPage,allPages.length);}
const works=[["hypnotic-cure","موردی از درمان هیپنوتیزمی"],["charcot","شارکو"],["motor-paralyses","ملاحظاتی برای مطالعه‌ی تطبیقیِ فلج‌های حرکتیِ ارگانیک و هیستریک"],["defence-neuropsychoses","روان‌نژندی‌های دفاعی"],["report-paris-berlin","گزارش سفر مطالعاتی من به پاریس و برلین"],["studies-on-hysteria","مطالعاتی درباره‌ی هیستری"],["anxiety-neurosis","«روان‌نژندیِ دلهره»"],["obsessions-and-phobias","وسواس‌ها و فوبی‌ها: سازوکارِ روانی و سبب‌شناسیِ آن‌ها"],["anxiety-neurosis-critique","در نقدِ روان‌نژندیِ دلهره"],["further-defence-neuropsychoses","ملاحظاتِ بیشتر درباره‌ی روان‌نژندی‌های دفاعی"],["heredity-aetiology-neuroses","وراثت و سبب‌شناسیِ روان‌نژندی‌ها"],["aetiology-hysteria","درباره‌ی سبب‌شناسیِ هیستری"],["scientific-writings-abstracts","خلاصه‌ی آثار علمیِ دکتر زیگموند فروید"],["sexuality-aetiology-neuroses","جنسیت در سبب‌شناسیِ روان‌نژندی‌ها"],["psychical-mechanism-forgetfulness","درباره‌ی سازوکارِ روانیِ فراموشکاری"],["screen-memories","درباره‌ی خاطراتِ پوشاننده"]];workSelect.replaceChildren();for(const [id,title] of works){const o=document.createElement("option");o.value=id;o.textContent=title;workSelect.append(o);}let loadId=0;
const chapterLabel=document.createElement("label");chapterLabel.textContent="بخش";const chapterSelect=document.createElement("select");chapterSelect.id="chapter-select";chapterLabel.append(chapterSelect);workSelect.closest("label").firstChild.textContent="نوشتار";workSelect.closest("label").after(chapterLabel);
let activeWork=null;
function configureChapters(a,requested=""){if(a&&!a.chapters&&Array.isArray(a.paragraphs)){let groups=[],group=null;for(const [i,p] of a.paragraphs.entries()){const marker=p.section||String(p.de||"").match(/^\s*(I{1,3}|IV|V|VI{0,3}|IX|X)\s*\n/)?.[1];if(!group||marker&&marker!==group.id){group={id:marker||"I",title_fa:"بخش "+(marker||"I"),paragraphs:[]};groups.push(group);}group.paragraphs.push({...p,originalNumber:i+1});}if(groups.length>1||a.paragraphs.some(p=>p.section||/^\s*[IVX]+\s*\n/.test(p.de||"")))a.chapters=groups;}chapterSelect.replaceChildren();const chapters=Array.isArray(a?.chapters)?a.chapters.filter(c=>c.id&&Array.isArray(c.paragraphs)):[];if(!chapters.length){chapterSelect.add(new Option(a?"بدون بخش":"انتخاب بخش",""));chapterSelect.disabled=true;return null;}for(const c of chapters)chapterSelect.add(new Option(c.title_fa||c.title||c.id,c.id));chapterSelect.disabled=false;chapterSelect.value=chapters.some(c=>c.id===requested)?requested:chapters[0].id;return chapters.find(c=>c.id===chapterSelect.value);}
function chapterView(a,c){return c?{...a,paragraphs:c.paragraphs,status:[c.title_fa||c.title,c.status||a.status].filter(Boolean).join(" | "),source:c.source||a.source,english_reference:c.english_reference||a.english_reference}:a;}
configureChapters(null);
chapterSelect.addEventListener("change",()=>{if(!activeWork)return;const c=activeWork.chapters.find(c=>c.id===chapterSelect.value);currentPage=0;renderArticle(chapterView(activeWork,c));syncReaderUrl();window.scrollTo(0,0);});

function syncReaderUrl(replace=false){const url=new URL(window.location.href);url.searchParams.set("article",workSelect.value);if(!chapterSelect.disabled&&chapterSelect.value)url.searchParams.set("section",chapterSelect.value);else url.searchParams.delete("section");url.searchParams.delete("chapter");if(currentPage>0)url.searchParams.set("page",String(currentPage+1));else url.searchParams.delete("page");if(url.href!==window.location.href)history[replace?"replaceState":"pushState"](null,"",url);}
async function loadWork(page=0,replace=false,chapter=""){activeWork=null;configureChapters(null);const id=++loadId;currentPage=page;nav.replaceChildren();try{const r=await fetch("data/"+workSelect.value+".json");if(!r.ok)throw Error();const a=await r.json();if(id===loadId){activeWork=a;let c=configureChapters(a,chapter);
const resume=new URLSearchParams(location.search).get("resume");
if(resume){
  const sections=a.chapters?.length?a.chapters:[a];
  const section=[c,...sections].find(s=>s?.paragraphs.some(p=>String(p.id)===resume));
  if(section){
    if(section!==a){c=section;chapterSelect.value=c.id;}
    currentPage=Math.floor(section.paragraphs.findIndex(p=>String(p.id)===resume)/pageSize);
  }else alert("بند نشان‌شده در این اثر پیدا نشد.");
}
renderArticle(chapterView(a,c));syncReaderUrl(replace);const hit=resume||new URLSearchParams(location.search).get("hit");if(hit){const target=[...content.children].find(row=>row.id===hit);if(target){target.style.outline="2px solid var(--rule)";target.scrollIntoView({block:"start"});}const u=new URL(location.href);u.searchParams.delete("hit");u.searchParams.delete("resume");history.replaceState(null,"",u);}}}catch{if(id===loadId)document.getElementById("article-status").textContent="بارگذاری متن با خطا روبه‌رو شد.";}}
const reader=document.querySelector(".reader");
const home=document.createElement("section");home.className="library-home";home.hidden=true;reader.before(home);
const homeHeading=document.createElement("h2");homeHeading.textContent="مجلدهای آثارِ زیگموند فروید";home.append(homeHeading);
const homeList=document.createElement("div");homeList.className="gw-volumes";home.append(homeList);
const homeNote=document.createElement("p");homeNote.className="source-note";home.append(homeNote);
const siteTitle=document.querySelector(".site-header h1");const homeLink=document.createElement("a");homeLink.href="./";homeLink.textContent=siteTitle.textContent;homeLink.style.cssText="color:inherit;text-decoration:none";siteTitle.replaceChildren(homeLink);
const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="انتخاب نوشتار";placeholder.disabled=true;workSelect.prepend(placeholder);
let catalogPromise;
const faDigits=value=>String(value??"").replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
function catalogRow(entry,available){
  const li=document.createElement("li");li.className="gw-entry";
  const published=entry.key&&available.has(entry.key);
  li.classList.toggle("gw-pending",!published&&!entry.depth);
  li.classList.toggle("gw-subentry",!!entry.depth);
  if(entry.depth)li.style.setProperty("--gw-depth",String(entry.depth));
  const row=document.createElement(published?"a":"div");
  if(published)row.href="?article="+encodeURIComponent(entry.key);
  for(const [label,lang,dir] of [[entry.fa,"fa","rtl"],[entry.original,entry.lang||"de","ltr"],[entry.en,"en","ltr"]]){
    if(!label)continue;
    const line=document.createElement("span");line.lang=lang;line.dir=dir;
    const year=entry.year?(lang==="fa"?faDigits(entry.year):String(entry.year)):"";
    line.textContent=label+(year?" ("+year+")":"");row.append(line);
  }
  if(entry.supplementary){const note=document.createElement("span");note.className="gw-supplementary";note.lang="fa";note.textContent="نوشتارِ تکمیلی (خارج از فهرستِ اصلیِ مجلد)";row.append(note);}
  li.append(row);return li;
}

// Catalogue section links use the same section identifiers as the reader.
function homeSections(a){
 if(Array.isArray(a.chapters))return a.chapters.filter(c=>c.id&&c.paragraphs?.length);
 const groups=[];let g;
 for(const p of a.paragraphs||[]){
  const marker=p.section||String(p.de||"").match(/^\s*(I{1,3}|IV|V|VI{0,3}|IX|X)\s*\n/)?.[1];
  if(!g||marker&&marker!==g.id){g={id:marker||"I",title_fa:"بخش "+(marker||"I"),paragraphs:[]};groups.push(g);}
  g.paragraphs.push(p);
 }
 return groups.length>1?groups:[];
}
function catalogEntries(list,entries,available){
 for(let i=0;i<entries.length;){
  const entry=entries[i++],children=[];
  while(i<entries.length&&(entries[i].depth||0)>(entry.depth||0))children.push(entries[i++]);
  const li=catalogRow(entry,available);list.append(li);
  const published=entry.key&&available.has(entry.key);
  const build=(sections)=>{
   if(!children.length&&!sections.length)return;
   const details=document.createElement("details");details.className="gw-work";
   const summary=document.createElement("summary");const original=li.firstElementChild;
   const title=document.createElement("div");title.append(...original.childNodes);summary.append(title);details.append(summary);
   const sub=document.createElement("ul");sub.className="gw-sections";
   if(published){const start=document.createElement("li");const a=document.createElement("a");a.href=original.href;a.textContent="آغازِ نوشتار";start.append(a);sub.append(start);}
   for(const c of sections){
    const item=document.createElement("li"),a=document.createElement("a");
    a.href="?"+new URLSearchParams({article:entry.key,section:c.id});
    const heading=c.paragraphs?.find(p=>p.section===c.id||String(p.fa||"").startsWith(c.id+"\n"));
    const lines=String(heading?.fa||"").split("\n");
    a.textContent=c.title_fa==="بخش "+c.id&&lines[0]===c.id&&lines[1]?.trim()?c.id+". "+lines[1]:c.title_fa||c.title||c.id;
    item.append(a);sub.append(item);
   }
   if(!published||!sections.length)catalogEntries(sub,children,available);
   if(published&&entry.key==="further-defence-neuropsychoses"&&!sections.some(c=>c.id==="III")){
    const pending=document.createElement("li");pending.className="gw-pending";pending.textContent="تحلیلِ موردی از پارانویای مزمن";sub.append(pending);
   }
   if(published&&entry.key==="studies-on-hysteria"&&!sections.some(c=>/روان‌درمانی/.test(c.title_fa||""))){
    const pending=document.createElement("li");pending.className="gw-pending";pending.textContent="درباره‌ی روان‌درمانیِ هیستری";sub.append(pending);
   }
   details.append(sub);li.replaceChildren(details);
  };
  if(published){
   const volume=list.closest(".gw-volume");
   const load=()=>{if(!volume.open)return;volume.removeEventListener("toggle",load);fetch("data/"+entry.key+".json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(a=>build(homeSections(a))).catch(()=>build([]));};
   if(volume){volume.addEventListener("toggle",load);if(volume.open)load();}else build([]);
  }else build([]);
 }
}

// Sort dated works as units, retaining their nested sections and undated catalogue positions.
function chronologicalEntries(entries,additional=[]){
  const groups=[];
  for(const entry of entries){
    if(entry.depth&&groups.length)groups[groups.length-1].push(entry);
    else groups.push([entry]);
  }
  const year=g=>{const m=String(g[0].year||"").match(/\b\d{4}\b/);return m?Number(m[0]):null;};
  const dated=groups.filter(g=>year(g)!==null).concat(additional.filter(e=>year([e])!==null).map(e=>[{...e,supplementary:true}])).sort((a,b)=>year(a)-year(b));
  const result=[];
  let i=0;
  for(const g of groups){
    if(year(g)===null)result.push(g);
    else {
      while(i<dated.length&&year(dated[i])<year(g)&&dated[i][0].supplementary)result.push(dated[i++]);
      if(i<dated.length)result.push(dated[i++]);
    }
  }
  result.push(...dated.slice(i),...additional.filter(e=>year([e])===null).map(e=>[{...e,supplementary:true}]));
  return result.flat();
}
function catalogVolume(title,years,entries,available,additional=[]){
  const details=document.createElement("details");details.className="gw-volume";details.setAttribute("name","gw-volumes");
  const summary=document.createElement("summary");
  const name=document.createElement("span");name.className="gw-volume-name";name.textContent=title;
  summary.append(name);
  if(years){const date=document.createElement("span");date.className="gw-volume-years";date.textContent=faDigits(years);summary.append(date);}
  const count=entries.concat(additional).filter(e=>e.key&&available.has(e.key)).length;
  if(count){const badge=document.createElement("span");badge.className="gw-available";badge.textContent=fmt.format(count)+" نوشتارِ در دسترس";summary.append(badge);}
  details.append(summary);
  const list=document.createElement("ul");list.className="gw-entries";details.append(list);catalogEntries(list,chronologicalEntries(entries,additional),available);
  details.addEventListener("toggle",()=>{if(details.open)for(const other of homeList.querySelectorAll(".gw-volume[open]"))if(other!==details)other.open=false;});
  homeList.append(details);
}
async function showHome(){
  updateSearchMetadata();const id=++loadId;reader.hidden=true;home.hidden=false;workSelect.value="";activeWork=null;configureChapters(null);
  homeList.replaceChildren();homeNote.textContent="در حال بارگذاری فهرست…";
  const available=new Map(works);
  try{
    if(!catalogPromise)catalogPromise=fetch("data/gw-catalog.json?v=2").then(r=>{if(!r.ok)throw Error("catalog");return r.json();}).catch(error=>{catalogPromise=null;throw error;});
    const catalog=await catalogPromise;if(id!==loadId)return;
    const mapped=new Set();
    for(const v of catalog.volumes){
      const extra=v.volume==="1"?catalog.additional||[]:[];
      for(const entry of v.entries.concat(extra))if(entry.key)mapped.add(entry.key);
      const volumeName="جلد "+faDigits(v.volume).replace("–"," و ")+(v.label?" — "+v.label:"");
      catalogVolume(volumeName,v.years,v.entries,available,extra);
    }
    const unmatched=works.filter(([key])=>!mapped.has(key)).map(([key,fa])=>({key,fa}));
    if(unmatched.length)catalogVolume("نوشتارهای هنوز دسته‌بندی‌نشده","",unmatched,available);
    homeNote.textContent="عنوان‌های کم‌رنگ هنوز به‌صورت نوشتارِ مستقل در دسترس نیستند. مأخذِ فهرست: "+catalog.source+".";
  }catch{
    if(id!==loadId)return;
    catalogVolume("نوشتارهای در دسترس","",works.map(([key,fa])=>({key,fa})),available);
    homeNote.textContent="فهرستِ مجلدها بارگذاری نشد؛ نوشتارهای در دسترس همچنان قابل مطالعه‌اند.";
  }
}
function restoreReader(){const params=new URLSearchParams(location.search);const article=params.get("article");if(!works.some(([id])=>id===article)){showHome();return;}home.hidden=true;reader.hidden=false;workSelect.value=article;const p=Number(params.get("page"));loadWork(Number.isSafeInteger(p)&&p>0?p-1:0,true,params.get("section")||params.get("chapter")||"");}
workSelect.addEventListener("change",()=>{home.hidden=true;reader.hidden=false;loadWork(0);});window.addEventListener("popstate",restoreReader);restoreReader();
const paperBrightness=document.getElementById("paper-brightness"),paperBrightnessValue=document.getElementById("paper-brightness-value");function setPaperBrightness(value){const v=Math.max(35,Math.min(100,Number(value)));const l=v<=85?48+(v-35)*35.14/50:83.14+(v-85)*8.86/15;const paper=v===85?"#DDD8CB":"hsl(43,21%,"+l+"%)";root.style.setProperty("--paper",paper);root.style.setProperty("--ink",l<62?"#151410":"#292722");root.style.setProperty("--muted",l<70?"#201e19":"#514c43");root.style.setProperty("--rule","hsl(43,12%,"+(l-13)+"%)");paperBrightness.value=v;paperBrightnessValue.value=new Intl.NumberFormat("fa-IR").format(v)+"٪";}let savedBrightness=85;try{savedBrightness=localStorage.getItem("paper-brightness")??85;}catch{}setPaperBrightness(savedBrightness);paperBrightness.addEventListener("input",()=>{setPaperBrightness(paperBrightness.value);try{localStorage.setItem("paper-brightness",paperBrightness.value);}catch{}});

/* Library-wide search, using the same source data and paragraph alignment as the reader. */
(()=>{
const el=(tag,t)=>{const n=document.createElement(tag);if(t)n.textContent=t;return n;};
const button=el("button","⌕ جست‌وجو");button.type="button";const searchLabel=el("label","جست‌وجو");button.style.cssText="font:inherit;color:var(--ink);background:rgba(255,255,255,.25);border:1px solid var(--rule);border-radius:3px;padding:7px 10px;min-width:75px;cursor:pointer;";searchLabel.append(button);document.querySelector(".toolbar").append(searchLabel);const matchSearchHeight=()=>{button.style.height=getComputedStyle(document.getElementById("paper-brightness")).height;};matchSearchHeight();window.addEventListener("resize",matchSearchHeight);
const panel=el("section");panel.hidden=true;panel.style.cssText="padding:20px;max-width:1000px;margin:auto";reader.before(panel);
const form=el("form");form.style.cssText="display:flex;gap:12px;flex-wrap:wrap;align-items:center";panel.append(el("h2","جست‌وجو در کتابخانه"),form);
const q=el("input");q.type="search";q.required=true;q.placeholder="واژه یا عبارت";q.dir="auto";q.setAttribute("aria-label","عبارت جست‌وجو");
const select=(label,opts)=>{const l=el("label",label+" ");const s=el("select");for(const [v,t] of opts)s.add(new Option(t,v));l.append(s);form.append(l);return s;};
form.append(q);const lang=select("زبان",[["all","همه"],["de","آلمانی"],["fr","فرانسوی"],["fa","فارسی"],["en","انگلیسی"]]);const scope=select("محدوده",[["all","تمام آثار"],["volume","جلد اول"],["article","نوشتار جاری"]]);
const check=(t,checked)=>{const l=el("label");const c=el("input");c.type="checkbox";c.checked=checked;l.append(c,document.createTextNode(t));form.append(l);return c;};
const exact=check("تطابق دقیق",false),notes=check("پانویس‌ها",true);const submit=el("button","جست‌وجو");submit.type="submit";form.append(submit);const close=el("button","بازگشت");close.type="button";form.append(close);
const status=el("p");status.setAttribute("role","status");const results=el("div");panel.append(status,results);
let prior=null,run=0;
button.onclick=()=>{if(panel.hidden){prior={reader:reader.hidden,home:home.hidden};panel.hidden=false;reader.hidden=true;home.hidden=true;scope.options[2].disabled=!workSelect.value;if(scope.options[2].disabled&&scope.value==="article")scope.value="all";q.focus();}else close.click();};
close.onclick=()=>{run++;panel.hidden=true;if(prior){reader.hidden=prior.reader;home.hidden=prior.home;}};
workSelect.addEventListener("change",()=>{run++;panel.hidden=true;});window.addEventListener("popstate",()=>{run++;panel.hidden=true;});
function normalized(s){let value="",map=[];for(let i=0;i<s.length;){const c=String.fromCodePoint(s.codePointAt(i));const start=i;i+=c.length;const n=c.normalize("NFC").toLowerCase().replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\u064b-\u065f\u0670\u200c\u200d\u0640]/g,"").replace(/\s/g," ");for(const ch of n){if(ch===" "&&value.endsWith(" "))continue;value+=ch;for(let j=0;j<ch.length;j++)map.push({start,end:i});}}return {value,map};}
const letter=c=>!!c&&/[\p{L}\p{N}\p{M}]/u.test(c);
function matches(s,needle,whole){const {value,map}=normalized(s);const out=[];let i=0;while((i=value.indexOf(needle,i))>=0){const end=i+needle.length;if(!whole||(!letter(value[i-1])&&!letter(value[end])))out.push({start:map[i].start,end:map[end-1].end});i=end;}return out;}
function sections(a){if(a.chapters?.length)return a.chapters;let groups=[],g=null;for(const [i,p] of (a.paragraphs||[]).entries()){const marker=p.section||String(p.de||"").match(/^\s*(I{1,3}|IV|V|VI{0,3}|IX|X)\s*\n/)?.[1];if(!g||marker&&marker!==g.id){g={id:marker||"I",paragraphs:[]};groups.push(g);}g.paragraphs.push({...p,originalNumber:i+1});}return groups.length>1||(a.paragraphs||[]).some(p=>p.section||/^\s*[IVX]+\s*\n/.test(p.de||""))?groups:[{id:"",paragraphs:a.paragraphs||[]}];}
function snippet(s,ranges){const line=el("p");line.dir="auto";line.style.cssText="white-space:pre-wrap;margin:6px 0";const start=Math.max(0,(ranges[0]?.start||0)-85),end=Math.min(s.length,Math.max(start+200,(ranges[0]?.end||0)+85));let pos=start;if(start)line.append("…");for(const r of ranges.slice().sort((a,b)=>a.start-b.start)){if(r.start<pos||r.start>=end)continue;line.append(s.slice(pos,r.start));const m=el("mark",s.slice(r.start,Math.min(r.end,end)));line.append(m);pos=Math.min(r.end,end);}line.append(s.slice(pos,end)+(end<s.length?"…":""));return line;}
form.onsubmit=async e=>{e.preventDefault();const id=++run,needle=normalized(q.value).value.trim();if(!needle)return;results.replaceChildren();status.textContent="در حال جست‌وجو…";const chosen=lang.value,whole=exact.checked,withNotes=notes.checked;const keys=scope.value==="article"?works.filter(([k])=>k===workSelect.value):works;const loaded=await Promise.allSettled(keys.map(async ([key])=>{const r=await fetch("data/"+key+".json");if(!r.ok)throw Error(key);return {key,...await r.json()};}));if(id!==run)return;const hits=[];for(const a of loaded.filter(x=>x.status==="fulfilled").map(x=>x.value).sort((a,b)=>parseInt(a.year)-parseInt(b.year))){let offset=0;for(const c of sections(a)){for(const [i,p] of c.paragraphs.entries()){const texts=["de","fa","en"].map(k=>typeof p[k]==="string"?p[k]:"");const langs=[a.source_lang||"de","fa","en"];const ranges=texts.map((s,k)=>chosen==="all"||chosen===langs[k]?matches(s,needle,whole):[]);const noteHits=withNotes&&(chosen==="all"||chosen==="fa")?(p.notes||[]).filter(n=>typeof n==="string"&&matches(n,needle,whole).length):[];if(!ranges.some(x=>x.length)&&!noteHits.length)continue;const direct=ranges.map(x=>x.slice());for(const group of trilingualRanges(p)){if(group.some((r,k)=>direct[k].some(m=>m.start<r.end&&r.start<m.end)))group.forEach((r,k)=>{if(!ranges[k].some(m=>m.start<r.end&&r.start<m.end))ranges[k].push(r);});}hits.push({a,c,p,i,offset,texts,ranges,noteHits});}offset+=Math.max(1,Math.ceil(c.paragraphs.length/pageSize));}}
status.textContent=fmt.format(hits.length)+" نتیجه"+(loaded.some(x=>x.status==="rejected")?"؛ برخی آثار بارگذاری نشدند.":"");let shown=0;const more=el("button","نتایج بیشتر");more.type="button";function batch(){for(const h of hits.slice(shown,shown+30)){const {a,c,p,i,offset,texts,ranges,noteHits}=h;const item=el("article");item.style.cssText="border-bottom:1px solid var(--rule);padding:14px 0";const link=el("a",(a.title_fa||a.title)+" ("+a.year+") — بند "+fmt.format(p.originalNumber??i+1)+"، صفحه "+fmt.format(offset+Math.floor(i/pageSize)+1));const params=new URLSearchParams({article:a.key,page:String(Math.floor(i/pageSize)+1)});if(c.id)params.set("section",c.id);if(p.id)params.set("hit",p.id);link.href="?"+params;item.append(link);texts.forEach((s,k)=>{if(s)item.append(snippet(s,ranges[k]));});for(const n of noteHits)item.append(snippet(n,matches(n,needle,whole)));results.insertBefore(item,more);}shown+=30;more.hidden=shown>=hits.length;}results.append(more);more.onclick=batch;batch();};
})();

/* Subtle RTL shadow sweep; text remains stationary. */
let pageTurnAnimation, pageTurnShadow;
function animatePageTurn(direction){
 if(pageTurnAnimation)pageTurnAnimation.cancel();
 if(pageTurnShadow)pageTurnShadow.remove();
 if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 const rect=content.getBoundingClientRect();
 const shadow=document.createElement("div");
 shadow.setAttribute("aria-hidden","true");
 shadow.style.cssText="position:fixed;pointer-events:none;overflow:hidden;z-index:10;left:"+Math.max(0,rect.left)+"px;top:"+Math.max(0,rect.top)+"px;width:"+Math.max(0,Math.min(rect.right,innerWidth)-Math.max(0,rect.left))+"px;height:"+Math.max(0,Math.min(rect.bottom,innerHeight)-Math.max(0,rect.top))+"px;";
 const sweep=document.createElement("div");
 sweep.style.cssText="position:absolute;top:-20%;height:140%;width:24%;left:0;background:radial-gradient(ellipse at center,rgba(45,35,20,.15),rgba(45,35,20,.06) 40%,transparent 72%);";
 shadow.append(sweep);document.body.append(shadow);pageTurnShadow=shadow;
 if(!sweep.animate){shadow.remove();return;}
 const width=shadow.clientWidth;
 const start="translateX("+(-width*.26)+"px) skewX(-9deg)";
 const end="translateX("+(width*1.02)+"px) skewX(-9deg)";
 pageTurnAnimation=sweep.animate([{transform:direction>0?start:end,opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.8},{transform:direction>0?end:start,opacity:0}],{duration:700,easing:"ease-in-out"});
 pageTurnAnimation.onfinish=()=>shadow.remove();
 pageTurnAnimation.oncancel=()=>shadow.remove();
}
/* RTL floating and keyboard navigation reuse the existing global pagination. */
function pageControl(direction){return direction>0?nav.lastElementChild:nav.firstElementChild;}
function canTurn(direction){const b=pageControl(direction);return !reader.hidden&&activeWork&&b instanceof HTMLButtonElement&&!b.disabled;}
function turnPage(direction){if(canTurn(direction))pageControl(direction).click();}
const floating=[];
for(const [direction,side,symbol,label] of [[1,"left","<","صفحه‌ی بعد"],[-1,"right",">","صفحه‌ی قبل"]]){
 const b=document.createElement("button");b.type="button";b.textContent=symbol;b.dir="ltr";b.title=label;b.setAttribute("aria-label",label);
 b.style.cssText="position:fixed;top:50%;"+side+":4px;transform:translateY(-50%);z-index:20;width:32px;height:48px;border:1px solid var(--rule);border-radius:5px;background:var(--paper);color:var(--ink);font:24px Arial,sans-serif;opacity:.25;cursor:pointer;box-shadow:0 1px 5px #0002;transition:opacity 160ms ease;";
 const updateOpacity=()=>{b.style.opacity=b.matches(":hover,:focus-visible")?"1":".25";};for(const event of ["pointerenter","pointerleave","focus","blur"])b.addEventListener(event,updateOpacity);b.onclick=()=>turnPage(direction);reader.append(b);floating.push({b,direction});
}
function refreshFloating(){for(const {b,direction} of floating)b.hidden=!canTurn(direction);}
new MutationObserver(refreshFloating).observe(nav,{childList:true});
new MutationObserver(refreshFloating).observe(reader,{attributes:true,attributeFilter:["hidden"]});
refreshFloating();
document.addEventListener("keydown",e=>{
 if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.repeat||e.target.closest?.("input,textarea,select,button,[contenteditable=true]")||window.getSelection()?.toString())return;
 const direction=e.key==="ArrowLeft"?1:e.key==="ArrowRight"?-1:0;
 if(direction&&canTurn(direction)){e.preventDefault();turnPage(direction);}
});
