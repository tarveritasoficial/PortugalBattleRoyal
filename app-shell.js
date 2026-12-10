(()=>{"use strict";
const installButton=document.getElementById("installAppBtn");
let installPrompt=null;
const standalone=()=>window.matchMedia("(display-mode: standalone)").matches||window.matchMedia("(display-mode: fullscreen)").matches||window.navigator.standalone===true;
const mobileQuery=window.matchMedia("(max-width: 850px), (max-height: 500px) and (orientation: landscape) and (pointer: coarse)");
function syncAppMode(){const mobile=mobileQuery.matches;document.documentElement.dataset.experience=mobile?"mobile":"website";document.documentElement.classList.toggle("is-installed-app",standalone());document.documentElement.classList.toggle("is-mobile-experience",mobile);if(installButton)installButton.hidden=standalone()||!mobile;}
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;syncAppMode();});
window.addEventListener("appinstalled",()=>{installPrompt=null;syncAppMode();});
if(installButton){installButton.addEventListener("click",async()=>{if(installPrompt){installPrompt.prompt();const choice=await installPrompt.userChoice;if(choice?.outcome==="accepted")installPrompt=null;syncAppMode();return;}const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);alert(isIOS?"Para instalar: toca em Partilhar e escolhe 'Adicionar ao ecrã principal'.":"Para instalar: abre o menu do Chrome (⋮) e escolhe 'Instalar aplicação' ou 'Adicionar ao ecrã principal'.");});}
if("serviceWorker"in navigator){
 let reloadedForController=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
  if(reloadedForController)return;
  reloadedForController=true;
  window.location.reload();
 });
 window.addEventListener("load",async()=>{
  try{
   const registration=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});
   registration.update().catch(()=>{});
  }catch(error){console.warn("PWA service worker registration failed",error);}
 });
}
syncAppMode();
window.addEventListener("pageshow",syncAppMode);
window.addEventListener("resize",syncAppMode);if(mobileQuery.addEventListener)mobileQuery.addEventListener("change",syncAppMode);else mobileQuery.addListener(syncAppMode);
})();
