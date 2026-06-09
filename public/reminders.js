// ══════════════════════ FITTRACK REMINDERS ENGINE v4 ══════════════════════

var REM = {
  timers: {},

  load: function() {
    try {
      var saved = localStorage.getItem('ft_rem_list');
      if (saved) return JSON.parse(saved);
    } catch(e) {}
    return [
      { id: 'water',   icon: '💧', name: 'Drink Water',    mins: 10,  on: true  },
      { id: 'eyes',    icon: '👁️', name: 'Eye Rest',        mins: 20,  on: true  },
      { id: 'steps',   icon: '🏃', name: 'Check Steps',     mins: 30,  on: true  },
      { id: 'stretch', icon: '🧘', name: 'Stand & Stretch', mins: 45,  on: true  },
      { id: 'workout', icon: '💪', name: 'Log Workout',     mins: 60,  on: false },
      { id: 'meal',    icon: '🥗', name: 'Log Meals',       mins: 120, on: false }
    ];
  },

  save: function(list) {
    localStorage.setItem('ft_rem_list', JSON.stringify(list));
  },

  isEnabled: function() {
    return localStorage.getItem('ft_reminders_on') === 'true';
  },

  startAll: function() {
    REM.stopAll();
    var list = REM.load();
    list.forEach(function(r) { if (r.on) REM.startOne(r); });
    localStorage.setItem('ft_reminders_on', 'true');
  },

  startOne: function(r) {
    clearInterval(REM.timers[r.id]);
    REM.timers[r.id] = setInterval(function() { REM.fire(r); }, r.mins * 60 * 1000);
  },

  stopAll: function() {
    Object.keys(REM.timers).forEach(function(id) { clearInterval(REM.timers[id]); });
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
      REM.toast('⚠️ Notifications blocked — enable in browser settings.');
      if(cb)cb(); return;
    }
    Notification.requestPermission().then(function(p) {
      if (p === 'granted') new Notification('FitTrack 💪', { body: 'Reminders enabled!' });
      if(cb)cb();
    }).catch(function(){ if(cb)cb(); });
  },

  renderPanel: function() {
    var panel = document.getElementById('rem-panel');
    if (!panel) { console.warn('FitTrack Reminders: #rem-panel not found in index.html'); return; }

    var list = REM.load();
    var enabled = REM.isEnabled();

    var sliderStyle = 'width:100%;-webkit-appearance:none;appearance:none;height:5px;border-radius:3px;outline:none;cursor:pointer;';

    var rows = list.map(function(r, i) {
      var pct = Math.round((r.mins - 5) / (180 - 5) * 100);
      var trackBg = 'linear-gradient(to right,#00C88C ' + pct + '%,#1C2D40 ' + pct + '%)';
      return [
        '<div style="padding:10px 0;border-bottom:1px solid rgba(0,200,140,.1)">',
          '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">',
            '<span style="font-size:18px">' + r.icon + '</span>',
            '<span style="flex:1;font-size:13px;font-weight:600;color:var(--tx)">' + r.name + '</span>',
            '<span style="font-family:Syne,sans-serif;font-size:12px;font-weight:800;color:var(--gb);min-width:40px;text-align:right" id="remlbl-' + i + '">' + r.mins + ' min</span>',
            '<div class="tog ' + (r.on ? 'on' : '') + '" id="remtog-' + i + '" data-ri="' + i + '" style="margin-left:4px;flex-shrink:0"></div>',
          '</div>',
          '<input type="range" min="5" max="180" step="5" value="' + r.mins + '" ',
            'data-ri="' + i + '" class="rem-slider" id="remsl-' + i + '" ',
            'style="' + sliderStyle + 'background:' + trackBg + '" ',
            (r.on ? '' : 'disabled ') + '>',
        '</div>'
      ].join('');
    }).join('');

    panel.innerHTML = [
      // Master toggle row
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:11px 0;border-bottom:1px solid rgba(0,200,140,.2);margin-bottom:4px">',
        '<div>',
          '<div style="font-size:13px;font-weight:500">Reminders</div>',
          '<div style="font-size:11px;color:var(--tm)" id="rem-status">' + (enabled ? '🟢 Running' : '⚫ Off') + '</div>',
        '</div>',
        '<div class="tog ' + (enabled ? 'on' : '') + '" id="remtog"></div>',
      '</div>',
      // Per-reminder rows (only visible when enabled)
      '<div id="rem-rows" style="display:' + (enabled ? 'block' : 'none') + '">',
        rows,
        '<button class="bp" id="rem-save-btn" style="margin-top:12px;padding:10px;font-size:13px;width:100%">Save Reminder Intervals ✓</button>',
      '</div>'
    ].join('');

    REM.bindEvents(list);
  },

  bindEvents: function(list) {
    // Master toggle
    var master = document.getElementById('remtog');
    var rows   = document.getElementById('rem-rows');
    var status = document.getElementById('rem-status');
    if (master) {
      master.addEventListener('click', function() {
        if (REM.isEnabled()) {
          REM.stopAll();
          master.classList.remove('on');
          if (rows)   rows.style.display = 'none';
          if (status) status.textContent = '⚫ Off';
          REM.toast('Reminders off 🔕');
        } else {
          REM.askNotifPermission(function() {
            REM.startAll();
            master.classList.add('on');
            if (rows)   rows.style.display = 'block';
            if (status) status.textContent = '🟢 Running';
            REM.toast('🔔 Reminders on!');
          });
        }
      });
    }

    // Per-reminder toggles
    list.forEach(function(r, i) {
      var tog = document.getElementById('remtog-' + i);
      var sl  = document.getElementById('remsl-' + i);
      if (tog) {
        tog.addEventListener('click', function() {
          list[i].on = !list[i].on;
          tog.classList.toggle('on', list[i].on);
          if (sl) sl.disabled = !list[i].on;
          if (list[i].on && REM.isEnabled()) REM.startOne(list[i]);
          else { clearInterval(REM.timers[list[i].id]); delete REM.timers[list[i].id]; }
          REM.save(list);
        });
      }

      // Slider
      if (sl) {
        sl.addEventListener('input', function() {
          list[i].mins = parseInt(sl.value);
          var lbl = document.getElementById('remlbl-' + i);
          if (lbl) lbl.textContent = sl.value + ' min';
          // Update track fill colour
          var pct = Math.round((sl.value - 5) / (180 - 5) * 100);
          sl.style.background = 'linear-gradient(to right,#00C88C ' + pct + '%,#1C2D40 ' + pct + '%)';
        });
      }
    });

    // Save button
    var saveBtn = document.getElementById('rem-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function() {
        REM.save(list);
        if (REM.isEnabled()) REM.startAll();
        REM.toast('✅ Reminder intervals saved!');
      });
    }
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
    new MutationObserver(function() { tryInit(); })
      .observe(nav, { attributes: true, attributeFilter: ['style'] });
    setTimeout(tryInit, 800);
    setTimeout(tryInit, 2000);
  });
})();
