🏃‍♂️ FitStreak - Fitness & Activity Tracker

🔗 Live Link: https://fitstreak-app-drab.vercel.app

📌 About the Project
FitStreak is a browser-based fitness and activity tracker built for the IAIB 2026 problem statement (BUILD - Health and Fitness). Students often spend long hours studying, attending classes, or looking at screens without noticing how little physical movement they get. This app helps students record their daily workouts, understand their weekly activity patterns, and stay consistent toward a weekly active-minutes goal without needing any login or account.

✨ Main Features

1. ➕ Add Activity Entry
Users can log daily activities like Walking, Cycling, Sports, Running, Yoga, and Workout. Each entry includes the Date, Active Minutes, an Energy After rating (from 1 to 5), and optional notes. Input validation prevents blank fields, zero or negative minutes, and future dates.

2. 💾 Saved History
All logged activities are displayed newest-first. Data is saved directly in the browser using localStorage, so entries remain safe even after refreshing or closing the browser.

3. ✏️ Edit and Delete
Users can edit or delete any saved record anytime. Whenever a change is made, the weekly totals, charts, progress bar, and alerts update immediately.

4. 🔍 Filter and Search
The history section allows filtering records by activity category, searching by keywords in notes, or filtering within a custom date range (From and To dates).

5. 🎯 Weekly Goal and Dashboard
Users can set or edit their weekly active-minutes target (default is 300 minutes). The dashboard displays total active minutes and active days over the last 7 days, a visual bar chart showing minutes by activity type, and a progress bar tracking the weekly target.

6. 🔔 Smart Alerts
Dynamic alerts respond to the user's actual data and dates—for example, reminding the user if no activity has been logged for 3 days, or showing how many active minutes are still needed to reach this week's goal.

🔥 Additional Features

- 🏋️ Gym Mode: A dedicated dark-theme workout mode where users can select a specific body part (Chest, Back, Legs, Shoulders, Arms, Core & Conditioning) and pick a preset or custom exercise to log or time their sessions.
- ⏱️ Built-in Activity Timer: A live stopwatch timer to track workouts in real time and automatically fill in the duration.
- 🤖 Smart Activity Coach: Gives practical suggestions based on the user's last 7 days of activity and energy levels.
- 🏆 Streak Badges: Unlocks milestones like First Step, 3-Day Streak, 7-Day Warrior, and Goal Crusher for staying consistent.
- 🧪 Demo Samples: Includes a one-click Samples option to load or clear sample records for testing, along with an option to customize the user's name.

🛠️ Tools and Technologies Used

- ⚡ Prototyping & Initial Build: Lovable
- 💻 Code Editor & AI Assistance: Visual Studio Code (VS Code) with GitHub Copilot and Google Gemini
- 🎨 Frontend & Styling: React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts
- 🗄️ Storage: Browser localStorage (no external database or API keys)
- 🚀 Hosting & Version Control: GitHub and Vercel

📲 How to Run / Use

1. Open https://fitstreak-app-drab.vercel.app on any phone or laptop browser.
2. Set your weekly active-minutes goal on the dashboard.
3. Log a workout manually or use the built-in timer, or switch to Gym Mode for body-part specific exercises.
4. Use the Samples button in the top menu if you want to test the dashboard with sample data.
