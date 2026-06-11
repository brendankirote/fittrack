self.addEventListener('install', function(e) {
  self.skipWaiting();
});

self.addEventListener('activate', function(e) {
  clients.claim();
});

// Listen for scheduled alarm messages
self.addEventListener('message', function(e) {
  if (e.data && e.data.type === 'SCHEDULE_ALARMS') {
    scheduleAlarms(e.data.alarms);
  }
});

var scheduledTimers = [];

function scheduleAlarms(alarms) {
  // Clear old timers
  scheduledTimers.forEach(function(id) { clearTimeout(id); });
  scheduledTimers = [];

  var now = new Date();

  alarms.forEach(function(alarm) {
    var target = new Date();
    target.setHours(alarm.hour24, alarm.minute, 0, 0);

    // If time already passed today, skip to tomorrow
    if (target <= now) {
      target.setDate(target.getDate() + 1);
    }

    var delay = target.getTime() - now.getTime();

    var id = setTimeout(function() {
      self.registration.showNotification('FitTrack Reminder 🏃', {
        body: alarm.message,
        icon: '/icon.png',
        badge: '/icon.png',
        tag: alarm.id,
        vibrate: [200, 100, 200],
        requireInteraction: false,
        data: { url: '/' }
      });
    }, delay);

    scheduledTimers.push(id);
  });
}

// Handle notification click — open the app
self.addEventListener('notificationclick', function(e) {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list) {
      if (list.length > 0) return list[0].focus();
      return clients.openWindow('/');
    })
  );
});
