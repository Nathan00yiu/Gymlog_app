# BluePeak GymLog

A lightweight, modular workout &amp; template tracker built with semantic HTML, modular CSS, and ES6 JavaScript modules — featuring a dark blue &amp; white theme with Light and Dark modes.

## Project Structure

```text
Gymlog_app/
├── index.html                  # Application shell & semantic views
├── README.md                   # Project documentation
└── src/
    ├── styles/
    │   ├── tokens.css          # Theme variables (light & dark), colors, shadows, radii
    │   ├── base.css            # Resets, typography, and layout containers
    │   └── components.css      # Topbar, cards, workout tables, history, modal, toast
    └── js/
        ├── main.js             # App bootstrap, state management, timers, event wiring
        ├── data/
        │   └── exercises.js    # Exercise library & default workout templates
        ├── services/
        │   └── storage.js      # LocalStorage persistence & theme detection
        ├── ui/
        │   └── render.js       # DOM rendering functions for each view
        └── utils/
            └── format.js       # Time formatting, HTML escaping, volume calculations
```

## Features

- **Dark Blue &amp; White Theme**: Toggle between Light Mode and Dark Mode (persisted in `localStorage`, with automatic `prefers-color-scheme` detection).
- **Workout Templates**: Choose from pre-built splits (*Push Day*, *Pull Day*, *Leg Day*, *Full Body Foundation*, *Core &amp; Conditioning*) or create custom templates.
- **Template Defaults**: Edit the starting weight and reps for each exercise in any built-in or custom template; changes are saved locally and used in future workouts.
- **Active Workout Logger**: Track weight, reps, and set completion, add/remove sets or exercises on the fly, monitor elapsed time, and use the built-in Rest Timer (`60s`, `90s`, `2m`).
- **Workout History**: Review completed sessions, total volume lifted, and delete individual logs or clear history.

## Running Locally

Because the app uses native ES modules (`<script type="module">`), serve the folder with any static HTTP server:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Deploy as WebAPP

https://nathan00yiu.github.io/Gymlog_app/