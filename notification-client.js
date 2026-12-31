/* CitySpot Firebase Web Push */
(function(){
 const cfg={apiKey:'AIzaSyD1OSuBIx13ZXlxfispoGNjm-E0yZiuIio',authDomain:'chat-fe97c.firebaseapp.com',projectId:'chat-fe97c',storageBucket:'chat-fe97c.firebasestorage.app',messagingSenderId:'577320453917',appId:'1:577320453917:web:fbea459344dc71d1ad03f4'};
 const vapid='BDUyQAZQZ73h7pP0NJCJrAC-mRP7kmzmGWLS7jvRFEGxaIA-DLgI6bpbWz_5VoV-ATnYMo6qhDyRNDYZmUvCpQo',sdk='https://www.gstatic.com/firebasejs/10.14.1/';
 let ready;
 const load=src=>new Promise((ok,bad)=>{if(document.querySelector('script[src="'+src+'"]'))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>bad(Error('Firebase SDK could not load'));document.head.appendChild(s)});
 async function init(){if(ready)return ready;ready=(async()=>{if(!window.firebase?.apps)await load(sdk+'firebase-app-compat.js');if(!window.firebase.messaging)await load(sdk+'firebase-messaging-compat.js');if(!window.firebase.firestore)await load(sdk+'firebase-firestore-compat.js');if(!firebase.apps.length)firebase.initializeApp(cfg);if(!await firebase.messaging.isSupported())throw Error('This browser does not support web push');const reg=await navigator.serviceWorker.register('/firebase-messaging-sw.js');await navigator.serviceWorker.ready;return{messaging:firebase.messaging(),db:firebase.firestore(),reg}})();try{return await ready}catch(e){ready=null;throw e}}
 async function enable(){try{if(!('Notification'in window))throw Error('Notifications are not supported in this browser');if(await Notification.requestPermission()!=='granted')throw Error('Please allow notifications in browser settings');const {messaging,db,reg}=await init(),token=await messaging.getToken({vapidKey:vapid,serviceWorkerRegistration:reg});if(!token)throw Error('Firebase did not create a device token');const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)),id=Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,'0')).join('');await db.collection('notificationTokens').doc(id).set({token,createdAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});localStorage.setItem('mm-push-enabled','true');const b=document.querySelector('#notifyBtn');if(b)b.textContent='🔔 Notifications Enabled';if(typeof toast==='function')toast('Notifications enabled successfully');else alert('Notifications enabled successfully');return true}catch(e){console.error('[Mana push]',e);if(typeof toast==='function')toast(e.message);else alert(e.message);return false}}
 async function foreground(p){
  const n=p.notification||{},d=p.data||{};
  if(Notification.permission==='granted'){
   const r=await navigator.serviceWorker.ready,image=d.imageUrl||n.image||'';
   const options={
    body:String(n.body||d.body||'కొత్త వార్త వచ్చింది.').replace(/\s+/g,' ').slice(0,115),
    icon:'/cityspot-notification.png?v=20261231-mono',
    badge:'/cityspot-notification.png?v=20261231-mono',
    tag:'cityspot-news-'+(d.newsId||Date.now()),
    renotify:true,
    timestamp:Date.now(),
    dir:'auto',
    lang:'te',
    data:{url:d.url||'/'},
    actions:[{action:'open-news',title:'వార్త చదవండి'}]
   };
   if(image&&/^https:\/\//i.test(image))options.image=image;
   await r.showNotification(String(n.title||d.title||'CitySpot News').slice(0,90),options);
  }
 }
 window.ManaPush={init,enableNotifications:enable};window.enableNotifications=enable;
 const start=()=>init().then(x=>x.messaging.onMessage(foreground)).catch(e=>console.warn('Push init:',e));
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
