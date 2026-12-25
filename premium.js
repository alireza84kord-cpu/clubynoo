/* CLUBYNO premium layer v1 */
(()=> {
 const $=id=>document.getElementById(id);let sb,user,ready=false,questionIndex=0,score=0,aiConversation=null,aiConversations=[];
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const questions=[
  {q:"کدام سیاره به سیاره سرخ معروف است؟",a:["مریخ","زهره","مشتری","عطارد"],ok:0},
  {q:"عدد بعدی در الگو چیست؟ ۲، ۴، ۸، ۱۶، ؟",a:["۱۸","۲۴","۳۲","۳۶"],ok:2},
  {q:"بزرگ‌ترین اقیانوس زمین کدام است؟",a:["اطلس","هند","منجمد شمالی","آرام"],ok:3},
  {q:"کدام زبان برای ساختار صفحات وب استفاده می‌شود؟",a:["HTML","SQL","Python","Bash"],ok:0}
 ];
 function addNav(){const nav=$("cxNav");if(!nav)return false;if($("cx-premium"))return true;
  const specs=[["xp","سطح من"],["shop","فروشگاه"],["games","بازی‌ها"],["ai","CLUB AI"],["live","اتاق زنده"],["watch","تماشای گروهی"],["secret","محرمانه"]];
  const more=document.createElement("div");more.className="cx-more-wrap";more.innerHTML='<button type="button" class="cx-more-trigger" aria-expanded="false" data-more-trigger>بیشتر⌄</button><div class="cx-more-menu" data-more-menu><button type="button" data-mode="find">کشف افراد و گروه‌ها</button>'+specs.map(([id,label])=>'<button type="button" data-premium="'+id+'">'+label+'</button>').join("")+'</div>';nav.appendChild(more);more.querySelector("[data-more-trigger]").onclick=()=>{const open=more.classList.toggle("open");more.querySelector("[data-more-trigger]").setAttribute("aria-expanded",String(open));};more.querySelector("[data-mode=find]").onclick=()=>{more.classList.remove("open");more.querySelector("[data-more-trigger]").setAttribute("aria-expanded","false");window.clubynoSwitchMode?.("find");};more.querySelectorAll("[data-premium]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.premium)));
  const p=document.createElement("section");p.id="cx-premium";p.className="cxpage";
  p.innerHTML='<div id="premium-xp" class="premium-section"><div class="premium-hero"><div class="premium-muted">CLUBYNO • LEVEL SYSTEM</div><h2>مسیر پیشرفت تو</h2><p class="premium-muted">با فعالیت واقعی امتیاز بگیر، سطح خودت را بالا ببر و آیتم‌های اختصاصی باز کن.</p><div id="premium-xp-card">در حال بارگذاری...</div></div><div class="premium-grid" style="margin-top:12px"><div class="premium-tile"><div class="big">🏆</div><b>چالش‌های روزانه</b><p class="premium-muted">هر روز با یک چالش تازه امتیاز بگیر.</p></div><div class="premium-tile"><div class="big">✨</div><b>ویترین افتخارات</b><p class="premium-muted">آیتم‌ها و نشان‌های بازشده در پروفایلت.</p></div></div></div>'+
  '<div id="premium-shop" class="premium-section" hidden><div class="premium-hero"><h2>فروشگاه CLUBYNO</h2><p class="premium-muted">آیتم‌های ظاهری را با XP به‌دست‌آمده باز کن؛ خرید پولی فعلاً فعال نیست.</p><b id="premium-wallet">موجودی: ... XP</b></div><div id="premium-items" class="premium-grid" style="margin-top:12px"></div><div id="premium-shop-msg" class="premium-muted"></div></div>'+
  '<div id="premium-games" class="premium-section" hidden><div class="premium-hero"><h2>🔥 چالش دانایی</h2><p class="premium-muted">به پرسش‌ها جواب بده؛ با پاسخ درست XP بگیر. رقابت چندنفره در مرحله بعد به اتاق‌ها متصل می‌شود.</p><div id="premium-score">امتیاز این دور: ۰</div></div><div id="premium-question" class="premium-tile" style="margin-top:12px"></div></div>'+
  '<div id="premium-ai" class="premium-section" hidden><div class="premium-hero"><h2>🤖 CLUB AI</h2><p class="premium-muted">دستیار هوشمند فارسی CLUBYNO؛ گفت‌وگوهایت ذخیره می‌شوند.</p></div><div class="ai-toolbar"><button id="aiNewChat" class="ghost">＋ گفتگوی تازه</button><select id="aiConversationSelect" class="field"><option value="">گفتگوها</option></select></div><div id="aiMessages" class="ai-messages"><div class="ai-welcome"><b>سلام! من CLUB AI هستم 👋</b><p>هر سؤالی داری بپرس؛ از ایده‌پردازی و یادگیری تا برنامه‌نویسی و نوشتن.</p></div></div><div class="ai-compose"><textarea id="aiPrompt" class="field" rows="2" maxlength="4000" placeholder="پیامت را برای CLUB AI بنویس..."></textarea><button id="aiSend" class="primary">ارسال</button></div><div id="aiStatus" class="premium-muted" role="status">برای پاسخ واقعی، کلید API باید در تنظیمات امن Supabase ثبت شده باشد.</div></div>'+
  '<div id="premium-live" class="premium-section" hidden><div class="premium-hero"><h2>🎙 اتاق‌های زنده</h2><p class="premium-muted">گفتگوی صوتی زنده، مجری و درخواست صحبت.</p></div><div class="premium-tile"><b>مرحله زیرساخت صدا</b><p class="premium-muted">برای راه‌اندازی واقعی به WebRTC، کانال سیگنالینگ و TURN نیاز داریم. این بخش تا آماده‌شدن اتصال صوتی، تماس جعلی نشان نمی‌دهد.</p></div></div>'+
  '<div id="premium-watch" class="premium-section" hidden><div class="premium-hero"><h2>🍿 تماشای گروهی</h2><p class="premium-muted">همگام‌سازی پخش و چت هم‌زمان دوستان.</p></div><div class="premium-tile"><b>مرحله ساخت اتاق همگام</b><p class="premium-muted">پخش گروهی باید با منبع ویدئوی مجاز و همگام‌سازی زمان پخش پیاده شود؛ این قابلیت در مرحله بعد متصل می‌شود.</p></div></div>'+
  '<div id="premium-secret" class="premium-section" hidden><div class="premium-hero"><h2>🔐 گفتگوی محرمانه</h2><p class="premium-muted">حریم خصوصی واقعی، نه فقط مخفی‌کردن صفحه.</p></div><div class="premium-tile"><b>نیازمند تبادل امن کلید</b><p class="premium-muted">قبل از فعال‌سازی باید رمزگذاری سرتاسری، مدیریت کلید و بازیابی امن طراحی و آزمایش شود. فعلاً گفتگوهای عادی را محرمانه فرض نکن.</p></div></div>';
  $("cxPages").appendChild(p);nav.querySelectorAll("[data-premium]").forEach(b=>b.addEventListener("click",()=>{}));return true;
 }
 function show(id){document.querySelectorAll("#cxNav button[data-mode]").forEach(b=>b.classList.remove("on"));document.querySelectorAll("#cxNav [data-premium]").forEach(b=>b.classList.toggle("on",b.dataset.premium===id));document.querySelector("[data-more-menu]")?.classList.remove("open");document.querySelector("[data-more-trigger]")?.setAttribute("aria-expanded","false");document.querySelectorAll("#cxPages .cxpage").forEach(x=>x.classList.remove("on"));document.querySelector(".workspace").style.display="none";$("cx-premium").classList.add("on");document.querySelectorAll(".premium-section").forEach(x=>x.hidden=true);$("premium-"+id).hidden=false;if(id==="xp")loadXp();if(id==="shop")loadShop();if(id==="games")renderQuestion();if(id==="ai")loadAIConversations();}
 async function loadXp(){let {data,error}=await sb.from("profiles").select("xp,display_name,username,avatar_url").eq("id",user.id).single();if(error){$("premium-xp-card").textContent=error.message;return;}let xp=Number(data.xp||0),level=Math.floor(Math.sqrt(Math.max(xp,0)/100))+1,next=level*level*100,prev=(level-1)*(level-1)*100,pct=Math.min(100,Math.floor((xp-prev)/Math.max(1,next-prev)*100));$("premium-xp-card").innerHTML='<div class="premium-tile premium-3d" style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin-top:12px"><div class="premium-ring" style="--progress:'+pct+'%"><b>'+level+'</b></div><div><div style="font-size:20px;font-weight:bold">'+esc(data.display_name||data.username||"عضو")+'</div><div class="premium-muted">سطح '+level+' • '+xp.toLocaleString("fa-IR")+' XP</div><div class="premium-muted">'+(next-xp).toLocaleString("fa-IR")+' XP تا سطح بعدی</div></div></div><div style="height:8px;background:#ffffff16;border-radius:9px;margin-top:16px;overflow:hidden"><div style="height:100%;width:'+pct+'%;background:linear-gradient(90deg,#54f0d0,#a78bfa);border-radius:9px"></div></div>';}
 async function loadShop(){let [items,owned,me]=await Promise.all([sb.from("social_store_items").select("*").eq("active",true).order("price_xp"),sb.from("social_user_items").select("item_id").eq("user_id",user.id),sb.from("profiles").select("xp").eq("id",user.id).single()]);if(items.error){$("premium-items").textContent=items.error.message;return;}let have=new Set((owned.data||[]).map(x=>x.item_id));$("premium-wallet").textContent="موجودی: "+Number(me.data?.xp||0).toLocaleString("fa-IR")+" XP";$("premium-items").innerHTML=(items.data||[]).map(x=>'<article class="premium-tile"><div class="big">'+({frame:"🖼️",badge:"🏅",theme:"🌌",avatar:"👾"}[x.category]||"✨")+'</div><b>'+esc(x.name)+'</b><p class="premium-muted">'+esc(x.description)+'</p><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>'+Number(x.price_xp).toLocaleString("fa-IR")+' XP</b>'+(have.has(x.id)?'<span>باز شده ✓</span>':'<button class="primary" data-buy="'+esc(x.id)+'">باز کردن</button>')+'</div></article>').join("");$("premium-items").querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>buy(b.dataset.buy));}
 async function buy(id){let {data,error}=await sb.rpc("social_buy_item",{p_item_id:id});if(error){$("premium-shop-msg").textContent=error.message;return;}$("premium-shop-msg").textContent="آیتم با موفقیت به کمدت اضافه شد.";await loadShop();}
 function renderQuestion(){delete $("premium-question").dataset.done;let q=questions[questionIndex%questions.length];$("premium-score").textContent="امتیاز این دور: "+score.toLocaleString("fa-IR");$("premium-question").innerHTML='<h3>'+esc(q.q)+'</h3>'+q.a.map((a,i)=>'<button class="premium-choice" data-answer="'+i+'">'+esc(a)+'</button>').join("")+'<div id="premium-answer-msg" class="premium-muted"></div>';$("premium-question").querySelectorAll("[data-answer]").forEach(b=>b.onclick=async()=>{if($("premium-question").dataset.done)return;$("premium-question").dataset.done="1";let correct=Number(b.dataset.answer)===q.ok;if(correct){score++;let r=await sb.rpc("social_award_xp",{p_event_key:"game_win"});$("premium-answer-msg").textContent=r.error?"درست بود! امتیاز XP: "+r.error.message:(r.data?.awarded?"آفرین! ۱۵ XP گرفتی.":"درست بود؛ پاداش امروزت قبلاً دریافت شده.");}else $("premium-answer-msg").textContent="این بار نه؛ پاسخ درست: "+q.a[q.ok];$("premium-score").textContent="امتیاز این دور: "+score.toLocaleString("fa-IR");let n=document.createElement("button");n.className="primary";n.textContent="سؤال بعدی";n.style.marginTop="12px";n.onclick=()=>{questionIndex++;renderQuestion();};$("premium-question").appendChild(n);});}
 async function loadAIConversations(){
  const sel=$("aiConversationSelect");if(!sel)return;
  $("aiStatus").textContent="در حال بارگذاری گفتگوها...";
  const {data,error}=await sb.from("club_ai_conversations").select("id,title,updated_at").order("updated_at",{ascending:false}).limit(30);
  if(error){$("aiStatus").textContent="بارگذاری گفتگوها ناموفق بود: "+error.message;return;}
  aiConversations=data||[];
  sel.innerHTML='<option value="">انتخاب گفتگو</option>'+aiConversations.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.title||"گفتگوی جدید")+'</option>').join("");
  if(aiConversation&&!aiConversations.some(c=>c.id===aiConversation.id))aiConversation=null;
  if(aiConversation){sel.value=aiConversation.id;await selectAIConversation(aiConversation.id);}
  else if(aiConversations.length){await selectAIConversation(aiConversations[0].id);}
  else {$("aiMessages").innerHTML='<div class="ai-welcome"><b>سلام! من CLUB AI هستم 👋</b><p>اولین سؤال خودت را بنویس تا شروع کنیم.</p></div>';$("aiStatus").textContent="گفتگوی تازه آماده است.";}
 }
 async function newAIConversation(){
  const {data,error}=await sb.from("club_ai_conversations").insert({user_id:user.id,title:"گفتگوی جدید"}).select("id,title,updated_at").single();
  if(error){$("aiStatus").textContent="ساخت گفتگو ناموفق بود: "+error.message;return;}
  aiConversation=data;aiConversations.unshift(data);
  $("aiConversationSelect").innerHTML='<option value="">انتخاب گفتگو</option>'+aiConversations.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.title||"گفتگوی جدید")+'</option>').join("");
  $("aiConversationSelect").value=data.id;
  $("aiMessages").innerHTML='<div class="ai-welcome"><b>گفتگوی تازه ساخته شد ✨</b><p>حالا پیامت را بنویس.</p></div>';
  $("aiStatus").textContent="آماده دریافت پیام.";
  $("aiPrompt").focus();
 }
 async function selectAIConversation(id){
  const found=aiConversations.find(c=>c.id===id);if(!found)return;
  aiConversation=found;$("aiConversationSelect").value=id;
  const {data,error}=await sb.from("club_ai_messages").select("id,role,content,created_at").eq("conversation_id",id).order("created_at",{ascending:true}).limit(100);
  if(error){$("aiStatus").textContent="بارگذاری پیام‌ها ناموفق بود: "+error.message;return;}
  $("aiMessages").innerHTML=(data||[]).map(m=>'<div class="ai-bubble '+(m.role==="user"?"ai-user":"ai-assistant")+'"><div class="ai-role">'+(m.role==="user"?"شما":"CLUB AI")+'</div><div class="ai-content">'+esc(m.content)+'</div></div>').join("")||'<div class="ai-welcome"><b>سلام! 👋</b><p>پیام اول این گفتگو را بنویس.</p></div>';
  $("aiMessages").scrollTop=$("aiMessages").scrollHeight;
  $("aiStatus").textContent="گفتگو بارگذاری شد.";
 }
 async function sendAI(){
  const input=$("aiPrompt"),btn=$("aiSend"),message=input.value.trim();if(!message)return;
  if(message.length>4000){$("aiStatus").textContent="پیام بیش از حد طولانی است.";return;}
  if(!aiConversation){await newAIConversation();if(!aiConversation)return;}
  input.value="";btn.disabled=true;btn.textContent="...";
  $("aiMessages").insertAdjacentHTML("beforeend",'<div class="ai-bubble ai-user"><div class="ai-role">شما</div><div class="ai-content">'+esc(message)+'</div></div><div id="aiThinking" class="ai-bubble ai-assistant"><div class="ai-role">CLUB AI</div><div class="ai-content">در حال فکر کردن…</div></div>');
  $("aiMessages").scrollTop=$("aiMessages").scrollHeight;$("aiStatus").textContent="در حال اتصال امن به هوش مصنوعی...";
  try{
   const {data,error}=await sb.functions.invoke("clubyno-ai",{body:{conversation_id:aiConversation.id,message}});
   if(error){let detail=error.message||"ارتباط با هوش مصنوعی ناموفق بود.";try{const payload=await error.context?.json();if(payload?.error)detail=payload.error;}catch{}throw new Error(detail);}
   if(data?.error)throw new Error(data.error);
   if(!data?.answer)throw new Error("پاسخی از هوش مصنوعی دریافت نشد.");
   const title=message.replace(/\s+/g," ").slice(0,55);
   if(aiConversation.title==="گفتگوی جدید"){
    const upd=await sb.from("club_ai_conversations").update({title}).eq("id",aiConversation.id);
    if(!upd.error)aiConversation.title=title;
   }
   $("aiStatus").textContent="پاسخ دریافت شد.";
   await loadAIConversations();
  }catch(e){
   $("aiStatus").textContent=e.message||"خطای نامشخص در اتصال.";
   const t=$("aiThinking");if(t)t.remove();
   $("aiMessages").insertAdjacentHTML("beforeend",'<div class="ai-bubble ai-error"><div class="ai-role">وضعیت</div><div class="ai-content">'+esc(e.message||"خطا")+'</div></div>');
  }finally{btn.disabled=false;btn.textContent="ارسال";$("aiMessages").scrollTop=$("aiMessages").scrollHeight;input.focus();}
 }
 function addSpeechButton(){if($("speechToText"))return;let b=document.createElement("button");b.id="speechToText";b.className="ghost";b.type="button";b.textContent="🎧 ویس به متن";b.title="تبدیل گفتار به متن با تشخیص گفتار مرورگر";$("recordVoice").after(b);b.onclick=()=>{let SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert("تشخیص گفتار در این مرورگر پشتیبانی نمی‌شود. از Chrome به‌روز استفاده کن.");return;}let rec=new SR();rec.lang="fa-IR";rec.interimResults=false;rec.maxAlternatives=1;b.textContent="در حال شنیدن…";rec.onresult=e=>{$("socialBody").value+=($("socialBody").value?" ":"")+e.results[0][0].transcript;b.textContent="🎧 ویس به متن";};rec.onerror=e=>{b.textContent="🎧 ویس به متن";alert("تبدیل گفتار ناموفق بود: "+e.error);};rec.onend=()=>b.textContent="🎧 ویس به متن";rec.start();};}
 function boot(){if(ready)return;let b=window.clubynoBackend;if(!b?.client||!b.user||!$("cxNav")){setTimeout(boot,400);return;}sb=b.client;user=b.user;if(!addNav()){setTimeout(boot,400);return;}ready=true;addSpeechButton();$("aiNewChat").onclick=newAIConversation;$("aiSend").onclick=sendAI;$("aiConversationSelect").onchange=e=>{if(e.target.value)selectAIConversation(e.target.value);};$("aiPrompt").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendAI();}};loadXp();sb.rpc("social_award_xp",{p_event_key:"daily_login"}).then(()=>loadXp()).catch(()=>{});}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
 window.addEventListener("clubyno:ready",()=>{ready=false;boot();});
})();