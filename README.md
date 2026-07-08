# Creampie Time Calculator

A playful, privacy-friendly web app that helps you track your menstrual cycle, predict ovulation, and find your most fertile days for conception.

No accounts, no servers — everything runs in your browser and your cycle data stays on your device.

![Creampie alert animation](assets/creampie-alert.gif)

## Features

- **Fertile window calculator** — estimates your 6-day conception window (5 days before ovulation through ovulation day)
- **Ovulation prediction** — based on cycle length and luteal phase
- **Creampie alert** — when you're in your fertile window, a whipped-cream pastry animation pops up to let you know it's time to load the cream
- **Color-coded calendar** — period, fertile days, ovulation, and today at a glance
- **Upcoming cycles** — preview the next 3 fertile windows
- **Local storage** — remembers your settings between visits

## Quick start

Open `index.html` in any modern browser:

```bash
# Optional: serve locally
python3 -m http.server 8765 --directory .
# Then visit http://localhost:8765
```

Enter the first day of your last period, adjust your average cycle length (default 28 days), and hit **Calculate fertile window**.

## How it works

Ovulation is estimated as:

```
Ovulation date = Last period start + (Cycle length − Luteal phase)
```

The fertile window runs from **5 days before ovulation** through **ovulation day**. Sperm can survive up to ~5 days; the egg is viable for ~12–24 hours after ovulation.

### Advanced settings

You can customize luteal phase length (typically 12–16 days, default 14) for more accurate predictions if you track it.

## Project structure

```
creampie-time-calculator/
├── index.html          # App shell
├── styles.css          # Styling
├── app.js              # Cycle logic & UI
├── assets/
│   └── creampie-alert.gif   # Fertile-window alert animation
├── scripts/
│   └── generate-creampie-gif.py   # Regenerate the alert GIF
├── LICENSE
└── README.md
```

## Regenerating the alert GIF

```bash
python3 scripts/generate-creampie-gif.py
```

Requires [Pillow](https://pypi.org/project/pillow/): `pip install Pillow`

## Disclaimer

This app provides **estimates only** and is not medical advice. Cycle length, ovulation timing, and fertility vary person to person. Consult a healthcare provider if you have irregular cycles or difficulty conceiving.

## License

MIT License — see [LICENSE](LICENSE).

## Multi-platform (web · iOS · Android · Windows · Mac · Linux)

This app is a **Progressive Web App (PWA)** — installable from the browser on phones and desktops.

| Platform | How |
|----------|-----|
| **Web** | Any modern browser |
| **iOS** | Safari → Share → **Add to Home Screen** |
| **Android** | Chrome → **Install app** / Add to Home screen |
| **Windows / Mac / Linux** | Chrome or Edge → Install from address bar |

```bash
npm start
# → http://localhost:3470
# Use the Network URL on a phone (same Wi‑Fi)
```

Serve over **HTTPS** (or localhost) for install + offline. Core files are cached by `sw.js`.

