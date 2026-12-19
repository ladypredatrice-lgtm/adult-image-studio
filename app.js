const API="https://aihorde.net/api";
const $=id=>document.getElementById(id);
const DB_NAME="AdultImageStudioDB", STORE="images";
let db, deferredInstall=null, currentJob=null, pollTimer=null;

function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE,{keyPath:"id",autoIncrement:true});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function tx(mode="readonly"){return db.transaction(STORE,mode).objectStore(STORE);}
function saveImage(item){return new Promise((resolve,reject)=>{const r=tx("readwrite").add(item);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function allImages(){return new Promise((resolve,reject)=>{const r=tx().getAll();r.onsuccess=()=>resolve(r.result.reverse());r.onerror=()=>reject(r.error);});}
function deleteImage(id){return new Promise((resolve,reject)=>{const r=tx("readwrite").delete(id);r.onsuccess=resolve;r.onerror=()=>reject(r.error);});}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600);}
function setStatus(s){$("status").textContent=s;}
function apiKey(){return localStorage.getItem("ais_api_key")||"0000000000";}
function headers(){return {"Content-Type":"application/json","apikey":apiKey(),"Client-Agent":"AdultImageStudio:0.3:android-pwa"};}
function dimensions(){const v=$("ratio").value;return v==="portrait"?[512,768]:v==="landscape"?[768,512]:[512,512];}
function safePrompt(s){return s.trim().length>0 && s.trim().length<1800;}
function buildPrompt(){const base=$("prompt").value.trim();const style=$("style").value;const neg=$("negative").value.trim();let p=base;if(style)p+=", "+style+" style";p+=", fictional adult character, clearly 25 years old or older";if(neg)p+="###"+neg;return p;}
async function startGeneration(){
  if(!safePrompt($("prompt").value)){toast("Ajoute une description (moins de 1 800 caractères).");return;}
  if(currentJob){toast("Une génération est déjà en cours.");return;}
  $("generateBtn").disabled=true;$("result").innerHTML="";$("progressWrap").classList.remove("hidden");$("progressBar").style.width="3%";setStatus("Envoi de la demande à AI Horde…");
  const [width,height]=dimensions();
  const body={prompt:buildPrompt(),params:{width,height,steps:Number($("steps").value),n:Number($("count").value),cfg_scale:7,sampler_name:"k_euler",karras:true},nsfw:true,censor_nsfw:false,trusted_workers:true,r2:true,shared:false,slow_workers:true};
  try{
    const response=await fetch(API+"/v2/generate/async",{method:"POST",headers:headers(),body:JSON.stringify(body)});
    const data=await response.json();
    if(!response.ok)throw new Error(data.message||data.detail||("Erreur API "+response.status));
    currentJob=data.id;setStatus("Demande placée dans la file d’attente…");pollJob();
  }catch(e){setStatus("Impossible de lancer la génération : "+e.message);$("generateBtn").disabled=false;$("progressWrap").classList.add("hidden");currentJob=null;}
}
async function pollJob(){
  if(!currentJob)return;
  try{
    const r=await fetch(API+"/v2/generate/check/"+currentJob,{headers:headers()});const d=await r.json();if(!r.ok)throw new Error(d.message||"Erreur de suivi");
    const total=Number(d.waiting||0)+Number(d.processing||0)+Number(d.finished||0);
    const pct=Number(d.finished||0)>0?Math.min(95,20+Number(d.finished)*70):Math.min(85,10+Number(d.processing||0)*5);
    $("progressBar").style.width=pct+"%";
    setStatus(d.waiting?`En attente : ${d.waiting} demande(s) avant la tienne.`:d.processing?"Une machine prépare ton image…":"Traitement de la demande…");
    if(d.faulted){throw new Error("La demande a échoué ou aucun modèle compatible n’a pu la traiter.");}
    if(d.done){await fetchResults();return;}
    pollTimer=setTimeout(pollJob,5000);
  }catch(e){setStatus("Génération interrompue : "+e.message);finishJob();}
}
async function fetchResults(){
  const r=await fetch(API+"/v2/generate/status/"+currentJob,{headers:headers()});const d=await r.json();if(!r.ok)throw new Error(d.message||"Impossible de récupérer les images");
  const gens=d.generations||[];if(!gens.length){setStatus("La demande est terminée, mais aucune image n’a été renvoyée.");finishJob();return;}
  for(const g of gens){let src=g.img||g.url;if(!src)continue;if(!src.startsWith("data:")&&!src.startsWith("http"))src="data:image/webp;base64,"+src;
    const record={src,prompt:$("prompt").value.trim(),created:Date.now(),model:g.model||"AI Horde"};await saveImage(record);addImageCard($("result"),record,null);
  }
  $("progressBar").style.width="100%";setStatus(gens.length+" image(s) reçue(s) et enregistrée(s) sur cet appareil.");finishJob();toast("Image(s) ajoutée(s) à la galerie.");
}
function finishJob(){clearTimeout(pollTimer);currentJob=null;$("generateBtn").disabled=false;setTimeout(()=>$("progressWrap").classList.add("hidden"),1200);}
function addImageCard(container,item,id){
  const card=document.createElement("article");card.className="image-card";const img=document.createElement("img");img.src=item.src;img.alt="Image générée";img.loading="lazy";card.appendChild(img);
  const actions=document.createElement("div");actions.className="image-actions";
  const download=document.createElement("button");download.textContent="Télécharger";download.onclick=()=>downloadImage(item.src,"adult-image-studio.png");
  actions.appendChild(download);
  if(id!==null){const del=document.createElement("button");del.textContent="Supprimer";del.onclick=async()=>{await deleteImage(id);card.remove();refreshEmpty();};actions.appendChild(del);}
  card.appendChild(actions);container.appendChild(card);
}
function downloadImage(src,name){const a=document.createElement("a");a.href=src;a.download=name;a.target="_blank";document.body.appendChild(a);a.click();a.remove();}
async function renderGallery(){const items=await allImages();$("gallery").innerHTML="";items.forEach(x=>addImageCard($("gallery"),x,x.id));$("emptyGallery").classList.toggle("hidden",items.length>0);}
function refreshEmpty(){if(!$("gallery").children.length)$("emptyGallery").classList.remove("hidden");}
function switchView(name){document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));$("view-"+name).classList.add("active");document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===name));if(name==="gallery")renderGallery();}
document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));
$("generateBtn").addEventListener("click",startGeneration);
$("saveSettings").addEventListener("click",()=>{const k=$("apiKey").value.trim();if(k)localStorage.setItem("ais_api_key",k);else localStorage.removeItem("ais_api_key");toast("Réglages enregistrés.");});
$("clearGallery").addEventListener("click",async()=>{if(!confirm("Effacer toutes les images enregistrées sur cet appareil ?"))return;const items=await allImages();for(const x of items)await deleteImage(x.id);renderGallery();toast("Galerie effacée.");});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").classList.remove("hidden");});
$("installBtn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").classList.add("hidden");});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
(async()=>{try{db=await openDB();$("apiKey").value=localStorage.getItem("ais_api_key")||"";await renderGallery();}catch(e){toast("Stockage local indisponible sur ce navigateur.");}})();
