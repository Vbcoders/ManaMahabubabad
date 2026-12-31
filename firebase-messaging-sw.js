/* News platform Firebase Messaging service worker */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

const FIREBASE_API_KEY='AIzaSyD1OSuBIx13ZXlxfispoGNjm-E0yZiuIio';

firebase.initializeApp({
  apiKey:FIREBASE_API_KEY,
  authDomain:'chat-fe97c.firebaseapp.com',
  projectId:'chat-fe97c',
  storageBucket:'chat-fe97c.firebasestorage.app',
  messagingSenderId:'577320453917',
  appId:'1:577320453917:web:fbea459344dc71d1ad03f4'
});

const messaging=firebase.messaging();
const PROJECT='chat-fe97c';

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));

messaging.onBackgroundMessage(async payload=>{
  const d=payload?.data||{},n=payload?.notification||{};
  const title=String(d.title||n.title||'CitySpot News').slice(0,90);
  const body=String(d.body||n.body||'కొత్త వార్త వచ్చింది.').replace(/\s+/g,' ').slice(0,115);
  const image=d.imageUrl||n.image||'';
  const options={
    body,
    icon:'/cityspot-notification.png?v=20261231-mono',
    badge:'/cityspot-notification.png?v=20261231-mono',
    tag:d.notificationId||('cityspot-news-'+(d.newsId||Date.now())),
    renotify:true,
    timestamp:Date.now(),
    dir:'auto',
    lang:'te',
    data:{url:d.url||'./',newsId:d.newsId||''},
    actions:[{action:'open-news',title:'వార్త చదవండి'}]
  };
  if(image&&/^https:\/\//i.test(image))options.image=image;
  await self.registration.showNotification(title,options);
});

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=event.notification.data?.url||'./';
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const client of list){
      if('focus' in client){client.navigate(target);return client.focus()}
    }
    return clients.openWindow(target);
  }));
});
