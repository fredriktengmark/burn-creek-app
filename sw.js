self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const url=new URL('./',self.registration.scope).href;const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const w of windows){if(w.url.startsWith(self.registration.scope)){await w.focus();return;}}await self.clients.openWindow(url);})());});
importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js','https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js');
firebase.initializeApp({
    apiKey: "AIzaSyAyn6xM-pkDVK7ojbQXCjfHO07P8rwevMQ",
    authDomain: "burncreekspeedshop.firebaseapp.com",
    projectId: "burncreekspeedshop",
    storageBucket: "burncreekspeedshop.firebasestorage.app",
    messagingSenderId: "611870239128",
    appId: "1:611870239128:web:5e8973ec49556be0f823ed"
  });
firebase.messaging().onBackgroundMessage(payload=>{if(payload.notification)return;const d=payload.data||{};return self.registration.showNotification(d.title||'Burn Creek Speedshop',{body:d.body||'Nytt meddelande',icon:'logo.png'});});
