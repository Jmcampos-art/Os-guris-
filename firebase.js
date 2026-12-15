import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, Timestamp, doc, getDoc, getDocs, setDoc, collection, query, where, onSnapshot, serverTimestamp, runTransaction, updateDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCn8IAhf69WSLUd1JNbJd0T4fBmA5m6CC0",
  authDomain: "os-guris-77ae0.firebaseapp.com",
  projectId: "os-guris-77ae0",
  storageBucket: "os-guris-77ae0.firebasestorage.app",
  messagingSenderId: "265324739353",
  appId: "1:265324739353:web:a65a402c2ecb2d1684e388"
};
const app=initializeApp(firebaseConfig), auth=getAuth(app), db=getFirestore(app), googleProvider=new GoogleAuthProvider();
googleProvider.setCustomParameters({prompt:"select_account"});
const $=id=>document.getElementById(id);
let user=null, groupId=null, groupOwnerId=null, groupUnsub=null, requestUnsub=null, stateUnsub=null, membersUnsub=null, myRequestUnsub=null, isSignup=true, writingCloud=false;
const gate=$("cloud-gate");
const guestBanner=$("guest-banner");
function enterGuest(){
 const invite=new URLSearchParams(location.search).get("convite");
 if(invite){sessionStorage.removeItem("os-guris-guest");guestBanner.hidden=true;$("cloud-auth-form").hidden=false;$("cloud-workspace").hidden=true;$("cloud-title").textContent="Entre para participar";message("Este link é um convite para uma competição. Para solicitar entrada no grupo, crie uma conta ou faça login. O modo visitante não participa de grupos compartilhados.");showGate();return;}
 sessionStorage.setItem("os-guris-guest","1");guestBanner.hidden=false;$("cloud-auth-form").hidden=false;$("cloud-workspace").hidden=true;hideGate();
}
function leaveGuest(){sessionStorage.removeItem("os-guris-guest");guestBanner.hidden=true;showGate();$("cloud-auth-form").hidden=false;$("cloud-workspace").hidden=true;}
function message(s){$("cloud-message").textContent=s}
function showGate(){gate.hidden=false}
function hideGate(){gate.hidden=true}
function limit(type){return type==="solo"?1:type==="couple"?2:8}
function inviteUrl(token){return location.origin+location.pathname+"?convite="+encodeURIComponent(token)}
async function createInvite(){
 if(!user||!groupId) return;
 const groupRef=doc(db,"groups",groupId),groupSnap=await getDoc(groupRef);
 const previousToken=groupSnap.exists()?groupSnap.data().activeInviteToken:null;
 if(previousToken)await updateDoc(doc(db,"invites",previousToken),{active:false,revokedAt:serverTimestamp()});
 const token=crypto.randomUUID().replaceAll("-","")+crypto.randomUUID().replaceAll("-","");
 const expiresAt=Timestamp.fromMillis(Date.now()+7*24*60*60*1000);
 await setDoc(doc(db,"invites",token),{groupId,ownerId:user.uid,active:true,expiresAt,createdAt:serverTimestamp()});
 await updateDoc(groupRef,{activeInviteToken:token});
 $("cloud-invite-link").value=inviteUrl(token);
}
async function loadGroup(id){
 groupId=id;window.dispatchEvent(new CustomEvent("os-guris-cloud-mode",{detail:true}));
 if(groupUnsub)groupUnsub();
 groupUnsub=onSnapshot(doc(db,"groups",id),async snap=>{
   if(!snap.exists()){groupId=null;return}
   const g=snap.data();
   $("cloud-current-group").textContent=g.name;
   $("cloud-member-count").textContent=g.memberCount+" de "+g.maxMembers+" participantes";
   $("cloud-no-group").hidden=true;$("cloud-in-group").hidden=false;
   groupOwnerId=g.ownerId;const isOwner=g.ownerId===user.uid;
   $("cloud-invite-link").parentElement.hidden=!isOwner;
   $("cloud-copy-invite").hidden=!isOwner;
   $("cloud-new-invite").hidden=!isOwner;
   const requestTitle=$("cloud-requests").previousElementSibling;
   requestTitle.hidden=!isOwner;$("cloud-requests").hidden=!isOwner;
   if(isOwner&&!$("cloud-invite-link").value){
     const token=g.activeInviteToken;
     if(token){
       const inviteSnap=await getDoc(doc(db,"invites",token));
       const invite=inviteSnap.exists()?inviteSnap.data():null;
       if(invite&&invite.active&&invite.expiresAt?.toMillis?.()>Date.now())$("cloud-invite-link").value=inviteUrl(token);
       else await createInvite();
     }else await createInvite();
   }
   if(membersUnsub)membersUnsub();
   membersUnsub=onSnapshot(collection(db,"groups",id,"members"),qs=>{
     const members=qs.docs.map(d=>({id:d.id,name:d.data().name||"Participante"}));
     window.dispatchEvent(new CustomEvent("os-guris-cloud-members",{detail:{members,currentMemberId:user.uid}}));
   });
   if(stateUnsub)stateUnsub();
   stateUnsub=onSnapshot(doc(db,"groups",id,"shared","appState"),snap=>{
     if(snap.exists()&&!writingCloud)window.dispatchEvent(new CustomEvent("os-guris-cloud-state",{detail:snap.data().state}));
   });
   if(requestUnsub){requestUnsub();requestUnsub=null;}
   if(!isOwner)return;
   requestUnsub=onSnapshot(query(collection(db,"groups",id,"requests"),where("status","==","pending")),qs=>{
     const box=$("cloud-requests");
     box.innerHTML="";
     if(qs.empty){box.textContent="Nenhuma solicitação pendente.";return}
     qs.forEach(item=>{
       const d=item.data(), row=document.createElement("div");row.className="cloud-request";
       const name=document.createElement("span");name.textContent=d.name||d.email||"Novo participante";
       const actions=document.createElement("div");
       const btn=document.createElement("button");btn.textContent="Aprovar";
       btn.onclick=()=>approveRequest(id,item.id,d).then(()=>message("Participante aprovado.")).catch(e=>message(e.message));
       const reject=document.createElement("button");reject.textContent="Recusar";reject.className="reject";
       reject.onclick=()=>updateDoc(doc(db,"groups",id,"requests",item.id),{status:"rejected",reviewedAt:serverTimestamp()}).then(()=>message("Solicitação recusada.")).catch(e=>message(e.message));
       actions.append(btn,reject);row.append(name,actions);box.append(row);
     });
   });
 });
}
async function approveRequest(gid,uid,req){
 await runTransaction(db,async tx=>{
   const gr=doc(db,"groups",gid), rq=doc(db,"groups",gid,"requests",uid), mb=doc(db,"groups",gid,"members",uid);
   const [gs,rs,ms]=await Promise.all([tx.get(gr),tx.get(rq),tx.get(mb)]);
   if(!gs.exists()||!rs.exists()||ms.exists())throw new Error("Solicitação inválida.");
   const g=gs.data();if(g.ownerId!==user.uid)throw new Error("Somente o criador pode aprovar.");
   if(g.memberCount>=g.maxMembers)throw new Error("O grupo atingiu o limite de participantes.");
   tx.set(mb,{uid,name:req.name||"Participante",email:req.email||"",joinedAt:serverTimestamp()});
   tx.update(rq,{status:"approved",reviewedAt:serverTimestamp()});
   tx.update(gr,{memberCount:g.memberCount+1});
 });
}
async function findMembership(uid){
 const q=query(collection(db,"userGroups",uid,"groups"));
 const s=await getDocs(q);return s.empty?null:s.docs[0].id;
}
async function createGroup(){
 const name=$("cloud-group-name").value.trim()||"Minha turma", type=$("cloud-group-type").value, max=limit(type);
 const ref=doc(collection(db,"groups"));
 await setDoc(ref,{name,type,ownerId:user.uid,memberCount:1,maxMembers:max,createdAt:serverTimestamp()});
 await setDoc(doc(db,"groups",ref.id,"members",user.uid),{uid:user.uid,name:user.displayName||"Participante",email:user.email,joinedAt:serverTimestamp()});
 await setDoc(doc(db,"userGroups",user.uid,"groups",ref.id),{groupId:ref.id,role:"owner",joinedAt:serverTimestamp()});
 const saved=JSON.parse(localStorage.getItem("os-guris-demo-v1")||"{}");
 await setDoc(doc(db,"groups",ref.id,"shared","appState"),{state:saved,updatedAt:serverTimestamp()});
 groupId=ref.id;await createInvite();await loadGroup(ref.id);
}
function watchPendingRequest(gid){
 if(myRequestUnsub)myRequestUnsub();
 myRequestUnsub=onSnapshot(doc(db,"groups",gid,"requests",user.uid),async snap=>{
   if(!snap.exists())return;
   if(snap.data().status==="approved"){
     await setDoc(doc(db,"userGroups",user.uid,"groups",gid),{groupId:gid,role:"member",joinedAt:serverTimestamp()},{merge:true});
     localStorage.removeItem("os-guris-pending-group");
     await loadGroup(gid);hideGate();
   }else if(snap.data().status==="rejected"){
     localStorage.removeItem("os-guris-pending-group");
     message("Sua solicitação não foi aprovada. Você pode tentar novamente com um convite válido.");
   }
 });
}
async function joinFromInvite(token){
 const inv=await getDoc(doc(db,"invites",token));
 if(!inv.exists()||!inv.data().active||inv.data().expiresAt?.toMillis?.()<Date.now())throw new Error("Este convite expirou ou foi revogado.");
 const req=doc(db,"groups",inv.data().groupId,"requests",user.uid);
 const existing=await getDoc(req);
 if(existing.exists()&&existing.data().status==="approved"){
   await setDoc(doc(db,"userGroups",user.uid,"groups",inv.data().groupId),{groupId:inv.data().groupId,role:"member",joinedAt:serverTimestamp()},{merge:true});
   await loadGroup(inv.data().groupId);hideGate();return;
 }
 if(existing.exists()&&existing.data().status==="pending"){
   message("Sua solicitação já foi enviada. Aguarde a aprovação do criador.");return;
 }
 const requestData={uid:user.uid,name:user.displayName||$("cloud-name").value.trim()||"Participante",email:user.email,status:"pending",groupId:inv.data().groupId,inviteToken:token,createdAt:serverTimestamp()};
 if(existing.exists())await updateDoc(req,requestData);else await setDoc(req,requestData);
 localStorage.setItem("os-guris-pending-group",inv.data().groupId);
 watchPendingRequest(inv.data().groupId);
 message("Solicitação enviada. O criador do grupo precisa aprovar sua entrada.");
}
$("cloud-google").onclick=async()=>{
 try{
   $("cloud-google").disabled=true;
   await signInWithPopup(auth,googleProvider);
 }catch(err){
   const code=err.code||"";
   const friendly=code==="auth/popup-closed-by-user"?"A janela de login foi fechada. Tente novamente."
    :code==="auth/popup-blocked"?"O navegador bloqueou a janela. Permita pop-ups para este site e tente novamente."
    :code==="auth/unauthorized-domain"?"Este domínio ainda não está autorizado no Firebase Authentication."
    :code==="auth/account-exists-with-different-credential"?"Este e-mail já está cadastrado com outro método de login. Entre pelo método original."
    :err.message;
   message(friendly);
 }finally{$("cloud-google").disabled=false;}
};
$("cloud-visitor").onclick=enterGuest;
$("guest-login").onclick=leaveGuest;
$("cloud-toggle").onclick=()=>{isSignup=!isSignup;$("cloud-name").hidden=!isSignup;$("cloud-name").required=isSignup;$("cloud-password").autocomplete=isSignup?"new-password":"current-password";$("cloud-title").textContent=isSignup?"Crie sua conta":"Bem-vindo de volta";$("cloud-submit").textContent=isSignup?"Criar conta":"Entrar";$("cloud-toggle").textContent=isSignup?"Já tenho conta":"Criar uma conta"};
$("cloud-auth-form").onsubmit=async e=>{
 e.preventDefault();
 try{
   const email=$("cloud-email").value.trim(),password=$("cloud-password").value,name=$("cloud-name").value.trim();
   if(isSignup){const cred=await createUserWithEmailAndPassword(auth,email,password);if(name)await updateProfile(cred.user,{displayName:name});}
   else await signInWithEmailAndPassword(auth,email,password);
 }catch(err){message(err.code==="auth/email-already-in-use"?"Este e-mail já tem cadastro. Entre na sua conta.":err.code==="auth/invalid-credential"?"E-mail ou senha incorretos.":err.message)}
};
$("cloud-create-group").onclick=()=>createGroup().catch(e=>message(e.message));
$("cloud-copy-invite").onclick=async()=>{await navigator.clipboard.writeText($("cloud-invite-link").value);message("Link copiado. Envie para seu amigo.")};
$("cloud-new-invite").onclick=()=>createInvite().then(()=>message("Novo convite criado. O link anterior foi revogado.")).catch(e=>message(e.message));
$("cloud-logout").onclick=()=>signOut(auth);
$("cloud-close").onclick=()=>hideGate();
window.addEventListener("os-guris-open-account",()=>{if(user){$("cloud-workspace").hidden=false;$("cloud-auth-form").hidden=true;showGate();}});
window.addEventListener("os-guris-profile-change",async e=>{
 if(!user||!groupId)return;
 const name=String(e.detail?.name||"").trim();if(!name)return;
 try{await updateDoc(doc(db,"groups",groupId,"members",user.uid),{name});await updateProfile(user,{displayName:name});}
 catch(err){message("Não foi possível atualizar seu nome: "+err.message);}
});
window.addEventListener("os-guris-state-change",async e=>{
 if(!user||!groupId||writingCloud)return;
 try{writingCloud=true;await setDoc(doc(db,"groups",groupId,"shared","appState"),{state:e.detail,updatedAt:serverTimestamp()});}
 catch(err){message("Não foi possível sincronizar os dados: "+err.message)}
 finally{writingCloud=false}
});
onAuthStateChanged(auth,async u=>{
 user=u;
 if(groupUnsub)groupUnsub();if(requestUnsub)requestUnsub();if(stateUnsub)stateUnsub();if(membersUnsub)membersUnsub();if(myRequestUnsub)myRequestUnsub();
 if(!u){
   groupId=null;groupOwnerId=null;window.dispatchEvent(new CustomEvent("os-guris-cloud-mode",{detail:false}));
   const invite=new URLSearchParams(location.search).get("convite");
   if(invite){sessionStorage.removeItem("os-guris-guest");guestBanner.hidden=true;$("cloud-title").textContent="Entre para participar";message("Você recebeu um convite para um grupo. Faça login ou crie sua conta para solicitar entrada.");showGate();$("cloud-auth-form").hidden=false;$("cloud-workspace").hidden=true;return;}
   if(sessionStorage.getItem("os-guris-guest")==="1"){guestBanner.hidden=false;hideGate();return;}
   guestBanner.hidden=true;showGate();$("cloud-auth-form").hidden=false;$("cloud-workspace").hidden=true;return
 }
 sessionStorage.removeItem("os-guris-guest");guestBanner.hidden=true;
 $("cloud-auth-form").hidden=true;$("cloud-workspace").hidden=false;$("cloud-user-email").textContent=u.email||u.displayName||"Conta conectada";
 try{
   const params=new URLSearchParams(location.search),token=params.get("convite");
   if(token){await joinFromInvite(token);history.replaceState({}, "", location.pathname);}
   const pendingGroup=localStorage.getItem("os-guris-pending-group");
   if(pendingGroup){
     const pending=await getDoc(doc(db,"groups",pendingGroup,"requests",u.uid));
     if(pending.exists()&&pending.data().status==="approved"){
       await setDoc(doc(db,"userGroups",u.uid,"groups",pendingGroup),{groupId:pendingGroup,role:"member",joinedAt:serverTimestamp()});
       localStorage.removeItem("os-guris-pending-group");
       await loadGroup(pendingGroup);hideGate();return;
     }
     if(pending.exists()&&pending.data().status==="pending"){watchPendingRequest(pendingGroup);message("Solicitação enviada. Aguarde a aprovação do criador.");showGate();return;}
   }
   const membership=await findMembership(u.uid);
   if(membership){await loadGroup(membership);hideGate();}
   else {showGate();$("cloud-no-group").hidden=false;$("cloud-in-group").hidden=true;}
 }catch(err){showGate();message(err.message)}
});

$("profile-button").addEventListener("click",()=>{if(user){$("cloud-workspace").hidden=false;$("cloud-auth-form").hidden=true;showGate();}});
