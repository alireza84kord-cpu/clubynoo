/* CLUBYNO Match Engine v1.1
   Five-minute real-time match, 90 simulated minutes.
   Goals are probabilistic; a 0-0 result is fully possible. */
(() => {
  let running = false, elapsed = 0, clockTimer = null, minute = 0;
  let homeScore = 0, awayScore = 0, possession = "home";
  let stats = {homeShots:0,awayShots:0,homeOnTarget:0,awayOnTarget:0,homeCorners:0,awayCorners:0,homeFouls:0,awayFouls:0};
  let homeDots = [], awayDots = [], ball = {x:50,y:50};
  const pitch = () => document.getElementById("livePitch");
  const log = () => document.getElementById("matchLog");
  const fa = n => Number(n).toLocaleString("fa-IR");
  const esc = value => String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\"/g,"&quot;").replace(new RegExp(String.fromCharCode(39),"g"),"&#39;");
  const rand = (a,b) => a + Math.random()*(b-a);
  const formations = {
    home:[[50,91],[14,75],[37,78],[63,78],[86,75],[30,57],[50,60],[70,57],[18,31],[50,24],[82,31]],
    away:[[50,9],[14,25],[37,22],[63,22],[86,25],[30,43],[50,40],[70,43],[18,69],[50,76],[82,69]]
  };
  function strength(){
    const players = Array.isArray(state?.players) ? state.players : [];
    const avg = players.length ? players.reduce((s,p)=>s+(Number(p.rating)||50),0)/players.length : 60;
    const mentality = document.getElementById("mentality")?.value || "متعادل";
    const press = document.getElementById("press")?.value || "متوسط";
    let tactical = mentality.includes("هجومی") ? 3 : mentality.includes("دفاعی") ? -2 : 0;
    tactical += press==="پرس از جلو" ? 1 : press==="پرس سنگین" ? 2 : press==="بلوک دفاعی" ? -1 : 0;
    return Math.max(35,Math.min(95,avg+tactical));
  }
  function setupPitch(){
    const p=pitch(); if(!p) return;
    homeDots=[]; awayDots=[];
    p.innerHTML='<span class="pitch-label">CLUBYNO LIVE · 5 MIN</span><span class="live-ball"></span>';
    const ballEl=p.querySelector(".live-ball");
    for(let i=0;i<11;i++){
      const h=document.createElement("span");h.className="live-player home-player";h.textContent=String(i+1);p.appendChild(h);homeDots.push(h);
      const a=document.createElement("span");a.className="live-player away-player";a.textContent=String(i+1);p.appendChild(a);awayDots.push(a);
    }
    movePlayers();
    ballEl.style.left=ball.x+"%";ballEl.style.top=ball.y+"%";
  }
  function movePlayers(){
    [homeDots,awayDots].forEach((team,side)=>{
      const base=side===0?formations.home:formations.away;
      team.forEach((el,i)=>{
        const driftX=(ball.x-50)*(side===0?.12:-.12)+rand(-3,3);
        const driftY=(ball.y-50)*(side===0?.10:-.10)+rand(-2.5,2.5);
        const x=Math.max(5,Math.min(95,base[i][0]+driftX));
        const y=Math.max(5,Math.min(95,base[i][1]+driftY));
        el.style.left=x+"%";el.style.top=y+"%";
      });
    });
    const b=pitch()?.querySelector(".live-ball");
    if(b){b.style.left=ball.x+"%";b.style.top=ball.y+"%";}
  }
  function addLog(message){
    if(!log())return;
    const stamp='<b style="color:#a6f36b">'+fa(minute)+"′</b> ";
    log().innerHTML=stamp+message+"<br>"+log().innerHTML;
    const lines=log().innerHTML.split("<br>");
    if(lines.length>70)log().innerHTML=lines.slice(0,70).join("<br>");
  }
  function updateScore(){
    const h=document.getElementById("homeScore"),a=document.getElementById("awayScore");
    if(h)h.textContent=fa(homeScore);if(a)a.textContent=fa(awayScore);
    const c=document.getElementById("clock");
    if(c)c.textContent=fa(minute)+"′";
  }
  function eventFor(side){
    const isHome=side==="home";
    const teamName=isHome?esc(state.club||"باشگاه شما"):"آذرخش";
    const other=isHome?"آذرخش":esc(state.club||"باشگاه شما");
    const s=stats;
    const roll=Math.random();
    if(roll<.20){
      if(isHome)s.homeFouls++;else s.awayFouls++;
      return teamName+" مرتکب خطا شد؛ ضربه آزاد.";
    }
    if(roll<.34)return "پاس‌کاری کوتاه و حفظ مالکیت توپ توسط "+teamName+".";
    if(roll<.44)return other+" توپ را قطع کرد و ضدحمله را آغاز کرد.";
    if(roll<.54){
      if(isHome)s.homeCorners++;else s.awayCorners++;
      return "ارسال توپ به کرنر برای "+teamName+".";
    }
    if(roll<.62)return "آفساید "+teamName+"؛ حرکت مهاجم زودتر از خط دفاع بود.";
    if(roll<.69)return "داور به بازیکن "+teamName+" کارت زرد نشان داد.";
    if(roll<.75)return "بازیکن "+teamName+" به دلیل مصدومیت جزئی کنار خط بررسی شد.";
    if(roll<.79)return "دروازه‌بان "+teamName+" با خروج به‌موقع توپ را جمع کرد.";
    if(isHome)s.homeShots++;else s.awayShots++;
    const power= isHome?strength():rand(54,82);
    const xg=Math.max(.035,Math.min(.19,.075+(power-65)*.002+(isHome?.012:0)));
    if(Math.random()<xg){
      if(isHome){homeScore++;s.homeOnTarget++;}else{awayScore++;s.awayOnTarget++;}
      addLog("⚽ <b style='color:#d4ff8a'>گل! "+teamName+" به گل رسید.</b>");
      return null;
    }
    if(Math.random()<.42){
      if(isHome)s.homeOnTarget++;else s.awayOnTarget++;
      return "شوت خطرناک "+teamName+"؛ دروازه‌بان توپ را مهار کرد.";
    }
    return "شوت "+teamName+" از کنار دروازه به بیرون رفت.";
  }
  function tick(){
    elapsed++;
    minute=Math.min(90,Math.floor(elapsed/300*90));
    if(Math.random()<.50){
      possession=Math.random()<(strength()/100)?"home":"away";
      const dir=possession==="home"?1:-1;
      ball.x=Math.max(7,Math.min(93,rand(25,75)+dir*rand(0,16)));
      ball.y=rand(12,88);
      const event=eventFor(possession);
      if(event)addLog(event);
    }else{
      ball.x=Math.max(7,Math.min(93,ball.x+rand(-12,12)));
      ball.y=Math.max(8,Math.min(92,ball.y+rand(-10,10)));
    }
    movePlayers();updateScore();
    if(elapsed>=300)finish();
  }
  function renderStats(){
    return "آمار: شوت "+fa(stats.homeShots)+"-"+fa(stats.awayShots)+" | کرنر "+fa(stats.homeCorners)+"-"+fa(stats.awayCorners)+" | خطا "+fa(stats.homeFouls)+"-"+fa(stats.awayFouls);
  }
  function finish(){
    stop();
    minute=90;updateScore();
    addLog("🏁 <b>سوت پایان! نتیجه نهایی: "+fa(homeScore)+" - "+fa(awayScore)+"</b>");
    addLog(renderStats());
    state.played=true;
    state.lastMatch={home:state.club||"باشگاه شما",away:"آذرخش",homeScore,awayScore,stats,playedAt:new Date().toISOString()};
    if(typeof save==="function")save();
    const b=document.getElementById("startMatch");if(b)b.textContent="✓ مسابقه پایان یافت";
  }
  function start(){
    if(running||elapsed>=300)return;
    if(elapsed===0){homeScore=0;awayScore=0;minute=0;setupPitch();addLog("سوت آغاز مسابقه؛ دو تیم بازی را شروع کردند.");}
    running=true;
    const b=document.getElementById("startMatch");if(b)b.textContent="● مسابقه در جریان";
    clockTimer=setInterval(tick,1000);
  }
  function stop(){
    running=false;
    if(clockTimer)clearInterval(clockTimer);
    clockTimer=null;
    const b=document.getElementById("startMatch");
    if(b&&elapsed<300)b.textContent=elapsed?"▶ ادامه مسابقه":"▶ شروع مسابقه";
  }
  function reset(){
    stop();elapsed=0;minute=0;homeScore=0;awayScore=0;possession="home";
    stats={homeShots:0,awayShots:0,homeOnTarget:0,awayOnTarget:0,homeCorners:0,awayCorners:0,homeFouls:0,awayFouls:0};
    ball={x:50,y:50};updateScore();setupPitch();
    if(log())log().textContent="مسابقه آماده شروع است. نتیجه از پیش تعیین نشده و حتی ۰-۰ ممکن است.";
    const b=document.getElementById("startMatch");if(b)b.textContent="▶ شروع مسابقه";
  }
  window.startMatch=start;
  window.pauseMatch=stop;
  window.resetMatch=reset;
  document.addEventListener("DOMContentLoaded",()=>{setupPitch();updateScore();});
  setupPitch();updateScore();
})();