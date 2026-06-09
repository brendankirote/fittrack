// ============================================================
//  FITTRACK — REMINDERS ENGINE
//  Paste this entire block BEFORE the closing </script> tag
//  in your existing FitTrack HTML file.
// ============================================================

// ── Default reminders (shown on first launch) ────────────────
const DEFAULT_REMINDERS = [
  { id: 1, name: "Drink water",        icon: "🚰", mins: 10  },
  { id: 2, name: "Check step count",   icon: "🏃", mins: 30  },
  { id: 3, name: "Eye rest (20-20-20)",icon: "👁️", mins: 20  },
  { id: 4, name: "Stand & stretch",    icon: "🧘", mins: 45  },
  { id: 5, name: "Log your workout",   icon: "📝", mins: 60  },
  { id: 6, name: "Eat a healthy meal", icon: "🥗", mins: 120 },
];

const REMINDER_ICONS = ["🚰","🏃","🧘","👁️","🥗","📝","💊","🍎","🚶","🪟","📵","🛌"];

// ── State ────────────────────────────────────────────────────
let reminders = [];
let reminderTimers = {};   // { id: intervalId }
let selectedIcon = "🚰";
let nextReminderId = 100;

// ── Init: load from storage, render, start timers ─────────────
function initReminders() {
  try {
    const saved = localStorage.getItem("fittrack_reminders");
    reminders = saved ? JSON.parse(saved) : DEFAULT_REMINDERS.map(r => ({ ...r }));
  } catch (e) {
    reminders = DEFAULT_REMINDERS.map(r => ({ ...r }));
  }
  nextReminderId = reminders.length > 0 ? Math.max(...reminders.map(r => r.id)) + 1 : 100;
  renderReminders();
  reminders.forEach(startReminderTimer);
  updateNotifBanner();
}

// ── Save to localStorage ──────────────────────────────────────
function saveReminders() {
  try { localStorage.setItem("fittrack_reminders", JSON.stringify(reminders)); } catch (e) {}
}

// ── Render all reminder cards ─────────────────────────────────
function renderReminders() {
  const list = document.getElementById("reminders-list");
  if (!list) return;

  if (reminders.length === 0) {
    list.innerHTML = `
      <div style="text-align:center; padding:40px 20px; color:#aaa;">
        <div style="font-size:40px; margin-bottom:12px;">🔔</div>
        <p style="font-size:14px;">No reminders yet. Tap <strong>Add Reminder</strong> below.</p>
      </div>`;
    return;
  }

  list.innerHTML = reminders.map(r => `
    <div style="
      background:#fff; border-radius:14px; padding:14px 16px;
      box-shadow:0 2px 8px rgba(0,0,0,0.06);
      display:flex; align-items:center; gap:14px;
    ">
      <div style="
        width:46px; height:46px; border-radius:12px;
        background: linear-gradient(135deg,#e8f5e9,#e3f2fd);
        display:flex; align-items:center; justify-content:center; font-size:22px;
        flex-shrink:0;
      ">${r.icon}</div>

      <div style="flex:1; min-width:0;">
        <div style="font-size:15px; font-weight:600; color:#1a1a1a;
                    white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${r.name}
        </div>
        <div style="font-size:12px; color:#888; margin-top:2px;">
          Every ${r.mins} minute${r.mins > 1 ? "s" : ""}
        </div>
      </div>

      <label style="position:relative; display:inline-block; width:44px; height:24px; flex-shrink:0;">
        <input type="checkbox" ${r.enabled !== false ? "checked" : ""}
          onchange="toggleReminder(${r.id}, this.checked)"
          style="opacity:0; width:0; height:0;" />
        <span style="
          position:absolute; inset:0; background:${r.enabled !== false ? "#4CAF50" : "#ccc"};
          border-radius:12px; cursor:pointer; transition:background 0.2s;
        "></span>
        <span style="
          position:absolute; top:3px;
          left:${r.enabled !== false ? "23px" : "3px"};
          width:18px; height:18px; background:#fff; border-radius:50%;
          transition:left 0.2s; pointer-events:none;
        "></span>
      </label>

      <button onclick="deleteReminder(${r.id})" style="
        background:none; border:none; font-size:18px; color:#ccc;
        cursor:pointer; padding:4px; flex-shrink:0;
      ">🗑️</button>
    </div>
  `).join("");
}

// ── Start a countdown timer for one reminder ──────────────────
function startReminderTimer(reminder) {
  stopReminderTimer(reminder.id);
  if (reminder.enabled === false) return;

  reminderTimers[reminder.id] = setInterval(() => {
    fireReminder(reminder);
  }, reminder.mins * 60 * 1000);
}

function stopReminderTimer(id) {
  if (reminderTimers[id]) {
    clearInterval(reminderTimers[id]);
    delete reminderTimers[id];
  }
}

// ── Fire a reminder (in-app toast + system notification) ──────
function fireReminder(reminder) {
  showReminderToast(reminder);
  if (Notification.permission === "granted") {
    try {
      new Notification(`FitTrack: ${reminder.name}`, {
        body: `${reminder.icon} Time for your ${reminder.mins}-minute reminder!`,
        icon: "/favicon.ico",
        tag: `fittrack-reminder-${reminder.id}`,
        renotify: true,
      });
    } catch (e) {}
  }
}

// ── In-app toast notification ─────────────────────────────────
function showReminderToast(reminder) {
  let toast = document.getElementById("reminder-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "reminder-toast";
    toast.style.cssText = `
      position:fixed; bottom:80px; left:50%; transform:translateX(-50%);
      background:#1a1a1a; color:#fff; padding:12px 20px;
      border-radius:12px; font-size:14px; font-weight:500;
      z-index:99999; display:flex; align-items:center; gap:10px;
      box-shadow:0 4px 20px rgba(0,0,0,0.25); max-width:320px;
      transition: opacity 0.3s;
    `;
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span style="font-size:20px;">${reminder.icon}</span> ${reminder.name}`;
  toast.style.opacity = "1";
  toast.style.display = "flex";

  clearTimeout(toast._hideTimeout);
  toast._hideTimeout = setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => { toast.style.display = "none"; }, 300);
  }, 4000);
}

// ── Toggle a reminder on/off ──────────────────────────────────
function toggleReminder(id, enabled) {
  reminders = reminders.map(r => r.id === id ? { ...r, enabled } : r);
  saveReminders();
  const reminder = reminders.find(r => r.id === id);
  if (reminder) {
    enabled ? startReminderTimer(reminder) : stopReminderTimer(id);
  }
  renderReminders();
}

// ── Delete a reminder ─────────────────────────────────────────
function deleteReminder(id) {
  stopReminderTimer(id);
  reminders = reminders.filter(r => r.id !== id);
  saveReminders();
  renderReminders();
}

// ── Add reminder modal ────────────────────────────────────────
function openAddReminder() {
  selectedIcon = "🚰";
  document.getElementById("r-name").value = "";
  document.getElementById("r-mins").value = 10;
  document.getElementById("r-mins-label").textContent = "10 min";
  renderIconPicker();
  const modal = document.getElementById("add-reminder-modal");
  modal.style.display = "flex";
}

function closeAddReminder() {
  document.getElementById("add-reminder-modal").style.display = "none";
}

function renderIconPicker() {
  const picker = document.getElementById("icon-picker");
  if (!picker) return;
  picker.innerHTML = REMINDER_ICONS.map(icon => `
    <button onclick="selectIcon('${icon}')" id="icon-btn-${icon.codePointAt(0)}" style="
      width:42px; height:42px; border-radius:10px; font-size:20px;
      border: 2px solid ${icon === selectedIcon ? "#2196F3" : "#eee"};
      background: ${icon === selectedIcon ? "#e3f2fd" : "#fff"};
      cursor:pointer; transition: all 0.15s;
    ">${icon}</button>
  `).join("");
}

function selectIcon(icon) {
  selectedIcon = icon;
  renderIconPicker();
}

function saveNewReminder() {
  const name = document.getElementById("r-name").value.trim();
  const mins = parseInt(document.getElementById("r-mins").value);
  if (!name) {
    alert("Please enter a reminder name.");
    return;
  }
  const newReminder = {
    id: nextReminderId++,
    name,
    icon: selectedIcon,
    mins,
    enabled: true,
  };
  reminders.push(newReminder);
  saveReminders();
  startReminderTimer(newReminder);
  renderReminders();
  closeAddReminder();
}

// ── Notification permission ───────────────────────────────────
function requestNotifPermission() {
  Notification.requestPermission().then(permission => {
    updateNotifBanner();
    if (permission === "granted") {
      new Notification("FitTrack Reminders enabled! 💪", {
        body: "You'll now receive health reminders.",
      });
    }
  }).catch(() => {});
}

function updateNotifBanner() {
  const banner = document.getElementById("notif-banner");
  if (!banner) return;
  if (Notification.permission === "granted" || Notification.permission === "denied") {
    banner.style.display = "none";
  } else {
    banner.style.display = "flex";
  }
}

// ── Hook into your existing showTab function ──────────────────
// If your FitTrack already has a showTab() function, add this
// line inside it so reminders initialize when the tab opens:
//
//   if (tabName === 'reminders') initReminders();
//
// OR — if you want reminders to start immediately on page load,
// add this line at the very bottom of your DOMContentLoaded block:
//
//   initReminders();
//
// ─────────────────────────────────────────────────────────────

// Auto-init when the DOM is ready (safe to call multiple times)
document.addEventListener("DOMContentLoaded", () => {
  initReminders();
});
