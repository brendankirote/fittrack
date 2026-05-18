# FitTrack – Fitness Tracking System
**Student:** Brenda Nkirote | **ID:** HDB212-0290/2022 | **Institution:** JKUAT
**Course:** BSc Business & Information Technology – Final Year Project

---

## What This App Does
FitTrack connects your **Xiaomi Smart Band 9 Active** to a web app through this chain:

```
Xiaomi Band 9 Active
       ↓  Bluetooth
  Mi Fitness App
       ↓  Built-in sync (free, automatic)
    Google Fit
       ↓  REST API (one tap)
    FitTrack ✅
```

When you tap **"Sync Steps Now"**, the server fetches today's steps,
calories, distance, and heart rate from Google Fit automatically.

---

## Quick Start (3 steps)

### Step 1 – Install Node.js
Download from: https://nodejs.org  (choose the LTS version)
After installing, open **Command Prompt** and check:
```
node --version
```
You should see something like `v20.x.x`

### Step 2 – Install project dependencies
Open **Command Prompt** in the `fittrack` folder:
```
cd C:\Users\YourName\Downloads\fittrack
npm install
```
This installs Express, session management, and other packages.

### Step 3 – Start the server
```
node server.js
```
Open your browser and go to: **http://localhost:3000**

The app is now running! You can log in with the demo account or create your own.

---

## Google Fit Setup (to auto-sync steps from Mi Fitness)

### A. Link Mi Fitness to Google Fit (on your phone)
1. Open **Mi Fitness** app on your phone
2. Tap **Profile** (bottom right)
3. Tap **Connected Apps**
4. Find **Google Fit** and tap it
5. Toggle **Sync** ON
6. Allow all permissions

Now your band's steps will flow into Google Fit automatically.

### B. Create Google OAuth Credentials (free, one-time)

**Step 1:** Go to https://console.cloud.google.com
- Sign in with your Google account

**Step 2:** Create a new project
- Click the project dropdown at the top → **New Project**
- Name: `FitTrack`
- Click **Create**

**Step 3:** Enable the Fitness API
- Go to **APIs & Services** → **Library**
- Search for `Fitness API`
- Click on it → click **Enable**

**Step 4:** Configure OAuth consent screen
- Go to **APIs & Services** → **OAuth consent screen**
- Choose **External** → click **Create**
- Fill in:
  - App name: `FitTrack`
  - User support email: your Gmail address
  - Developer contact: your Gmail address
- Click **Save and Continue** through all steps
- On the **Test users** page, click **Add Users** → add your Gmail address
- Click **Save and Continue**

**Step 5:** Create OAuth 2.0 credentials
- Go to **APIs & Services** → **Credentials**
- Click **Create Credentials** → **OAuth 2.0 Client ID**
- Application type: **Web application**
- Name: `FitTrack Local`
- Under **Authorised redirect URIs**, click **Add URI** and enter:
  ```
  http://localhost:3000/api/google/callback
  ```
- Click **Create**

**Step 6:** Copy your credentials
A popup shows your:
- **Client ID** (looks like: `123456789-abc.apps.googleusercontent.com`)
- **Client Secret** (looks like: `GOCSPX-abc123...`)

### C. Add credentials to FitTrack

Open the `.env` file in the `fittrack` folder with Notepad:

```
GOOGLE_CLIENT_ID=paste-your-client-id-here
GOOGLE_CLIENT_SECRET=paste-your-client-secret-here
APP_URL=http://localhost:3000
SESSION_SECRET=fittrack_brenda_jkuat_2024
PORT=3000
```

Save the file, then restart the server:
```
node server.js
```

### D. Connect Google Fit in the app
1. Open http://localhost:3000
2. Log in to FitTrack
3. Go to **Activity** tab
4. Tap **Sign In with Google & Connect**
5. Sign in with the Google account you added as a test user
6. Allow all fitness permissions
7. You'll be redirected back to FitTrack — steps sync automatically!

---

## Using the App

### Syncing Steps
- **Activity tab** → tap **🔄 Sync Steps Now from Google Fit**
- Steps, calories, distance, and heart rate load automatically
- Also works from home screen quick action **🔄 Sync Fit**

### Logging Workouts
- Activity tab → choose workout type → set duration and intensity → Save

### Nutrition Tracking
- Nutrition tab → search Kenyan foods → tap +Add

### BMI Calculator
- Progress tab → enter weight and height → BMI calculates automatically

### Manual Steps (no Google Fit)
- Activity tab → Manual Step Entry → use +500/+1000/+2000 or slider

---

## Project Folder Structure

```
fittrack/
├── server.js          ← Main server (run this)
├── package.json       ← Dependencies
├── .env               ← Your Google credentials (keep private!)
├── .gitignore         ← Hides .env and node_modules
├── README.md          ← This file
├── data/
│   └── users.json     ← User accounts (auto-created)
└── public/
    └── index.html     ← The full web app frontend
```

---

## Deploying to a Real Domain (for production)

To get a real `https://` domain (required for public use):

**Option 1 – Render.com (FREE)**
1. Create account at https://render.com
2. Connect your GitHub repository
3. Add your `.env` variables in Render's Environment settings
4. Change `APP_URL` to your Render URL e.g. `https://fittrack.onrender.com`
5. In Google Console, add your Render URL to Authorised redirect URIs

**Option 2 – Railway.app (FREE tier)**
1. Create account at https://railway.app
2. Deploy from GitHub
3. Set environment variables
4. Update Google Console redirect URI

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Server error" on login | Make sure `node server.js` is running |
| "Sync failed" | Check `.env` has correct Client ID and Secret |
| Google redirects to error | Make sure `http://localhost:3000/api/google/callback` is in Authorised redirect URIs |
| "Access blocked" from Google | Add your email as a Test User in OAuth consent screen |
| Steps show 0 after sync | Check Mi Fitness → Google Fit sync is enabled on your phone |
| Port already in use | Change PORT=3001 in `.env` and open http://localhost:3001 |

---

## Technologies Used

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js + Express.js |
| Authentication | Express Session (server-side) |
| Google Integration | OAuth 2.0 + Google Fitness REST API |
| Database | JSON file (simple, no setup needed) |
| Charts | Chart.js |
| Fonts | Google Fonts (Syne + DM Sans) |

---

*FitTrack v2.0 – JKUAT Final Year Project 2025*
