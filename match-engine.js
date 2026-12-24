/* CLUBYNO Match Engine v2: 5 real minutes = 90 match minutes. */
(() => {
 let running=false,elapsed=0,timer=null,minute=0,homeScore=0,awayScore=0,ball={x:50,y:50};
 let stats={homeShots:0,awayShots:0,homeCorners:0,awayCorners:0,homeFouls:0,awayFouls:0};
 const $=id=>document.getElementById(id), pitch=()=>$("livePitch"),log=()=>$("matchLog");
 const fa=n=>Number(n).toLocaleString("fa-IR"),rand=(a,b)=>a+Math.random()*(b-a);
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const home=[[50,91],[14,75],[37,78],[63,78],[86,75],[30,57],[50,60],[70,57],[18,31],[50,24],[82,31]];
 const away=[[50,9],[14,25],[37,22],[63,22],[86,25],[30,43],[50,40],[70,43],[18,69],[50,76],[82,69]];
 let hd=[],ad=[];
 const active=()=>Array.isArray(state?.players)?state.players.slice(0,11):[];
 const playerName=i=>active()[i]?.name||"بازیکن "+(i+1);
 const shirt=(p,i)=>Number(p?.number)||i+1;
 function say(t){if(log())log().innerHTML='<b style="color:#b7f36b">'+fa(minute)+"′</b> "+t+"<br>"+log().innerHTML;}
 function score(){if($("clock"))$("clock").textContent=fa(minute)+"′";if($("homeScore"))$("homeScore").textContent=fa(homeScore);if($("awayScore"))$("awayScore").textContent=fa(awayScore);}
 function setup(){let p=pitch();if(!p)return;hd=[];ad=[];p.innerHTML='<span class="pitch-label">CLUBYNO · پخش زنده</span><span class="live-ball"></span>';
  for(let i=0;i<11;i++){let h=document.createElement("span");h.className="live-player home-player";h.textContent=shirt(active()[i],i);h.title=playerName(i);p.appendChild(h);hd.push(h);
   let a=document.createElement("span");a.className="live-player away-player";a.textContent=i+1;a.title="بازیکن حریف";p.appendChild(a);ad.push(a);}move();}
 function move(){[hd,ad].forEach((team,side)=>team.forEach((el,i)=>{let b=side?away:home;el.style.left=Math.max(4,Math.min(96,b[i][0]+(ball.x-50)*(side?-.13:.13)+rand(-2,2)))+"%";el.style.top=Math.max(4,Math.min(96,b[i][1]+(ball.y-50)*(side?-.12:.12)+rand(-2,2)) )+"%";}));let b=pitch()?.querySelector(".live-ball");if(b){b.style.left=ball.x+"%";b.style.top=ball.y+"%";}}
 function event(){let isHome=Math.random()<.58,i=Math.floor(Math.random()*11),name=isHome?playerName(i):["امیر رضایی","حامد کریمی","مهدی احمدی","علی نوری","رضا محمدی","پارسا حسینی","سامان اکبری","آراد جعفری","کیان موسوی","محمد صالحی","یاسین مرادی"][i],team=isHome?(state.club||"تیم میزبان"):"آذرخش",r=Math.random();
  if(r<.25)say(esc(name)+" پاس کوتاهی می‌دهد؛ "+esc(team)+" مالک توپ است.");
  else if(r<.42)say(esc(name)+" از جناح پیشروی می‌کند و فضای ارسال پیدا می‌کند.");
  else if(r<.55)say(esc(name)+" توپ را قطع می‌کند و ضدحمله آغاز می‌شود.");
  else if(r<.65){if(isHome)stats.homeCorners++;else stats.awayCorners++;say("ارسال "+esc(name)+" به کرنر می‌رود.");}
  else if(r<.75){if(isHome)stats.homeFouls++;else stats.awayFouls++;say("خطا روی "+esc(name)+"؛ داور ضربه آزاد اعلام می‌کند.");}
  else {if(isHome)stats.homeShots++;else stats.awayShots++;if(Math.random()<.075){if(isHome)homeScore++;else awayScore++;say('<strong style="color:#d8ff9b">گللل! '+esc(name)+' توپ را به تور دروازه می‌رساند!</strong>');}else say("شوت "+esc(name)+" را دروازه‌بان مهار می‌کند یا توپ از کنار دروازه بیرون می‌رود.");}}
 function tick(){elapsed++;minute=Math.min(90,Math.floor(elapsed*90/300));if(elapsed===150){minute=45;say("پایان نیمه اول؛ بازیکنان راهی رختکن می‌شوند.");}
  if(elapsed>150&&elapsed%5===0)event();ball.x=Math.max(5,Math.min(95,ball.x+rand(-12,12)));ball.y=Math.max(5,Math.min(95,ball.y+rand(-9,9)));move();score();if(elapsed>=300)finish();}
 function finish(){clearInterval(timer);timer=null;running=false;minute=90;score();say("<strong>سوت پایان! نتیجه نهایی "+fa(homeScore)+" - "+fa(awayScore)+"</strong>");say("آمار: شوت "+fa(stats.homeShots)+"-"+fa(stats.awayShots)+" | کرنر "+fa(stats.homeCorners)+"-"+fa(stats.awayCorners));state.played=true;state.lastMatch={home:state.club||"باشگاه شما",away:"آذرخش",homeScore,awayScore,stats,playedAt:new Date().toISOString()};if(typeof save==="function")save();if($("startMatch"))$("startMatch").textContent="✓ مسابقه پایان یافت";}
 function start(){if(running||elapsed>=300)return;if(elapsed===0){homeScore=awayScore=0;stats={homeShots:0,awayShots:0,homeCorners:0,awayCorners:0,homeFouls:0,awayFouls:0};setup();if(log())log().textContent="سوت آغاز مسابقه!";}running=true;if($("startMatch"))$("startMatch").textContent="● مسابقه در جریان";timer=setInterval(tick,1000);}
 function renderSubs(){let o=$("subOut"),n=$("subIn");if(!o||!n)return;o.innerHTML=active().map((p,i)=>'<option value="'+i+'">'+esc(p.name)+' · #'+shirt(p,i)+'</option>').join("");n.innerHTML=(state.players||[]).slice(11).map((p,i)=>'<option value="'+(i+11)+'">'+esc(p.name)+' · #'+shirt(p,i+11)+'</option>').join("");}
 function sub(){if(!running)return toast("تعویض فقط هنگام جریان مسابقه ممکن است.");let oi=Number($("subOut")?.value),ii=Number($("subIn")?.value);if(!state.players?.[oi]||!state.players?.[ii]||ii<11)return toast("بازیکن ذخیره را انتخاب کن.");let out=state.players[oi],inn=state.players[ii];state.players[oi]=inn;state.players[ii]=out;setup();renderSubs();say("تعویض: "+esc(inn.name)+" به جای "+esc(out.name)+" وارد زمین شد.");if(typeof save==="function")save();}
 window.startMatch=start;window.applySubstitution=sub;window.renderSubstitutions=renderSubs;
 document.addEventListener("DOMContentLoaded",()=>{setup();score();renderSubs();});setup();score();renderSubs();
})();