# CLUBYNO — Football Manager

A Persian, RTL football club management game prototype for mobile and desktop browsers.

## Run locally

Open `index.html` in a modern browser. The app uses Supabase for account access and persistent club creation. A network connection is required for account and database features.

## Current features

- Supabase email/password registration and login.
- One persistent club per account, created through the `create_club_with_squad` database function.
- Automatic generation of an initial 26-player squad when a club is created.
- Club identity, city and stadium setup.
- Tactical formation view and squad management prototype.
- Five-minute real-time match clock (90 simulated match minutes).
- Probabilistic match events: goals are not guaranteed and 0-0 results are possible.
- Animated top-down pitch with moving player markers and a moving ball.
- Match pause, resume and restart.
- Public match-watching page backed by Supabase Realtime event tables.
- Admin control center and password recovery page.

## Match engine scope

The browser match engine currently provides a playable five-minute simulation with tactical-strength influence, possession changes, shots, fouls, corners, cards, offsides, saves and injuries. The database also contains a server-side match simulation function and event tables. Full authoritative, synchronized live matches across all clients, league scheduling, and complete online multiplayer still require additional backend work.

## Database notes

- The club creation function relies on the `clubs` AFTER INSERT trigger to create the initial squad. The function itself must not insert a second squad.
- Database migrations are stored in `supabase/migrations/`.
- Never put a Supabase service-role key in browser code. Only the publishable key is used by the frontend.

## Deployment

Enable GitHub Pages from **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.

Published site: https://alireza84kord-cpu.github.io/clubynoo/
