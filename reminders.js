/ ══════════════════════ FITTRACK REMINDERS ENGINE ══════════════════════
// Paste this block REPLACING the existing reminders.js file in your public/ folder
// It wires into the existing remtog toggle in your Profile > Goals section

var REM = {
  timers: {},
  defaults: [
    { id: 'water',   icon: '💧', msg: 'Time to drink water! Stay hydrated.',         mins: 10  },
    { id: 'steps',   icon: '🏃', msg: 'Check your step count — keep moving!',         mins: 30  },
    { id: 'eyes',    icon: '👁️', msg: 'Eye rest! Look 20 feet away for 20 seconds.',  mins: 20  },
    { id: 'stretch', icon: '🧘', msg: 'Stand up and stretch for a minute.',            mins: 45  },
    { id: 'meal',    icon: '🥗', msg: 'Have you logged your meals today?',             mins: 120 },
    { id: 'workout', icon: '💪', msg: 'Don\'t forget to log your workout!',            mins: 60  }
  ],

  // Read toggle state from localStorage
  isOn: function() {
    return localStorage.getItem('ft_reminders_on') === 'true';
  },

  // Start all reminder intervals
  start: function() {
    REM.stop(); // clear any existing
    REM.requestNotifPermission();
    REM.defaults.forEach(function(r) {
      REM.timers[r.id] = setInterval(function() {
        REM.fire(r);
      }, r.mins * 60 * 1000);
    });
    localStorage.setItem('ft_reminders_on', 'true');
    REM.updateToggleUI(true);
    REM.showBanner('Reminders on 🔔 — water every 10 min, stretch every 45 min');
  },

  // Stop all reminder intervals
  stop: function() {
    Object.keys(REM.timers).forEach(function(id) {
      clearInterval(REM.timers[id]);
    });
    REM.timers = {};
    localStorage.setItem('ft_reminders_on', 'false');
    REM.updateToggleUI(false);
  },

  // Fire one reminder: in-app banner + system notification
  fire: function(r) {
    REM.showBanner(r.icon + ' ' + r.msg);
    if (Notification && Notification.permission === 'granted') {
      try {
        new Notification('FitTrack: ' + r.icon, {
          body: r.msg,
          tag: 'fittrack-' + r.id,
          renotify: true
        });
      } catch(e) {}
    }
  },

  // Show an in-app banner (reuses the existing #toast element)
  showBanner: function(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(REM._bt);
    REM._bt = setTimeout(function() { t.classList.remove('on'); }, 5000);
  },

  // Ask for notification permission
  requestNotifPermission: function() {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'default') {
      Notification.requestPermission().then(function(p) {
        if (p === 'granted') {
          new Notification('FitTrack reminders enabled 💪', {
            body: 'You will get water, stretch and activity reminders.'
          });
        }
      }).catch(function() {});
    }
  },

  // Keep the profile toggle dot in sync with actual state
  updateToggleUI: function(on) {
    var tog = document.getElementById('remtog');
    if (!tog) return;
    if (on) tog.classList.add('on');
    else tog.classList.remove('on');
  },

  // Called once on app launch — restores previous state
  init: function() {
    // Override the existing remtog click handler with our real one
    var tog = document.getElementById('remtog');
    if (tog) {
      // Remove old listener by cloning the node
      var newTog = tog.cloneNode(true);
      tog.parentNode.replaceChild(newTog, tog);
      newTog.addEventListener('click', function() {
        if (REM.isOn()) {
          REM.stop();
          REM.showBanner('Reminders off 🔕');
        } else {
          REM.start();
        }
      });
    }

    // Restore on/off state from last session
    if (REM.isOn()) {
      REM.start();
    } else {
      REM.updateToggleUI(false);
    }
  }
};

// ── Wait for the app to be ready, then init ──────────────────────────────────
// FitTrack calls launchApp() after login. We hook into DOMContentLoaded
// but also watch for the nav becoming visible (which means login succeeded).

(function() {
  var _observer;

  function tryInit() {
    var nav = document.getElementById('nav');
    if (nav && nav.style.display === 'flex') {
      REM.init();
      if (_observer) _observer.disconnect();
      return true;
    }
    return false;
  }

  document.addEventListener('DOMContentLoaded', function() {
    // Watch for nav display change (login success)
    var nav = document.getElementById('nav');
    if (!nav) return;

    _observer = new MutationObserver(function() {
      tryInit();
    });
    _observer.observe(nav, { attributes: true, attributeFilter: ['style'] });

    // Also try immediately (in case already logged in via session restore)
    setTimeout(function() { tryInit(); }, 800);
    setTimeout(function() { tryInit(); }, 2000);
  });
})();

