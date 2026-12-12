const CACHE="portugal-battle-royal-pwa-v109";
const CORE=["./","./index.html","./styles.css","./theme.css","./vendor/fonts/alegreya-latin-700-normal.woff2","./vendor/fonts/alegreya-sc-latin-700-normal.woff2","./game-theme.css","./mobile-app.css","./responsive-layout.css","./dashboard.css","./game.js","./dashboard.js","./diplomacy.js","./geology.js","./geology.css","./resources.js","./resources.css","./data/livestock_resources.json","./data/agricultural_resources.json","./data/geological_resources.json","./app-shell.js","./ui.js","./map-section.js","./map-section.css","./regions.js","./regions.css","./manifest.webmanifest","./icon.svg","./icons/icon-180.png","./icons/icon-192.png","./vendor/leaflet/leaflet.js","./vendor/leaflet/leaflet.css","./data/portugal-municipalities-render.geojson","./data/municipality-adjacency.json","./data/portugal-nuts3.geojson","./data/portugal-nuts2.geojson","./data/nuts2.json","./data/sea-routes.json"];
self.addEventListener("install",event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(CORE.map(path=>new Request(path,{cache:"reload"})));await self.skipWaiting()})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim()})()));
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
  url.search="";
  const cacheKey=new Request(url.href,{method:"GET"});
  const store=response=>{if(!response.ok)return Promise.resolve();const copy=response.clone();return caches.open(CACHE).then(cache=>cache.put(cacheKey,copy))};
  // Large, rarely changing files: answer from cache at once and refresh in the background.
  if(/\/(data|vendor|icons)\//.test(url.pathname)){
   const network=fetch(request);
   event.waitUntil(network.then(store).catch(()=>{}));
   event.respondWith(caches.match(cacheKey).then(cached=>cached||network.then(response=>response.clone())));
   return;
  }
  event.respondWith((async()=>{
   try{const response=await fetch(request);if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(cacheKey,copy));}return response;}
   catch(error){const cached=await caches.match(cacheKey);if(cached)return cached;if(request.mode==="navigate")return(await caches.match("./index.html"))||Response.error();return new Response("Offline: recurso indisponível.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});}
  })());
});
