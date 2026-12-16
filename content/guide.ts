// /tyre-size-guide: how to read the markings on a tyre sidewall. Data only: no imports from lib/routes,
// lib/registered-office or any server-only module, and no business claims (no prices, timings or stock).
// Every figure comes from the source listed with its section; tests/guide.test.ts pins the load and speed tables.

export type GuideSource = { label: string; url: string };
export type GuideTable = { caption: string; columns: readonly [string, string]; rows: ReadonlyArray<readonly [string, string]> };
export type GuideSection = { heading: string; body: string; table?: GuideTable; sources: ReadonlyArray<GuideSource> };
export type GuideFaq = { q: string; a: string };

const MICHELIN = {
  loadSpeed: { label: 'Michelin UK: Tyre load rating and speed rating', url: 'https://www.michelin.co.uk/auto/advice/tyre-basics/tyre-load-rating-speed-rating' },
  markings: { label: 'Michelin UK: Tyre markings explained', url: 'https://www.michelin.co.uk/auto/advice/tyre-basics/tyre-markings-explained' },
  reinforced: { label: 'Michelin UK: When to use reinforced tyres', url: 'https://www.michelin.co.uk/auto/advice/tyre-basics/reinforced-tyres' },
  runflat: { label: 'Michelin UK: What are run-flat tyres?', url: 'https://www.michelin.co.uk/auto/advice/tyre-basics/runflat-tyres' },
  highLoad: { label: 'Michelin UK: High Load (HL) capacity tyres', url: 'https://www.michelin.co.uk/auto/advice/ev-guide/high-load-capacity-tyres' },
  winter: { label: 'Michelin UK: What is a winter tyre?', url: 'https://www.michelin.co.uk/auto/advice/winter-tyres-guide/what-s-a-winter-tyre' },
  van: { label: 'Michelin UK: Van tyre load index, how to read a van tyre size', url: 'https://www.michelin.co.uk/auto/advice/van/van-tyre-size' },
} as const satisfies Record<string, GuideSource>;

const GOV = {
  highwayCode: { label: 'The Highway Code, Annex 6: vehicle maintenance (tyres)', url: 'https://www.gov.uk/guidance/the-highway-code/annex-6-vehicle-maintenance-safety-and-security' },
  reg27: { label: 'Road Vehicles (Construction and Use) Regulations 1986, regulation 27', url: 'https://www.legislation.gov.uk/uksi/1986/1078/regulation/27' },
} as const satisfies Record<string, GuideSource>;

/** The example size the hero draws and decodes. */
export const exampleSize = { width: '205', aspect: '55', construction: 'R', rim: '16', load: '91', speed: 'V' } as const;

/** Load index -> maximum load per tyre (kg), an excerpt of the standard table (Michelin UK). */
export const loadIndexTable: ReadonlyArray<readonly [number, number]> = [
  [82, 475], [85, 515], [88, 560], [91, 615], [94, 670], [97, 730], [100, 800], [103, 875], [106, 950], [109, 1030],
];

/** Speed symbol -> maximum speed (km/h, mph) (Michelin UK). */
export const speedTable: ReadonlyArray<readonly [string, number, number]> = [
  ['Q', 160, 99], ['R', 170, 106], ['S', 180, 112], ['T', 190, 118], ['H', 210, 130], ['V', 240, 149], ['W', 270, 168], ['Y', 300, 186],
];

export const guide = {
  intro:
    'Every tyre has its size moulded into the sidewall, and that string of numbers and letters tells you almost everything needed to buy the right replacement. Take 205/55 R16 91V: the first part is the shape and fit of the tyre, the last part is how much weight it can carry and how fast it can safely go. Around it you may also find markings for extra load, run-flat construction, winter use and the week the tyre was made. This guide decodes each one, with the standard tables behind them, so you can read your own tyre before you ring for a replacement.',
  answer: {
    q: 'How do I read my tyre size?',
    a: 'Read the sidewall from left to right. In 205/55 R16 91V, 205 is the width in millimetres, 55 is the sidewall height as a percentage of that width, R means radial and 16 is the rim diameter in inches. 91 is the load index (615 kg per tyre) and V is the speed rating (240 km/h).',
  },
  sections: [
    {
      heading: 'Width, aspect ratio, construction and rim size',
      body: 'The first number is the nominal section width in millimetres, measured from sidewall to sidewall: 205 mm here. After the slash comes the aspect ratio, the sidewall height as a percentage of the width, so a 55 tyre has a sidewall a little over half as tall as it is wide. The letter R means radial construction. The last number is the diameter of the wheel rim the tyre fits, in inches.',
      sources: [MICHELIN.markings],
    },
    {
      heading: 'Load index',
      body: 'The number after the size is the load index: a code for the maximum weight one tyre can carry, read from a standard table. 91 means 615 kg per tyre. A tyre with a higher load index than your car’s handbook asks for can be fitted, but a higher index does not raise the weight the car itself is allowed to carry.',
      table: {
        caption: 'Load index and maximum load per tyre (excerpt)',
        columns: ['Load index', 'Max load per tyre'],
        rows: loadIndexTable.map(([i, kg]) => [String(i), `${kg} kg`] as const),
      },
      sources: [MICHELIN.loadSpeed],
    },
    {
      heading: 'Speed rating',
      body: 'The letter after the load index is the speed symbol: the highest speed at which the tyre can carry its full load. V is 240 km/h (149 mph). A replacement can have a higher speed symbol than the original but should not have a lower one, except for winter or all-season tyres, which may legitimately carry a lower rating.',
      table: {
        caption: 'Speed symbol and maximum speed (excerpt)',
        columns: ['Speed symbol', 'Maximum speed'],
        rows: speedTable.map(([s, kmh, mph]) => [s, `${kmh} km/h (${mph} mph)`] as const),
      },
      sources: [MICHELIN.loadSpeed],
    },
    {
      heading: 'C, XL and reinforced tyres',
      body: 'XL means extra load: a reinforced tyre that carries more than a standard-load tyre of the same size, so it has a higher load index. Older tyres may say REINF instead. Van tyres use their own marking, a C straight after the rim size, often with two load indexes such as 109/107: the first for single wheels, the second for twin wheels. Replace an XL tyre with another XL tyre.',
      sources: [MICHELIN.reinforced, MICHELIN.van, MICHELIN.markings],
    },
    {
      heading: 'Run-flat markings',
      body: 'Run-flat tyres let you keep driving a limited distance after a puncture. Makers use their own codes, such as RFT, ROF, ZP or EMT, and some self-supporting run-flats add an F to the construction letter, as in 225/45 RF18. Check all four tyres and the handbook, because the marking must match the tyre your car was built for.',
      sources: [MICHELIN.runflat],
    },
    {
      heading: 'HL tyres for electric and heavier cars',
      body: 'Electric and hybrid cars are heavy for their size because of the battery. The European tyre standards body ETRTO created a High Load class for them: an HL tyre carries more than an XL tyre of the same size at the same pressure. It is marked with HL in front of the size, and an HL tyre should be replaced with another HL tyre.',
      sources: [MICHELIN.highLoad, MICHELIN.markings],
    },
    {
      heading: 'The DOT date code',
      body: 'Near the letters DOT you will find a code ending in four digits. They give the week and year the tyre was made: the first two are the week, the last two the year, so 4714 means week 47 of 2014. The full code is moulded on one side of the tyre only, so look at both faces if you cannot find it.',
      sources: [MICHELIN.markings],
    },
    {
      heading: 'M+S and the snowflake symbol',
      body: 'M+S stands for mud and snow and is the maker’s own description; it is not tested against a standard. The three-peak mountain snowflake symbol (3PMSF) is only given to tyres that have passed an objective snow test, so it is the reliable sign of a winter-capable tyre. Winter tyres may also carry a lower speed rating than the summer tyres they replace.',
      sources: [MICHELIN.markings, MICHELIN.winter],
    },
    {
      heading: 'Minimum tread depth for cars',
      body: 'The legal minimum for cars, light vans and light trailers is 1.6 mm of tread across the central three-quarters of the tread, all the way round the tyre. Tread wear indicators, small raised bars in the main grooves, sit at about that depth: when the tread is level with them, the tyre needs replacing. Heavier vehicles have a different limit of 1 mm.',
      sources: [GOV.highwayCode, GOV.reg27, MICHELIN.markings],
    },
  ] satisfies ReadonlyArray<GuideSection>,
  faqs: [
    {
      q: 'Can I fit a tyre with a higher load index than the original?',
      a: 'Yes. A higher load index is fine, but it does not let the car carry more than its own maximum axle loads, which are set by the car maker.',
    },
    {
      q: 'Is an M+S tyre a proper winter tyre?',
      a: 'Not necessarily. M+S is the maker’s own label and is not tested; look for the three-peak mountain snowflake symbol if you need a tyre proven in snow.',
    },
    {
      q: 'Why does my van tyre have two load numbers?',
      a: 'C-marked van tyres can run as single wheels or as twin pairs. The first number is the load for a single wheel, the second, lower number is the load per tyre when two are paired.',
    },
  ] satisfies ReadonlyArray<GuideFaq>,
} as const;
