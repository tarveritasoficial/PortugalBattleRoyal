const CACHE="portugal-battle-royal-pwa-v13";
const RUNTIME="portugal-battle-royal-runtime-v1";
const CORE=["./","./index.html","./styles.css","./game-theme.css","./mobile-app.css","./responsive-layout.css","./game.js","./app-shell.js","./manifest.webmanifest","./icon.svg","./vendor/leaflet/leaflet.js","./vendor/leaflet/leaflet.css","./data/portugal-municipalities-render.geojson","./data/municipality-adjacency.json"];
self.addEventListener("install",event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(CORE);await self.skipWaiting()})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>![CACHE,RUNTIME].includes(key)).map(key=>caches.delete(key)));await self.clients.claim()})()));
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin===self.location.origin){
  url.search="";
  const cacheKey=new Request(url.href,{method:"GET"});
  event.respondWith((async()=>{
   try{const response=await fetch(request);if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(cacheKey,copy));}return response;}
   catch(error){const cached=await caches.match(cacheKey);if(cached)return cached;if(request.mode==="navigate")return(await caches.match("./index.html"))||Response.error();return new Response("Offline: recurso indisponível.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});}
  })());
  return;
 }
 if(url.hostname==="unpkg.com"||url.hostname==="cdn.jsdelivr.net"){
  event.respondWith((async()=>{
   const cache=await caches.open(RUNTIME);
   try{const response=await fetch(request);if(response.ok||response.type==="opaque"){cache.put(request,response.clone()).catch(()=>{});}return response;}
   catch(error){const cached=await cache.match(request);if(cached)return cached;return Response.error();}
  })());
 }
});
