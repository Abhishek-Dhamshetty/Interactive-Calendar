# Wall Calendar Range Planner

A polished, interactive React + Tailwind wall-calendar component inspired by the provided physical calendar reference.

## Why this implementation

- Recreates the wall-calendar feel with a prominent hero image, spiral top rings, and strong visual hierarchy.
- Implements full date-range selection with clear states for start, end, and days in-between.
- Includes integrated notes with two modes:
  - `Month notes` (persisted per month)
  - `Range notes` (persisted per selected date range)
- Uses `localStorage` only, as requested for frontend-only scope.
- Built mobile-first and responsive for desktop/tablet/phone layouts.

## Features

- Physical wall-calendar aesthetic
- Interactive month navigation (`Prev` / `Next`)
- Date range selection
- Notes panel with `month` and `range` modes
- Local persistence via `localStorage`
- Today marker and visual legend

## Tech Stack

- React (JavaScript)
- Vite
- Tailwind CSS

## Run Locally

```bash
npm install
npm run dev
```

Open the local URL shown in terminal (typically `http://localhost:5173`).

## Production Build

```bash
npm run build
npm run preview
```

## Project Structure

- `src/App.jsx`: core calendar component and interaction logic
- `src/index.css`: Tailwind setup + global typography/styles
- `tailwind.config.js`: Tailwind content and font config

## Submission Links

- Repository: `ADD_YOUR_GITHUB_OR_GITLAB_LINK`
- Video Demo (Required): `ADD_LOOM_OR_YOUTUBE_LINK`
- Live Demo (Optional): `ADD_VERCEL_OR_NETLIFY_LINK`

## Notes on UX Decisions

- Range selection flow mirrors booking interfaces users already understand:
  - First tap/click sets start
  - Second tap/click sets end
  - Third tap/click starts a new range
- Range notes are disabled until a complete range is selected to avoid ambiguous note targets.
- On mobile, panels stack vertically and all controls remain thumb-friendly.
