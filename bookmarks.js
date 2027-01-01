(() => {
  const local = "psychelib.marks", login = "psychelib.account";
  const menu = document.createElement("button");
  menu.textContent = "حساب کاربری";
  document.querySelector(".toolbar").append(menu);
  const dialog = document.createElement("dialog");
  dialog.id = "bookmarks";
  dialog.setAttribute("aria-labelledby","marks-title");
  dialog.innerHTML = `
    <button class="close" aria-label="بستن">×</button>
    <h2 id="marks-title">ادامهٔ مطالعه</h2>
    <p>برای هر اثر یک نشانک دارید. با انتخاب نشانک کنار شمارهٔ بند، جای قبلی آن عوض می‌شود.</p>
    <ul></ul><p class="mode"></p>
    <div class="guest">
      <button class="create">ساخت حساب و انتقال نشانک‌ها</button>
      <form><label>ورود با کلید حساب
        <input dir="ltr" type="password" required autocomplete="off" maxlength="48">
      </label><button>ورود</button></form>
    </div>
    <div class="member">
      <button class="reveal">نمایش کلید ورود</button>
      <button class="logout">خروج</button>
      <div hidden>این کلید تنها راه ورود دوباره است. آن را در جای امن نگه دارید و به کسی ندهید.
        <input readonly dir="ltr" aria-label="کلید ورود">
      </div>
    </div><p role="status"></p>`;
  const toast = document.createElement("div");
  toast.id="mark-message";
  toast.setAttribute("role","status");
  document.body.append(dialog,toast);
  const get = selector => dialog.querySelector(selector);
  let marks=[], key="", busy=false, timer, available=false;
  function notify(message){
    get('[role=status]').textContent=message;
    toast.textContent=message;
    clearTimeout(timer);
    timer=setTimeout(()=>toast.textContent="",3500);
  }
  async function api(secret, change){
    const response=await fetch("/api/bookmarks",{
      method:change?"POST":"GET", cache:"no-store", signal:AbortSignal.timeout(10000),
      headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},
      body:change?JSON.stringify(change):undefined
    });
    if(response.status===404) throw Error("حساب پیدا نشد. کلید ورود را بررسی کنید.");
    if(!response.ok) throw Error();
    return response.json();
  }
  function draw(){
    const list=get("ul");
    list.replaceChildren();
    if(!marks.length) list.textContent="هنوز بندی را نشان نکرده‌اید.";
    for(const m of marks){
      const item=document.createElement("li"), link=document.createElement("a"), remove=document.createElement("button");
      link.href="?"+new URLSearchParams({article:m.article,section:m.section,resume:m.id});
      link.textContent=(works.find(([id])=>id===m.article)?.[1]||m.article)+" · "+(m.section?"بخش "+m.section+" · ":"")+"بند "+m.number;
      remove.textContent="حذف";
      remove.onclick=()=>change(m,true);
      item.append(link,remove);
      list.append(item);
    }
    get(".guest").hidden=!!key||!available;
    get(".member").hidden=!key;
    get(".mode").textContent=key?"نشانک‌های حساب شما · کلید ورود را برای استفاده در دستگاه دیگر ذخیره کنید.":"نشانک‌ها فقط در همین مرورگر ذخیره می‌شوند.";
    for(const row of content.children){
      const button=row.querySelector(".mark");
      if(!button) continue;
      const saved=marks.some(m=>m.article===row.dataset.article&&m.section===row.dataset.section&&m.id===row.id);
      button.setAttribute("aria-pressed",saved);
      button.title=saved?"حذف نشانک":"ادامهٔ مطالعه از این بند";
      button.setAttribute("aria-label",button.title+"، بند "+row.querySelector(".paragraph-number").textContent);
    }
  }
  async function run(fn){
    if(busy) return notify("لطفاً کمی صبر کنید.");
    busy=true;
    try{await fn();}
    catch(e){notify(e.message.startsWith("حساب")?e.message:"عملیات انجام نشد. اتصال و دسترسی مرورگر به ذخیره‌سازی را بررسی کنید.");}
    finally{busy=false;draw();}
  }
  function refresh(){
    return run(async()=>{
      const next=localStorage.getItem(login)||"";
      if(key!==next){marks=[];key=next;}
      marks=key?await api(key):JSON.parse(localStorage.getItem(local)||"[]");
    });
  }
  function change(mark,remove){
    run(async()=>{
      if(key!== (localStorage.getItem(login)||"")) throw Error();
      if(key) marks=await api(key,{mark,remove});
      else{
        const next=JSON.parse(localStorage.getItem(local)||"[]").filter(m=>m.article!==mark.article);
        if(!remove) next.unshift(mark);
        localStorage.setItem(local,JSON.stringify(next));
        marks=next;
      }
      notify(remove?"نشانک حذف شد.":"بند "+mark.number+" نشان شد.");
    });
  }
  function decorate(){
    for(const num of content.querySelectorAll(".paragraph-number")){
      if(num.querySelector(".mark")) continue;
      const row=num.parentElement;
      const b=document.createElement("button");
      b.className="mark";
      b.innerHTML='<svg width="17" height="21" viewBox="0 0 18 22" aria-hidden="true"><path d="M3 2h12v18l-6-5-6 5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      b.onclick=()=>change({...row.dataset,id:row.id,number:num.textContent},b.getAttribute("aria-pressed")==="true");
      num.append(b);
    }
    draw();
  }
  new MutationObserver(decorate).observe(content,{childList:true});
  decorate();
  menu.onclick=()=>{dialog.showModal();refresh();};
  get(".close").onclick=()=>dialog.close();
  function hideSecret(){
    get(".member div").hidden=true;
    get(".member input").value="";
    get("form").reset();
  }
  dialog.onclose=hideSecret;
  get(".reveal").onclick=()=>{
    if(!get(".member div").hidden) return hideSecret();
    get(".member div").hidden=false;
    get(".member input").value=key;
    get(".member input").select();
  };
  function connect(secret,create){
    run(async()=>{
      const saved=await api(secret,create?{create:marks}:undefined);
      localStorage.setItem(login,secret);
      if(create) localStorage.removeItem(local);
      key=secret;
      marks=saved;
      hideSecret();
      if(create) get(".reveal").click();
      notify("به حساب وارد شدید.");
    });
  }
  get(".create").onclick=()=>connect(Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,"0")).join(""),true);
  get("form").onsubmit=e=>{e.preventDefault();connect(get("form input").value.trim(),false);};
  get(".logout").onclick=()=>{
    if(busy||!confirm("کلید ورود را ذخیره کرده‌اید؟ بدون آن امکان بازگشت به حساب وجود ندارد."))return;
    hideSecret();
    localStorage.removeItem(login);
    refresh();
    notify("از حساب خارج شدید.");
  };
  window.addEventListener("storage",e=>{if([local,login,null].includes(e.key)){hideSecret();refresh();}});
  refresh();
  fetch("/api/bookmarks",{cache:"no-store"}).then(async r=>{
    available=r.ok&&(await r.json()).version===1;
    draw();
  }).catch(()=>{});
})();
