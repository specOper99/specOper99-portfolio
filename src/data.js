// All site content lives here. The game and the readable page both use it.

export const TIMEZONE = 'Asia/Baghdad'

export const FIRST_YEAR = 2017
export const LAST_YEAR = 2026
export const yearX = (year) => 120 + (year - FIRST_YEAR) * 330

export const projects = [
  {
    id: 'alemtilak',
    name: 'Alemtilak',
    year: 2022,
    status: 'Live',
    about: 'Property listings app for the Alemtilak real estate company. Built at Soft-Y.',
    stack: ['Flutter', 'Flask'],
    href: 'https://alemtilak.soft-y.org',
    icon: 'house',
    x: 1880,
    perch: [{ x: 1862, y: -40, w: 40 }],
  },
  {
    id: 'app964',
    name: '+964 App',
    year: 2023,
    status: 'Live',
    about: 'The news app +964 Media runs today, on iOS and Android. Built at Soft-Y.',
    stack: ['Flutter', 'Firebase'],
    href: 'https://964media.com',
    icon: 'phone',
    x: 2254,
    perch: [
      { x: 2200, y: -38, w: 44 },
      { x: 2234, y: -76, w: 40 },
    ],
  },
  {
    id: 'stocktaking',
    name: 'Stocktaking',
    year: 2024,
    status: 'Live',
    about: 'Stock and inventory records for departments across the University of Mosul.',
    stack: ['Laravel', 'Livewire'],
    href: 'https://stocktaking.uomosul.edu.iq',
    icon: 'box',
    x: 2520,
    perch: [{ x: 2500, y: -42, w: 40 }],
  },
  {
    id: 'ris',
    name: 'Research Information System',
    short: 'RIS',
    year: 2025,
    status: 'Live',
    about: 'Keeps track of the University of Mosul’s researchers and their work. Finished and in use.',
    stack: ['React', 'Supabase'],
    href: 'https://ris.uomosul.edu.iq',
    icon: 'cap',
    x: 2802,
    perch: [
      { x: 2734, y: -38, w: 44 },
      { x: 2782, y: -78, w: 40 },
    ],
  },
  {
    id: 'super964',
    name: 'Super 964',
    year: 2026,
    status: 'Launching soon',
    about:
      'The new platform for +964 Media. One app for news, video, polls and chat, a dashboard for the newsroom, and a single API underneath.',
    stack: ['Laravel', 'Next.js', 'Flutter'],
    icon: 'tower',
    x: 3302,
    perch: [
      { x: 3236, y: -40, w: 44 },
      { x: 3282, y: -82, w: 40 },
    ],
  },
]

export const work = [
  {
    id: 'falaq-pm',
    role: 'Product Manager',
    org: 'FALAQ',
    period: '2026–now',
    about: 'Back at FALAQ since October, this time on the product side.',
    sign: 'FALAQ',
    x: 3100,
    building: { w: 70, h: 112, body: '#2f5a66', roof: 'antenna', glass: true },
  },
  {
    id: 'uomosul',
    role: 'Software Engineer',
    org: 'University of Mosul',
    period: '2023–now',
    about:
      'Requirements, design, testing and documentation for university systems. Also helping grow a tech community on campus.',
    sign: 'UoMosul',
    x: 2096,
    building: { w: 96, h: 78, body: '#8a6a4a', roof: 'dome' },
  },
  {
    id: 'softy',
    role: 'Co-Founder',
    org: 'Soft-Y',
    period: '2022–now',
    about: 'A small software studio. I look after product, the team and the money, and still write code.',
    sign: 'Soft-Y',
    x: 1950,
    building: { w: 64, h: 66, body: '#4a3f78', roof: 'neon' },
  },
  {
    id: 'jousor',
    role: 'Monitoring & Evaluation',
    org: 'JOUSOR Project, WFP',
    period: '2023–2024',
    about: 'Followed training programs in IT, English and entrepreneurship, and the students going through them.',
    sign: 'JOUSOR',
    x: 2330,
    building: { w: 70, h: 52, body: '#5d7a5a', roof: 'tent' },
  },
  {
    id: 'falaq',
    role: 'Senior Software Engineer',
    org: 'FALAQ',
    period: '2022–2023',
    about: 'Architecture, code review, planning and estimates.',
    sign: 'FALAQ',
    x: 1740,
    building: { w: 62, h: 92, body: '#2f5a66', roof: 'flat', glass: true },
  },
  {
    id: 'qaf',
    role: 'Software Engineer & IT Manager',
    org: 'QAF Lab',
    period: '2019–2023',
    about: 'Web and mobile apps, plus the lab’s networks, security and backups.',
    sign: 'QAF Lab',
    x: 800,
    building: { w: 78, h: 70, body: '#6b4f6e', roof: 'antenna' },
  },
  {
    id: 'yanhad',
    role: 'Bootcamp Trainer',
    org: 'YANHAD Project, Expertise France',
    period: '2021',
    about: 'Taught a coding bootcamp built around real projects, with one-to-one feedback for every trainee.',
    sign: 'Bootcamp',
    x: 1460,
    building: { w: 72, h: 58, body: '#7a4f4a', roof: 'flat' },
  },
  {
    id: 'taqa',
    role: 'IT Specialist',
    org: 'TAQA Information Technology',
    period: '2017–2019',
    about: 'Where it started: installing and looking after computers and networks.',
    sign: 'TAQA',
    x: 200,
    building: { w: 60, h: 60, body: '#4f4a6b', roof: 'antenna' },
  },
]

export const mentoring = [
  {
    id: 'ctd',
    name: 'Code The Dream',
    period: '2024–now',
    about: 'Volunteer mentor. Regular 1:1s with students and reviews of their assignments.',
    href: 'https://codethedream.org',
    icon: 'heart',
    sign: 'CTD',
    x: 2640,
    building: { w: 50, h: 44, body: '#7a3f5a', roof: 'flag' },
  },
  {
    id: 'hackathon',
    name: 'Climate Action Hackathon',
    period: '2025',
    about: 'Mentored 6 teams over two days at Mosul Space. Three of them won.',
    icon: 'trophy',
    sign: 'Hackathon',
    x: 2900,
    building: { w: 66, h: 60, body: '#3f5d5a', roof: 'flag' },
  },
]

export const certificates = ['Python for Data Science & AI', 'Google Cloud Digital Leader', 'Google IT Support', 'Looker']

export const CONTACT_X = 3420
export const WORLD_WIDTH = 3560
