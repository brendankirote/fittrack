// setup-check.js
// Run this to verify your setup is correct before starting the server
// Usage: node setup-check.js

require('dotenv').config();
const fs = require('fs');

console.log('\n  FitTrack Setup Check');
console.log('  ====================\n');

let allGood = true;

// Check Node version
const nodeVersion = process.versions.node.split('.')[0];
if (parseInt(nodeVersion) >= 16) {
  console.log('  ✅ Node.js version:', process.versions.node);
} else {
  console.log('  ❌ Node.js version too old:', process.versions.node, '(need 16+)');
  allGood = false;
}

// Check .env file
if (fs.existsSync('.env')) {
  console.log('  ✅ .env file found');
} else {
  console.log('  ❌ .env file missing – copy .env.example to .env');
  allGood = false;
}

// Check Google Client ID
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID !== 'YOUR_GOOGLE_CLIENT_ID_HERE') {
  console.log('  ✅ GOOGLE_CLIENT_ID set');
} else {
  console.log('  ⚠️  GOOGLE_CLIENT_ID not set – Google Fit sync will not work');
  console.log('     See README.md for how to get your Client ID');
}

// Check Google Client Secret
if (process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CLIENT_SECRET !== 'YOUR_GOOGLE_CLIENT_SECRET_HERE') {
  console.log('  ✅ GOOGLE_CLIENT_SECRET set');
} else {
  console.log('  ⚠️  GOOGLE_CLIENT_SECRET not set – Google Fit sync will not work');
}

// Check APP_URL
if (process.env.APP_URL) {
  console.log('  ✅ APP_URL:', process.env.APP_URL);
} else {
  console.log('  ⚠️  APP_URL not set – defaulting to http://localhost:3000');
}

// Check node_modules
if (fs.existsSync('node_modules')) {
  console.log('  ✅ node_modules installed');
} else {
  console.log('  ❌ node_modules missing – run: npm install');
  allGood = false;
}

// Check public/index.html
if (fs.existsSync('public/index.html')) {
  console.log('  ✅ public/index.html found');
} else {
  console.log('  ❌ public/index.html missing');
  allGood = false;
}

// Check data directory
if (!fs.existsSync('data')) {
  fs.mkdirSync('data');
  console.log('  ✅ data/ directory created');
} else {
  console.log('  ✅ data/ directory exists');
}

console.log('');
if (allGood) {
  console.log('  🎉 Setup looks good! Run: node server.js');
} else {
  console.log('  ⚠️  Fix the issues above, then run: node server.js');
}
console.log('  Once running, open: http://localhost:' + (process.env.PORT || 3000));
console.log('');
