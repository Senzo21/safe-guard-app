# Safe Guard App

Safe Guard App is a modern safety and threat-monitoring experience for the web. The project includes authentication, dashboard views, safety alerts, emergency workflows, and a guided threat-detector experience.

## Features

- Secure authentication flow and protected routes
- Dashboard with safety summaries and quick actions
- Safety alerts, crime trend analysis, and threat reporting
- Emergency and guidance pages for faster response
- Firebase Authentication and Firestore-backed safety records
- Scheduled Firebase crime-news monitoring with Firebase Cloud Messaging notifications

## Getting started

1. Clone the repository.
2. Install dependencies with `npm install`.
3. Start the development server with `npm run dev`.
4. Open the local Vite URL shown in the terminal.

## Firebase deployment

1. Copy `.env.example` to `.env` and fill in your Firebase web-app values, including the Web Push VAPID key from Firebase Cloud Messaging.
2. In Firebase Authentication, enable Email/Password and Google providers, and add your deployed domain to Authorized domains.
3. Install function dependencies with `cd functions && npm install`.
4. Deploy Firestore rules and the scheduled alert worker with `firebase deploy --only firestore:rules,functions`.

The worker checks monitored sources every 30 minutes, saves new alerts to Firestore, and sends FCM notifications to users who enabled alerts in SafeGuard. Cloud Scheduler/Functions require a Firebase project with billing enabled.

## Scripts

- `npm run dev` — start the development server
- `npm run build` — build the production bundle
- `npm run lint` — run ESLint
- `npm run typecheck` — run TypeScript/JS checks

## Project structure

- `src/pages` contains the main application routes
- `src/components` contains shared UI pieces and dashboard widgets
- `src/lib` contains app state, demo data, and helper utilities
