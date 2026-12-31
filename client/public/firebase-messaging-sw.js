/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

const urlParams = new URL(self.location.href).searchParams;
const firebaseConfig = {
  apiKey: urlParams.get('apiKey') || '',
  authDomain: urlParams.get('authDomain') || '',
  projectId: urlParams.get('projectId') || '',
  storageBucket: urlParams.get('storageBucket') || '',
  messagingSenderId: urlParams.get('messagingSenderId') || '',
  appId: urlParams.get('appId') || '',
};

if (firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.messagingSenderId && firebaseConfig.appId) {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const title = payload?.notification?.title || payload?.data?.title || 'TheLaventra';
    const body = payload?.notification?.body || payload?.data?.body || '';
    const data = payload?.data || {};

    self.registration.showNotification(title, {
      body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      data,
    });
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification?.data || {};
  let targetUrl = data.route || '/app/notifications';
  if (!data.route) {
    if (data.type === 'SUPER_LIKE' && data.senderProfileId) {
      targetUrl = `/app/matches?profileId=${encodeURIComponent(data.senderProfileId)}`;
    } else if (data.type === 'SEND_INTEREST' && data.senderProfileId) {
      targetUrl = `/app/interests?profileId=${encodeURIComponent(data.senderProfileId)}`;
    } else if (data.type === 'NEW_MESSAGE' && data.senderProfileId) {
      targetUrl = `/app/chat?profileId=${encodeURIComponent(data.senderProfileId)}`;
    } else if (data.type === 'SUBSCRIPTION_EXPIRY_REMINDER') {
      targetUrl = '/app/plans';
    }
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'LAVENTRA_NOTIF_CLICK', route: targetUrl, data });
          return;
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
