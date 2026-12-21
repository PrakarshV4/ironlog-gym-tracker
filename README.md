# IronLog — Personal Gym & Calisthenics Tracker

A mobile-first Progressive Web App (PWA) for tracking gym workouts in **kg**, monitoring weekly/monthly progress & BMI, and mastering calisthenics skills step by step — synced in real time between your phone and laptop via Firebase.

**Live App:** https://ironlog-14735.web.app

## Features

- **Workout Logger (kg only):** Log sets, weights (`kg`), reps, notes, and check off completed sets with a built-in **Rest Timer** and **"Last Time"** hints.
- **Session Verdict:** Live comparison against your previous matching workout (*New PR*, *Better Than Last Time*, *Solid Maintenance*, or *Lighter / Recovery Day*).
- **100+ Pre-Loaded Exercises:** Searchable by muscle group and equipment, plus custom exercises.
- **History & Calendar:** Monthly calendar highlighting workout days and a chronological workout log.
- **Progress & BMI:** Weekly/Monthly volume & set summaries, muscle balance breakdown, and a Body Weight (`kg`) + BMI tracker with trend charts.
- **Calisthenics Skills:** 15 built-in skill progression trees (*Frog Stand, L-Sit, Handstand, Muscle-Up, Front Lever, Planche*, etc.) with a live **Hold Stopwatch** and smart skill recommendations.
- **Routines & Theme:** Reusable workout splits (*Push, Pull, Legs*, or custom), light/dark mode toggle, and JSON backup export/import.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons
- **Backend & Hosting:** Firebase Authentication (Email/Password), Cloud Firestore (with offline persistence), Firebase Hosting

## Local Development

```bash
npm install
cp .env.example .env   # Add your Firebase Web App credentials (optional; runs in Local Mode if blank)
npm run dev
```

## Build & Deploy

```bash
npm run build
npx -y firebase-tools@latest deploy
```
