
const STORAGE_KEY = 'fittrack_reminders_v2';

const DEFAULT_REMINDERS = [
  { id:'water',   icon:'💧', name:'Drink Water',     enabled:true,  alarms:[{h:8,m:0,ap:'AM'},{h:1,m:0,ap:'PM'},{h:5,m:0,ap:'PM'}] },
  { id:'eye',     icon:'👁️', name:'Eye Rest',        enabled:true,  alarms:[{h:10,m:30,ap:'AM'},{h:3,m:0,ap:'PM'}] },
  { id:'steps',   icon:'🏃', name:'Check Steps',     enabled:true,  alarms:[{h:7,m:0,ap:'AM'},{h:6,m:0,ap:'PM'}] },
  { id:'stretch', icon:'🧘', name:'Stand & Stretch', enabled:true,  alarms:[{h:9,m:0,ap:'AM'},{h:3,m:0,ap:'PM'}] },
  { id:'workout', icon:'💪', name:'Log Workout',     enabled:false, alarms:[{h:6,m:30,ap:'AM'}] },
  { id:'meals',   icon:'🥗', name:'Log Meals',       enabled:true,  alarms:[{h:7,m:30,ap:'AM'},{h:12,m:30,ap:'PM'},{h:8,m:0,ap:'PM'}] },
];

let reminders = (() => {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    return s ? JSON.parse(s) : DEFAULT_REMINDERS;
  } catch { return DEFAULT_REMINDERS; }
})();

function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders)); }
function pad(n) { return String(n).padStart(2, '0'); }
function fmt(a) { return pad(a.h) + ':' + pad(a.m) + ' ' + a.ap; }

// Live Nairobi clock
function updateClock() {
  const el = document.getElementById('kat-clock');
  if (!el) return;
  el.textContent = '🇰🇪 Nairobi · ' + new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit',
    second: '2-digit', hour12: true, weekday: 'short', day: 'numeric', month: 'short'
  }).format(new Date());
}
updateClock();
setInterval(updateClock, 1000);

function render() {
  const list = document.getElementById('reminders-list');
  if (!list) return;

  list.innerHTML = reminders.map((r, ri) => `
    <div class="rem-card">
      <div class="rem-header">
        <div class="rem-left">
          <span class="rem-icon">${r.icon}</span>
          <span class="rem-name">${r.name}</span>
        </div>
        <label class="rem-toggle">
          <input type="checkbox" ${r.enabled ? 'checked' : ''} onchange="remToggle(${ri})">
          <div class="rem-track"></div>
          <div class="rem-thumb"></div>
        </label>
      </div>
      ${r.enabled ? `
        <div class="rem-body">
          ${r.alarms.map((a, ai) => `
            <div class="rem-row">
              <span class="rem-num">alarm ${ai + 1}</span>
              <div class="rem-time-wrap">
                <input class="rem-tinput" type="number" min="1" max="12" value="${pad(a.h)}"
                  onchange="remSetH(${ri},${ai},this.value)"
                  onblur="remFixH(${ri},${ai},this)">
                <span class="rem-sep">:</span>
                <input class="rem-tinput" type="number" min="0" max="59" value="${pad(a.m)}"
                  onchange="remSetM(${ri},${ai},this.value)"
                  onblur="remFixM(${ri},${ai},this)">
                <div class="rem-ap-grp">
                  <button class="rem-ap-btn ${a.ap === 'AM' ? 'on' : ''}" onclick="remAP(${ri},${ai},'AM')">AM</button>
                  <button class="rem-ap-btn ${a.ap === 'PM' ? 'on' : ''}" onclick="remAP(${ri},${ai},'PM')">PM</button>
                </div>
              </div>
              ${r.alarms.length > 1
                ? `<button class="rem-delbtn" onclick="remDel(${ri},${ai})">×</button>`
                : '<span style="width:22px"></span>'}
            </div>
          `).join('')}
        </div>
        <button class="rem-addbtn" onclick="remAdd(${ri})">+ add alarm</button>
        <div class="rem-tags">
          ${r.alarms.map(a => `<span class="rem-tag">🕐 ${fmt(a)}</span>`).join('')}
        </div>
      ` : `<p class="rem-disabled">Reminders off — toggle to set alarms</p>`}
    </div>
  `).join('');
}

// Global functions called from HTML
window.remToggle = (ri) => { reminders[ri].enabled = !reminders[ri].enabled; save(); render(); };
window.remAdd    = (ri) => { reminders[ri].alarms.push({h:8,m:0,ap:'AM'}); save(); render(); };
window.remDel    = (ri,ai) => { if(reminders[ri].alarms.length>1){ reminders[ri].alarms.splice(ai,1); save(); render(); }};
window.remAP     = (ri,ai,ap) => { reminders[ri].alarms[ai].ap = ap; save(); render(); };
window.remSetH   = (ri,ai,v) => { let n=parseInt(v)||1; if(n<1)n=1; if(n>12)n=12; reminders[ri].alarms[ai].h=n; };
window.remSetM   = (ri,ai,v) => { let n=parseInt(v); if(isNaN(n))n=0; if(n<0)n=0; if(n>59)n=59; reminders[ri].alarms[ai].m=n; };
window.remFixH   = (ri,ai,el) => { let n=parseInt(el.value)||1; if(n<1)n=1; if(n>12)n=12; reminders[ri].alarms[ai].h=n; el.value=pad(n); save(); render(); };
window.remFixM   = (ri,ai,el) => { let n=parseInt(el.value); if(isNaN(n))n=0; if(n<0)n=0; if(n>59)n=59; reminders[ri].alarms[ai].m=n; el.value=pad(n); save(); render(); };

render();
