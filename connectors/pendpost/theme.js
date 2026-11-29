// Gives the pinned pendpost Studio the same iOS look as the dashboard,
// without editing pendpost's build: ios-theme.css is copied next to it and
// linked from its index.html. Safe to run on every start (a reinstall of
// pendpost simply gets the theme again). Never throws.
const fs = require('fs');
const path = require('path');

const LINK = '<link rel="stylesheet" href="/assets/pixel-ios-theme.css" data-pixel-theme>';

function applyPendpostTheme() {
  try {
    const dist = path.join(__dirname, 'node_modules', 'pendpost', 'app', 'dist');
    const index = path.join(dist, 'index.html');
    if (!fs.existsSync(index)) return false;
    fs.copyFileSync(path.join(__dirname, 'ios-theme.css'), path.join(dist, 'assets', 'pixel-ios-theme.css'));
    const html = fs.readFileSync(index, 'utf8');
    if (!html.includes('data-pixel-theme')) {
      // Last in <head>, so it loads after pendpost's own stylesheet.
      fs.writeFileSync(index, html.replace('</head>', `    ${LINK}\n  </head>`));
    }
    return true;
  } catch (err) {
    return false;
  }
}

module.exports = { applyPendpostTheme };
