// Cyber Prince : synchronisation Firebase (Auth anonyme pour les clients, e-mail/mot de passe pour l'admin).
// Les données restent d'abord locales (offline-first) ; ce module pousse et récupère quand la connexion revient.
import {initializeApp} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInAnonymously,signInWithEmailAndPassword,signOut} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {getFirestore,doc,setDoc,updateDoc,deleteDoc,collection,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import {getStorage,ref,uploadBytes,getDownloadURL} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js";
import {CFG} from "./firebase-config.js";
const app=initializeApp(CFG),auth=getAuth(app),db=getFirestore(app),st=getStorage(app);
const COLS=["sales","exp","orders","stock","products","files","posts","feedback","docs","cards"],PUB=["products","posts"],OWN=["orders","files","docs","feedback","cards"];
let unsubs=[],isAdm=false;const setErr=c=>{CLOUDERR=c||"";try{cbar()}catch(e){}};S.cid=S.cid||{};COLS.forEach(c=>{S[c]=S[c]||[];S.cid[c]=S.cid[c]||[]});
const clean=r=>{const o={};for(const k in r){if(k==="sync"||k==="cloud"||r[k]===undefined)continue;o[k]=r[k]}return o};
const known=(c,id)=>{if(!S.cid[c].includes(id))S.cid[c].push(id)};
CLOUD.push=async(col,rec)=>{try{const u=auth.currentUser;if(!u)return false;
 if(!isAdm&&!OWN.includes(col))return true;
 if(!isAdm&&!rec.cloud&&Date.now()-(rec.ts||0)<3000){setTimeout(()=>window.sync(),3300);return false}
 if(!isAdm&&OWN.includes(col)&&!rec.owner)rec.owner=u.uid;
 if(col==="files"&&!rec.path&&!isAdm){const b=await fget(rec.id);if(!b){rec.tries=(rec.tries||0)+1;if(rec.tries<6){setTimeout(()=>window.sync(),2500);return false}}else{const p="files/"+u.uid+"/"+rec.id;await uploadBytes(ref(st,p),b,{contentType:b.type||"application/octet-stream"});rec.path=p}}
 const d=doc(db,col,rec.id);
 if(isAdm)await setDoc(d,clean(rec),{merge:true});
 else if(!rec.cloud){await setDoc(d,clean(rec));rec.cloud=true}
 else if(col==="orders")await updateDoc(d,{pay:rec.pay||{}});
 else if(col==="docs")await updateDoc(d,{text:rec.text||"",status:rec.status});
 known(col,rec.id);setErr("");return true}catch(e){console.warn("sync",col,e&&e.code);setErr((e&&e.code)||"error");return false}};
async function delSync(){if(!auth.currentUser||!navigator.onLine)return;
 for(const c of(isAdm?COLS:["files"])){const cur=new Set(S[c].map(x=>x.id));for(const id of[...S.cid[c]]){if(!cur.has(id)){try{await deleteDoc(doc(db,c,id));S.cid[c]=S.cid[c].filter(x=>x!==id)}catch(e){}}}}store()}
const osync=window.sync;window.sync=async()=>{await osync();await delSync()};
const refresh=()=>{["shop","news","fb","hist","docs","loyUI"].forEach(f=>{try{window[f]()}catch(e){}});badge();if(authed&&!$("#panel").classList.contains("hide"))draw()};
const merge=(col,snap)=>{let ch=false;snap.docChanges().forEach(c=>{const id=c.doc.id,i=S[col].findIndex(x=>x.id===id);ch=true;
 if(c.type==="removed"){if(i>=0)S[col].splice(i,1);S.cid[col]=S.cid[col].filter(x=>x!==id);return}
 const n=Object.assign({},c.doc.data(),{id,sync:"synced",cloud:true});
 if(i<0)S[col].push(n);else if(S[col][i].sync==="synced")S[col][i]=n;known(col,id)});
 if(ch){S[col].sort((a,b)=>(b.ts||0)-(a.ts||0));store();refresh()}};
function listen(){unsubs.forEach(u=>u());unsubs=[];const u=auth.currentUser;if(!u)return;
 const add=(c,q)=>unsubs.push(onSnapshot(q,s=>merge(c,s),e=>{console.warn("listen",c,e.code);setErr(e.code)}));
 if(isAdm)COLS.forEach(c=>add(c,collection(db,c)));
 else{PUB.forEach(c=>add(c,collection(db,c)));OWN.forEach(c=>add(c,query(collection(db,c),where("owner","==",u.uid))));add("feedback",query(collection(db,"feedback"),where("pub","==",true)))}}
let wasAdm=false;
onAuthStateChanged(auth,u=>{isAdm=!!(u&&!u.isAnonymous);ISADM=isAdm;MYUID=u?u.uid:"";CLOUDON=true;CLOUD.ready=true;
 if(wasAdm&&!isAdm){["sales","exp","stock","orders","files","docs","feedback","cards"].forEach(c=>{S[c]=[];S.cid[c]=[]});store();refresh()}
 wasAdm=isAdm;if(u){listen();window.sync()}else signInAnonymously(auth).catch(e=>setErr(e.code));badge();cbar()});
addEventListener("online",()=>{if(!auth.currentUser)signInAnonymously(auth).catch(()=>{})});
// Connexion admin : e-mail + mot de passe Firebase, puis code local
const pin=document.getElementById("pin");
pin.previousElementSibling.insertAdjacentHTML("beforebegin","<label for='fbE'>E-mail administrateur</label><input id='fbE' type='email' autocomplete='username'><label for='fbW'>Mot de passe</label><input id='fbW' type='password' autocomplete='current-password'>");
document.getElementById("pinGo").addEventListener("click",async e=>{if(isAdm)return;e.stopImmediatePropagation();
 const em=$("#fbE").value.trim(),pw=$("#fbW").value;if(!em||!pw){$("#pinE").textContent="Saisissez l\u2019e-mail et le mot de passe";return}
 $("#pinE").textContent="Connexion\u2026";
 try{await signInWithEmailAndPassword(auth,em,pw);isAdm=true;ISADM=true;$("#pinE").textContent="";$("#fbW").value="";document.getElementById("pinGo").onclick()}
 catch(err){$("#pinE").textContent=err&&err.code==="auth/network-request-failed"?"Connexion internet n\u00e9cessaire":"E-mail ou mot de passe incorrect"}},true);
document.getElementById("quit").addEventListener("click",()=>{window.sync().finally(()=>signOut(auth))});
// Admin : fichier client stock\u00e9 dans le cloud
document.addEventListener("click",e=>{const b=e.target.closest("[data-fd]");if(!b||!isAdm)return;const f=S.files.find(x=>x.id===b.dataset.fd);if(!f||!f.path)return;
 e.stopImmediatePropagation();const w=window.open("","_blank");getDownloadURL(ref(st,f.path)).then(u=>{if(w)w.location=u;else location.href=u}).catch(()=>{if(w)w.close();toast("Fichier introuvable dans le cloud")})},true);

setInterval(()=>{if(navigator.onLine&&auth.currentUser)window.sync()},20000);
