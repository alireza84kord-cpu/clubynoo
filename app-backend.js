/* CLUBYNO account + persistent club bootstrap */
(() => {
  const SUPABASE_URL = "https://kszujtwamxcgxsgcghjp.supabase.co";
  const SUPABASE_KEY = "sb_publishable_b1KrToW1oehkz5FQjcHQhQ_vBUJq1Xl";
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  let currentUser = null, currentClub = null, mode = "login";
  const $ = id => document.getElementById(id);
  const gate = $("accessGate");
  function message(id, text, bad=false){const e=$(id);if(!e)return;e.textContent=text;e.style.color=bad?"#ff9999":"#cce6d0";}
  function showGate(which){
    gate.style.display="grid";
    $("authPanel").style.display=which==="auth"?"block":"none";
    $("clubCreatePanel").style.display=which==="club"?"block":"none";
  }
  function updateAuthMode(){
    $("authTitle").textContent=mode==="login"?"ورود به CLUBYNO":"ساخت حساب CLUBYNO";
    $("authSubmit").textContent=mode==="login"?"ورود به بازی":"ثبت‌نام و ورود";
    $("displayNameWrap").style.display=mode==="login"?"none":"block";$("ownerPhoneWrap").style.display=mode==="login"?"none":"block";
    $("usernameLabel").style.display="block";
    $("authUsername").style.display="block";
    $("switchAuth").textContent=mode==="login"?"حساب نداری؟ ثبت‌نام کن":"قبلاً حساب ساختی؟ وارد شو";
    message("authMessage","");
  }
  async function loadClub(){
    let {data:club,error}=await sb.from("clubs").select("id,owner_id,name,city,stadium_name,fans,coins,gems,home_color,away_color,league_tier,profile_image_url").eq("owner_id",currentUser.id).maybeSingle();
    if(error)throw error;
    if(!club){
      const {data:profile,error:profileError}=await sb.from("profiles").select("display_name").eq("id",currentUser.id).maybeSingle();
      if(profileError)throw profileError;
      const clubName=String(profile?.display_name||"").trim();
      if(clubName.length<3||clubName.length>32||!/^[آ-ی۰-۹‌ ]+$/.test(clubName)){
        throw new Error("برای این حساب نام نمایشی فارسی معتبر ثبت نشده است؛ با پشتیبانی تماس بگیر تا نام باشگاه تنظیم شود.");
      }
      const {data:createdClubId,error:createError}=await sb.rpc("create_club_with_squad",{p_name:clubName,p_city:null,p_stadium:"ورزشگاه اختصاصی"});
      if(createError)throw new Error("ساخت خودکار باشگاه ناموفق بود: "+createError.message);
      if(!createdClubId)throw new Error("شناسه باشگاه از سرور دریافت نشد.");
      const reloaded=await sb.from("clubs").select("id,owner_id,name,city,stadium_name,fans,coins,gems,home_color,away_color,league_tier").eq("id",createdClubId).single();
      if(reloaded.error)throw reloaded.error;
      club=reloaded.data;
    }
    currentClub=club;
    const {data:players,error:pe}=await sb.from("players").select("id,first_name,last_name,position,shirt_number,overall,speed,shooting,passing,dribbling,defending,physical,stamina,morale,fatigue,age,weekly_wage,market_value,contract_until").eq("club_id",club.id).order("shirt_number",{ascending:true});
    if(pe)throw pe;
    state.club=club.name;state.short=club.name.slice(0,3).toUpperCase();
    state.stadium=club.stadium_name||"ورزشگاه اختصاصی";state.clubProfileImage=club.profile_image_url||"";
    state.coins=Number(club.coins??50000);state.gems=Number(club.gems??100);state.fans=Number(club.fans??1000);
    if(players?.length){
      state.players=players.map(p=>({id:p.id,name:[p.first_name,p.last_name].filter(Boolean).join(" "),pos:p.position,number:p.shirt_number||undefined,role:p.position,rating:Math.round(Number(p.overall)/10),overall:Number(p.overall),age:p.age,weekly_wage:p.weekly_wage,market_value:p.market_value,contract_until:p.contract_until,attributes:{speed:p.speed,shooting:p.shooting,passing:p.passing,dribbling:p.dribbling,defending:p.defending,physical:p.physical},stamina:p.stamina,morale:p.morale,fatigue:p.fatigue}));
    }
    try{localStorage.setItem("clubyno-save",JSON.stringify(state));}catch(_){}
    $("accessGate").style.display="none";
    const p=$("clubIdentity");if(p)p.textContent=club.name+" · مدیر باشگاه";
    render();
    if(window.clubynoBackend?.loadMatchHistory)await window.clubynoBackend.loadMatchHistory();
  }
  async function bootstrap(){
    showGate("auth");updateAuthMode();
    const {data:{session},error}=await sb.auth.getSession();
    if(error){message("authMessage","خطا در بررسی نشست: "+error.message,true);return;}
    if(!session){showGate("auth");updateAuthMode();message("authMessage","برای ورود، نام کاربری و رمز عبور را وارد کن.");return;}
    currentUser=session.user;
    try{await loadClub();}catch(e){message("authMessage","خطا در دریافت باشگاه: "+e.message,true);}
  }
  $("switchAuth").addEventListener("click",()=>{mode=mode==="login"?"signup":"login";updateAuthMode();});
  $("authSubmit").addEventListener("click",async()=>{
    const username=$("authUsername").value.trim().toLowerCase();
    const password=$("authPassword").value;
    const displayName=$("displayName").value.trim();
    const ownerPhone=$("ownerPhoneGate").value.replace(/[\s-]/g,"");
    if(!/^[a-z0-9_]{3,20}$/.test(username)){message("authMessage","نام کاربری باید ۳ تا ۲۰ حرف انگلیسی، عدد یا زیرخط باشد.",true);return;}
    if(password.length<8||password.length>72){message("authMessage","رمز عبور باید حداقل ۸ و حداکثر ۷۲ نویسه باشد.",true);return;}
    if(mode==="signup"&&(displayName.length<3||displayName.length>32||!/^[آ-ی۰-۹‌ ]+$/.test(displayName))){message("authMessage","نام باشگاه باید ۳ تا ۳۲ نویسه و فقط فارسی باشد.",true);return;}
    if(mode==="signup"&&!/^09[0-9]{9}$/.test(ownerPhone)){message("authMessage","شماره موبایل بازیابی باید ۱۱ رقم و با ۰۹ شروع شود.",true);return;}
    const b=$("authSubmit");b.disabled=true;message("authMessage","در حال ارتباط امن با سرور...");
    try{
      const response=await fetch(SUPABASE_URL+"/functions/v1/clubyno-player-auth",{
        method:"POST",
        headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY},
        body:JSON.stringify({action:mode==="signup"?"register":"login",username,password,display_name:displayName,owner_phone:ownerPhone})
      });
      const payload=await response.json();
      if(!response.ok)throw new Error(payload.error||"ورود یا ثبت‌نام ناموفق بود.");
      if(!payload.session?.access_token||!payload.session?.refresh_token)throw new Error("نشست ورود از سرور دریافت نشد.");
      const {data,error}=await sb.auth.setSession({access_token:payload.session.access_token,refresh_token:payload.session.refresh_token});
      if(error)throw error;
      currentUser=data.user||payload.user;
      await loadClub();
    }catch(e){message("authMessage",e.message||"ورود ناموفق بود.",true);}
    finally{b.disabled=false;}
  });
  $("createClubSubmit").addEventListener("click",async()=>{
    const name=$("newClubName").value.trim();
    if(name.length<3||name.length>32){message("clubMessage","نام باشگاه باید بین ۳ تا ۳۲ نویسه باشد.",true);return;}
    if(!/^[آ-ی۰-۹‌ ]+$/.test(name)){message("clubMessage","نام تیم فقط باید فارسی باشد؛ حروف لاتین و نشانه‌ها مجاز نیستند.",true);return;}
    const b=$("createClubSubmit");b.disabled=true;message("clubMessage","در حال ساخت باشگاه و تولید ۲۶ بازیکن...");
    try{
      const {data,error}=await sb.rpc("create_club_with_squad",{p_name:name,p_city:null,p_stadium:"ورزشگاه اختصاصی"});
      if(error)throw error;
      if(!data)throw new Error("شناسه باشگاه از سرور دریافت نشد.");
      await loadClub();
    }catch(e){message("clubMessage",e.message||"ساخت باشگاه انجام نشد.",true);}
    finally{b.disabled=false;}
  });
  $("logoutBtn").addEventListener("click",async()=>{await sb.auth.signOut();currentUser=null;currentClub=null;showGate("auth");updateAuthMode();});
  const oldSaveClub=window.saveClub;
  window.saveClub=async function(){
    const saved=oldSaveClub();
    if(saved===false||!currentClub)return;
    const patch={name:state.club,stadium_name:state.stadium,city:$("clubName")?.dataset.city||currentClub.city};
    const {error}=await sb.from("clubs").update(patch).eq("id",currentClub.id);
    if(error)message("authMessage","ذخیره آنلاین نام باشگاه ناموفق بود: "+error.message,true);
    else {const profileUpdate=await sb.from("profiles").update({display_name:patch.name}).eq("id",currentUser.id);if(profileUpdate.error)message("authMessage","نام باشگاه ذخیره شد اما همگام‌سازی نام حساب ناموفق بود: "+profileUpdate.error.message,true);currentClub={...currentClub,...patch};}
  };
  window.uploadClubProfile=async function(){
    const file=$("clubProfileFile")?.files?.[0];
    if(!file)return message("clubProfileStatus","ابتدا یک تصویر انتخاب کن.",true);
    if(!["image/png","image/jpeg","image/webp"].includes(file.type))return message("clubProfileStatus","فقط تصویر PNG، JPG یا WEBP مجاز است.",true);
    if(file.size>5*1024*1024)return message("clubProfileStatus","حجم تصویر باید کمتر از ۵ مگابایت باشد.",true);
    if(!currentUser||!currentClub)return message("clubProfileStatus","ابتدا وارد حساب باشگاه شو.",true);
    const button=document.querySelector("#clubProfileFile")?.closest(".club-profile-editor")?.querySelector("button");if(button)button.disabled=true;
    message("clubProfileStatus","در حال بارگذاری تصویر...");
    try{
      const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
      const path=currentUser.id+"/club-profile-"+Date.now()+"."+ext;
      const {error:uploadError}=await sb.storage.from("club-profiles").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});
      if(uploadError)throw uploadError;
      const {data}=sb.storage.from("club-profiles").getPublicUrl(path);
      const url=data.publicUrl;
      const {error:updateError}=await sb.from("clubs").update({profile_image_url:url}).eq("id",currentClub.id).eq("owner_id",currentUser.id);
      if(updateError)throw updateError;
      currentClub={...currentClub,profile_image_url:url};state.clubProfileImage=url;
      localStorage.setItem("clubyno-save",JSON.stringify(state));
      const preview=$("clubProfilePreview");if(preview)preview.src=url;
      const avatar=document.querySelector(".avatar");if(avatar)avatar.innerHTML="<img src='"+url+"' alt='نشان باشگاه'>";
      message("clubProfileStatus","تصویر پروفایل باشگاه با موفقیت ذخیره شد.");
    }catch(e){message("clubProfileStatus","بارگذاری ناموفق بود: "+(e.message||"خطای سرور"),true);}
    finally{if(button)button.disabled=false;}
  };
  window.uploadClubLogo=async function(){
    const file=$("clubLogoFile")?.files?.[0];
    if(!file)return message("clubLogoStatus","ابتدا لوگو را از گالری انتخاب کن.",true);
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>5*1024*1024)return message("clubLogoStatus","فقط PNG/JPG/WEBP تا حجم ۵ مگابایت مجاز است.",true);
    if(!currentUser||!currentClub)return message("clubLogoStatus","ابتدا وارد حساب شو.",true);
    message("clubLogoStatus","در حال بارگذاری لوگو...");
    try{
      const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
      const path=currentUser.id+"/club-logo-"+Date.now()+"."+ext;
      const {error:up}=await sb.storage.from("club-profiles").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});if(up)throw up;
      const {data}=sb.storage.from("club-profiles").getPublicUrl(path);
      const {error}=await sb.from("clubs").update({logo_url:data.publicUrl}).eq("id",currentClub.id).eq("owner_id",currentUser.id);if(error)throw error;
      currentClub={...currentClub,logo_url:data.publicUrl};state.clubLogo=data.publicUrl;
      const img=$("clubLogoPreview");if(img)img.src=data.publicUrl;
      message("clubLogoStatus","لوگوی رسمی ذخیره شد.");
    }catch(e){message("clubLogoStatus","ذخیره لوگو ناموفق بود: "+e.message,true);}
  };
  window.clubynoBackend={client:sb,get user(){return currentUser;},get club(){return currentClub;},updateShirtNumber:async function(playerId,number){if(!currentUser||!currentClub)throw new Error("نشست فعال نیست");const {error}=await sb.from("players").update({shirt_number:number}).eq("id",playerId).eq("club_id",currentClub.id);if(error)throw error;},recordMatchResult:async function(payload){if(!currentUser||!currentClub)throw new Error("برای ذخیره نتیجه وارد حساب شو");const {data,error}=await sb.rpc("record_clubyno_match_result",{p_home_club_id:currentClub.id,p_home_score:payload.homeScore,p_away_score:payload.awayScore,p_home_power:payload.homePower,p_away_power:payload.awayPower,p_home_lineup:payload.homeLineup,p_away_lineup:payload.awayLineup,p_events:payload.events,p_stats:payload.stats});if(error)throw error;return data;},loadMatchHistory:async function(){
  const target=$("matchHistoryRows");if(!target||!currentClub)return;
  const {data,error}=await sb.from("match_engine_results").select("id,home_score,away_score,created_at").eq("home_club_id",currentClub.id).order("created_at",{ascending:false}).limit(5);
  target.innerHTML="";
  if(error){target.textContent="دریافت نتایج ناموفق بود: "+error.message;return;}
  if(!data?.length){target.textContent="هنوز مسابقه ثبت‌شده‌ای برای این باشگاه وجود ندارد.";return;}
  data.forEach(row=>{const line=document.createElement("div");line.className="row";const date=document.createElement("span");date.textContent=new Date(row.created_at).toLocaleString("fa-IR",{dateStyle:"short",timeStyle:"short"})+" · حریف هوش مصنوعی";const score=document.createElement("b");score.textContent=Number(row.home_score).toLocaleString("fa-IR")+" - "+Number(row.away_score).toLocaleString("fa-IR");line.append(date,score);target.appendChild(line);});
}};
  bootstrap();
})();