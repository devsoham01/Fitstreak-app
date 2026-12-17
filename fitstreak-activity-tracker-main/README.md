# FitStreak Activity Tracker

Build "FitStreak", a responsive mobile-first web app for students to track physical activities. No login/backend; persist all data in browser localStorage.



Core Features:

1. Log Activity Form: Date (default today, reject future/invalid dates), Activity dropdown (Walking, Cycling, Sports, Running, Yoga, Workout), Minutes (positive integer > 0), Energy after (1-5 rating), and optional Note. Reject blank/invalid inputs with clear error messages.

2. Dashboard ("This Week" = last 7 days including today): Editable Weekly Active-Minutes Goal (default 300 mins), Total Active Minutes, Active Days count, Progress Bar, and a Chart of minutes by activity type.

3. Smart Alerts (dynamic):

   - Date alert: If no activity logged in last 3 days, show "No activity logged for 3 days. Time to move!".

   - Goal alert: Show remaining minutes needed for weekly goal (e.g., "You're X minutes short of this week's goal.") or goal achieved message.

4. Saved History: List all logs newest first, with Edit, Delete, Category Filter, Date Range Filter, and Search. Updating/deleting must instantly recalculate dashboard and alerts.



Load 4 fictional sample logs on first visit (with a "Clear Sample Data" button). Add a footer disclaimer: "For educational & fitness tracking purposes only; not medical advice." Use clean modern UI with Tailwind CSS and Recharts.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/368f4bf8-a8ad-42b1-ac28-c614a2fae6a5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
