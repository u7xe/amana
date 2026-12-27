const $=s=>document.querySelector(s);
const cats={card:"بطاقة طالب",id:"بطاقة وطنية أو بنكية",money:"نقود",papers:"وثائق",phone:"هاتف",other:"شيء آخر"};
const icon=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const tabs=[["lost","ضائع","M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l4 4"],["found","وجدته","M4 12l5 5L20 6"],["delegate","المندوب","M4 10v4h3l9 5V5l-9 5zM19 9v6"],["mine","طلباتي","M4 5h16v11H9l-5 4z"]];
const sb=supabase.createClient("https://egekufteykxvgpgxwmbd.supabase.co","sb_publishable_Ah9Y4m6a4_E0Mp1TNJqa-Q_umoHLfoM");
let db={items:[],claims:[]},names={},dels=new Set(),pend=[],me=null,my=null,isDel=false,view="lost",form="lost",open=null,cat="",q="";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const say=t=>{$("#toast").textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>$("#toast").textContent="",2500)};
const find=id=>db.items.find(i=>i.id===id);
const catIcon={card:"M3 6h18v12H3zM7 10h4M7 14h10",id:"M3 6h18v12H3zM3 10h18",money:"M3 7h18v10H3zM12 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4",papers:"M6 3h9l4 4v14H6zM9 12h7M9 16h7",phone:"M7 3h10v18H7zM11 18h2",other:"M14 7a4 4 0 1 1-4 4L4 17v3h3l6-6"};
const ref=i=>"AM-"+i.id.slice(-4).toUpperCase();
function ago(w){const m=(new Date(w)-Date.now())/6e4,a=Math.abs(m),f=new Intl.RelativeTimeFormat("ar-MA",{numeric:"auto"});return a<60?f.format(Math.round(m),"minute"):a<1440?f.format(Math.round(m/60),"hour"):f.format(Math.round(m/1440),"day")}
const words=i=>[i.title,i.color,i.place].join(" ").toLowerCase().split(/\s+/).filter(w=>w.length>2);
const matches=i=>db.items.filter(f=>f.kind!==i.kind&&f.cat===i.cat&&f.by!==i.by&&!f.done).map(f=>[f,words(i).filter(w=>words(f).includes(w)).length]).filter(x=>i.cat!=="other"||x[1]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);
const returned=u=>db.items.filter(i=>i.done&&i.finder===u).length;
function card(i,full){
const match=i.by===me&&!i.done&&matches(i).length;
return `<article class="card ticket ${i.kind}"><div class="stub">${icon(catIcon[i.cat])}<span class="tag ${i.kind==="found"?"f":""}">${i.done?"تم التسليم":i.kind==="found"?"وجدته":"ضائع"} · ${cats[i.cat]}${dels.has(i.by)?" · نداء المندوب":""}</span><bdi class="mute">${ref(i)}</bdi></div>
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
if(c.st==="ok"){h+='<p class="mute">للأمان: تلاقيا في مكان عمومي داخل الجامعة ولا ترسلا أي مال.</p>';h+=c.msgs.map(m=>`<p><b>${names[m.by]}:</b> ${esc(m.t)}</p>`).join("");
h+=i.done?'<p class="tag f">تم التسليم، وأغلقت المحادثة.</p>':`<form data-chat="${c.id}"><input name="t" required maxlength="300" aria-label="رسالة" placeholder="اتفقا على مكان عمومي في الجامعة"><button>إرسال</button></form><p>${c.conf.includes(me)?"أكدت، في انتظار الطرف الآخر.":`<button class="gold" data-done="${c.id}">أؤكد التسليم</button>`}</p>`}
return h+"</div>"}

const count=k=>k==="mine"?db.claims.filter(c=>c.st==="wait"&&find(c.item)?.by===me).length:k==="delegate"&&isDel?pend.length:0;
function render(){
let h="";
const lost=view==="lost";if(lost||view==="found"){const back=db.items.filter(i=>i.done).length;h=`<section class="hero ${view}"><h2>${lost?"ضاع لك شيء؟":"وجدت شيئا؟"}</h2><p>${lost?"انشره الآن ليساعدك الطلبة.":"انشره ليصل إلى صاحبه."}${back?" رجعت "+back+" أمانة حتى الآن.":""}</p><button data-add="${view}">${lost?"ضاع لي شيء":"وجدت شيئا"}</button></section><p><input id="q" type="search" aria-label="بحث" placeholder="ابحث بالاسم أو المكان" value="${esc(q)}"></p><div class="chips">${[["","الكل"],...Object.entries(cats)].map(([k,v])=>`<button data-cat="${k}" aria-pressed="${cat===k}">${v}</button>`).join("")}</div><div id="list">${list()}</div>`}
if(view==="delegate")h=`<h2>قسم المندوب</h2>${waiting()}<p class="mute">نداءات الأشياء التي وجدها المندوب أو سلمتها له الإدارة.</p>${isDel?'<button class="gold" data-add="found">نداء جديد</button>':""}${db.items.filter(i=>dels.has(i.by)).reverse().map(i=>card(i)).join("")||'<div class="card">لا يوجد أي نداء بعد.</div>'}`;
if(view==="add"){const l=form==="lost",field=(label,name,extra="")=>`<label>${label}<input name="${name}" maxlength="120" ${extra}></label>`;
h=`<p><button data-go="${form}">رجوع</button></p><h2>${l?"إعلان عن شيء ضائع":isDel?"نداء عن شيء موجود":"إعلان عن شيء موجود"}</h2><form id="add"><input type="hidden" name="kind" value="${form}">
<label>النوع<select name="cat">${Object.entries(cats).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>
${field(l?"ماذا ضاع؟":"ماذا وجدت؟","title","required")}${field("اللون أو الماركة","color")}
${field(l?"آخر مكان رأيته فيه":"أين وجدته؟","place",'required list="places"')}<datalist id="places">${["المكتبة","المدرج","المقصف","قاعة الدروس","الإدارة","محطة الحافلة"].map(p=>`<option value="${p}">`).join("")}</datalist>
${field(l?"متى رأيته آخر مرة؟":"متى وجدته؟","when",`type="datetime-local" required max="${new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16)}"`)}
${l?field("علامة مميزة سرية (تظهر لك وحدك)","secret"):`<label>أين هو الآن<select name="holder"><option value="me">عندي</option><option value="admin">عند الإدارة</option></select></label>${field("أي مكتب؟ (إن كان عند الإدارة)","office")}${isDel?field("الشعبة أو الفوج","group"):""}`}
<label>${l?"صورة قديمة له (اختيارية)":"صورة الشيء (اختيارية)"}<input name="photo" type="file" accept="image/*"></label><img id="preview" alt="معاينة الصورة" hidden>
<p class="mute">لا تكتب أرقاما أو مبالغ. صور البطاقات والوثائق تطمس، والنقود لا تنشر صورتها.</p><button class="gold">انشر</button></form>`}
if(view==="item"){const i=find(open),mine=db.claims.filter(c=>c.item===open&&(c.by===me||i.by===me));
h=`<p><button data-go="${i.kind}">رجوع</button></p>${card(i,true)}<div class="row"><button data-share="${i.id}">مشاركة</button>${i.by===me?`<button data-del="${i.id}">حذف إعلاني</button>`:""}</div>${i.by===me&&!i.done&&matches(i).length?"<h2>تطابقات محتملة</h2>"+matches(i).map(m=>card(m)).join(""):""}${mine.map(claimBox).join("")}`;
if(i.by!==me&&!i.done&&!mine.length)h+=`<form id="claim" class="card"><label>${i.kind==="found"?"علامة لا تظهر في الصورة":"أين وجدته وكيف يبدو؟"}<input name="mark" required minlength="4" maxlength="200"></label><button class="gold">${i.kind==="found"?"هذا لي":"وجدته"}</button></form>`}
if(view==="mine")h=(db.items.some(i=>i.by===me)?"<h2>إعلاناتي</h2>"+db.items.filter(i=>i.by===me).reverse().map(i=>card(i)).join(""):"")+"<h2>طلباتي</h2>"+(db.claims.filter(c=>c.by===me||find(c.item).by===me).map(claimBox).join("")||'<div class="card">لا توجد طلبات بعد.</div>');
$("#app").innerHTML=h;
$("nav").innerHTML=tabs.map(([k,v,p])=>`<button data-go="${k}" aria-pressed="${view===k}">${icon(p)}${v}${count(k)?`<span class="badge">${count(k)}</span>`:""}</button>`).join("")}

function photo(file,hide){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();
im.onload=()=>{const w=hide?16:Math.min(700,im.width),c=document.createElement("canvas");c.width=w;c.height=Math.max(1,Math.round(im.height*w/im.width));c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(ok,"image/jpeg",.7)};
im.onerror=no;im.src=u})}

let mode="in";
const errs={user_already_exists:"هذا البريد مسجل، اختر «دخول»",invalid_credentials:"البريد أو كلمة السر غير صحيحة",email_not_confirmed:"البريد غير مؤكد",email_address_not_authorized:"طفي Confirm email في Supabase",over_email_send_rate_limit:"طفي Confirm email في Supabase ثم حاول بعد ساعة",email_address_invalid:"هذا البريد غير مقبول",signup_disabled:"التسجيل مغلق في Supabase",weak_password:"اختر كلمة سر أقوى"};
const local=t=>new Date(new Date(t)-new Date(t).getTimezoneOffset()*6e4).toISOString().slice(0,16);
const waiting=()=>isDel&&pend.length?pend.map(p=>`<div class="card row">${names[p.id]}<button class="gold" data-verify="${p.id}">توثيق</button></div>`).join(""):"";
async function run(p){const{error}=await p;if(error)say("تعذر تنفيذ العملية");return !error}
async function load(){
const r=await Promise.all(["profiles","items","item_secrets","claims","messages"].map(t=>sb.from(t).select("*")));
if(r.some(x=>x.error)){say("تعذر الاتصال");return false}
const[p,i,sec,c,m]=r.map(x=>x.data);
names={};p.forEach(x=>names[x.id]=esc(x.name));dels=new Set(p.filter(x=>x.role==="delegate").map(x=>x.id));
my=p.find(x=>x.id===me);isDel=my?.role==="delegate"&&my.verified;pend=p.filter(x=>!x.verified&&x.id!==me);
const paths=i.map(x=>x.photo).filter(Boolean),urls={};
if(paths.length){const{data}=await sb.storage.from("photos").createSignedUrls(paths,3600);data?.forEach(x=>urls[x.path]=x.signedUrl)}
i.sort((x,y)=>x.happened<y.happened?-1:1);
db={items:i.map(x=>({...x,by:x.owner,when:local(x.happened),group:x.grp,path:x.photo,photo:urls[x.photo],secret:sec.find(s=>s.item_id===x.id)?.secret})),
claims:c.map(x=>({...x,item:x.item_id,msgs:m.filter(y=>y.claim_id===x.id).sort((x,y)=>x.id-y.id)}))};return true}
function gate(){$("nav").hidden=!my?.verified;$("#out").hidden=!me;
if(!me){const up=mode==="up";$("#app").innerHTML=`<h2>مرحبا بك في أمانة</h2><div class="row"><button type="button" data-mode="in" aria-pressed="${!up}">دخول</button><button type="button" data-mode="up" aria-pressed="${up}">حساب جديد</button></div><form id="auth" class="card" novalidate>${up?'<label>الاسم<input name="name" maxlength="40" autocomplete="name"></label>':""}<label>البريد<input name="email" type="email" autocomplete="email"></label><label>كلمة السر (8 على الأقل)<input name="password" type="password" autocomplete="${up?"new-password":"current-password"}"></label><p id="err" class="tag f" role="alert"></p><button class="gold">${up?"إنشاء الحساب":"دخول"}</button></form>`;return true}
if(!my?.verified){$("#app").innerHTML='<h2>حسابك ينتظر توثيق المندوب</h2><button data-go="lost">تحديث</button>';return true}}
async function refresh(){if(me&&!await load())return;if(gate())return;if(view==="item"&&!find(open))view="lost";render()}
document.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b||b.type==="submit"&&b.form)return;const d=b.dataset;
if(b.id==="out"){await sb.auth.signOut();return location.reload()}
if(d.mode){mode=d.mode;gate()}
else if(d.add){form=d.add;view="add";render();scrollTo(0,0)}
else if(d.go){if(d.go!==view){cat="";q=""}view=d.go;scrollTo(0,0);await refresh()}
else if(d.open){open=d.open;view="item";scrollTo(0,0);await refresh()}
else if("cat" in d){cat=d.cat;render()}
else if(d.share){const i=find(d.share),text=`أمانة ${ref(i)}: ${i.kind==="found"?"وجدته":"ضائع"}، ${i.title}، ${i.place}`;
if(navigator.share)navigator.share({text,url:location.href}).catch(()=>{});else navigator.clipboard?.writeText(text+" "+location.href).then(()=>say("نسخ النص"))}
else if(d.del){if(!d.sure){d.sure=1;b.textContent="اضغط مرة أخرى للحذف";return}const i=find(d.del);
if(await run(sb.from("items").delete().eq("id",i.id))){if(i.path)await sb.storage.from("photos").remove([i.path]);view=i.kind;await refresh();say("تم الحذف")}}
else if(d.ok||d.no){if(await run(sb.rpc("answer_claim",{c:d.ok||d.no,ok:!!d.ok})))await refresh()}
else if(d.done){if(await run(sb.rpc("confirm_claim",{c:d.done})))await refresh()}
else if(d.verify){if(await run(sb.rpc("verify_user",{u:d.verify})))await refresh()}});
const root=document.documentElement;
try{const t=localStorage.getItem("amana-theme");if(t)root.dataset.theme=t}catch{}
$("#theme").onclick=()=>{const dark=root.dataset.theme?root.dataset.theme==="dark":matchMedia("(prefers-color-scheme:dark)").matches;root.dataset.theme=dark?"light":"dark";try{localStorage.setItem("amana-theme",root.dataset.theme)}catch{}};
document.addEventListener("change",e=>{if(e.target.name!=="photo")return;const f=e.target.files[0],p=$("#preview");p.hidden=!f;if(f)p.src=URL.createObjectURL(f)});
document.addEventListener("input",e=>{if(e.target.id==="q"){q=e.target.value;$("#list").innerHTML=list()}});
document.addEventListener("submit",async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),btn=e.submitter||f.querySelector("button");btn.disabled=true;
try{if(f.id==="auth"){const up=mode==="up",fail=t=>{$("#err").textContent=t},c={email:v.email.trim(),password:v.password};
if(up&&v.name.trim().length<2)return fail("اكتب اسمك");
if(!/^\S+@\S+\.\S+$/.test(c.email))return fail("اكتب بريدا صحيحا");
if(c.password.length<8)return fail("كلمة السر قصيرة: 8 أحرف على الأقل");
fail("لحظة...");
const{data,error}=up?await sb.auth.signUp({...c,options:{data:{name:v.name.trim()}}}):await sb.auth.signInWithPassword(c);
if(error)return fail(errs[error.code]||"خطأ: "+(error.code||error.message));
if(!data.session)return fail("يلزم تأكيد البريد. طفي Confirm email في Supabase");
me=data.user.id;await refresh()}
else if(f.id==="add"){if(!v.title.trim()||!v.place.trim())return say("اكتب الوصف والمكان");
let path=null;if(v.photo.size&&v.cat!=="money"){const blob=await photo(v.photo,["card","id","papers"].includes(v.cat));path=`${me}/${crypto.randomUUID()}.jpg`;
if(!await run(sb.storage.from("photos").upload(path,blob,{contentType:"image/jpeg"})))return}
const{data,error}=await sb.from("items").insert({kind:v.kind,cat:v.cat,title:v.title,color:v.color,place:v.place,happened:new Date(v.when).toISOString(),holder:v.holder,office:v.office,grp:v.group||null,photo:path}).select("id").single();
if(error)return say("تعذر النشر");if(v.secret)await run(sb.from("item_secrets").insert({item_id:data.id,secret:v.secret}));
view=v.kind;cat="";q="";await refresh();say("تم النشر")}
else if(f.id==="claim"){if(v.mark.trim().length<4)return say("اكتب علامة أوضح");if(await run(sb.from("claims").insert({item_id:open,mark:v.mark}))){await refresh();say("تم إرسال الطلب")}}
else if(f.dataset.chat&&v.t.trim()){if(await run(sb.from("messages").insert({claim_id:f.dataset.chat,t:v.t})))await refresh()}}
catch{say("وقع خطأ، حاول مرة أخرى")}finally{btn.disabled=false}});
setInterval(()=>{if(me&&["mine","item"].includes(view)&&!document.activeElement.matches("input")&&!document.querySelector("[data-sure]"))refresh()},15000);
sb.auth.getSession().then(({data})=>{me=data.session?.user.id||null;refresh()});
