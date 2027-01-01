const $=s=>document.querySelector(s);
$("#app").style.paddingBottom="110px";
const cats={card:"بطاقة طالب",id:"بطاقة وطنية أو بنكية",money:"نقود",papers:"وثائق",phone:"هاتف",other:"أشياء أخرى"};
const icon=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const tabs=[["lost","ضائع","M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l4 4"],["found","وجدته","M4 12l5 5L20 6"],["mine","طلباتي","M4 5h16v11H9l-5 4z"]];
const sb=supabase.createClient("https://egekufteykxvgpgxwmbd.supabase.co","sb_publishable_Ah9Y4m6a4_E0Mp1TNJqa-Q_umoHLfoM");
let db={items:[],claims:[]},names={},pend=[],me=null,my=null,view="lost",form="lost",open=null,cat="",q="";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const say=t=>{$("#toast").textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>$("#toast").textContent="",2500)};
const find=id=>db.items.find(i=>i.id===id);
const catIcon={card:"M3 6h18v12H3zM7 10h4M7 14h10",id:"M3 6h18v12H3zM3 10h18",money:"M3 7h18v10H3zM12 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4",papers:"M6 3h9l4 4v14H6zM9 12h7M9 16h7",phone:"M7 3h10v18H7zM11 18h2",other:"M14 7a4 4 0 1 1-4 4L4 17v3h3l6-6"};
const ref=i=>"AM-"+i.id.slice(-4).toUpperCase();
function ago(w){const m=(new Date(w)-Date.now())/6e4,a=Math.abs(m),f=new Intl.RelativeTimeFormat("ar-MA",{numeric:"auto"});return a<60?f.format(Math.round(m),"minute"):a<1440?f.format(Math.round(m/60),"hour"):f.format(Math.round(m/1440),"day")}
const words=i=>[i.title,i.color,i.place].join(" ").toLowerCase().split(/\s+/).filter(w=>w.length>2);
const matches=i=>db.items.filter(f=>f.kind!==i.kind&&f.cat===i.cat&&f.by!==i.by&&!f.done).map(f=>[f,words(i).filter(w=>words(f).includes(w)).length]).filter(x=>i.cat!=="other"||x[1]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);
const returned=u=>extra.returned.filter(x=>x.recipient_id===u).length;
function card(i,full){
const match=i.by===me&&!i.done&&matches(i).length;
return `<article class="card ticket ${i.kind}"><div class="stub">${icon(catIcon[i.cat])}<span class="tag ${i.kind==="found"?"f":""}">${i.done?"تم التسليم":i.kind==="found"?"وجدته":"ضائع"} · ${cats[i.cat]}</span><bdi class="mute">${ref(i)}</bdi></div>
<h3>${esc(i.title)}</h3>${i.photo?`<img src="${esc(i.photo)}" alt="صورة ${esc(i.title)}">`:""}${full?(i.extra||[]).map(u=>`<img src="${esc(u)}" alt="صورة إضافية">`).join(""):""}
<div class="mute">${i.color?"اللون أو الماركة: "+esc(i.color):""}</div>${i.secret&&i.by===me?`<div class="mute">علامتك السرية: ${esc(i.secret)}</div>`:""}
<div class="mute">${i.kind==="lost"?"آخر مكان: ":"وجد في: "}${esc([i.area,i.place].filter(Boolean).join("، "))} · <bdi>${esc(full?i.when.replace("T"," "):ago(i.when))}</bdi> · ${i.by===me?"إعلانك":"إعلان طالب"} · نشره <button type="button" class="profile-link" data-profile="${i.by}">${i.by===me?"أنت":names[i.by]}</button>${returned(i.by)?" ★\u00a0أمين\u00a0"+returned(i.by):""}${i.group?" · "+esc(i.group):""}</div>
${i.kind==="found"?`<div class="mute">${i.holder==="admin"?"هو عند الإدارة"+(i.office?": "+esc(i.office):""):"هو عند من وجده"}</div>`:""}
${match?'<p class="tag f">هناك تطابق محتمل، افتح التفاصيل.</p>':""}
${full?"":`<p><button data-open="${i.id}">التفاصيل</button></p>`}</article>`}

const areas=["مدرج","قاعة","مكتبة","مقصف","ملعب","إدارة","خارج المباني"];
let F={area:"",days:"",done:""},limit=20,extra={people:[],fac:[],rep:[],log:[]};
const opts=(list,sel,first)=>`<option value="">${first}</option>`+list.map(x=>`<option value="${esc(x)}" ${x===sel?"selected":""}>${esc(x)}</option>`).join("");
const pick=(k,list,first)=>`<select data-f="${k}" aria-label="${first}">${opts(list,F[k],first)}</select>`;
function list(){
const r=db.items.filter(i=>i.kind===view&&i.done===!!F.done&&(!cat||i.cat===cat)&&(!F.area||i.area===F.area)&&(!F.days||Date.now()-new Date(i.happened)<F.days*864e5)&&[i.title,i.color,i.place].join(" ").toLowerCase().includes(q.toLowerCase())).reverse();
return r.slice(0,limit).map(i=>card(i)).join("")+(r.length>limit?'<p><button data-more="1">عرض المزيد</button></p>':"")||'<div class="card">لا توجد إعلانات بهذه المواصفات.</div>'}
function dash(){const n=f=>db.items.filter(f).length;
return `<div class="card">ضائع: <b>${n(i=>i.kind==="lost"&&!i.done)}</b>، وجد: <b>${n(i=>i.kind==="found"&&!i.done)}</b>، رجع: <b>${extra.returned.length}</b>${extra.rat.length?"، التقييم: <b>"+(extra.rat.reduce((t,x)=>t+x.stars,0)/extra.rat.length).toFixed(1)+"</b> من 5":""}</div>
<h3>الحسابات</h3>${extra.people.filter(p=>p.id!==me).map(p=>`<div class="card row">${names[p.id]}<span class="mute">${p.role==="admin"?"مسؤول":p.suspended?"موقوف":"طالب"}</span>${my.role==="admin"?`<button data-suspend="${p.id}" data-s="${p.suspended?"":1}">${p.suspended?"رفع الإيقاف":"إيقاف"}</button><button data-kill="${p.id}">حذف الحساب</button>`:""}</div>`).join("")}
<h3>التبليغات</h3>${[...new Set(extra.rep.map(x=>x.item_id))].map(id=>find(id)?card(find(id)):"").join("")||'<p class="mute">لا توجد.</p>'}

<h3>سجل العمليات</h3>${extra.log.map(l=>`<div class="mute">${names[l.actor]||""}: ${{"items delete":"حذف إعلانا","claims update":"رد على طلب","profiles update":"غير حساب"}[l.action]||esc(l.action)} <bdi>${ago(l.at)}</bdi></div>`).join("")}`}
function claimBox(c){
const i=find(c.item);if(!i)return "";const owner=i.by===me,other=db.claims.some(x=>x.item===c.item&&x.st==="ok");
const step=c.st!=="ok"?1:i.done?3:2;
let h=`<div class="card"><h3>${esc(i.title)}</h3>${c.st==="no"?"":`<ol class="steps">${["طلب","قبول","تسليم"].map((t,n)=>`<li class="${n<step?"on":""}">${t}</li>`).join("")}</ol>`}<div class="mute">طلب من ${names[c.by]}</div><p>${i.kind==="found"?"العلامة المميزة":"رسالة من وجده"}: ${esc(c.mark)}</p>`;
if(c.st==="wait")h+=owner?`<div class="row">${other?"":`<button class="gold" data-ok="${c.id}">قبول</button>`}<button data-no="${c.id}">رفض</button></div>`:"<p>في انتظار الرد.</p>";
if(c.st==="no")h+="<p>تم رفض الطلب.</p>";
if(c.st==="ok"){h+='<p class="mute">للأمان: تلاقيا في مكان عمومي داخل الجامعة ولا ترسلا أي مال.</p>';h+=c.msgs.map(m=>`<div class="chat-message ${m.by===me?"chat-outgoing":"chat-incoming"}"><span class="chat-sender">${m.by===me?"رسالتك · مرسلة":"رسالة الطالب · مستلمة"}${m.by!==me?" — "+names[m.by]:""}</span><p>${esc(m.t)}</p></div>`).join("");
h+=i.done?'<p class="tag f">تم التسليم، وأغلقت المحادثة.</p>'+(extra.rat.some(x=>x.claim_id===c.id&&x.by===me)?'<p class="mute">شكرا على تقييمك.</p>':`<p>كيف كانت تجربة الاسترجاع؟</p><div class="row">${[1,2,3,4,5].map(n=>`<button data-rate="${c.id}" data-stars="${n}" aria-label="${n} من 5">${n} ★</button>`).join("")}</div>`):`<form data-chat="${c.id}"><input name="t" required maxlength="300" aria-label="رسالة" placeholder="اتفقا على مكان عمومي في الجامعة"><button>إرسال</button></form><p>${c.conf.includes(me)?"أكدت، في انتظار الطرف الآخر.":`<button class="gold" data-done="${c.id}">أؤكد التسليم</button>`}</p>`}
return h+"</div>"}

const count=k=>k==="mine"?db.claims.filter(c=>c.st==="wait"&&find(c.item)?.by===me).length+msgs().filter(m=>m.by!==me&&m.id>seen()).length :0;
const msgs=()=>db.claims.flatMap(c=>c.msgs),seen=()=>+localStorage.getItem("amana-seen")||0;
function render(){if(view==="mine"||view==="item"||view==="profile")try{localStorage.setItem("amana-seen",Math.max(seen(),...msgs().map(m=>m.id)))}catch{}
let h="";
const lost=view==="lost";
if(lost||view==="found"){
const openItems=db.items.filter(i=>i.kind===view&&!i.done&&(!cat||i.cat===cat)&&(!F.faculty||i.faculty===F.faculty)&&[i.title,i.color,i.place,i.faculty].join(" ").toLowerCase().includes(q.toLowerCase())).sort((a,b)=>new Date(b.happened)-new Date(a.happened));
const back=extra.returned.length;
h=`<section class="search-panel"><button class="search-submit" type="button" data-search="1">بحث　⌕</button><select data-f="cat" aria-label="التصنيفات">${`<option value="">كل التصنيفات</option>`+Object.entries(cats).map(([k,v])=>`<option value="${k}" ${cat===k?"selected":""}>${v}</option>`).join("")}</select><label class="search-input"><span>⌕</span><input id="q" type="search" aria-label="بحث" placeholder="ابحث عن عنصر..." value="${esc(q)}"></label></section>
<section class="section-heading"><h2>✦ أحدث الإعلانات</h2><button data-clear="1">عرض الكل ←</button></section>
<div class="announcement-grid" id="list">${openItems.length?openItems.slice(0,limit).map(i=>card(i)).join(""):'<div class="empty-state">لا توجد إعلانات حالياً.</div>'}${openItems.length>limit?'<button data-more="1">عرض المزيد</button>':""}</div>
<section class="quick-actions">${my&&!my.suspended?'<button data-add="lost">＋ أبلغ عن شيء مفقود</button><button data-add="found">＋ أضف شيئاً وجدته</button>':""}<span>${back} أمانة تم إرجاعها لأصحابها</span></section>`;
}
if(view==="admin"&&my?.role==="admin")h=dash();
if(view==="profile"){const p=extra.people.find(x=>x.id===profileId);if(p){const posts=db.items.filter(i=>i.by===profileId);h=`<p><button type="button" data-home="1">رجوع للرئيسية</button></p><section class="card profile-card"><div class="profile-avatar">${esc((p.name||"?").trim().charAt(0))}</div><h2>${esc(p.name)}</h2><p class="mute">حساب طالب</p><p class="mute">${posts.length} إعلان · ${returned(profileId)} عملية استرجاع</p></section><h2>إعلانات ${esc(p.name)}</h2><div class="announcement-grid">${posts.filter(i=>!i.done).map(i=>card(i)).join("")||`<div class="empty-state">لا توجد إعلانات نشطة حالياً.</div>`}</div>`}else{view="lost"}}
if(view==="add"){const l=form==="lost",field=(label,name,extra="")=>`<label>${label}<input name="${name}" maxlength="120" ${extra}></label>`;
h=`<p class="row"><button data-go="${form}">رجوع للقائمة</button><button type="button" data-home="1">الرئيسية</button></p><h2>${l?"إعلان عن شيء ضائع":"إعلان عن شيء موجود"}</h2><form id="add"><input type="hidden" name="kind" value="${form}">
<label>النوع<select name="cat">${Object.entries(cats).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>
${field(l?"ماذا ضاع؟":"ماذا وجدت؟","title","required")}${field("اللون أو الماركة","color")}
<label>المرفق<select name="area">${opts(areas,"","غير محدد")}</select></label>
${field(l?"آخر مكان رأيته فيه":"أين وجدته؟","place",'required list="places"')}<datalist id="places">${["المكتبة","المدرج","المقصف","قاعة الدروس","الإدارة","محطة الحافلة"].map(p=>`<option value="${p}">`).join("")}</datalist>
<label>${l?"في أي يوم رأيته آخر مرة؟":"في أي يوم وجدته؟"}<input name="day" type="date" required value="${local(Date.now()).slice(0,10)}" max="${local(Date.now()).slice(0,10)}"></label>
<label>على أي ساعة تقريبا؟<input name="time" inputmode="decimal" dir="ltr" placeholder="3:30" maxlength="5" required></label><label>صباحا أو مساء؟<select name="ampm" required><option value="">اختر</option><option value="am">AM (صباحا)</option><option value="pm">PM (مساء)</option></select></label>
${l?field("علامة مميزة سرية (تظهر لك وحدك)","secret"):`<label>أين هو الآن<select name="holder"><option value="me">عندي</option><option value="admin">عند الإدارة</option></select></label>${field("أي مكتب؟ (إن كان عند الإدارة)","office")}${field("سؤال تحقق لمن يطلبه (اختياري)","question")}${""}`}
<label>${l?"صورة قديمة له (اختيارية)":"صور الشيء (حتى 3)"}<input name="photo" type="file" accept="image/*" multiple></label><img id="preview" alt="معاينة الصورة" hidden>
<p class="mute">لا تكتب أرقاما أو مبالغ. صور البطاقات والوثائق تطمس، والنقود لا تنشر صورتها.</p><button class="gold">انشر</button></form>`}
if(view==="edit"){const i=find(open),inp=(label,name)=>`<label>${label}<input name="${name}" maxlength="120" value="${esc(i[name]||"")}"></label>`;
h=`<p class="row"><button type="button" data-home="1">الرئيسية</button><button type="button" data-open="${i.id}">رجوع للتفاصيل</button></p><h2>تعديل الإعلان</h2><form id="edit">${inp("الوصف","title")}${inp("اللون أو الماركة","color")}<label>المرفق<select name="area">${opts(areas,i.area,"غير محدد")}</select></label>${inp("المكان","place")}${i.kind==="found"?inp("سؤال التحقق","question")+inp("المكتب","office"):""}<button class="gold">حفظ</button><button type="button" data-open="${i.id}">إلغاء</button></form>`}
if(view==="item"){const i=find(open),mine=db.claims.filter(c=>c.item===open&&(c.by===me||i.by===me));
h=`<p class="row"><button data-go="${i.kind}">رجوع للقائمة</button><button data-home="1">الرئيسية</button><button data-refresh="1">تحديث</button></p>${card(i,true)}<div id="qr"></div><div class="row"><button data-share="${i.id}">مشاركة</button>${window.QRCode?'<button data-qr="1">رمز QR</button>':""}${i.by===me&&!i.done?'<button class="gold" data-edit="1">تعديل</button>':""}${i.by!==me?`<button data-report="${i.id}">تبليغ</button>`:""}${i.by===me||my?.role==="admin"?`<button data-del="${i.id}">${i.by===me?"حذف إعلاني":"حذف الإعلان"}</button>`:""}</div>${i.by===me&&!i.done&&matches(i).length?"<h2>تطابقات محتملة</h2>"+matches(i).map(m=>card(m)).join(""):""}${mine.map(claimBox).join("")}`;
if(i.by!==me&&!i.done&&!mine.some(c=>c.st==="wait"||c.st==="ok"))h+=`<form id="claim" class="card"><label>${i.question?"سؤال التحقق: "+esc(i.question):i.kind==="found"?"علامة لا تظهر في الصورة":"أين وجدته وكيف يبدو؟"}<input name="mark" required minlength="4" maxlength="200"></label><button class="gold">${i.kind==="found"?"إرسال طلب التواصل (هذا الشيء لي)":"إرسال طلب التواصل (وجدت هذا الشيء)"}</button></form>`}
if(view==="chat"){const c=db.claims.find(x=>x.id===activeChat&&(x.by===me||find(x.item)?.by===me));if(c){const i=find(c.item),other=c.by===me?i.by:c.by;h="<p><button type=\"button\" data-chat-list=\"1\">رجوع للمحادثات</button></p><section class=\"chat-head\"><span class=\"chat-avatar\">"+esc((names[other]||"ط").trim().charAt(0))+"</span><span><b>"+(names[other]||"طالب")+"</b><small>"+esc(i?.title||"محادثة")+"</small></span></section>"+claimBox(c)}else{view="mine";h="<p>المحادثة غير متاحة.</p>"}}
if(view==="mine"){const related=db.claims.filter(c=>c.by===me||find(c.item)?.by===me),active=related.filter(c=>c.st==="ok"&&!find(c.item)?.done),pending=related.filter(c=>c.st!=="ok"||find(c.item)?.done);h=(db.items.some(i=>i.by===me)?"<h2>إعلاناتي</h2>"+db.items.filter(i=>i.by===me).reverse().map(i=>card(i)).join(""):"")+"<h2>المحادثات</h2>"+(active.length?active.map(c=>{const i=find(c.item),other=c.by===me?i.by:c.by,last=c.msgs[c.msgs.length-1];return "<button type=\"button\" class=\"chat-contact\" data-chat-open=\""+c.id+"\"><span class=\"chat-avatar\">"+esc((names[other]||"ط").trim().charAt(0))+"</span><span class=\"chat-contact-copy\"><b>"+(names[other]||"طالب")+"</b><small>"+esc(i?.title||"محادثة")+"</small><small class=\"chat-preview\">"+(last?(last.by===me?"أنت: ":"")+esc(last.t):"ابدأ المحادثة")+"</small></span></button>"}).join(""):"<div class=\"empty-state\">لا توجد محادثات بعد.</div>")+(pending.length?"<h2>طلبات بانتظار الرد</h2>"+pending.map(claimBox).join(""):"")}
if(!["add","edit","item"].includes(view))h='<div class="page-tools"><button type="button" data-refresh="1">تحديث</button><button type="button" data-home="1">الرئيسية</button></div>'+h;

$("#app").innerHTML=h;
const hero=document.querySelector(".landing-hero");if(hero)hero.hidden=!["lost","found"].includes(view);
$(".mobile-nav").innerHTML=[...tabs,...(my?.role==="admin"?[["admin","الإدارة","M3 3h18v18H3z"]]:[])].map(([k,v,p])=>`<button data-go="${k}" aria-pressed="${view===k}">${icon(p)}${v}${count(k)?`<span class="badge">${count(k)}</span>`:""}</button>`).join("");
document.querySelectorAll(".top-nav button").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.go===view)));
$("#stats").hidden=!(lost||view==="found");$("#how").hidden=!(lost||view==="found");$("#stat-items").textContent=db.items.filter(i=>!i.done).length.toLocaleString("ar-MA");$("#stat-returned").textContent=extra.returned.length.toLocaleString("ar-MA");$("#stat-claims").textContent=db.claims.length.toLocaleString("ar-MA");
}

function photo(file,hide){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();
im.onload=()=>{const w=hide?16:Math.min(700,im.width),c=document.createElement("canvas");c.width=w;c.height=Math.max(1,Math.round(im.height*w/im.width));c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(ok,"image/jpeg",.7)};
im.onerror=no;im.src=u})}

let mode="in";
let profileId=null,activeChat=null;
const errs={user_already_exists:"هذا البريد مسجل، اختر «دخول»",invalid_credentials:"البريد أو كلمة السر غير صحيحة",email_not_confirmed:"البريد غير مؤكد",email_address_not_authorized:"طفي Confirm email في Supabase",over_email_send_rate_limit:"طفي Confirm email في Supabase ثم حاول بعد ساعة",email_address_invalid:"هذا البريد غير مقبول",signup_disabled:"التسجيل مغلق في Supabase",weak_password:"اختر كلمة سر أقوى"};
const local=t=>new Date(new Date(t)-new Date(t).getTimezoneOffset()*6e4).toISOString().slice(0,16);
const waiting=()=>"";
const oops=(e,t)=>e.message?.includes("rate_limit")?"وصلت للحد المسموح، حاول لاحقا":t;
async function run(p){try{const{error}=await p;if(error){say(oops(error,"تعذر تنفيذ العملية"));return false}return true}catch{say("تعذر الاتصال، تحقق من الشبكة وحاول مجددا");return false}}
let channel,timer;
const soft=()=>{if(me&&view!=="add"&&view!=="edit"&&!document.activeElement.matches("input,select")&&![...document.querySelectorAll("#app input:not([type=search])")].some(x=>x.value)&&!document.querySelector("[data-sure]"))refresh()};
function live(){if(me&&!channel)channel=sb.channel("amana").on("postgres_changes",{event:"*",schema:"public"},()=>{clearTimeout(timer);timer=setTimeout(soft,500)}).subscribe()}
async function load(){
const r=await Promise.all(["profiles","items","item_secrets","claims","messages","faculties","reports","audit_log","ratings","return_history"].map(t=>sb.from(t).select("*")));
if(r.some(x=>x.error)){say("تعذر الاتصال");return false}
const[p,i,sec,c,m,fac,rep,log,rat,returnedRows]=r.map(x=>x.data||[]);extra={people:p,fac:fac.map(x=>x.name),rep,rat,log:log.sort((x,y)=>y.id-x.id).slice(0,10),returned:returnedRows};
names={};p.forEach(x=>names[x.id]=esc(x.name));
my=p.find(x=>x.id===me);pend=p.filter(x=>!x.verified&&x.id!==me);
 const paths=[...new Set(i.flatMap(x=>[x.photo,...(x.photos||[]) ]).filter(Boolean))],urls={};
 if(paths.length){
  const storage=sb.storage.from("photos");
  const{data,error}=await storage.createSignedUrls(paths,3600);
  if(!error&&Array.isArray(data))data.forEach(x=>{if(x.path&&x.signedUrl)urls[x.path]=x.signedUrl});
  for(const path of paths.filter(p=>!urls[p])){
   const{data:one,error:oneError}=await storage.createSignedUrl(path,3600);
   if(!oneError&&one?.signedUrl)urls[path]=one.signedUrl;
  }
 }
i.sort((x,y)=>x.happened<y.happened?-1:1);
db={items:i.map(x=>({...x,by:x.owner,when:local(x.happened),group:x.grp,path:x.photo,photo:urls[x.photo],extra:(x.photos||[]).map(p=>urls[p]).filter(Boolean),secret:sec.find(s=>s.item_id===x.id)?.secret})),
claims:c.map(x=>({...x,item:x.item_id,msgs:m.filter(y=>y.claim_id===x.id).sort((x,y)=>x.id-y.id)}))};return true}
function gate(){$(".mobile-nav").hidden=!me||my?.suspended;$("#out").hidden=!me;$(".login-link").hidden=!!me;
if(!me){const up=mode==="up";$("#app").innerHTML=`<h2>مرحبا بك في أمانة</h2><div class="row"><button type="button" data-mode="in" aria-pressed="${!up}">دخول</button><button type="button" data-mode="up" aria-pressed="${up}">حساب جديد</button></div><form id="auth" class="card" novalidate>${up?'<label>الاسم<input name="name" maxlength="40" autocomplete="name"></label>':""}<label>البريد<input name="email" type="email" autocomplete="email"></label><label>كلمة السر (8 على الأقل)<input name="password" type="password" autocomplete="${up?"new-password":"current-password"}"></label><p id="err" class="tag f" role="alert"></p><button class="gold">${up?"إنشاء الحساب":"دخول"}</button></form>`;return true}
if(my?.suspended){$("#app").innerHTML="<h2>حسابك موقوف</h2><p>تواصل مع إدارة المنصة.</p>";return true}
}
async function refresh(){
if(me){
let ok=await load();
if(!ok){
const{data,error}=await sb.auth.refreshSession();
if(data?.session&&!error){me=data.session.user.id;ok=await load()}
if(!ok){
if(!data?.session){me=null;await sb.auth.signOut();gate()}
else say("تعذر تحميل البيانات، حاول تحديث الصفحة");
return
}
}
}
if(gate())return;
if((view==="item"||view==="edit")&&!find(open))view="lost";\nif(view==="chat"&&!db.claims.some(c=>c.id===activeChat&&(c.by===me||find(c.item)?.by===me)))view="mine";\nif(view==="chat"&&!db.claims.some(c=>c.id===activeChat&&(c.by===me||find(c.item)?.by===me)))view="mine";
render()
}
document.addEventListener("click",async e=>{const b=e.target.closest("button,[data-go]");if(!b||b.type==="submit"&&b.form)return;if(b.tagName==="A")e.preventDefault();const d=b.dataset;
if(b.id==="out"){await sb.auth.signOut();return location.reload()}
if(d.mode){mode=d.mode;gate()}
else if(d.login){mode="in";if(!me){gate();scrollTo({top:document.querySelector("#app").offsetTop-80,behavior:"smooth"})}else{view="mine";refresh()}}
else if(d.add){form=d.add;view="add";render();scrollTo(0,0)}
else if(d.refresh){await refresh();say("تم تحديث البيانات")}
else if(d.home){view="lost";cat="";q="";F={area:"",days:"",done:""};limit=20;await refresh();scrollTo(0,0)}
else if(d.go){if(d.go!==view){cat="";q=""}view=d.go;scrollTo(0,0);await refresh()}
else if(d.open){open=d.open;view="item";scrollTo(0,0);await refresh()}
else if(d.profile){profileId=d.profile;view="profile";scrollTo(0,0);await refresh()}\nelse if(d.chatOpen){activeChat=d.chatOpen;view="chat";scrollTo(0,0);await refresh()}\nelse if(d.chatList){view="mine";scrollTo(0,0);await refresh()}
else if("cat" in d){cat=d.cat;render()}
else if(d.clear){cat="";q="";F={faculty:"",area:"",days:"",done:""};render()}
else if(d.search){$("#list").innerHTML=list()}
else if(d.share){const i=find(d.share),text=`أمانة ${ref(i)}: ${i.kind==="found"?"وجدته":"ضائع"}، ${i.title}، ${i.place}`;
if(navigator.share)navigator.share({text,url:location.href}).catch(()=>{});else navigator.clipboard?.writeText(text+" "+location.href).then(()=>say("نسخ النص"))}
else if(d.del){const i=find(d.del);if(!i||i.by!==me){say("لا يمكنك حذف إعلان لا تملكه");return}if(!d.sure){d.sure=1;b.dataset.sure="1";b.textContent="اضغط مرة أخرى للحذف";return}
if(await run(sb.from("items").delete().eq("id",i.id).eq("owner",me))){const old=[i.path,...i.photos||[]].filter(Boolean);if(old.length)await sb.storage.from("photos").remove(old);view=i.kind;await refresh();say("تم الحذف")}}
else if(d.ok||d.no){if(await run(sb.rpc("answer_claim",{c:d.ok||d.no,ok:!!d.ok})))await refresh()}
else if(d.done){if(await run(sb.rpc("confirm_claim",{c:d.done})))await refresh()}
else if(d.more){limit+=20;render()}
else if(d.report){const{error}=await sb.from("reports").insert({item_id:d.report});say(error?"سبق أن بلغت عنه":"تم التبليغ")}
else if(d.suspend){if(await run(sb.rpc("set_suspended",{u:d.suspend,s:!!d.s})))await refresh()}
else if(d.delfac){if(await run(sb.from("faculties").delete().eq("name",d.delfac)))await refresh()}
else if(d.rate){if(await run(sb.from("ratings").insert({claim_id:d.rate,stars:+d.stars})))await refresh()}
else if(d.edit){const i=find(open);if(!i||i.by!==me||i.done){say("لا يمكنك تعديل إعلان لا تملكه");view="item";await refresh();return}view="edit";render();scrollTo(0,0)}
else if(d.qr){$("#qr").innerHTML="";new QRCode($("#qr"),{text:location.href.split("#")[0]+"#"+open,width:180,height:180})}
else if(d.kill){if(!d.sure){d.sure=1;b.textContent="اضغط مرة أخرى: الحذف نهائي";return}
const old=db.items.filter(i=>i.by===d.kill).flatMap(i=>[i.path,...i.photos||[]]).filter(Boolean);
if(await run(sb.rpc("delete_user",{u:d.kill}))){if(old.length)await sb.storage.from("photos").remove(old);await refresh();say("تم حذف الحساب")}}
else if(d.verify){if(await run(sb.rpc("verify_user",{u:d.verify})))await refresh()}});
document.addEventListener("change",e=>{if(e.target.dataset.f){if(e.target.dataset.f==="cat"){cat=e.target.value.split("|")[0]}else{F[e.target.dataset.f]=e.target.value}limit=20;render();return}if(e.target.name!=="photo")return;const f=e.target.files[0],p=$("#preview");p.hidden=!f;if(f)p.src=URL.createObjectURL(f)});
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
me=data.user.id;await refresh();live()}
else if(f.id==="edit"){const owned=find(open);if(!owned||owned.by!==me||owned.done){say("لا يمكنك تعديل إعلان لا تملكه");view="item";await refresh();return}if(!v.title.trim()||!v.place.trim())return say("اكتب الوصف والمكان");
if(await run(sb.from("items").update({title:v.title,color:v.color,place:v.place,area:v.area||null,question:v.question||null,office:v.office||null}).eq("id",open).eq("owner",me).eq("done",false))){view="item";await refresh();say("تم الحفظ")}}

else if(f.id==="add"){const t=(v.time||"").trim().replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/^(1[0-2]|0?[1-9])(?:\s*[:.,h٫]\s*([0-5]\d))?$/);if(!v.day||!t||!v.ampm)return say("اكتب الساعة من 1 إلى 12 واختر AM أو PM");v.when=v.day+"T"+String(t[1]%12+(v.ampm==="pm"?12:0)).padStart(2,"0")+":"+(t[2]||"00");if(new Date(v.when)>Date.now())return say("هذا الوقت لم يأت بعد");if(!v.title.trim()||!v.place.trim()||!v.when)return say("اكتب الوصف والمكان والوقت");
if(!f.dataset.dup&&db.items.some(i=>!i.done&&i.kind===v.kind&&i.cat===v.cat&&i.title.trim()===v.title.trim())){f.dataset.dup=1;return say("يوجد إعلان مشابه، اضغط «انشر» مرة أخرى للتأكيد")}
const paths=[];
for(const file of v.cat==="money"?[]:[...f.elements.photo.files].slice(0,3)){const path=`${me}/${crypto.randomUUID()}.jpg`;
if(!await run(sb.storage.from("photos").upload(path,await photo(file,["card","id","papers"].includes(v.cat)),{contentType:"image/jpeg"})))return;paths.push(path)}
const{data,error}=await sb.from("items").insert({kind:v.kind,cat:v.cat,title:v.title,color:v.color,place:v.place,happened:new Date(v.when).toISOString(),holder:v.holder,office:v.office,grp:null,photo:paths[0]||null,photos:paths.slice(1),faculty:v.faculty||null,area:v.area||null,question:v.question||null}).select("id").single();
if(error)return say(oops(error,"تعذر النشر"));if(v.secret)await run(sb.from("item_secrets").insert({item_id:data.id,secret:v.secret}));
view=v.kind;cat="";q="";await refresh();say("تم النشر")}
else if(f.id==="claim"){if(v.mark.trim().length<4)return say("اكتب علامة أوضح");if(await run(sb.from("claims").insert({item_id:open,mark:v.mark}))){await refresh();say("تم إرسال الطلب")}}
else if(f.dataset.chat&&v.t.trim()){if(await run(sb.from("messages").insert({claim_id:f.dataset.chat,t:v.t})))await refresh()}}
catch{say("وقع خطأ، حاول مرة أخرى")}finally{btn.disabled=false}});
setInterval(soft,60000);
sb.auth.getSession().then(({data})=>{me=data.session?.user.id||null;const h=location.hash.slice(1);if(h){open=h;view="item"}refresh();live()});


