// Cyber Prince : synchronisation Supabase (connexion anonyme pour les clients, e-mail + mot de passe pour l'admin).
// Les données restent d'abord locales (offline-first) ; ce module pousse et récupère quand la connexion revient.
import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";
import {SUPABASE_URL,SUPABASE_KEY} from "./supabase-config.js";
const sb=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const T="cloud_docs",BUCKET="client-files";
const COLS=["sales","exp","orders","stock","products","files","posts","feedback","docs","cards","pays","settings","transactions"],OWN=["orders","files","docs","feedback","cards"];
let isAdm=false,uid="",chan=null,lastPull="";
const setErr=c=>{CLOUDERR=c||"";try{cbar()}catch(e){}};
S.cid=S.cid||{};COLS.forEach(c=>{S[c]=S[c]||[];S.cid[c]=S.cid[c]||[]});
const clean=r=>{const o={};for(const k in r){if(k==="sync"||k==="cloud"||r[k]===undefined)continue;o[k]=r[k]}return o};
const known=(c,id)=>{if(!S.cid[c].includes(id))S.cid[c].push(id)};
const code=e=>{const m=String((e&&(e.code||e.message||e.error))||"").toLowerCase();
 if(m.includes("anonymous")||m.includes("anon_disabled"))return "anon_disabled";
 if(m.includes("row-level")||m.includes("42501")||m.includes("not authorized")||m.includes("unauthorized"))return "permission-denied";
 if(m.includes("failed to fetch")||m.includes("network"))return "unavailable";
 return m.slice(0,60)||"error"};
// Envoi d'une fiche vers le cloud (et du fichier vers le stockage privé pour la collection « files »)
CLOUD.push=async(col,rec)=>{try{if(!uid)return false;
 if(!isAdm&&!OWN.includes(col))return true;
 if(!isAdm&&!rec.cloud&&Date.now()-(rec.ts||0)<3000){setTimeout(()=>window.sync(),3300);return false}
 if(!isAdm&&OWN.includes(col)&&!rec.owner)rec.owner=uid;
 if(col==="files"&&!rec.path&&!isAdm){const b=await fget(rec.id);
  if(!b){rec.tries=(rec.tries||0)+1;if(rec.tries<6){setTimeout(()=>window.sync(),2500);return false}}
  else{const p=uid+"/"+rec.id;const u=await sb.storage.from(BUCKET).upload(p,b,{contentType:b.type||"application/octet-stream",upsert:true});if(u.error)throw u.error;rec.path=p}}
 const data=clean(rec);let r;
 if(isAdm)r=await sb.from(T).upsert({collection:col,id:rec.id,data},{onConflict:"collection,id"});
 else if(!rec.cloud){r=await sb.from(T).insert({collection:col,id:rec.id,owner:uid,data});if(r.error&&r.error.code==="23505")r={error:null};rec.cloud=true}
 else if(col==="docs")r=await sb.from(T).update({data}).eq("collection",col).eq("id",rec.id);
 else r={error:null};
 if(r.error)throw r.error;
 known(col,rec.id);setErr("");return true}catch(e){console.warn("sync",col,e&&(e.code||e.message));setErr(code(e));return false}};
// Suppressions : réservées à l'administrateur
async function delSync(){if(!uid||!isAdm||!navigator.onLine)return;
 for(const c of COLS){const cur=new Set(S[c].map(x=>x.id));for(const id of[...S.cid[c]]){if(!cur.has(id)){try{const r=await sb.from(T).delete().eq("collection",c).eq("id",id);if(!r.error)S.cid[c]=S.cid[c].filter(x=>x!==id)}catch(e){}}}}store()}
const osync=window.sync;window.sync=async()=>{await osync();await delSync();await pull()};
const refresh=()=>{["shop","news","fb","hist","docs","loyUI","debtUI"].forEach(f=>{try{window[f]()}catch(e){}});badge();if(authed&&!$("#panel").classList.contains("hide"))draw()};
const upsertLocal=row=>{const col=row.collection,id=row.id;if(!S[col])return false;const i=S[col].findIndex(x=>x.id===id);
 const n=Object.assign({},row.data,{id,sync:"synced",cloud:true});
 if(i<0)S[col].push(n);else if(S[col][i].sync==="synced")S[col][i]=n;known(col,id);return true};
const removeLocal=(col,id)=>{if(!S[col])return false;const i=S[col].findIndex(x=>x.id===id);if(i>=0)S[col].splice(i,1);S.cid[col]=S.cid[col].filter(x=>x!==id);return true};
// Récupération : première fois tout ce que l'on a le droit de voir, ensuite seulement les changements
async function pull(){if(!uid||!navigator.onLine)return;let ch=false;
 try{let from=0,max=lastPull;const step=1000;
  for(;;){let q=sb.from(T).select("collection,id,data,updated_at").order("updated_at",{ascending:true}).range(from,from+step-1);if(lastPull)q=q.gt("updated_at",lastPull);
   const r=await q;if(r.error)throw r.error;(r.data||[]).forEach(x=>{if(upsertLocal(x))ch=true;if(!max||x.updated_at>max)max=x.updated_at});
   if(!r.data||r.data.length<step)break;from+=step}
  lastPull=max;
  if(ch){COLS.forEach(c=>S[c].sort((a,b)=>(b.ts||0)-(a.ts||0)));store();refresh()}
  if(CLOUDERR)setErr("")}catch(e){console.warn("pull",e&&(e.code||e.message));setErr(code(e))}}
function listen(){if(chan){sb.removeChannel(chan);chan=null}if(!uid)return;
 chan=sb.channel("cp-docs-"+uid).on("postgres_changes",{event:"*",schema:"public",table:T},p=>{
  if(p.eventType==="DELETE"){const o=p.old||{};if(removeLocal(o.collection,o.id)){store();refresh()}}
  else if(upsertLocal(p.new)){const c=p.new.collection;S[c].sort((a,b)=>(b.ts||0)-(a.ts||0));store();refresh()}}).subscribe()}
async function whoAdm(){try{const r=await sb.from("admins").select("user_id").maybeSingle();return !!(r.data&&r.data.user_id)}catch(e){return false}}
let wasAdm=false;
async function onSession(session){const u=session&&session.user;uid=u?u.id:"";isAdm=u?await whoAdm():false;
 ISADM=isAdm;MYUID=uid;CLOUDON=true;CLOUD.ready=true;
 if(wasAdm&&!isAdm){["sales","exp","stock","orders","files","docs","feedback","cards","pays","transactions"].forEach(c=>{S[c]=[];S.cid[c]=[]});lastPull="";store();refresh()}
 wasAdm=isAdm;
 if(u){listen();window.sync()}else{const r=await sb.auth.signInAnonymously();if(r.error)setErr(code(r.error))}
 badge();cbar()}
sb.auth.onAuthStateChange((ev,session)=>{if(ev==="INITIAL_SESSION"||ev==="SIGNED_IN"||ev==="SIGNED_OUT"||ev==="USER_UPDATED")setTimeout(()=>onSession(session),0)});
addEventListener("online",async()=>{const s=(await sb.auth.getSession()).data.session;if(!s)sb.auth.signInAnonymously().catch(()=>{})});
// Connexion admin : e-mail + mot de passe, puis code local
const pin=document.getElementById("pin");
pin.previousElementSibling.insertAdjacentHTML("beforebegin","<label for='fbE'>E-mail administrateur</label><input id='fbE' type='email' autocomplete='username'><label for='fbW'>Mot de passe</label><input id='fbW' type='password' autocomplete='current-password'>");
document.getElementById("pinGo").addEventListener("click",async e=>{if(isAdm)return;e.stopImmediatePropagation();
 const em=$("#fbE").value.trim(),pw=$("#fbW").value;if(!em||!pw){$("#pinE").textContent="Saisissez l\u2019e-mail et le mot de passe";return}
 $("#pinE").textContent="Connexion\u2026";
 const r=await sb.auth.signInWithPassword({email:em,password:pw});
 if(r.error){$("#pinE").textContent=/fetch|network/i.test(r.error.message||"")?"Connexion internet n\u00e9cessaire":"E-mail ou mot de passe incorrect";return}
 const ok=await sb.from("admins").select("user_id").maybeSingle();
 if(!ok.data){await sb.auth.signOut();$("#pinE").textContent="Ce compte n\u2019est pas administrateur";return}
 isAdm=true;ISADM=true;$("#pinE").textContent="";$("#fbW").value="";document.getElementById("pinGo").onclick()},true);
document.getElementById("quit").addEventListener("click",()=>{window.sync().finally(()=>sb.auth.signOut())});
// Admin : téléchargement d'un fichier client depuis le stockage privé (lien valable 5 minutes)
document.addEventListener("click",e=>{const b=e.target.closest("[data-fd]");if(!b||!isAdm)return;const f=S.files.find(x=>x.id===b.dataset.fd);if(!f||!f.path)return;
 e.stopImmediatePropagation();toast("Préparation du fichier\u2026");
 sb.storage.from(BUCKET).createSignedUrl(f.path,300,{download:f.name||true}).then(r=>{if(r.error||!r.data)throw r.error;const a=document.createElement("a");a.href=r.data.signedUrl;a.rel="noopener";document.body.appendChild(a);a.click();a.remove()}).catch(()=>toast("Fichier introuvable dans le cloud"))},true);
setInterval(()=>{if(navigator.onLine&&uid)window.sync()},20000);
window.cloudToken=async()=>{const s=(await sb.auth.getSession()).data.session;return s?s.access_token:""};
window.cloudEmail=()=>{try{const s=JSON.parse(localStorage.getItem("sb-"+new URL(SUPABASE_URL).hostname.split(".")[0]+"-auth-token")||"null");return(s&&s.user&&!s.user.is_anonymous&&s.user.email)||""}catch(e){return""}};
window.watchTx=(id,cb)=>{const ch=sb.channel("cp-tx-"+id).on("postgres_changes",{event:"*",schema:"public",table:T,filter:"id=eq."+id},p=>{if(p.new&&p.new.collection==="transactions")cb(p.new.data)}).subscribe();return()=>sb.removeChannel(ch)};
// Alertes téléphone : autorisation seulement pour l'instant (les notifications push arriveront avec le serveur de notifications)
window.enablePush=async()=>Notification.requestPermission();
