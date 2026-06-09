// ══════════════════════ FITTRACK REMINDERS ENGINE v3 ══════════════════════

var REM = {
  timers: {},

  // Load reminders from storage (or use defaults)
  load: function() {
    try {
      var saved = localStorage.getItem('ft_rem_list');
      if (saved) return JSON.parse(saved);
    } catch(e) {}
    return [
      { id: 'water',   icon: '💧', name: 'Drink Water',      mins: 10,  on: true  },
      { id: 'eyes',    icon: '👁️', name: 'Eye Rest',          mins: 20,  on: true  },
      { id: 'steps',   icon: '🏃', name: 'Check Steps',       mins: 30,  on: true  },
      { id: 'stretch', icon: '🧘', name: 'Stand & Stretch',   mins: 45,  on: true  },
      { id: 'workout', icon: '💪', name: 'Log Workout',       mins: 60,  on: false },
      { id: 'meal',    icon: '🥗', name: 'Log Meals',         mins: 120, on: false }
    ];
  },

  save: function(list) {
    localStorage.setItem('ft_rem_list', JSON.stringify(list));
  },

  isEnabled: function() {
    return localStorage.getItem('ft_reminders_on') === 'true';
  },

  // Start timers for all enabled reminders
  startAll: function() {
    REM.stopAll();
    var list = REM.load();
    list.forEach(function(r) {
      if (r.on) REM.startOne(r);
    });
    localStorage.setItem('ft_reminders_on', 'true');
  },

  startOne: function(r) {
    clearInterval(REM.timers[r.id]);
    REM.timers[r.id] = setInterval(function() {
      REM.fire(r);
    }, r.mins * 60 * 1000);
  },

  stopAll: function() {
    Object.keys(REM.timers).forEach(function(id) {
      clearInterval(REM.timers[id]);
    });
    REM.timers = {};
    localStorage.setItem('ft_reminders_on', 'false');
  },

  fire: function(r) {
    REM.toast(r.icon + ' ' + r.name + ' — time!');
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try { new Notification('FitTrack ' + r.icon, { body: r.name + ' — time!', tag: 'ft-' + r.id, renotify: true }); } catch(e) {}
    }
  },

  toast: function(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(REM._tt);
    REM._tt = setTimeout(function() { t.classList.remove('on'); }, 5000);
  },

  askNotifPermission: function(cb) {
    if (typeof Notification === 'undefined') { if(cb)cb(); return; }
    if (Notification.permission === 'granted') { if(cb)cb(); return; }
    if (Notification.permission === 'denied') {
      REM.toast('⚠️ Notifications blocked in browser settings.');
      if(cb)cb(); return;
    }
    Notification.requestPermission().then(function(p) {
      if (p === 'granted') new Notification('FitTrack 💪', { body: 'Reminders enabled!' });
      if(cb)cb();
    }).catch(function(){ if(cb)cb(); });
  },

  // ── Render the reminders panel inside Profile > Goals card ──
  renderPanel: function() {
    var list = REM.load();
    var enabled = REM.isEnabled();

    // Build rows HTML
    var rows = list.map(function(r, i) {
      return [
        '<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid rgba(0,200,140,.1)" id="remrow-' + i + '">',
          '<div style="font-size:20px;width:32px;text-align:center">' + r.icon + '</div>',
          '<div style="flex:1">',
            '<div style="font-size:13px;font-weight:600;color:var(--tx)">' + r.name + '</div>',
            '<div style="display:flex;align-items:center;gap:6px;margin-top:5px">',
              '<input type="range" min="5" max="180" step="5" value="' + r.mins + '" ',
                'data-ri="' + i + '" class="rem-slider" ',
                'style="flex:1;-webkit-appearance:none;height:4px;border-radius:2px;background:var(--c2);outline:none" ',
                (r.on ? '' : 'disabled') + '>',
              '<span style="font-family:Syne,sans-serif;font-size:13px;font-weight:800;color:var(--gb);min-width:38px;text-align:right" id="remlbl-' + i + '">' + r.mins + 'm</span>',
            '</div>',
          '</div>',
          '<div class="tog ' + (r.on ? 'on' : '') + '" data-ri="' + i + '" id="remtog-' + i + '" style="flex-shrink:0;margin-left:4px"></div>',
        '</div>'
      ].join('');
    }).join('');

    var masterOn = enabled ? 'on' : '';

    var html = [
      // Master on/off row
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">',
        '<div>',
          '<div style="font-size:13px;font-weight:600;color:var(--tx)">All Reminders</div>',
          '<div style="font-size:11px;color:var(--tm)" id="rem-status">' + (enabled ? 'Running' : 'Off') + '</div>',
        '</div>',
        '<div class="tog ' + masterOn + '" id="remtog"></div>',
      '</div>',
      // Individual reminders
      rows,
      // Save button
      '<button class="bp" id="rem-save-btn" style="margin-top:12px;padding:10px;font-size:13px">Save Reminders ✓</button>'
    ].join('');

    // Inject into the Goals card (replace the existing simple reminders row)
    var goalCard = document.querySelector('#pg-profile .card:nth-child(4)');
    if (!goalCard) {
      // fallback: find by searching for remtog
      var existing = document.getElementById('remtog');
      if (existing) goalCard = existing.closest('.card');
    }
    if (!goalCard) return;

    // Replace only the reminders row area — keep steps/cals rows intact
    var remRow = goalCard.querySelector('.srow:last-child');
    if (remRow) {
      var div = document.createElement('div');
      div.id = 'rem-panel';
      div.style.marginTop = '10px';
      div.innerHTML = html;
      remRow.replaceWith(div);
    }

    REM.bindPanelEvents(list);
  },

  bindPanelEvents: function(list) {
    // Master toggle
    var master = document.getElementById('remtog');
    if (master) {
      master.addEventListener('click', function() {
        var nowOn = !REM.isEnabled();
        if (nowOn) {
          REM.askNotifPermission(function() {
            REM.startAll();
            master.classList.add('on');
            var st = document.getElementById('rem-status');
            if (st) st.textContent = 'Running';
            REM.toast('🔔 Reminders on!');
          });
        } else {
          REM.stopAll();
          master.classList.remove('on');
          var st = document.getElementById('rem-status');
          if (st) st.textContent = 'Off';
          REM.toast('Reminders off 🔕');
        }
      });
    }

    // Individual toggles
    document.querySelectorAll('[id^="remtog-"]').forEach(function(tog) {
      tog.addEventListener('click', function() {
        var i = parseInt(tog.getAttribute('data-ri'));
        list[i].on = !list[i].on;
        tog.classList.toggle('on', list[i].on);
        var slider = document.querySelector('.rem-slider[data-ri="' + i + '"]');
        if (slider) slider.disabled = !list[i].on;
        // restart that timer immediately
        if (list[i].on && REM.isEnabled()) REM.startOne(list[i]);
        else { clearInterval(REM.timers[list[i].id]); delete REM.timers[list[i].id]; }
        REM.save(list);
      });
    });

    // Sliders — update label live
    document.querySelectorAll('.rem-slider').forEach(function(sl) {
      sl.addEventListener('input', function() {
        var i = parseInt(sl.getAttribute('data-ri'));
        list[i].mins = parseInt(sl.value);
        var lbl = document.getElementById('remlbl-' + i);
        if (lbl) lbl.textContent = sl.value + 'm';
      });
      // style the filled track
      sl.addEventListener('input', function() { REM.styleSlider(sl); });
      REM.styleSlider(sl);
    });

    // Save button
    var saveBtn = document.getElementById('rem-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function() {
        REM.save(list);
        if (REM.isEnabled()) REM.startAll(); // restart with new intervals
        REM.toast('Reminders saved ✓');
      });
    }
  },

  styleSlider: function(sl) {
    var pct = (sl.value - sl.min) / (sl.max - sl.min) * 100;
    sl.style.background = 'linear-gradient(to right, var(--gb) ' + pct + '%, var(--c2) ' + pct + '%)';
  },

  init: function() {
    REM.renderPanel();
    if (REM.isEnabled()) REM.startAll();
  }
};

// ── Hook into FitTrack login ──────────────────────────────────
(function() {
  var _done = false;
  function tryInit() {
    if (_done) return;
    var nav = document.getElementById('nav');
    if (nav && nav.style.display === 'flex') {
      _done = true;
      setTimeout(function() { REM.init(); }, 300);
    }
  }
  document.addEventListener('DOMContentLoaded', function() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    new MutationObserver(function() { tryInit(); }).observe(nav, { attributes: true, attributeFilter: ['style'] });
    setTimeout(tryInit, 800);
    setTimeout(tryInit, 2000);
  });
})();
