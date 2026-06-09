
// ══════════════════════ FITTRACK REMINDERS ENGINE ══════════════════════

var REM = {
  timers: {},
  testMode: false, // set to true temporarily to test (fires after 10 seconds)
  defaults: [
    { id: 'water',   icon: '💧', msg: 'Time to drink water! Stay hydrated.',          mins: 10  },
    { id: 'eyes',    icon: '👁️', msg: 'Eye rest! Look 20 feet away for 20 seconds.',  mins: 20  },
    { id: 'steps',   icon: '🏃', msg: 'Check your step count — keep moving!',          mins: 30  },
    { id: 'stretch', icon: '🧘', msg: 'Stand up and stretch for a minute.',            mins: 45  },
    { id: 'workout', icon: '💪', msg: 'Don\'t forget to log your workout!',            mins: 60  },
    { id: 'meal',    icon: '🥗', msg: 'Have you logged your meals today?',             mins: 120 }
  ],

  isOn: function() {
    return localStorage.getItem('ft_reminders_on') === 'true';
  },

  start: function() {
    REM.stop();
    REM.requestNotifPermission(function() {
      // Start each reminder timer
      REM.defaults.forEach(function(r) {
        var ms = REM.testMode ? (r.mins * 1000) : (r.mins * 60 * 1000);
        REM.timers[r.id] = setInterval(function() {
          REM.fire(r);
        }, ms);
      });

      // Fire water reminder immediately so user knows it's working
      setTimeout(function() {
        REM.fire({ id: 'welcome', icon: '🔔', msg: 'Reminders active! First water reminder in 10 minutes.' });
      }, 1000);
    });

    localStorage.setItem('ft_reminders_on', 'true');
    REM.updateToggleUI(true);
  },

  stop: function() {
    Object.keys(REM.timers).forEach(function(id) {
      clearInterval(REM.timers[id]);
    });
    REM.timers = {};
    localStorage.setItem('ft_reminders_on', 'false');
    REM.updateToggleUI(false);
  },

  fire: function(r) {
    // 1. In-app toast banner
    REM.showBanner(r.icon + ' ' + r.msg);

    // 2. System notification
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('FitTrack ' + r.icon, {
          body: r.msg,
          tag: 'fittrack-' + r.id,
          renotify: true
        });
      } catch(e) {}
    }
  },

  showBanner: function(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(REM._bt);
    REM._bt = setTimeout(function() {
      t.classList.remove('on');
    }, 6000);
  },

  requestNotifPermission: function(callback) {
    if (typeof Notification === 'undefined') {
      if (callback) callback();
      return;
    }
    if (Notification.permission === 'granted') {
      if (callback) callback();
    } else if (Notification.permission === 'denied') {
      REM.showBanner('⚠️ Notifications blocked. Enable in browser settings for alerts.');
      if (callback) callback();
    } else {
      Notification.requestPermission().then(function(permission) {
        if (permission === 'granted') {
          new Notification('FitTrack 💪', {
            body: 'Reminders enabled! You will get water, stretch & activity alerts.'
          });
        } else {
          REM.showBanner('⚠️ Notifications denied — reminders will show as in-app banners only.');
        }
        if (callback) callback();
      }).catch(function() {
        if (callback) callback();
      });
    }
  },

  updateToggleUI: function(on) {
    var tog = document.getElementById('remtog');
    if (!tog) return;
    if (on) tog.classList.add('on');
    else tog.classList.remove('on');
  },

  init: function() {
    // Replace the existing remtog click handler
    var tog = document.getElementById('remtog');
    if (tog) {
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

    // Restore previous state
    if (REM.isOn()) {
      REM.start();
    } else {
      REM.updateToggleUI(false);
    }
  }
};

// ── Hook into FitTrack's login flow ──────────────────────────
(function() {
  var _done = false;

  function tryInit() {
    if (_done) return;
    var nav = document.getElementById('nav');
    if (nav && nav.style.display === 'flex') {
      _done = true;
      REM.init();
    }
  }

  document.addEventListener('DOMContentLoaded', function() {
    var nav = document.getElementById('nav');
    if (!nav) return;

    // Watch for nav becoming visible (triggered on login)
    var observer = new MutationObserver(function() {
      tryInit();
    });
    observer.observe(nav, { attributes: true, attributeFilter: ['style'] });

    // Fallback polls in case mutation fires before observer is ready
    setTimeout(tryInit, 500);
    setTimeout(tryInit, 1500);
    setTimeout(tryInit, 3000);
  });
})();
