/* CLUBYNO social hub: DMs, groups, public channels and realtime messages */
(()=> {
 const $=id=>document.getElementById(id);
 let sb=null,user=null,activeRoom=null,activeChannel=null,rooms=[];
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const faDate=v=>new Date(v).toLocaleString("fa-IR",{hour:"2-digit",minute:"2-digit",month:"short",day:"numeric"});
 function status(t){if($("socialStatus"))$("socialStatus").textContent=t;}
 async function boot(){
  const backend=window.clubynoBackend;
  if(!backend?.client||!backend.user)return setTimeout(boot,700);
  sb=backend.client;user=backend.user;
  $("socialCreate").onclick=createRoom;$("socialDm").onclick=createDm;$("socialRefresh").onclick=loadRooms;$("socialSend").onclick=sendMessage;
  $("socialBody").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}});
  await loadRooms();
 }
 async function loadRooms(){
  if(!sb||!user)return;
  $("socialRooms").textContent="در حال دریافت فهرست...";
  const {data:mine,error:me}=await sb.from("social_room_members").select("room_id,member_role").eq("user_id",user.id);
  if(me){$("socialRooms").textContent="خطا در دریافت عضویت‌ها: "+me.message;return;}
  const mineIds=(mine||[]).map(x=>x.room_id);
  const {data:publicRooms,error:pe}=await sb.from("social_rooms").select("id,room_type,title,owner_id,visibility,created_at").eq("visibility","public").order("updated_at",{ascending:false}).limit(100);
  if(pe){$("socialRooms").textContent="خطا در دریافت گروه‌ها: "+pe.message;return;}
  const {data:privateRooms,error:pr}=mineIds.length?await sb.from("social_rooms").select("id,room_type,title,owner_id,visibility,created_at").in("id",mineIds):{data:[],error:null};
  if(pr){$("socialRooms").textContent=pr.message;return;}
  const map=new Map();[...(publicRooms||[]),...(privateRooms||[])].forEach(r=>map.set(r.id,r));
  rooms=[...map.values()].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  if(!rooms.length){$("socialRooms").innerHTML='<div class="empty">هنوز گفت‌وگویی نیست؛ یک گروه بساز یا به کسی پیام بده.</div>';return;}
  const joined=new Set(mineIds);
  $("socialRooms").innerHTML=rooms.map(r=>'<button class="social-room '+(activeRoom?.id===r.id?'active':'')+'" data-room="'+r.id+'"><b>'+({dm:"✉ پیام خصوصی",group:"👥 گروه",channel:"📢 کانال"}[r.room_type]||"گفت‌وگو")+'</b> '+esc(r.title||"گفت‌وگوی خصوصی")+'<small>'+(joined.has(r.id)?"عضو هستی":"عمومی · برای ورود انتخاب کن")+'</small></button>').join("");
  document.querySelectorAll("[data-room]").forEach(b=>b.onclick=()=>openRoom(b.dataset.room));
 }
 async function createRoom(){
  const title=$("socialTitle").value.trim(),kind=$("socialKind").value;
  if(title.length<2||title.length>60)return status("نام گروه یا کانال باید ۲ تا ۶۰ نویسه باشد.");
  const btn=$("socialCreate");btn.disabled=true;
  try{
   const {data:r,error}=await sb.from("social_rooms").insert({room_type:kind,title,owner_id:user.id,visibility:"public"}).select().single();
   if(error)throw error;
   const {error:memberError}=await sb.from("social_room_members").insert({room_id:r.id,user_id:user.id,member_role:"owner"});
   if(memberError)throw memberError;
   $("socialTitle").value="";status("ساخته شد؛ دیگر کاربران می‌توانند عضو شوند.");await loadRooms();await openRoom(r.id);
  }catch(e){status("ساخت انجام نشد: "+e.message);}finally{btn.disabled=false;}
 }
 async function createDm(){
  const username=$("dmUsername").value.trim().toLowerCase();
  if(!/^[a-z0-9_]{3,20}$/.test(username))return status("نام کاربری معتبر وارد کن.");
  if(username===String(user.user_metadata?.username||"").toLowerCase())return status("نمی‌توانی به خودت پیام بدهی.");
  const btn=$("socialDm");btn.disabled=true;
  try{
   const {data:target,error:findError}=await sb.from("profiles").select("id,username,display_name").eq("username",username).maybeSingle();
   if(findError)throw findError;if(!target)return status("این نام کاربری پیدا نشد.");if(target.id===user.id)return status("نمی‌توانی به خودت پیام بدهی.");
   const title=(target.display_name||target.username)+" · @"+target.username;
   const {data:r,error}=await sb.from("social_rooms").insert({room_type:"dm",title,owner_id:user.id,visibility:"private"}).select().single();
   if(error)throw error;
   const {error:membersError}=await sb.from("social_room_members").insert([{room_id:r.id,user_id:user.id,member_role:"owner"},{room_id:r.id,user_id:target.id,member_role:"member"}]);
   if(membersError)throw membersError;
   $("dmUsername").value="";status("گفت‌وگوی خصوصی ایجاد شد.");await loadRooms();await openRoom(r.id);
  }catch(e){status("شروع پیام خصوصی ناموفق بود: "+e.message);}finally{btn.disabled=false;}
 }
 async function openRoom(id){
  const room=rooms.find(x=>x.id===id);if(!room)return;
  const {data:membership,error:me}=await sb.from("social_room_members").select("room_id").eq("room_id",id).eq("user_id",user.id).maybeSingle();
  if(me) return status(me.message);
  if(!membership){
   if(room.visibility!=="public")return status("این گفت‌وگو خصوصی است.");
   const {error}=await sb.from("social_room_members").insert({room_id:id,user_id:user.id,member_role:"member"});
   if(error)return status("عضویت انجام نشد: "+error.message);
  }
  activeRoom=room;
  $("socialActiveTitle").textContent=({dm:"پیام خصوصی",group:"گروه",channel:"کانال"}[room.room_type]||"گفت‌وگو")+" · "+(room.title||"خصوصی");
  $("socialRooms").querySelectorAll("[data-room]").forEach(b=>b.classList.toggle("active",b.dataset.room===id));
  if(activeChannel)sb.removeChannel(activeChannel);
  activeChannel=sb.channel("clubyno-room-"+id).on("postgres_changes",{event:"INSERT",schema:"public",table:"social_messages",filter:"room_id=eq."+id},payload=>appendMessage(payload.new)).subscribe();
  await loadMessages();
 }
 function appendMessage(m){
  if(!$("socialMessages"))return;
  const id="msg-"+m.id;if($(id))return;
  const el=document.createElement("div");el.id=id;el.className="social-message"+(m.sender_id===user.id?" mine":"");
  el.innerHTML=esc(m.body)+'<small>'+(m.sender_id===user.id?"شما":"عضو باشگاه")+" · "+faDate(m.created_at)+"</small>";
  $("socialMessages").appendChild(el);$("socialMessages").scrollTop=$("socialMessages").scrollHeight;
 }
 async function loadMessages(){
  $("socialMessages").innerHTML='<div class="empty">در حال دریافت پیام‌ها...</div>';
  const {data,error}=await sb.from("social_messages").select("id,room_id,sender_id,body,created_at").eq("room_id",activeRoom.id).order("created_at",{ascending:true}).limit(100);
  if(error){$("socialMessages").textContent="خطا: "+error.message;return;}
  $("socialMessages").innerHTML="";(data||[]).forEach(appendMessage);
  if(!(data||[]).length)$("socialMessages").innerHTML='<div class="empty">اولین پیام را تو بفرست!</div>';
 }
 async function sendMessage(){
  if(!activeRoom)return status("ابتدا یک گفت‌وگو انتخاب کن.");
  const body=$("socialBody").value.trim();if(!body)return;
  const btn=$("socialSend");btn.disabled=true;
  const {error}=await sb.from("social_messages").insert({room_id:activeRoom.id,sender_id:user.id,body});
  if(error)status("ارسال پیام ناموفق بود: "+error.message);
  else{$("socialBody").value="";status("پیام ارسال شد.");}
  btn.disabled=false;
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();