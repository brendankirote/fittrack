// ─────────────────────────────────────────────────────────────────
//  FitTrack Server  –  server.js
//  Express + Google OAuth 2.0 + Google Fit REST API
//  Student: Brenda Nkirote  |  JKUAT  |  HDB212-0290/2022
// ─────────────────────────────────────────────────────────────────
require('dotenv').config();

const express    = require('express');
const session    = require('express-session');
const cors       = require('cors');
const path       = require('path');
const fetch      = require('node-fetch');
const fs         = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ───────────────────────────────────────────────────
app.use(cors({ origin: process.env.APP_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'fittrack_secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,   // set to true when using HTTPS in production
    maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days
  }
}));

// ── Simple user DB (JSON file) ───────────────────────────────────
const DB_PATH = path.join(__dirname, 'data', 'users.json');

function loadUsers() {
  try {
    if (!fs.existsSync(DB_PATH)) return [];
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch { return []; }
}

function saveUsers(users) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(users, null, 2));
}

// ── Google OAuth config ──────────────────────────────────────────
const GOOGLE_AUTH_URL    = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL   = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO    = 'https://www.googleapis.com/oauth2/v3/userinfo';
const GOOGLE_FIT_API     = 'https://www.googleapis.com/fitness/v1/users/me';

const SCOPES = [
  'https://www.googleapis.com/auth/fitness.activity.read',
  'https://www.googleapis.com/auth/fitness.heart_rate.read',
  'https://www.googleapis.com/auth/fitness.body.read',
  'openid',
  'email',
  'profile'
].join(' ');

// ════════════════════════════════════════════════════════════════
//  AUTH ROUTES  (/api/auth/...)
// ════════════════════════════════════════════════════════════════

// Register a new FitTrack account
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, age, gender, weight, height, goal } = req.body;
  if (!name || !email || !password || !age || !weight || !height)
    return res.json({ ok: false, error: 'All fields are required.' });
  if (password.length < 4)
    return res.json({ ok: false, error: 'Password must be at least 4 characters.' });

  const users = loadUsers();
  if (users.find(u => u.email === email))
    return res.json({ ok: false, error: 'Email already registered. Please log in.' });

  const user = { id: Date.now().toString(), name, email, password, age, gender, weight, height, goal, googleTokens: null };
  users.push(user);
  saveUsers(users);

  // Log in immediately
  req.session.userId = user.id;
  const { password: _, ...safe } = user;
  res.json({ ok: true, user: safe });
});

// Log in to FitTrack
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.json({ ok: false, error: 'Please enter email and password.' });

  const users = loadUsers();
  const user  = users.find(u => u.email === email && u.password === password);
  if (!user)
    return res.json({ ok: false, error: 'Incorrect email or password.' });

  req.session.userId = user.id;
  const { password: _, ...safe } = user;
  res.json({ ok: true, user: safe });
});

// Log out
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

// Get current session user
app.get('/api/auth/me', (req, res) => {
  if (!req.session.userId) return res.json({ ok: false });
  const users = loadUsers();
  const user  = users.find(u => u.id === req.session.userId);
  if (!user) return res.json({ ok: false });
  const { password: _, ...safe } = user;
  res.json({ ok: true, user: safe });
});

// Update profile
app.post('/api/auth/update', (req, res) => {
  if (!req.session.userId) return res.json({ ok: false, error: 'Not logged in.' });
  const users = loadUsers();
  const idx   = users.findIndex(u => u.id === req.session.userId);
  if (idx < 0) return res.json({ ok: false, error: 'User not found.' });
  const allowed = ['name','weight','height','age','goal','gender'];
  allowed.forEach(k => { if (req.body[k] !== undefined) users[idx][k] = req.body[k]; });
  saveUsers(users);
  const { password: _, ...safe } = users[idx];
  res.json({ ok: true, user: safe });
});

// ════════════════════════════════════════════════════════════════
//  GOOGLE OAUTH ROUTES  (/api/google/...)
// ════════════════════════════════════════════════════════════════

// Step 1 — redirect user to Google consent screen
app.get('/api/google/connect', (req, res) => {
  if (!req.session.userId) return res.redirect('/?error=notloggedin');

  if (!process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID === 'YOUR_GOOGLE_CLIENT_ID_HERE')
    return res.redirect('/?error=noclientid');

  const params = new URLSearchParams({
    client_id:     process.env.GOOGLE_CLIENT_ID,
    redirect_uri:  `${process.env.APP_URL}/api/google/callback`,
    response_type: 'code',
    scope:         SCOPES,
    access_type:   'offline',
    prompt:        'consent'
  });

  res.redirect(`${GOOGLE_AUTH_URL}?${params}`);
});

// Step 2 — Google redirects back here with an auth code
app.get('/api/google/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error || !code) {
    console.error('Google OAuth error:', error);
    return res.redirect('/?error=googledenied');
  }

  try {
    // Exchange code for tokens
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id:     process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri:  `${process.env.APP_URL}/api/google/callback`,
        grant_type:    'authorization_code'
      })
    });

    const tokens = await tokenRes.json();
    if (tokens.error) throw new Error(tokens.error_description || tokens.error);

    // Get Google user info
    const infoRes  = await fetch(GOOGLE_USERINFO, { headers: { Authorization: `Bearer ${tokens.access_token}` } });
    const info     = await infoRes.json();

    // Save tokens to user record
    const users = loadUsers();
    const idx   = users.findIndex(u => u.id === req.session.userId);
    if (idx >= 0) {
      users[idx].googleTokens  = tokens;
      users[idx].googleEmail   = info.email;
      users[idx].googleName    = info.name;
      users[idx].googlePicture = info.picture;
      saveUsers(users);
    }

    // Redirect back to app with success flag
    res.redirect('/?googleconnected=1');
  } catch (err) {
    console.error('Token exchange error:', err.message);
    res.redirect('/?error=tokenfail');
  }
});

// Disconnect Google
app.post('/api/google/disconnect', (req, res) => {
  if (!req.session.userId) return res.json({ ok: false });
  const users = loadUsers();
  const idx   = users.findIndex(u => u.id === req.session.userId);
  if (idx >= 0) {
    users[idx].googleTokens  = null;
    users[idx].googleEmail   = null;
    saveUsers(users);
  }
  res.json({ ok: true });
});

// ════════════════════════════════════════════════════════════════
//  GOOGLE FIT SYNC ROUTE  (/api/fit/sync)
// ════════════════════════════════════════════════════════════════
app.get('/api/fit/sync', async (req, res) => {
  if (!req.session.userId) return res.json({ ok: false, error: 'Not logged in.' });

  const users = loadUsers();
  const user  = users.find(u => u.id === req.session.userId);
  if (!user || !user.googleTokens)
    return res.json({ ok: false, error: 'Google Fit not connected.' });

  let accessToken = user.googleTokens.access_token;

  // ── Helper: refresh token if needed ─────────────────────────
  async function refreshIfNeeded() {
    if (!user.googleTokens.refresh_token) return false;
    try {
      const r = await fetch(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id:     process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          refresh_token: user.googleTokens.refresh_token,
          grant_type:    'refresh_token'
        })
      });
      const newTokens = await r.json();
      if (newTokens.access_token) {
        accessToken = newTokens.access_token;
        const idx = users.findIndex(u => u.id === req.session.userId);
        users[idx].googleTokens.access_token = accessToken;
        saveUsers(users);
        return true;
      }
    } catch (e) { console.error('Refresh error:', e.message); }
    return false;
  }

  // ── Build time range: today midnight → now ───────────────────
  const now   = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  const body = {
    aggregateBy: [
      { dataTypeName: 'com.google.step_count.delta' },
      { dataTypeName: 'com.google.calories.expended' },
      { dataTypeName: 'com.google.heart_rate.bpm' },
      { dataTypeName: 'com.google.distance.delta' }
    ],
    bucketByTime: { durationMillis: 86400000 },
    startTimeMillis: start.getTime(),
    endTimeMillis:   now.getTime()
  };

  // ── Call Google Fit API (with one retry on 401) ──────────────
  async function callFit() {
    const r = await fetch(`${GOOGLE_FIT_API}/dataset:aggregate`, {
      method:  'POST',
      headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body:    JSON.stringify(body)
    });

    if (r.status === 401) {
      const refreshed = await refreshIfNeeded();
      if (!refreshed) return null;
      const r2 = await fetch(`${GOOGLE_FIT_API}/dataset:aggregate`, {
        method:  'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body:    JSON.stringify(body)
      });
      return r2.json();
    }
    return r.json();
  }

  try {
    const data = await callFit();
    if (!data) return res.json({ ok: false, error: 'Session expired. Please reconnect Google Fit.' });

    let steps = 0, calories = 0, heartRate = 0, distanceM = 0;

    (data.bucket || []).forEach(bucket => {
      (bucket.dataset || []).forEach(ds => {
        (ds.point || []).forEach(pt => {
          (pt.value || []).forEach(v => {
            if (ds.dataTypeName === 'com.google.step_count.delta')    steps     += (v.intVal  || 0);
            if (ds.dataTypeName === 'com.google.calories.expended')   calories  += (v.fpVal   || 0);
            if (ds.dataTypeName === 'com.google.heart_rate.bpm')      heartRate  = (v.fpVal   || heartRate);
            if (ds.dataTypeName === 'com.google.distance.delta')      distanceM += (v.fpVal   || 0);
          });
        });
      });
    });

    res.json({
      ok:        true,
      steps:     Math.round(steps),
      calories:  Math.round(calories),
      heartRate: Math.round(heartRate),
      distanceKm: (distanceM / 1000).toFixed(2),
      syncedAt:  new Date().toISOString()
    });

  } catch (err) {
    console.error('Fit sync error:', err.message);
    res.json({ ok: false, error: 'Google Fit API error: ' + err.message });
  }
});

// ── Google connection status ──────────────────────────────────
app.get('/api/google/status', (req, res) => {
  if (!req.session.userId) return res.json({ connected: false });
  const users = loadUsers();
  const user  = users.find(u => u.id === req.session.userId);
  if (!user || !user.googleTokens) return res.json({ connected: false });
  res.json({
    connected:    true,
    googleEmail:  user.googleEmail  || '',
    googleName:   user.googleName   || '',
    googlePicture:user.googlePicture|| ''
  });
});

// ── Serve the app for all other routes ────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Start server ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════╗');
  console.log('  ║        FitTrack Server Running           ║');
  console.log('  ║  Student: Brenda Nkirote – JKUAT         ║');
  console.log(`  ║  URL:  http://localhost:${PORT}              ║`);
  console.log('  ╚══════════════════════════════════════════╝');
  console.log('');
  if (!process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID === 'YOUR_GOOGLE_CLIENT_ID_HERE') {
    console.log('  ⚠️  GOOGLE_CLIENT_ID not set in .env file');
    console.log('  ⚠️  Open the app and follow the setup guide');
  } else {
    console.log('  ✅  Google Client ID loaded');
  }
  console.log('');
});
