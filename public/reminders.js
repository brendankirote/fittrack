// ══════════════════════ REMINDERS PANEL ══════════════════════
const REM_KEY = 'fittrack_reminders_v2';

const REM_DEFAULTS = [
  { id:'water',   icon:'💧', name:'Drink Water',     enabled:true,  alarms:[{h:8,m:0,ap:'AM'},{h:1,m:0,ap:'PM'},{h:5,m:0,ap:'PM'}] },
  { id:'eye',     icon:'👁️', name:'Eye Rest',        enabled:true,  alarms:[{h:10,m:30,ap:'AM'},{h:3,m:0,ap:'PM'}] },
  { id:'steps',   icon:'🏃', name:'Check Steps',     enabled:true,  alarms:[{h:7,m:0,ap:'AM'},{h:6,m:0,ap:'PM'}] },
  { id:'stretch', icon:'🧘', name:'Stand & Stretch', enabled:true,  alarms:[{h:9,m:0,ap:'AM'},{h:3,m:0,ap:'PM'}] },
  { id:'workout', icon:'💪', name:'Log Workout',     enabled:false, alarms:[{h:6,m:30,ap:'AM'}] },
  { id:'meals',   icon:'🥗', name:'Log Meals',       enabled:true,  alarms:[{h:7,m:30,ap:'AM'},{h:12,m:30,ap:'PM'},{h:8,m:0,ap:'PM'}] },
];

var remData = (function(){
  try { var s = localStorage.getItem(REM_KEY); return s ? JSON.parse(s) : REM_DEFAULTS; }
  catch(e) { return REM_DEFAULTS; }
})();

function remSave() {
  localStorage.setItem(REM_KEY, JSON.stringify(remData));
  remScheduleNotifications(); // reschedule every time alarms change
}
function remPad(n) { return String(n).padStart(2,'0'); }
function remFmt(a) { return remPad(a.h) + ':' + remPad(a.m) + ' ' + a.ap; }

// ══════════════════════ CONVERT TO 24HR ══════════════════════
function remTo24(h, m, ap) {
  var h24 = parseInt(h);
  if (ap === 'AM' && h24 === 12) h24 = 0;
  if (ap === 'PM' && h24 !== 12) h24 += 12;
  return { hour24: h24, minute: parseInt(m) };
}

// ══════════════════════ SERVICE WORKER + NOTIFICATIONS ══════════════════════
var remSWReady = false;

function remInitNotifications(callback) {
  if (!('serviceWorker' in navigator) || !('Notification' in window)) {
    console.log('Notifications not supported in this browser');
    if (callback) callback(false);
    return;
  }

  Notification.requestPermission().then(function(permission) {
    if (permission !== 'granted') {
      if (callback) callback(false);
      return;
    }

    navigator.serviceWorker.register('/sw.js').then(function(reg) {
      remSWReady = true;
      console.log('FitTrack SW registered');
      if (callback) callback(true);
      remScheduleNotifications();
    }).catch(function(err) {
      console.log('SW registration failed:', err);
      if (callback) callback(false);
    });
  });
}

function remScheduleNotifications() {
  if (!remSWReady) return;

  navigator.serviceWorker.ready.then(function(reg) {
    if (!reg.active) return;

    // Build list of all enabled alarms
    var alarms = [];
    remData.forEach(function(r) {
      if (!r.enabled) return;
      r.alarms.forEach(function(a) {
        var t = remTo24(a.h, a.m, a.ap);
        alarms.push({
          id: r.id + '_' + t.hour24 + '_' + t.minute,
          hour24: t.hour24,
          minute: t.minute,
          message: r.icon + ' ' + r.name + ' reminder — time to ' + r.name.toLowerCase() + '!'
        });
      });
    });

    reg.active.postMessage({ type: 'SCHEDULE_ALARMS', alarms: alarms });
  });
}

// ══════════════════════ RENDER PANEL ══════════════════════
function remRender() {
  var panel = document.getElementById('rem-panel');
  if (!panel) return;

  panel.innerHTML =
    '<style>' +
    '.rem-topbar{display:flex;align-items:center;justify-content:space-between;margin:14px 0 8px}' +
    '.rem-badge{display:flex;align-items:center;gap:5px;background:rgba(0,200,140,.15);border-radius:20px;padding:3px 10px}' +
    '.rem-dot{width:6px;height:6px;border-radius:50%;background:var(--gb);animation:dp 1s infinite}' +
    '.rem-card{background:var(--bg);border-radius:var(--rs);border:1px solid var(--br);margin-bottom:8px;overflow:hidden}' +
    '.rem-hdr{display:flex;align-items:center;justify-content:space-between;padding:11px 12px 9px}' +
    '.rem-left{display:flex;align-items:center;gap:9px}' +
    '.rem-tog{position:relative;width:44px;height:24px;flex-shrink:0}' +
    '.rem-tog input{opacity:0;width:0;height:0;position:absolute}' +
    '.rem-trk{position:absolute;inset:0;border-radius:12px;background:var(--c2);transition:background .2s;cursor:pointer}' +
    '.rem-tog input:checked+.rem-trk{background:var(--gd)}' +
    '.rem-thm{position:absolute;top:3px;left:3px;width:18px;height:18px;background:#fff;border-radius:50%;transition:transform .2s;pointer-events:none}' +
    '.rem-tog input:checked~.rem-thm{transform:translateX(20px)}' +
    '.rem-body{border-top:1px solid var(--br);padding:0 12px 10px}' +
    '.rem-row{display:flex;align-items:center;gap:7px;padding-top:9px}' +
    '.rem-num{font-size:11px;color:var(--tm);min-width:52px}' +
    '.rem-twrap{display:flex;align-items:center;gap:4px;flex:1}' +
    '.rem-ti{width:42px;background:var(--c1);border:1px solid var(--br);border-radius:7px;color:var(--gb);font-size:14px;font-weight:700;text-align:center;padding:5px 2px;-moz-appearance:textfield;font-family:Syne,sans-serif}' +
    '.rem-ti::-webkit-inner-spin-button{-webkit-appearance:none}' +
    '.rem-ti:focus{outline:none;border-color:var(--gb)}' +
    '.rem-sep{color:var(--gb);font-size:15px;font-weight:700}' +
    '.rem-ap{display:flex;border-radius:7px;overflow:hidden;border:1px solid var(--br)}' +
    '.rem-ap button{background:var(--c1);border:none;color:var(--td);font-size:11px;padding:5px 8px;cursor:pointer;font-weight:600;font-family:DM Sans,sans-serif}' +
    '.rem-ap button.on{background:var(--gd);color:#fff}' +
    '.rem-del{background:none;border:none;color:var(--td);cursor:pointer;font-size:17px;line-height:1}' +
    '.rem-del:hover{color:var(--rd)}' +
    '.rem-add{background:none;border:1px dashed var(--br);border-radius:7px;color:var(--tm);font-size:11px;padding:5px 11px;cursor:pointer;margin:6px 12px 0;display:inline-block;font-family:DM Sans,sans-serif}' +
    '.rem-add:hover{border-color:var(--gb);color:var(--gb)}' +
    '.rem-tags{display:flex;flex-wrap:wrap;gap:4px;padding:6px 12px 10px}' +
    '.rem-tag{background:rgba(0,200,140,.08);border:1px solid rgba(0,200,140,.2);border-radius:5px;font-size:10px;color:var(--gb);padding:2px 7px}' +
    '.rem-off{font-size:11px;color:var(--tm);padding:7px 12px 10px;font-style:italic}' +
    '.rem-clock{font-size:11px;color:var(--tm);text-align:center;margin-bottom:10px}' +
    '.rem-notif-btn{width:100%;background:rgba(0,200,140,.08);border:1px solid rgba(0,200,140,.2);border-radius:var(--rs);padding:10px;color:var(--gb);font-size:12px;font-weight:600;font-family:DM Sans,sans-serif;cursor:pointer;margin-bottom:10px;display:flex;align-items:center;justify-content:center;gap:7px}' +
    '.rem-notif-btn.granted{background:rgba(0,200,140,.15);color:var(--gb)}' +
    '.rem-notif-btn.denied{background:rgba(255,107,107,.08);border-color:rgba(255,107,107,.2);color:var(--rd)}' +
    '</style>' +

    '<div class="rem-topbar">' +
      '<span style="font-size:12px;font-weight:700;color:var(--tm);text-transform:uppercase;letter-spacing:.5px">Reminders</span>' +
      '<div class="rem-badge"><span class="rem-dot"></span><span style="font-size:11px;color:var(--gb);font-weight:600">Running</span></div>' +
    '</div>' +

    // Notification permission button
    '<div id="rem-notif-wrap"></div>' +

    '<div class="rem-clock" id="rem-kat-clock"></div>' +

    remData.map(function(r, ri) {
      return '<div class="rem-card">' +
        '<div class="rem-hdr">' +
          '<div class="rem-left">' +
            '<span style="font-size:18px">' + r.icon + '</span>' +
            '<span style="font-size:13px;font-weight:600;color:var(--tx)">' + r.name + '</span>' +
          '</div>' +
          '<label class="rem-tog">' +
            '<input type="checkbox" ' + (r.enabled ? 'checked' : '') + ' onchange="remToggle(' + ri + ')">' +
            '<div class="rem-trk"></div><div class="rem-thm"></div>' +
          '</label>' +
        '</div>' +
        (r.enabled ?
          '<div class="rem-body">' +
            r.alarms.map(function(a, ai) {
              return '<div class="rem-row">' +
                '<span class="rem-num">alarm ' + (ai+1) + '</span>' +
                '<div class="rem-twrap">' +
                  '<input class="rem-ti" type="number" min="1" max="12" value="' + remPad(a.h) + '"' +
                    ' onchange="remSetH(' + ri + ',' + ai + ',this.value)"' +
                    ' onblur="remFixH(' + ri + ',' + ai + ',this)">' +
                  '<span class="rem-sep">:</span>' +
                  '<input class="rem-ti" type="number" min="0" max="59" value="' + remPad(a.m) + '"' +
                    ' onchange="remSetM(' + ri + ',' + ai + ',this.value)"' +
                    ' onblur="remFixM(' + ri + ',' + ai + ',this)">' +
                  '<div class="rem-ap">' +
                    '<button class="' + (a.ap==='AM'?'on':'') + '" onclick="remAP(' + ri + ',' + ai + ',\'AM\')">AM</button>' +
                    '<button class="' + (a.ap==='PM'?'on':'') + '" onclick="remAP(' + ri + ',' + ai + ',\'PM\')">PM</button>' +
                  '</div>' +
                '</div>' +
                (r.alarms.length > 1 ?
                  '<button class="rem-del" onclick="remDel(' + ri + ',' + ai + ')">×</button>' :
                  '<span style="width:20px"></span>') +
              '</div>';
            }).join('') +
          '</div>' +
          '<button class="rem-add" onclick="remAdd(' + ri + ')">+ add alarm</button>' +
          '<div class="rem-tags">' +
            r.alarms.map(function(a){ return '<span class="rem-tag">🕐 ' + remFmt(a) + '</span>'; }).join('') +
          '</div>'
        : '<p class="rem-off">Reminders off — toggle to set alarms</p>') +
      '</div>';
    }).join('');

  remStartClock();
  remUpdateNotifBtn();
}

// ══════════════════════ NOTIFICATION BUTTON ══════════════════════
function remUpdateNotifBtn() {
  var wrap = document.getElementById('rem-notif-wrap');
  if (!wrap) return;

  if (!('Notification' in window)) {
    wrap.innerHTML = '<p style="font-size:11px;color:var(--tm);margin-bottom:8px">⚠️ Notifications not supported in this browser.</p>';
    return;
  }

  var perm = Notification.permission;

  if (perm === 'granted') {
    wrap.innerHTML = '<button class="rem-notif-btn granted" onclick="remTestNotif()">🔔 Notifications ON — tap to test</button>';
  } else if (perm === 'denied') {
    wrap.innerHTML = '<div style="background:rgba(255,107,107,.08);border:1px solid rgba(255,107,107,.2);border-radius:var(--rs);padding:10px;margin-bottom:10px;font-size:11px;color:var(--rd)">🔕 Notifications blocked. Go to your browser settings → Site settings → Notifications → allow fittrack-fzgy.onrender.com</div>';
  } else {
    wrap.innerHTML = '<button class="rem-notif-btn" onclick="remEnableNotifs()">🔔 Enable Notifications to get alarms</button>';
  }
}

function remEnableNotifs() {
  remInitNotifications(function(granted) {
    remUpdateNotifBtn();
    if (granted) {
      toast('✅ Notifications enabled! Alarms will fire even when app is closed.');
    } else {
      toast('❌ Permission denied — enable in browser settings');
    }
  });
}

function remTestNotif() {
  if (Notification.permission !== 'granted') return;
  navigator.serviceWorker.ready.then(function(reg) {
    reg.showNotification('FitTrack Test 🏃', {
      body: '✅ Notifications are working! Your alarms will fire on time.',
      icon: '/icon.png',
      vibrate: [200, 100, 200],
      tag: 'test'
    });
    toast('Test notification sent!');
  });
}

// ══════════════════════ CLOCK ══════════════════════
var _remClockId = null;
function remStartClock() {
  clearInterval(_remClockId);
  function tick() {
    var el = document.getElementById('rem-kat-clock');
    if (!el) { clearInterval(_remClockId); return; }
    el.textContent = '🇰🇪 Nairobi · ' + new Intl.DateTimeFormat('en-KE', {
      timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit',
      second: '2-digit', hour12: true, weekday: 'short', day: 'numeric', month: 'short'
    }).format(new Date());
  }
  tick();
  _remClockId = setInterval(tick, 1000);
}

// ══════════════════════ ALARM CONTROLS ══════════════════════
window.remToggle = function(ri) { remData[ri].enabled = !remData[ri].enabled; remSave(); remRender(); };
window.remAdd    = function(ri) { remData[ri].alarms.push({h:8,m:0,ap:'AM'}); remSave(); remRender(); };
window.remDel    = function(ri,ai) { if(remData[ri].alarms.length>1){ remData[ri].alarms.splice(ai,1); remSave(); remRender(); }};
window.remAP     = function(ri,ai,ap) { remData[ri].alarms[ai].ap=ap; remSave(); remRender(); };
window.remSetH   = function(ri,ai,v) { var n=parseInt(v)||1; if(n<1)n=1; if(n>12)n=12; remData[ri].alarms[ai].h=n; };
window.remSetM   = function(ri,ai,v) { var n=parseInt(v); if(isNaN(n))n=0; if(n<0)n=0; if(n>59)n=59; remData[ri].alarms[ai].m=n; };
window.remFixH   = function(ri,ai,el){ var n=parseInt(el.value)||1; if(n<1)n=1; if(n>12)n=12; remData[ri].alarms[ai].h=n; el.value=remPad(n); remSave(); remRender(); };
window.remFixM   = function(ri,ai,el){ var n=parseInt(el.value); if(isNaN(n))n=0; if(n<0)n=0; if(n>59)n=59; remData[ri].alarms[ai].m=n; el.value=remPad(n); remSave(); remRender(); };

// ══════════════════════ HOOK INTO APP ══════════════════════
var _origGoTo = window.goTo;
window.goTo = function(page) {
  _origGoTo(page);
  if (page === 'profile') setTimeout(remRender, 50);
};

// Init on load
document.addEventListener('DOMContentLoaded', function() {
  // Register SW in background immediately (so alarms work even before visiting profile)
  if ('serviceWorker' in navigator && Notification.permission === 'granted') {
    navigator.serviceWorker.register('/sw.js').then(function(reg) {
      remSWReady = true;
      remScheduleNotifications();
    });
  }

  // Render if profile already visible
  setTimeout(function() {
    if (document.getElementById('pg-profile') &&
        document.getElementById('pg-profile').classList.contains('on')) {
      remRender();
    }
  }, 300);
});
