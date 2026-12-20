/* ManaMahabubabad Firebase Messaging service worker */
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
  // Firebase Console notification messages are automatically displayed by FCM
  // while the site is in the background. Do not display them a second time.
  if(payload?.notification)return;

  const d=payload?.data||{};
  const title=d.title||'ManaMahabubabad';
  const body=d.body||'కొత్త వార్త వచ్చింది.';
  await self.registration.showNotification(title,{
    body,
    icon:'/notification-icon.svg?v=20261220-2',
    badge:'/notification-icon.svg?v=20261220-2',
    tag:d.notificationId||('mm-'+Date.now()),
    renotify:true,
    data:{url:d.url||'./',newsId:d.newsId||''}
  });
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
