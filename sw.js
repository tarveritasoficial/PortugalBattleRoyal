const CACHE="portugal-battle-royal-v7-mobile-layout";
const CORE=["./","./index.html","./styles.css","./game-theme.css","./game.js","./manifest.webmanifest","./icon.svg","./data/portugal-municipalities.geojson","./data/municipality-adjacency.json"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==self.location.origin)return;
  url.search="";
  const cacheKey=new Request(url.href,{method:"GET"});
  event.respondWith((async()=>{
    try{
      const response=await fetch(request);
      if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(cacheKey,copy));}
      return response;
    }catch(error){
      const cached=await caches.match(cacheKey);
      if(cached)return cached;
      if(request.mode==="navigate")return (await caches.match("./index.html"))||Response.error();
      return new Response("Offline: resource unavailable.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
    }
  })());
});