# Scriptly AI — Run Guide

## Files
```
scriptly-ai/
├── index.html      ← Landing page (open this)
├── app.html        ← Main workspace
├── css/
│   ├── landing.css
│   └── app.css
├── js/
│   ├── landing.js
│   └── app.js
└── README.md
```

## How to run

### Simplest way
1. Extract the ZIP
2. Double-click `index.html`
3. Done — opens in browser

> Needs internet only for Google Fonts (first load). Everything else works offline.

### VS Code Live Server (recommended)
1. Open folder in VS Code
2. Install "Live Server" extension
3. Right-click `index.html` → Open with Live Server

### Python server
```
cd scriptly-ai
python -m http.server 3000
```
Then open: http://localhost:3000

## Browser
Chrome or Edge recommended. Firefox and Safari also work.

## What works
- Energy intro animation with letter-by-letter logo build
- Particle background (floating dots + connecting lines)
- Dark / Light theme toggle on both pages
- Collapsible sidebar with open/close button
- Login modal with Log in / Sign up tabs
- Handwriting generator (4 styles, size + spacing controls)
- Paper preview with writing animation
- Download, Save to Notebook, Regenerate buttons
- Stats cards with animated counting
- Floating AI assistant chat panel
- Toast notifications
- Fully responsive (mobile friendly)
- Back to Home button in app header
