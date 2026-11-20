# Matchwise frontend

The frontend is a React, TypeScript, and Vite application. It is separate from the Django API and uses the existing API client for authentication and resume uploads.

## Development

```sh
npm install
npm run dev
```

Run `npm run build` for a production build and `npm run lint` for ESLint.

## Interface system

The project uses the official shadcn/ui CLI for its React/Vite setup. Registry components are checked into `src/components/ui` and configured in `components.json`; add more with `npx shadcn@latest add <component>`. Global design tokens live in `src/index.css`: warm off-white surfaces, near-black text, deep green as the single accent, thin borders, Instrument Serif display headings, Geist/Inter body text, and Lucide icons. Authentication and job-seeker dashboard layouts keep their styles beside their screens.

The Django backend serves the API; the product frontend is React rather than Django templates, so the React shadcn/ui registry is the appropriate component system.
