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
    $("displayNameWrap").style.display=mode==="login"?"none":"block";
    $("usernameWrap").style.display=mode==="login"?"none":"block";
    $("switchAuth").textContent=mode==="login"?"حساب نداری؟ ثبت‌نام کن":"قبلاً حساب ساختی؟ وارد شو";
    message("authMessage","");
  }
  async function loadClub(){
    const {data:club,error}=await sb.from("clubs").select("id,owner_id,name,city,stadium_name,fans,coins,home_color,away_color,league_tier").eq("owner_id",currentUser.id).maybeSingle();
    if(error)throw error;
    if(!club){showGate("club");return;}
    currentClub=club;
    const {data:players,error:pe}=await sb.from("players").select("id,first_name,last_name,position,overall,speed,shooting,passing,dribbling,defending,physical,stamina,morale,fatigue,age").eq("club_id",club.id).order("overall",{ascending:false});
    if(pe)throw pe;
    state.club=club.name;state.short=club.name.slice(0,3).toUpperCase();
    state.stadium=club.stadium_name||"ورزشگاه اختصاصی";
    state.coins=Number(club.coins??25000);state.fans=Number(club.fans??1000);
    if(players?.length){
      state.players=players.map(p=>({id:p.id,name:[p.first_name,p.last_name].filter(Boolean).join(" "),pos:p.position,role:p.position,rating:Math.round(Number(p.overall)/10),overall:Number(p.overall),age:p.age,attributes:{speed:p.speed,shooting:p.shooting,passing:p.passing,dribbling:p.dribbling,defending:p.defending,physical:p.physical},stamina:p.stamina,morale:p.morale,fatigue:p.fatigue}));
    }
    try{localStorage.setItem("clubyno-save",JSON.stringify(state));}catch(_){}
    $("accessGate").style.display="none";
    const p=$("clubIdentity");if(p)p.textContent=club.name+" · مدیر باشگاه";
    render();
  }
  async function bootstrap(){
    showGate("auth");updateAuthMode();
    const {data:{session},error}=await sb.auth.getSession();
    if(error){message("authMessage","خطا در بررسی نشست: "+error.message,true);return;}
    if(!session)return;
    currentUser=session.user;
    try{await loadClub();}catch(e){message("authMessage","خطا در دریافت باشگاه: "+e.message,true);}
  }
  $("switchAuth").addEventListener("click",()=>{mode=mode==="login"?"signup":"login";updateAuthMode();});
  $("authSubmit").addEventListener("click",async()=>{
    const email=$("authEmail").value.trim(),password=$("authPassword").value;
    const username=$("authUsername").value.trim().toLowerCase();
    if(!email||!password){message("authMessage","ایمیل و رمز عبور را وارد کن.",true);return;}
    if(mode==="signup"&&!/^[a-z0-9_]{3,20}$/.test(username)){message("authMessage","نام کاربری باید ۳ تا ۲۰ حرف انگلیسی، عدد یا زیرخط باشد.",true);return;}
    const b=$("authSubmit");b.disabled=true;message("authMessage","در حال ارتباط با سرور...");
    try{
      let result;
      if(mode==="signup"){
        result=await sb.auth.signUp({email,password,options:{data:{username,display_name:$("displayName").value.trim()||username}}});
        if(result.error)throw result.error;
        if(!result.data.session){message("authMessage","حساب ساخته شد. ایمیل تأیید را باز کن و سپس وارد شو.");return;}
      }else{
        result=await sb.auth.signInWithPassword({email,password});
        if(result.error)throw result.error;
      }
      currentUser=result.data.user||result.data.session.user;
      await loadClub();
    }catch(e){message("authMessage",e.message||"ورود ناموفق بود.",true);}
    finally{b.disabled=false;}
  });
  $("createClubSubmit").addEventListener("click",async()=>{
    const name=$("newClubName").value.trim(),city=$("newClubCity").value.trim(),stadium=$("newClubStadium").value.trim();
    if(name.length<3||name.length>32){message("clubMessage","نام باشگاه باید بین ۳ تا ۳۲ نویسه باشد.",true);return;}
    const b=$("createClubSubmit");b.disabled=true;message("clubMessage","در حال ساخت باشگاه و تولید ۲۶ بازیکن...");
    try{
      const {data,error}=await sb.rpc("create_club_with_squad",{p_name:name,p_city:city||null,p_stadium:stadium||"ورزشگاه اختصاصی"});
      if(error)throw error;
      if(!data)throw new Error("شناسه باشگاه از سرور دریافت نشد.");
      await loadClub();
    }catch(e){message("clubMessage",e.message||"ساخت باشگاه انجام نشد.",true);}
    finally{b.disabled=false;}
  });
  $("logoutBtn").addEventListener("click",async()=>{await sb.auth.signOut();currentUser=null;currentClub=null;showGate("auth");updateAuthMode();});
  const oldSaveClub=window.saveClub;
  window.saveClub=async function(){
    oldSaveClub();
    if(!currentClub)return;
    const patch={name:state.club,stadium_name:state.stadium,city:$("clubName")?.dataset.city||currentClub.city};
    const {error}=await sb.from("clubs").update(patch).eq("id",currentClub.id);
    if(error)message("authMessage","ذخیره آنلاین نام باشگاه ناموفق بود: "+error.message,true);
    else currentClub={...currentClub,...patch};
  };
  window.clubynoBackend={client:sb,get user(){return currentUser;},get club(){return currentClub;}};
  bootstrap();
})();