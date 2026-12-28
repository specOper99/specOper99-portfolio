// Long-form write-ups for the featured projects. Each one becomes a page at /work/<id>.
// A featured project without an entry here keeps its plain card.
//
// summary: the page's meta and share description (about 150 characters).
// stack: optional; overrides the project's stack when the case study covers different work.

export const featuredOrder = ['super964', 'falaq', 'app964', 'ris', 'softyerp', 'sunfin']

export const caseStudies = {
  super964: {
    period: '2026–now',
    headline: 'One platform for +964 Media: news, video, polls and chat behind a single API.',
    summary:
      'Case study: Super 964, the new platform for +964 Media. A Laravel API, a Next.js site and newsroom dashboard, and a Flutter app, designed as one system.',
    role: 'Tech lead and architect. I designed the platform and lead the engineers building it.',
    stack: ['Laravel', 'Next.js', 'Flutter', 'WebSockets'],
    problem: [
      '+964 Media reaches its readers through several separate products: the news app, a polls app and more, each with its own backend.',
      'The goal for Super 964 is one platform: one app for readers, one dashboard for the newsroom, and one API underneath both.',
    ],
    builtIntro: 'A single repository with four apps that share one contract:',
    built: [
      'An API in Laravel, split into modules: posts, video, polls, conversations, wires, notifications and more.',
      'A public website in Next.js.',
      'A newsroom dashboard in Next.js, where editors write, publish and see how stories do.',
      'A mobile app in Flutter, in English, Arabic and Kurdish (Sorani), right to left where it should be.',
      'Real-time chat over WebSockets.',
    ],
    decisions: [
      {
        title: 'One API contract, generated clients',
        text: 'The OpenAPI spec is the only contract between the backend and the apps. The TypeScript and Dart clients are generated from it, so the website, dashboard and app can’t drift from the API.',
      },
      {
        title: 'A modular monolith, with enforced boundaries',
        text: 'One Laravel app is simpler to run than a dozen services, but it can turn into a tangle. Each module has clear edges, and a check in CI fails the build when one reaches into another.',
      },
      {
        title: 'Decisions written down',
        text: 'Every significant choice is an architecture decision record: what we chose, what we didn’t, and why. There are more than 80 so far.',
      },
      {
        title: 'Control after release',
        text: 'The app reads signed remote config, with kill switches and server-driven slots, so the team can turn a feature off or change a screen without shipping a new version.',
      },
    ],
    result: [
      'Super 964 is in development and about to launch. I’ll add what happened after launch here.',
    ],
  },

  falaq: {
    period: '2022–23, 2026–now',
    headline: 'A B2B marketplace for pharmacies in Iraq. I built tools for it as an engineer, then came back to run the product.',
    summary:
      'Case study: Falaq, a B2B marketplace for pharmacies in Iraq. Engineer on its drugstore dashboard, POS and forecasting in 2022–23; product manager since 2026.',
    role: 'Software engineer in 2022–23. Product manager since October 2026.',
    stack: ['React', 'Electron', 'FastAPI'],
    problem: [
      'Pharmacies in Iraq buy their stock from many drugstores (wholesalers), and comparing prices and placing orders across all of them takes time.',
      'Falaq puts that buying online: pharmacies browse suppliers, compare prices, order and track deliveries from a phone. The drugstores on the other side need tools of their own to keep up.',
    ],
    builtIntro: 'As an engineer (2022–23), the drugstore side:',
    built: [
      'A dashboard for drugstores to run their side of the marketplace, with Excel and PDF export.',
      'A point-of-sale desktop app for drugstores: Arabic, right to left, barcode scanning, receipt printing and automatic updates.',
      'Work on the delivery drivers’ app.',
      'A small forecasting API that predicts when a pharmacy will next need a product.',
    ],
    decisions: [
      {
        title: 'A desktop POS, not a web page',
        text: 'Drugstore counters have barcode scanners and receipt printers. An Electron app can talk to them directly, and it updates itself, so nobody has to reinstall it.',
      },
      {
        title: 'Arabic first',
        text: 'The people using these tools work in Arabic. Every screen was built right to left from the start, not translated afterwards.',
      },
      {
        title: 'Back as product manager',
        text: 'In October 2026 I returned to FALAQ on the product side: working out what pharmacies and drugstores actually need, writing it down, and deciding with the team what to build next.',
      },
    ],
    result: ['The marketplace is live at falaq.app. The POS is live too, though not public.'],
  },

  app964: {
    period: '2023–2026',
    headline: 'The news app +964 Media runs today, on iOS and Android, in three languages.',
    summary:
      'Case study: the +964 App, the news app of +964 Media on iOS and Android. Built in Flutter at Soft-Y, in Arabic, English and Kurdish.',
    role: 'Lead mobile developer, at Soft-Y for +964 Media.',
    stack: ['Flutter', 'Firebase', 'Bloc'],
    problem: [
      '+964 Media is an Iraqi newsroom. It needed a news app that works in Arabic, English and Kurdish and gets breaking news to readers quickly.',
    ],
    built: [
      'Articles, short videos and a live wires feed for breaking news.',
      'Tags and topics, with push notifications per topic.',
      'Deep links, so shared stories open in the app.',
      'Sign-in with Apple and Facebook, and a marketplace section.',
      'Arabic, English and Kurdish, right to left where needed.',
    ],
    decisions: [
      {
        title: 'Two Android builds',
        text: 'Huawei phones ship without Google services. The app has a Google Play build and a Huawei AppGallery build from the same code, each with the right push and store services.',
      },
      {
        title: 'Fixes without waiting for the store',
        text: 'Over-the-air updates mean a bug fix can reach readers the same day, instead of waiting for store review.',
      },
      {
        title: 'Features kept apart',
        text: 'Each feature has its own data, domain and screen layers. So new sections could be added without rewriting the old ones.',
      },
    ],
    result: ['The app is live on iOS and Android and is the app +964 Media runs today.'],
  },

  ris: {
    period: '2025–now',
    headline: 'The University of Mosul’s record of its researchers and their work, and the grants that fund it.',
    summary:
      'Case study: the Research Information System of the University of Mosul. Researcher profiles, analytics and a research grant workflow, in Arabic and English.',
    role: 'Lead developer.',
    stack: ['React', 'TypeScript', 'Supabase', 'PostgreSQL'],
    problem: [
      'The University of Mosul needed one place that shows who its researchers are and what they publish, and a way to run its research-support grants online.',
    ],
    built: [
      'A public directory of researchers, with profiles and their publications.',
      'Profile management for researchers, with a print view.',
      'Publication data synced from Scopus.',
      'Analytics and reports for colleges and departments.',
      'The full grant workflow for faculty research support, from proposal to payment, with generated funding letters.',
      'A public page where anyone can check that a funding letter is genuine.',
      'Admin tools for duplicates, profile issues and an activity log.',
    ],
    decisions: [
      {
        title: 'Permissions in the database',
        text: 'Who can see and change what is enforced in PostgreSQL itself, with row-level security and database functions, not only hidden in the interface.',
      },
      {
        title: 'Grants as a state machine',
        text: 'Each grant moves through defined steps, and nothing can skip one. Funding letters are produced by a background worker through an outbox, so a failed letter can be retried without redoing the grant.',
      },
      {
        title: 'Arabic and English, kept in step',
        text: 'Both languages are complete, right to left for Arabic, and a check fails the build if a text exists in one language and not the other.',
      },
      {
        title: 'Deploys without downtime',
        text: 'It runs on self-hosted Supabase with blue-green deploys, so a release doesn’t take the site down.',
      },
    ],
    result: ['Finished and in use at ris.uomosul.edu.iq.'],
  },

  softyerp: {
    period: '2025–26',
    headline: 'An ERP for photography and video studios: bookings, clients, staff and money in one place.',
    summary:
      'Case study: Softy ERP, a multi-tenant ERP for photo and video studios, built at Soft-Y with NestJS and Next.js. Bookings, finance, HR and a client portal.',
    role: 'Built it at Soft-Y: all of the backend and most of the web app.',
    stack: ['NestJS', 'PostgreSQL', 'Next.js', 'Redis'],
    problem: [
      'A photo and video studio juggles bookings, shoots, editors, payments and payroll. Kept in spreadsheets and chat groups, things slip.',
    ],
    built: [
      'Bookings and a schedule for shoots, linked to clients and packages.',
      'Tasks for photographers and editors, from shoot to delivery.',
      'Finance and wallets.',
      'HR and payroll, with incentives.',
      'A portal where clients follow their booking.',
      'Notifications, webhooks and an audit log.',
      'Arabic, English, French and Kurdish, with a user guide in Arabic.',
    ],
    decisions: [
      {
        title: 'Many studios, one system',
        text: 'It is multi-tenant from the start. Each request’s studio comes only from the signed-in user’s token, and the database keys include the studio, so one studio’s data can’t leak into another’s.',
      },
      {
        title: 'Reliable side effects',
        text: 'When a booking is paid, other things must happen: a notification, a task, a ledger entry. They go through a transactional outbox, so they aren’t lost when something fails.',
      },
      {
        title: 'Built to be run',
        text: 'Tracing, metrics, error reporting and feature flags are built in, so problems show up early.',
      },
    ],
    result: ['Chapters Studio, a photo and video studio, uses it.'],
  },

  sunfin: {
    period: '2026',
    headline: 'An underwater adventure that runs in the browser: 45 story dives, a new challenge every day, and dives you build yourself.',
    summary:
      'Case study: Sunfin, a browser game about a fish looking for his sister across 45 dives. Made solo at Soft-Y in WebGL 2, with no engine.',
    role: 'Made it alone at Soft-Y: design and code. The sounds are free CC0 recordings.',
    stack: ['WebGL 2', 'Web Audio', 'JavaScript'],
    problem: [
      'The aim: a small, complete game that anyone can play in a browser on a phone or a laptop, with nothing to install and nothing to sign up for.',
    ],
    builtIntro: 'Pip is looking for his sister. Players can:',
    built: [
      'Follow the story: nine swimmers, 45 dives across nine habitats, and up to 135 stars.',
      'Survive High Tide: one life, and the habitat changes every 22 seconds. Daily Tide gives everyone the same run each day.',
      'Share one screen: two players can team up or race.',
      'Build their own dive and send it to a friend as a link.',
      'Just swim in Free Swim mode, or meet all 25 fish in the Reef Gallery.',
      'Play it in eight languages, right to left in Arabic, Sorani and Persian.',
    ],
    decisions: [
      {
        title: 'No engine',
        text: 'It is written directly on WebGL 2, with a Canvas fallback for older devices. No game engine or library, so every frame is under my control.',
      },
      {
        title: 'One file that works offline',
        text: 'The whole game, art and sound included, is a single page. Once it has loaded, it needs no connection; progress is saved on the device.',
      },
      {
        title: 'Made for thumbs',
        text: 'Two-thumb touch controls, and you can turn the phone mid-dive without losing your place.',
      },
    ],
    result: ['Live and free to play at sunfin.soft-y.org, on phones and computers.'],
  },
}
