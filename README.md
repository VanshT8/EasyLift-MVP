# EasyLift

**Less waiting. More lifting.**

A gym app that shows equipment availability and recommends the best time to work out. Built as an MVP for CS 420.

> All gym data is simulated. Plans and reports are saved in your browser only and aren't shared with other users. Feedback is collected through the team's [Google Form survey](https://docs.google.com/forms/d/e/1FAIpQLSeJVagcaIxxFRqe-FmQDlKcfMGsk0bNgaBChsHrkhNEFuucsg/viewform).

- **Landing page:** https://antcoop096.github.io/easylift-landing/ (linked from the sidebar, the mobile menu, Settings, and the welcome screen)
- **Members:** Home dashboard with whole-gym, workout-specific, and per-equipment hourly forecasts; equipment status; workout planner.
- **Gym managers:** `/manager` is a simulated operator dashboard (utilization, peak hours, equipment demand, recommendations) with the proposed pricing: $500/month per gym + $1 per active member, free for members.

## Run locally

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy

Import this repo into [Vercel](https://vercel.com/new) and click **Deploy**. No environment variables needed.
