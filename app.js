const $=s=>document.querySelector(s);
const names={a:"سارة",b:"ياسين",d:"المندوب"};
const cats={card:"بطاقة طالب",id:"بطاقة وطنية أو بنكية",money:"نقود",papers:"وثائق",phone:"هاتف",other:"شيء آخر"};
const icon=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const tabs=[["lost","ضائع","M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l4 4"],["found","وجدته","M4 12l5 5L20 6"],["delegate","المندوب","M4 10v4h3l9 5V5l-9 5zM19 9v6"],["mine","طلباتي","M4 5h16v11H9l-5 4z"]];
let db={items:[],claims:[]},me="a",view="lost",form="lost",open=null,cat="",q="";
try{const s=JSON.parse(localStorage.getItem("amana"));if(s&&s.items&&s.claims)db=s}catch{}
const save=()=>{try{localStorage.setItem("amana",JSON.stringify(db));return true}catch{return false}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const say=t=>{$("#toast").textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>$("#toast").textContent="",2500)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const find=id=>db.items.find(i=>i.id===id);

const ref=i=>"AM-"+i.id.slice(-4).toUpperCase();
function ago(w){const m=(new Date(w)-Date.now())/6e4,a=Math.abs(m),f=new Intl.RelativeTimeFormat("ar-MA",{numeric:"auto"});return a<60?f.format(Math.round(m),"minute"):a<1440?f.format(Math.round(m/60),"hour"):f.format(Math.round(m/1440),"day")}
const words=i=>[i.title,i.color,i.place].join(" ").toLowerCase().split(/\s+/).filter(w=>w.length>2);
const matches=i=>db.items.filter(f=>f.kind!==i.kind&&f.cat===i.cat&&f.by!==i.by&&!f.done).map(f=>[f,words(i).filter(w=>words(f).includes(w)).length]).filter(x=>i.cat!=="other"||x[1]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);
const returned=u=>db.items.filter(i=>i.done&&(i.kind==="found"?i.by===u:db.claims.some(c=>c.item===i.id&&c.st==="ok"&&c.by===u))).length;
function card(i,full){
const match=i.by===me&&!i.done&&matches(i).length;
return `<article class="card ticket"><div class="stub"><span class="tag ${i.kind==="found"?"f":""}">${i.done?"تم التسليم":i.kind==="found"?"وجدته":"ضائع"} · ${cats[i.cat]}${i.by==="d"?" · نداء المندوب":""}</span><bdi class="mute">${ref(i)}</bdi></div>
<h3>${esc(i.title)}</h3>${i.photo?`<img src="${esc(i.photo)}" alt="صورة ${esc(i.title)}">`:""}
<div class="mute">${i.color?"اللون أو الماركة: "+esc(i.color):""}</div>${i.secret&&i.by===me?`<div class="mute">علامتك السرية: ${esc(i.secret)}</div>`:""}
<div class="mute">${i.kind==="lost"?"آخر مكان: ":"وجد في: "}${esc(i.place)} · <bdi>${esc(full?i.when.replace("T"," "):ago(i.when))}</bdi> · نشره ${names[i.by]}${returned(i.by)?" ★\u00a0أمين\u00a0"+returned(i.by):""}${i.group?" · "+esc(i.group):""}</div>
${i.kind==="found"?`<div class="mute">${i.holder==="admin"?"هو عند الإدارة"+(i.office?": "+esc(i.office):""):"هو عند من وجده"}</div>`:""}
${match?'<p class="tag f">هناك تطابق محتمل، افتح التفاصيل.</p>':""}
${full?"":`<p><button data-open="${i.id}">التفاصيل</button></p>`}</article>`}

function list(){
const r=db.items.filter(i=>i.kind===view&&(!cat||i.cat===cat)&&(i.title+" "+i.place).toLowerCase().includes(q.toLowerCase())).reverse();
return r.map(i=>card(i)).join("")||'<div class="card">لا توجد إعلانات هنا بعد.</div>'}

function claimBox(c){
const i=find(c.item),owner=i.by===me,other=db.claims.some(x=>x.item===c.item&&x.st==="ok");
const step=c.st!=="ok"?1:i.done?3:2;
let h=`<div class="card"><h3>${esc(i.title)}</h3>${c.st==="no"?"":`<ol class="steps">${["طلب","قبول","تسليم"].map((t,n)=>`<li class="${n<step?"on":""}">${t}</li>`).join("")}</ol>`}<div class="mute">طلب من ${names[c.by]}</div><p>${i.kind==="found"?"العلامة المميزة":"رسالة من وجده"}: ${esc(c.mark)}</p>`;
if(c.st==="wait")h+=owner?`<div class="row">${other?"":`<button class="gold" data-ok="${c.id}">قبول</button>`}<button data-no="${c.id}">رفض</button></div>`:"<p>في انتظار الرد.</p>";
if(c.st==="no")h+="<p>تم رفض الطلب.</p>";
if(c.st==="ok"){h+=c.msgs.map(m=>`<p><b>${names[m.by]}:</b> ${esc(m.t)}</p>`).join("");
h+=i.done?'<p class="tag f">تم التسليم، وأغلقت المحادثة.</p>':`<form data-chat="${c.id}"><input name="t" required maxlength="300" aria-label="رسالة" placeholder="اتفقا على مكان عمومي في الجامعة"><button>إرسال</button></form><p>${c.conf.includes(me)?"أكدت، في انتظار الطرف الآخر.":`<button class="gold" data-done="${c.id}">أؤكد التسليم</button>`}</p>`}
return h+"</div>"}

function render(){
let h="";
const lost=view==="lost";if(lost||view==="found")h=`<h2>${lost?"أشياء ضائعة":"وجدته"}</h2><button class="gold" data-add="${view}">${lost?"ضاع لي شيء":"وجدت شيئا"}</button>${db.items.some(i=>i.done)?`<p class="tag f">أمانات رجعت لأصحابها: ${db.items.filter(i=>i.done).length}</p>`:""}<p><input id="q" type="search" aria-label="بحث" placeholder="ابحث بالاسم أو المكان" value="${esc(q)}"></p><div class="row">${[["","الكل"],...Object.entries(cats)].map(([k,v])=>`<button data-cat="${k}" aria-pressed="${cat===k}">${v}</button>`).join("")}</div><div id="list">${list()}</div>`;
if(view==="delegate")h=`<h2>قسم المندوب</h2><p class="mute">نداءات الأشياء التي وجدها المندوب أو سلمتها له الإدارة.</p>${me==="d"?'<button class="gold" data-add="found">نداء جديد</button>':""}${db.items.filter(i=>i.by==="d").reverse().map(i=>card(i)).join("")||'<div class="card">لا يوجد أي نداء بعد.</div>'}`;
if(view==="add"){const l=form==="lost",field=(label,name,extra="")=>`<label>${label}<input name="${name}" maxlength="120" ${extra}></label>`;
h=`<p><button data-go="${form}">رجوع</button></p><h2>${l?"إعلان عن شيء ضائع":me==="d"?"نداء عن شيء موجود":"إعلان عن شيء موجود"}</h2><form id="add"><input type="hidden" name="kind" value="${form}">
<label>النوع<select name="cat">${Object.entries(cats).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>
${field(l?"ماذا ضاع؟":"ماذا وجدت؟","title","required")}${field("اللون أو الماركة","color")}
${field(l?"آخر مكان رأيته فيه":"أين وجدته؟","place","required")}
${field(l?"متى رأيته آخر مرة؟":"متى وجدته؟","when",`type="datetime-local" required max="${new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16)}"`)}
${l?field("علامة مميزة سرية (تظهر لك وحدك)","secret"):`<label>أين هو الآن<select name="holder"><option value="me">عندي</option><option value="admin">عند الإدارة</option></select></label>${field("أي مكتب؟ (إن كان عند الإدارة)","office")}${me==="d"?field("الشعبة أو الفوج","group"):""}`}
<label>${l?"صورة قديمة له (اختيارية)":"صورة الشيء (اختيارية)"}<input name="photo" type="file" accept="image/*"></label>
<p class="mute">لا تكتب أرقاما أو مبالغ. صور البطاقات والوثائق تطمس، والنقود لا تنشر صورتها.</p><button class="gold">انشر</button></form>`}
if(view==="item"){const i=find(open),mine=db.claims.filter(c=>c.item===open&&(c.by===me||i.by===me));
h=`<p><button data-go="${i.kind}">رجوع</button></p>${card(i,true)}<div class="row"><button data-share="${i.id}">مشاركة</button>${i.by===me?`<button data-del="${i.id}">حذف إعلاني</button>`:""}</div>${i.by===me&&!i.done&&matches(i).length?"<h2>تطابقات محتملة</h2>"+matches(i).map(m=>card(m)).join(""):""}${mine.map(claimBox).join("")}`;
if(i.by!==me&&!i.done&&!mine.length)h+=`<form id="claim" class="card"><label>${i.kind==="found"?"علامة لا تظهر في الصورة":"أين وجدته وكيف يبدو؟"}<input name="mark" required minlength="4" maxlength="200"></label><button class="gold">${i.kind==="found"?"هذا لي":"وجدته"}</button></form>`}
if(view==="mine")h="<h2>طلباتي</h2>"+(db.claims.filter(c=>c.by===me||find(c.item).by===me).map(claimBox).join("")||'<div class="card">لا توجد طلبات بعد.</div>');
$("#app").innerHTML=h;
$("nav").innerHTML=tabs.map(([k,v,p])=>`<button data-go="${k}" aria-pressed="${view===k}">${icon(p)}${v}</button>`).join("")}

function photo(file,hide){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();
im.onload=()=>{const w=hide?16:Math.min(700,im.width),c=document.createElement("canvas");c.width=w;c.height=Math.max(1,Math.round(im.height*w/im.width));c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL("image/jpeg",.7))};
im.onerror=no;im.src=u})}

document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
if(d.add){form=d.add;view="add";render();scrollTo(0,0)}
else if(d.go){if(d.go!==view){cat="";q=""}view=d.go;render();scrollTo(0,0)}
else if(d.open){open=d.open;view="item";render();scrollTo(0,0)}
else if(d.share){const i=find(d.share),text=`أمانة ${ref(i)}: ${i.kind==="found"?"وجدته":"ضائع"}، ${i.title}، ${i.place}`;
if(navigator.share)navigator.share({text,url:location.href}).catch(()=>{});else Promise.resolve().then(()=>navigator.clipboard.writeText(text+" "+location.href)).then(()=>say("نسخ النص")).catch(()=>say("تعذر النسخ"))}
else if(d.del){if(!d.sure){b.dataset.sure=1;b.textContent="اضغط مرة أخرى للحذف";return}const k=find(d.del).kind;db.items=db.items.filter(i=>i.id!==d.del);db.claims=db.claims.filter(c=>c.item!==d.del);save();view=k;render();say("تم حذف الإعلان")}
else if("cat" in d){cat=d.cat;render()}
else if(d.ok||d.no||d.done){const c=db.claims.find(x=>x.id===(d.ok||d.no||d.done));
if(d.ok)c.st="ok";if(d.no)c.st="no";
if(d.done&&!c.conf.includes(me)){c.conf.push(me);if(c.conf.length===2)find(c.item).done=true}
save();render()}});

document.addEventListener("input",e=>{if(e.target.id==="q"){q=e.target.value;$("#list").innerHTML=list()}});
$("#who").onchange=e=>{me=e.target.value;view=view==="found"?"found":"lost";render()};

document.addEventListener("submit",async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));
if(f.id==="add"){if(!v.title.trim()||!v.place.trim())return say("اكتب الوصف والمكان");
const btn=f.querySelector("button");btn.disabled=true;let img="";
try{if(v.photo.size&&v.cat!=="money")img=await photo(v.photo,["card","id","papers"].includes(v.cat))}catch{btn.disabled=false;return say("تعذرت قراءة الصورة، اختر صورة أخرى")}
db.items.push({...v,id:uid(),by:me,photo:img});
if(!save()){db.items.pop();btn.disabled=false;return say("الذاكرة ممتلئة، انشر بلا صورة")}
view=v.kind;cat="";q="";render();say("تم النشر")}
else if(f.id==="claim"){if(v.mark.trim().length<4)return say("اكتب علامة أوضح");db.claims.push({id:uid(),item:open,by:me,mark:v.mark,st:"wait",msgs:[],conf:[]});save();render();say("تم إرسال الطلب")}
else if(f.dataset.chat&&v.t.trim()){db.claims.find(x=>x.id===f.dataset.chat).msgs.push({by:me,t:v.t});save();render()}});
render();
