## Personal Landing Page | Mohammad Nawfal

A playable portfolio. The top of the page is a small side-scroller: walk through Mosul from 2017 to 2026, step up to each building to read about that job, and collect the projects floating along the way. The sky goes from night to sunrise as the years pass, with the leaning al-Hadba minaret in the background. Everything in the game is also written out below it as plain, readable cards.

### Highlights
- Canvas game with hand-drawn pixel art (`src/pixel.js`), drawn in code with no image files
- Keyboard (← → / A D to walk, ↑ / W / Space to jump and again in the air, Shift / X to dash, E to talk or use, Q to switch job) and on-screen buttons on touch devices
- The whole site in English and Arabic. Arabic pages live under `/ar`; there the text runs right to left and the game's street is mirrored, so you walk to the left (`src/i18n.js`, `src/content.ar.js`, `src/caseStudies.ar.js`). Switching language doesn't reload the page, so a game in progress carries on
- A dark and a light theme. The site follows the device until the visitor picks one; in the light theme the game's sky goes from sunrise to midday (`src/index.css`)
- Two jobs to switch between: the engineer builds planks to stand on, and the product manager sees where every project is
- High routes over awnings and rooftops with dinars to collect, a campus bus and a Tigris boat to ride, and people with something to say, sell or ask for (`src/street.js`)
- A character maker (`src/look.js`), a street cat that follows you once you've met it, and a choice of time of day and weather (`src/settings.js`, `src/weather.js`)
- A year track to jump straight to any year, or to the contact tower at the end
- Mosul rebuilds as you walk (`src/city.js`): the 2017 skyline is in ruins, with rubble on the street and the al-Hadba minaret as a stump. Cranes and scaffolding come and go, a broken bridge is patched and lit, the minaret rises again by 2025, and lamps and flower boxes line the newer streets. Each change is timed for when that landmark is on screen, on phones as well as wide screens
- Collected projects are remembered in `localStorage`
- A collection book (the book button in the top bar) lists every project, secret and outfit; unfound projects say which year to search, with a button to go there
- Unlockable outfits (`src/outfits.js`): hats and shirt colours earned at 5, 11 and all projects, and one per secret
- A speedrun clock: it starts on a fresh player's first step and stops at the last project. The best time is saved and can be shared; "New run" in the book clears found projects (secrets, outfits and dinars stay). A see-through ghost of your best run races you
- A postcard from Mosul with your character and score, to share, download or copy, in a choice of skies, greetings and stamps (`src/postcard.js`)
- Dots on the year track mark projects not found yet
- Little touches: chiptune sound effects made with Web Audio (with a mute button), dust, squash and stretch, birds, a boat on the Tigris, shooting stars, and a few hidden secrets (no spoilers here; the list is in `SECRETS` in `src/Game.jsx`)
- The game only runs while it's on screen, and calms its ambient motion for `prefers-reduced-motion`
- Case studies for the six featured projects, each on its own page at `/work/<id>` (for example `/work/ris`)

### Link previews and SEO
- `index.html` has the page title, description, canonical URL, Open Graph and Twitter tags, and Person structured data (JSON-LD).
- The share image is `public/og-image.png` (1200×630), a shot of the game's title screen.
- `npm run build` also runs `scripts/prerender.mjs`, which writes every page to HTML so search engines and link previews see the content without running JavaScript: the home page into `dist/index.html`, and each case study into `dist/work/<id>.html` with its own title, description, share tags and Article structured data. The Arabic versions go into `dist/ar.html` and `dist/ar/work/<id>.html`, and each page links to its other language with `hreflang`. It also writes `dist/sitemap.xml` listing every page.
- Case-study addresses have no `.html` and no trailing slash. `vercel.json` sets `cleanUrls` for that, and Netlify does it on its own.
- The site address `https://specoper99.vercel.app` is written in `index.html`, `public/robots.txt`, `src/site.js` and `scripts/prerender.mjs`. If you move to your own domain, change it in those four files.

### Contact email
The email address is read from `src/contact.js`. Put it there, or set `VITE_CONTACT_EMAIL` in your Vercel project's environment variables. While it is empty, the email link is left out of the game's contact dialog and the contact section.

### Quick start

```bash
npm install
npm run dev
```

Open the logged URL (default `http://localhost:5173`) to explore the experience locally. The project already ships with ESLint and Vite preview scripts:

```bash
npm run build      # production bundle
npm run preview    # serve the built bundle
npm run lint       # optional code quality pass
```

### Customize your story
1. Content lives in `src/data.js` (projects, work, mentoring, certificates, and where each sits in the level). Contact details are in `src/contact.js`, and the bio is under `page` in `src/i18n.js`, once per language.
   Case studies are in `src/caseStudies.js`: a featured project with an entry there gets a page and a "Read the case study" link.
   When you add a project or job, add its Arabic text by the same `id` in `src/content.ar.js` (and `src/caseStudies.ar.js` for a case study); until then the Arabic pages show the English.
2. Game physics and drawing are in `src/Game.jsx`; pixel art in `src/pixel.js`; colors and fonts in `src/index.css`; layout in `src/App.css`.
3. Drop new media or illustration assets into `src/assets/` and reference them from the React markup if you want richer visuals.

### Project structure

- `src/Root.jsx`: Picks the page for the address: a case study for `/work/<id>`, otherwise the home page. Holds the language and theme for all of them.
- `src/App.jsx`: Home page layout: the game on top, then the readable version.
- `src/CaseStudy.jsx`, `src/caseStudies.js`, `src/caseStudies.ar.js`: The case-study page and its content in both languages.
- `src/SiteControls.jsx`, `src/ContactSection.jsx`: The language link and theme button, and the contact section shared by the pages.
- `src/site.js`: Site address, contact links and small helpers shared by the pages and the prerender.
- `src/contact.js`: Public contact details.
- `src/App.css`: Component styles and responsive rules.
- `src/Game.jsx`: The side-scroller (canvas, physics, level, in-game dialogs).
- `src/data.js`: All content, shared by the game and the readable page.
- `src/Book.jsx`, `src/Postcard.jsx`: The collection book (projects, secrets, wardrobe, world, speedrun) and the postcard panel.
- `src/draw.js`, `src/city.js`, `src/street.js`, `src/weather.js`: Drawing helpers, the rebuilding city, street life and weather.
- `src/i18n.js`, `src/content.ar.js`: The site's words in English and Arabic, and the Arabic version of the content.
- `src/pixel.js`, `src/PixelIcon.jsx`: Pixel-art sprites and icons, for canvas and SVG.
- `src/index.css`: Colors for both themes, base type and resets. Fonts (Pixelify Sans, Rubik, and Amiri for the Arabic name) load from `index.html`; Handjet, the Arabic pixel font, is served from `public/fonts/` and only downloaded on Arabic pages. Don't switch it back to Google Fonts: that copy doesn't declare the Arabic script (`arab`) in its GSUB and GPOS tables, so Safari and every iPhone browser draw the letters unjoined. Ours adds it, and keeps only the Arabic letters.
- `public/`: Static assets served as-is.

Feel free to wire the data arrays to a CMS if you need live editing.

### Deployment

This portfolio is ready to deploy to popular cloud platforms:

#### Deploy to Vercel
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/specOper99/specOper99-portfolio)

1. Click the button above or visit [Vercel](https://vercel.com)
2. Import your repository
3. Vercel will automatically detect the framework and use the `vercel.json` configuration
4. Deploy!

#### Deploy to Netlify
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/specOper99/specOper99-portfolio)

1. Click the button above or visit [Netlify](https://netlify.com)
2. Import your repository
3. Netlify will use the `netlify.toml` configuration for build settings
4. Deploy!

Both platforms offer:
- Automatic builds from your Git repository
- Custom domain support
- Free SSL certificates
- Global CDN distribution
- Preview deployments for pull requests
