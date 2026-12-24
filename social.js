/* CLUBYNO social hub v3: reliable history + realtime merge + channel permissions */
(()=> {
 const $=id=>document.getElementById(id);
 let sb=null,user=null,activeRoom=null,activeChannel=null,rooms=[],memberRole=null;
 let messageMap=new Map(),loadingRoomId=null;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const faDate=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?"":d.toLocaleString("fa-IR",{hour:"2-digit",minute:"2-digit",month:"short",day:"numeric"});};
 function status(t){if($("socialStatus"))$("socialStatus").textContent=t;}
 function setComposer(){
  const allowed=!!activeRoom&&(activeRoom.room_type!=="channel"||memberRole==="owner"||memberRole==="admin");
  const input=$("socialBody"),send=$("socialSend");
  if(input){input.disabled=!allowed;input.placeholder=!activeRoom?"ابتدا یک گفت‌وگو انتخاب کن":allowed?"پیامت را بنویس...":"این کانال فقط برای مدیران قابل ارسال است.";}
  if(send)send.disabled=!allowed;
 }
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
  try{
   const {data:mine,error:me}=await sb.from("social_room_members").select("room_id,member_role").eq("user_id",user.id);
   if(me)throw me;
   const mineIds=(mine||[]).map(x=>x.room_id);
   const {data:publicRooms,error:pe}=await sb.from("social_rooms").select("id,room_type,title,owner_id,visibility,created_at,updated_at").eq("visibility","public").order("updated_at",{ascending:false}).limit(100);
   if(pe)throw pe;
   const {data:privateRooms,error:pr}=mineIds.length?await sb.from("social_rooms").select("id,room_type,title,owner_id,visibility,created_at,updated_at").in("id",mineIds):{data:[],error:null};
   if(pr)throw pr;
   const map=new Map();[...(publicRooms||[]),...(privateRooms||[])].forEach(r=>map.set(r.id,r));
   rooms=[...map.values()].sort((a,b)=>new Date(b.updated_at||b.created_at)-new Date(a.updated_at||a.created_at));
   if(!rooms.length){$("socialRooms").innerHTML='<div class="empty">هنوز گفت‌وگویی نیست؛ یک گروه بساز یا به کسی پیام بده.</div>';return;}
   const joined=new Set(mineIds);
   $("socialRooms").innerHTML=rooms.map(r=>'<button class="social-room '+(activeRoom?.id===r.id?'active':'')+'" data-room="'+r.id+'"><b>'+({dm:"✉ پیام خصوصی",group:"👥 گروه",channel:"📢 کانال"}[r.room_type]||"گفت‌وگو")+'</b> '+esc(r.title||"گفت‌وگوی خصوصی")+'<small>'+(joined.has(r.id)?"عضو هستی":"عمومی · برای ورود انتخاب کن")+'</small></button>').join("");
   $("socialRooms").querySelectorAll("[data-room]").forEach(b=>b.onclick=()=>openRoom(b.dataset.room));
  }catch(e){$("socialRooms").textContent="خطا در دریافت گفت‌وگوها: "+(e.message||e);}
 }
 async function createRoom(){
  const title=$("socialTitle").value.trim(),kind=$("socialKind").value;
  if(title.length<2||title.length>60)return status("نام گروه یا کانال باید ۲ تا ۶۰ نویسه باشد.");
  const btn=$("socialCreate");btn.disabled=true;
  try{
   const {data:roomId,error}=await sb.rpc("create_social_room",{p_room_type:kind,p_title:title});
   if(error)throw error;
   $("socialTitle").value="";status(kind==="channel"?"کانال ساخته شد؛ فقط مدیران کانال می‌توانند پیام بفرستند.":"گروه ساخته شد.");await loadRooms();await openRoom(roomId);
  }catch(e){status("ساخت انجام نشد: "+e.message);}finally{btn.disabled=false;}
 }
 async function createDm(){
  const username=$("dmUsername").value.trim().toLowerCase();
  if(!/^[a-z0-9_]{3,20}$/.test(username))return status("نام کاربری معتبر وارد کن.");
  const btn=$("socialDm");btn.disabled=true;
  try{
   const {data:roomId,error}=await sb.rpc("create_social_dm",{p_username:username});
   if(error)throw error;
   $("dmUsername").value="";status("گفت‌وگوی خصوصی آماده است.");await loadRooms();await openRoom(roomId);
  }catch(e){status("شروع پیام خصوصی ناموفق بود: "+e.message);}finally{btn.disabled=false;}
 }
 async function openRoom(id){
  const room=rooms.find(x=>x.id===id);if(!room)return;
  const {data:membership,error:me}=await sb.from("social_room_members").select("room_id,member_role").eq("room_id",id).eq("user_id",user.id).maybeSingle();
  if(me)return status(me.message);
  let role=membership?.member_role||null;
  if(!membership){
   if(room.visibility!=="public")return status("این گفت‌وگو خصوصی است.");
   const {error}=await sb.from("social_room_members").insert({room_id:id,user_id:user.id,member_role:"member"});
   if(error)return status("عضویت انجام نشد: "+error.message);
   role="member";
  }
  activeRoom=room;memberRole=role;messageMap=new Map();loadingRoomId=id;
  $("socialActiveTitle").textContent=({dm:"پیام خصوصی",group:"گروه",channel:"کانال"}[room.room_type]||"گفت‌وگو")+" · "+(room.title||"خصوصی");
  $("socialRooms").querySelectorAll("[data-room]").forEach(b=>b.classList.toggle("active",b.dataset.room===id));
  if(activeChannel){await sb.removeChannel(activeChannel);activeChannel=null;}
  setComposer();
  activeChannel=sb.channel("clubyno-room-"+id)
   .on("postgres_changes",{event:"INSERT",schema:"public",table:"social_messages",filter:"room_id=eq."+id},payload=>{
    if(activeRoom?.id!==id||!payload.new)return;
    messageMap.set(String(payload.new.id),payload.new);renderMessages();
   })
   .subscribe((state)=>{if(state==="CHANNEL_ERROR"||state==="TIMED_OUT")status("اتصال زنده چت قطع شد؛ دکمه تازه‌سازی را بزن.");});
  await loadMessages(id);
 }
 function renderMessages(){
  if(!$("socialMessages"))return;
  const data=[...messageMap.values()].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).slice(-100);
  $("socialMessages").innerHTML="";
  data.forEach(m=>{
   const el=document.createElement("div");el.id="msg-"+m.id;el.className="social-message"+(m.sender_id===user.id?" mine":"");
   el.innerHTML=esc(m.body)+'<small>'+(m.sender_id===user.id?"شما":"عضو باشگاه")+" · "+faDate(m.created_at)+"</small>";
   $("socialMessages").appendChild(el);
  });
  if(!data.length)$("socialMessages").innerHTML='<div class="empty">اولین پیام را تو بفرست!</div>';
  $("socialMessages").scrollTop=$("socialMessages").scrollHeight;
 }
 async function loadMessages(id=activeRoom?.id){
  if(!id)return;
  $("socialMessages").innerHTML='<div class="empty">در حال دریافت پیام‌ها...</div>';
  const {data,error}=await sb.from("social_messages").select("id,room_id,sender_id,body,created_at").eq("room_id",id).order("created_at",{ascending:true}).limit(100);
  if(activeRoom?.id!==id)return;
  if(error){$("socialMessages").textContent="خطا: "+error.message;return;}
  (data||[]).forEach(m=>messageMap.set(String(m.id),m));
  loadingRoomId=null;renderMessages();
 }
 async function sendMessage(){
  if(!activeRoom)return status("ابتدا یک گفت‌وگو انتخاب کن.");
  if(activeRoom.room_type==="channel"&&memberRole!=="owner"&&memberRole!=="admin")return status("ارسال پیام در کانال فقط برای مدیران مجاز است.");
  const body=$("socialBody").value.trim();if(!body)return;
  const btn=$("socialSend");btn.disabled=true;
  try{
   const {error}=await sb.from("social_messages").insert({room_id:activeRoom.id,sender_id:user.id,body});
   if(error)throw error;
   $("socialBody").value="";status("پیام ارسال شد.");
  }catch(e){status("ارسال پیام ناموفق بود: "+e.message);}finally{setComposer();}
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();