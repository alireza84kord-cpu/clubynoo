const CACHE="clubyno-messenger-v27";
const ASSETS=["./","./index.html","./social.js","./clubyno-social-messenger-v2.css","./clubyno-design-system.css","./clubyno-organized.css","./clubyno-premium-2026.css","./theme.css","./clubyno-real-ui.css","./clubyno-signature-2026.css","./rubika.css","./premium.js","./manifest.json","./icon.svg","./admin.html","./admin-panel.css","./admin-panel.js"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=="GET"||url.origin!==self.location.origin)return;
 event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(response=>{
  if(response.ok&& (url.pathname.endsWith(".js")||url.pathname.endsWith(".css")||url.pathname.endsWith(".json")||url.pathname.endsWith(".svg")||url.pathname.endsWith(".html"))) {const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(req,copy));}
  return response;
 }).catch(()=>caches.match("./index.html"))));
});