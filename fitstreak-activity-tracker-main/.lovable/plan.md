# Gym & Home Workout plan

## What changes

- Add **Gym / Strength** to the shared activity list so the existing log form, timer, history filter/search, dashboard chart, coach, goals, and streaks all recognize it.
- Add a prominent **Activate Gym Mode** action and mobile Gym tab. Activation shows a 1.8-second neon power-up overlay, uses the requested vibration pattern only when supported, and plays a short Web Audio synth unless muted.
- Build a Gym & Home Workout section with four equipment filters, targeted exercise cards, recommended sets/reps, lightweight animated SVG figures, and concise form guidance.
- Add an optional equipment/weight note plus **Log Completed Workout** on every card and **Log Full Routine** for the visible routine. Defaults are 20 minutes per exercise and 45 minutes per full routine, saved for today with a default energy rating of 4.
- Keep all saved data in the existing `fitstreak:v1` localStorage state so dashboard metrics, alerts, badges, and history update immediately.

## Technical approach

- Put exercise content and workout log construction in a small pure helper module, with focused tests for the new category and quick-log values.
- Keep animation and audio browser APIs inside user-event/effect boundaries with cleanup and reduced-motion styling.
- Add semantic Gym Mode color tokens and CSS keyframes; no external media, backend, or new dependencies.
- Verify existing and new tests, lint, production build health, and the mobile activation/filter/logging/persistence flow in Playwright.
