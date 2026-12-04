// Gives the pinned pendpost Studio the same iOS look as the dashboard,
// without editing pendpost's build: ios-theme.css is copied next to it and
// linked from its index.html. Safe to run on every start (a reinstall of
// pendpost simply gets the theme again). Never throws.
const fs = require('fs');
const path = require('path');

const LINK = '<link rel="stylesheet" href="/assets/pixel-ios-theme.css" data-pixel-theme>';
// Hides menus owners never use (Approvals, Library, Radar, 24/7 cloud
// service, New post): posts are approved only in the dashboard.
const HIDE_SCRIPT = '<script src="/assets/pixel-hide-menus.js" defer data-pixel-hide></script>';

function applyPendpostTheme() {
  try {
    const dist = path.join(__dirname, 'node_modules', 'pendpost', 'app', 'dist');
    const index = path.join(dist, 'index.html');
    if (!fs.existsSync(index)) return false;
    fs.copyFileSync(path.join(__dirname, 'ios-theme.css'), path.join(dist, 'assets', 'pixel-ios-theme.css'));
    fs.copyFileSync(path.join(__dirname, 'hide-menus.js'), path.join(dist, 'assets', 'pixel-hide-menus.js'));
    let html = fs.readFileSync(index, 'utf8');
    if (!html.includes('data-pixel-theme')) {
      // Last in <head>, so it loads after pendpost's own stylesheet.
      html = html.replace('</head>', `    ${LINK}\n  </head>`);
    }
    if (!html.includes('data-pixel-hide')) html = html.replace('</head>', `    ${HIDE_SCRIPT}\n  </head>`);
    fs.writeFileSync(index, html);
    return true;
  } catch (err) {
    return false;
  }
}

module.exports = { applyPendpostTheme };
