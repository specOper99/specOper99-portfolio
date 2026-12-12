## Personal Landing Page | Mohammad Nawfal

A small, single-column personal site built with React and Vite. Plain system type, a short bio, and lists of projects, work and mentoring. No cards, gradients or animations beyond a soft fade-in on load.

### Highlights
- One readable column, sized for reading rather than scrolling through effects
- Light and dark themes (follows the system, with a toggle in the footer), set before first paint
- Linked projects dim their neighbours on hover so the one you're pointing at stands out
- Respects `prefers-reduced-motion`

### Contact email
The email address is read from `src/contact.js`. Put it there, or set `VITE_CONTACT_EMAIL` in your Vercel project's environment variables. While it is empty, the contact line shows only the phone number and profiles.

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
1. Update the `projects`, `work`, `mentoring` and `certificates` arrays and the bio at the top of `src/App.jsx`, and contact details in `src/contact.js`.
2. Colors and fonts live in `src/index.css` (`--bg`, `--text`, `--text-2`, …); layout is in `src/App.css`.
3. Drop new media or illustration assets into `src/assets/` and reference them from the React markup if you want richer visuals.

### Project structure

- `src/App.jsx`: Page layout, motion-friendly data, and component helpers.
- `src/contact.js`: Public contact details.
- `src/App.css`: Component styles and responsive rules.
- `src/index.css`: Colors (light and dark), base type and resets. The only web font is Amiri for the Arabic name, loaded from `index.html`.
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
