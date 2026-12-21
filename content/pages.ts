// Static content pages: /prices, /faq, /safety and the homepage FAQ. Lane D.
import { claim, teamMessageText } from '@/lib/claims';
import { fromGbpNote, site } from '@/lib/config';
import type { Faq, PriceRow, Updated } from './types';

const phone = site.phone.display;

export type StaticPage = Updated & {
  /** Visible direct answer shown first in the page body (1-3 sentences). */
  answer?: Faq;
  slug: string;
  title: string; // < 60 chars
  metaDescription: string;
  h1: string;
  intro: string;
};

// ───────────── Prices ─────────────
// Placeholder figures approved by owner 2026-12-14 ('put whatever in for now'); owner to edit.
// Edit the `from` values in `rows` below; every figure shown on /prices lives here. `ownerConfirmed: true`
// shows "From £X"; set it to false on a row to fall back to "Price confirmed on the phone".
export const pricesPage: StaticPage & {
  rows: ReadonlyArray<PriceRow>;
  included: ReadonlyArray<string>;
  noSurprises: string;
  faqs: ReadonlyArray<Faq>;
} = {
  slug: 'prices',
  updatedOn: '2026-12-20',
  answer: {
    q: 'How much does an emergency tyre cost in London?',
    a: `${site.trust.tyresFromGbp ? `Tyres start from £${site.trust.tyresFromGbp}, depending on size and brand. ` : 'The price depends on your tyre size and brand. '}We agree the exact price with you on the phone before a fitter sets off.`,
  },
  title: `${site.trust.tyresFromGbp ? 'Affordable Emergency Tyre Prices London | From £' + site.trust.tyresFromGbp : 'Emergency Tyre Prices London | How We Quote'}`,
  metaDescription: `${site.trust.tyresFromGbp ? 'Affordable guide' : 'Guide'} prices for emergency tyre fitting in London${site.trust.tyresFromGbp ? `, from £${site.trust.tyresFromGbp} a tyre` : ''}. The fixed price is agreed before we set off. Call ${phone}.`,
  h1: 'Emergency tyre fitting prices',
  intro:
    'These are guide prices, all "from" figures. The exact price depends on your tyre size, the tyre you choose and where you are, and it is fixed on the phone before a fitter sets off.',
  rows: [
    { item: 'Minimum call-out charge, Greater London', from: '£49', note: 'The least any visit costs; includes fitting labour', ownerConfirmed: true },
    { item: 'Minimum call-out charge, M25 and outer areas', from: '£69', note: 'Minimum visit price. We come to your vehicle where we can safely and lawfully fit.', ownerConfirmed: true },
    { item: 'Puncture repair to BS AU 159', from: '£40', note: 'Minimum call-out charge applies; only if the tyre is repairable', ownerConfirmed: true },
    { item: 'New budget tyre, fitted (e.g. 205/55 R16)', from: '£80', note: 'Per tyre, including call-out, valve and balancing', ownerConfirmed: true },
    { item: 'New mid-range tyre, fitted', from: '£100', note: 'Per tyre, call-out included', ownerConfirmed: true },
    { item: 'New premium or run-flat tyre, fitted', from: '£120', note: 'Per tyre, call-out included; stock checked before dispatch', ownerConfirmed: true },
    { item: 'Locking wheel nut removal', from: '£30', note: 'Per wheel; minimum call-out charge applies; proof of ownership may be needed', ownerConfirmed: true },
  ],
  included: ['Call-out to your car', 'Fitting at your car', 'New valve', 'Wheel balancing', 'Safe disposal of the old tyre'],
  noSurprises:
    'If the fitter finds something that changes the price, such as a damaged wheel, they tell you before doing any extra work.',
  faqs: [
    {
      q: "Why can't you give me an exact price online?",
      a: 'Tyre prices vary a lot by size, speed rating and brand. Tell us your tyre size on the phone and you will get an exact price before we set off.',
    },
    {
      q: 'Is the price on the phone the price I pay?',
      a: 'Yes, unless the fitter finds something extra, like a damaged wheel. If that happens, they explain it and you decide before any extra work is done.',
    },
    {
      q: 'Does the price include fitting?',
      a: 'Yes. New tyre prices include fitting at your car, a new valve and balancing.',
    },
  ],
};

// ───────────── FAQ page ─────────────
export const faqPage: StaticPage & { groups: ReadonlyArray<{ heading: string; faqs: ReadonlyArray<Faq> }> } = {
  slug: 'faq',
  updatedOn: '2026-12-20',
  answer: {
    q: 'Who do I call for an emergency tyre in London?',
    a: `Call ${phone}, day or night. We send a mobile fitter with the right tyre to your car in London or on the M25, and the price is agreed on the phone first.`,
  },
  title: 'Emergency Tyre FAQs | Mobile Fitting in London',
  metaDescription: `Answers to common questions about emergency mobile tyre fitting in London: arrival times, prices, tyre sizes, motorways. ${fromGbpNote()}Call ${phone}.`,
  h1: 'Emergency tyre fitting: your questions answered',
  intro: `Quick answers to the questions drivers ask us most. ${claim('personAnswers247', 'faqIntro')}`,
  groups: [
    {
      heading: 'Getting help',
      faqs: [
        {
          q: 'How do I get help?',
          a: `Call ${phone}, or tap "${teamMessageText('label')}" and answer four quick questions. The team will ring you back.`,
        },
        {
          q: 'How quickly will a fitter arrive?',
          a: `${claim('dispatchMinutes', 'faq')} ${claim('londonArrival', 'faq')}`,
        },
        {
          q: 'How long does the tyre fitting take?',
          a: 'Once the fitter is with you, a typical tyre change takes about 5 minutes.',
        },
        {
          q: 'Is there a call-out fee?',
          a: 'The call-out is included in the price we quote on the phone, and that price is agreed before we set off.',
        },
        {
          q: 'Where do you cover?',
          a: 'All of Greater London, the M25 and covered stretches of the M4 and other nearby motorways. We come to your vehicle, including on suitable hard shoulders where fitting is safe and lawful.',
        },
        {
          q: 'Are you really open 24/7?',
          a: claim('bankHolidays', 'faqAnswer'),
        },
      ],
    },
    {
      heading: 'Your tyre',
      faqs: [
        {
          q: 'Where do I find my tyre size?',
          a: 'On the side of the tyre: a series like 205/55 R16 91V. A photo of it is perfect.',
        },
        {
          q: 'Can you repair my tyre rather than replace it?',
          a: 'If the damage is within the central tread and small enough, yes, to BS AU 159. Sidewall damage always needs a new tyre.',
        },
        {
          q: 'What vehicles do you cover?',
          a: 'Cars, vans, trucks, HGVs, lorries and trailers. Tell us the vehicle and the tyre size when you call and we will send a fitter with the right tyre and the right kit for the job.',
        },
        {
          q: 'Do you carry run-flat and premium tyres?',
          a: 'Common sizes are on the van. Less common sizes, including many run-flats, are confirmed before dispatch so you are not left waiting for the wrong tyre.',
        },
        {
          q: 'My locking wheel nut key is lost. Can you still help?',
          a: 'Yes. Our fitters can usually remove locking nuts. We may ask for proof that the car is yours.',
        },
      ],
    },
    {
      heading: 'Safety',
      faqs: [
        {
          q: 'What should I do while I wait?',
          a: 'Stay away from traffic. On a motorway, wait behind the barrier rather than in the car, unless you are stuck in a live lane; then stay belted in with hazards on and call 999.',
        },
        {
          q: 'Will you change a tyre on the hard shoulder?',
          a: claim('motorwayPolicy', 'faqPageAnswer'),
        },
        {
          q: 'Is it legal to drive on a worn tyre?',
          a: 'UK law requires at least 1.6 mm of tread across the central three-quarters of the tyre, all the way round. Each illegal tyre can bring a fine of up to £2,500 and 3 penalty points.',
        },
      ],
    },
    {
      heading: 'Price',
      faqs: [
        {
          q: 'How much is emergency tyre fitting in London?',
          a: `${site.trust.tyresFromGbp ? `Fitting starts from £${site.trust.tyresFromGbp} for a new tyre, and the final figure depends on its size and brand. ` : ''}The fixed price is given on the phone before we set off; the prices page shows what moves it.`,
        },
      ],
    },
  ],
};

// ───────────── Safety guide ─────────────
export const safetyPage: StaticPage & {
  sections: ReadonlyArray<{ heading: string; points: ReadonlyArray<string> }>;
  sources: ReadonlyArray<{ label: string; url: string }>;
} = {
  slug: 'safety',
  updatedOn: '2026-12-13',
  title: 'Tyre Blowout & Motorway Breakdown Safety Guide',
  metaDescription: `What to do if a tyre fails on a motorway, smart motorway or busy London road. Clear steps from the Highway Code. Need a fitter? Call ${phone}.`,
  h1: 'What to do when a tyre fails: a safety guide',
  intro:
    'This guide follows the Highway Code (rules 275 to 278) and National Highways advice. Read it once now; it is much harder to think clearly at the roadside.',
  sections: [
    {
      heading: 'If a tyre bursts while you are driving',
      points: [
        'Hold the steering wheel firmly.',
        "Don't brake hard. Ease off the accelerator and let the car slow down.",
        'Signal and move left when it is safe.',
      ],
    },
    {
      heading: 'On a motorway: go left',
      points: [
        'Leave at the next exit or services if you can. Services are the safest place to stop.',
        'If you cannot, move into the left lane and stop on the hard shoulder or in an emergency area, as far left as possible, with your wheels turned to the left.',
        'Put your hazard lights on. At night or in poor visibility, keep your sidelights on too.',
        'Get out by the left-hand doors if it is safe, and take your passengers with you.',
        'Wait behind the safety barrier if there is one, well away from the car and the traffic. Do not go back to the car.',
        'Do not attempt repairs, not even changing a wheel.',
        'Never put a warning triangle on a motorway.',
        'Call for help: use the emergency telephone or call National Highways on 0300 123 5000, or your breakdown provider. Call us once you are somewhere safe.',
      ],
    },
    {
      heading: 'Smart motorways (no hard shoulder)',
      points: [
        'Use an emergency area: usually an orange road surface, with a blue sign and an orange SOS telephone symbol. Use the emergency telephone there.',
        'A red X over a lane means it is closed. Never drive in it.',
        'If you are stuck in a live lane: stay in the car with your seatbelt and hazards on, and call 999. Press your car’s SOS button if it has one.',
      ],
    },
    {
      heading: 'Rejoining the motorway',
      points: [
        'From a hard shoulder, build up speed on the hard shoulder and wait for a safe gap.',
        'From an emergency area, phone the operator first and follow their advice.',
      ],
    },
    {
      heading: 'On busy London roads',
      points: [
        'If the car will move, crawl with hazards on to a side road, petrol station or car park.',
        'Don’t stop on gyratories, flyovers, in tunnels or on tram lines.',
        'Never stand between your car and the traffic.',
      ],
    },
    {
      heading: 'Waiting for us at night',
      points: [
        'Stay somewhere lit and visible.',
        'The fitter will ring before arriving.',
        'If you feel unsafe and you are off the main road, you can wait in the locked car.',
      ],
    },
    {
      heading: 'Preventing tyre failure',
      points: [
        'Check pressures monthly and before long trips. The right figures are in the handbook or on the door pillar.',
        'Check tread depth: the legal minimum is 1.6 mm across the central three-quarters of the tread and around the whole tyre.',
        'Look for bulges, cuts and objects stuck in the tread.',
      ],
    },
  ],
  sources: [
    {
      label: 'The Highway Code: breakdowns and incidents (rules 275 to 287)',
      url: 'https://www.gov.uk/guidance/the-highway-code/breakdowns-and-incidents-274-to-287',
    },
  ],
};

// ───────────── Homepage FAQ (Design 1, four questions) ─────────────
export const homeFaqs: ReadonlyArray<Faq> = [
  {
    q: 'How fast can you get to me?',
    a: `${claim('dispatchMinutes', 'homeFaq')} ${claim('londonArrival', 'home')}`,
  },
  {
    q: 'Do I need to know my tyre size?',
    a: "It helps, but don't worry if you can't find it. It's printed on the side of the tyre and looks like 205/55 R16 91V; a photo works. If you can't reach it safely, tell us the car's make, model and year and we'll work it out.",
  },
  {
    q: 'How much does emergency tyre fitting cost?',
    a: `${site.trust.tyresFromGbp ? `Emergency tyre fitting starts from £${site.trust.tyresFromGbp} a tyre, depending on size and brand. ` : ''}You'll get a fixed price on the phone before anyone sets off, based on your tyre size and the tyre you choose. Our prices page sets out what affects the price.`,
  },
  {
    q: 'Can you remove a locking wheel nut?',
    a: 'Yes. If the key is lost or broken, our fitters carry specialist tools that usually remove the nut without damaging the wheel. We may ask for proof that the car is yours.',
  },
];

// Server-rendered homepage and hub copy. Business promises remain in lib/claims.ts.
export const homeSections = {
  services: {
    heading: 'Tyre services',
    intro: 'A flat tyre on the way to work needs a different solution from a blowout on a fast road. Choose the service that fits your problem, or call if you are not sure. You do not need to diagnose the damage before asking for help. Tell us what you can see from somewhere safe and we will work through the options with you.',
    cards: [
      { slug: 'puncture-repair', heading: 'Puncture repair', body: 'A small puncture may be repairable after the tyre has been inspected. The location of the damage and the condition of the tyre matter. Our repair guide explains why a nail in the tread is different from a cut or bulge in the sidewall.' },
      { slug: 'tyre-blowout', heading: 'Blowout and damaged tyres', body: 'A sudden loss of pressure, torn rubber or a damaged sidewall usually means a replacement rather than a repair. Once you are safely stopped, share your location and any readable tyre markings. Avoid standing beside traffic to inspect the wheel.' },
      { slug: 'locking-wheel-nut-removal', heading: 'Lost locking wheel nut key', body: 'Tell us before dispatch if the locking key is missing, rounded or broken. The fitter needs to know what is holding the wheel on before planning the job. A photo can help identify the problem, provided it can be taken safely.' },
      { slug: 'run-flat-tyres', heading: 'Run-flat tyre replacement', body: 'A run-flat warning does not mean you can drive indefinitely. Follow your vehicle and tyre maker’s instructions and tell us whether the tyre has been driven while deflated. We check the correct replacement specification with you before a fitter sets off.' },
      { slug: 'motorway-m25-callout', heading: 'M25 and M4 emergency tyre fitting', body: 'We come to your breakdown location, including suitable motorway hard shoulders where we can fit safely and lawfully. Once safe, call with your motorway, direction and nearest junction or location marker.' },
      { slug: '24-7-emergency-tyre-fitting', heading: 'Emergency help, day or night', body: 'For an early shift, a late journey home or a weekend breakdown, the call and message options are available on every page. The night-time guide explains what information to have ready and how the message form works if the line is busy.' },
      { slug: 'van-tyres', heading: 'Van tyres up to 3.5 t', body: 'Most vans need C-rated tyres with two load numbers on the sidewall, one for single and one for twin wheels. Send the full marking, ideally as a photo, so the replacement matches the load your van is built to carry.' },
      { slug: 'booked-mobile-tyre-fitting', heading: 'Booked fitting at home or work', body: 'For worn tread, a slow puncture or an MOT advisory, there is no need to wait for a breakdown. Ring or send a WhatsApp message and we agree a time with you on the phone for a visit to your driveway or workplace.' },
      { slug: 'truck-hgv-tyres', heading: 'Truck and HGV tyres', body: 'Heavy vehicles have their own tread and tyre-age rules. Before you ring, note the registration, which axle and side the tyre is on, and the size and load indexes from the sidewall, so we can talk the job through properly.' },
    ],
  },
  coverage: {
    heading: 'Areas we cover',
    body: 'We cover London from the centre to the outer boroughs, and the M25 and surrounding towns beyond it, with separate guides for local roads and the M25 junction ranges. Pick the page closest to where the car is now, rather than your home address. A road name, direction of travel and nearby junction help us find the right approach. If you are in a car park, tell us its entrance, level and any height restriction. These details can matter more than a postcode that covers several streets.',
  },
  pricing: {
    heading: 'How emergency tyre pricing works',
    body: `The quote depends on the tyre size and specification, the work needed and your location. A repair and a new tyre are different jobs, so we ask questions before giving a figure. Read the size from the sidewall only if you can reach it safely; a marking such as 205/55 R16 helps identify what is needed. If it is dark or the damaged wheel faces traffic, explain that instead.\n\nWe confirm the price on the phone before dispatch. Ask what is included and tell us about a missing locking key or visible wheel damage. If an inspection finds another problem, the fitter explains the change before extra work begins. ${site.trust.tyresFromGbp ? `Tyres start from £${site.trust.tyresFromGbp}, and the` : 'The'} prices page explains what moves the final figure.`,
    href: '/prices', label: 'How your tyre fitting quote is worked out',
  },
  motorway: {
    heading: 'Flat tyre on the M25? Safety comes first',
    body: 'If you cannot reach relative safety or get out safely, stay belted with hazards on and call 999 for the police. Leave motorway tyre work to a professional. Once you are safe, call with your location. We can come to you and fit at your vehicle where it is safe and lawful.',
    href: '/emergency-tyre/m25', label: 'M25 tyre help and junction guide',
  },
  repairs: {
    heading: 'Repair or replacement: what needs checking',
    body: 'Not every puncture can be repaired. A tyre has to be assessed for the position of the injury and for damage caused by running flat. A sidewall cut, exposed cords or a bulge needs a different decision from a small tread puncture. The repair page explains the BS AU 159 approach used for minor repairs.\n\nYou can help by describing when the pressure warning appeared, whether you drove after it and whether the wheel struck a pothole or kerb. Do not pull out a nail to test the leak. If the tyre needs replacing, the fitter checks its size and specification rather than choosing from the appearance of the wheel. Ask about the available tyre options when discussing your quote.',
    href: '/services/puncture-repair', label: 'Read about puncture inspection and BS AU 159 repairs',
  },
} as const;

/** GBP areas with no page of their own (districts outside Greater London that have no guide yet), from site.serviceAreas. Plain text. */
export const beyondLondonAreas = site.serviceAreas.filter((a) => a.gbp && !a.slug);

export const beyondLondonSection = {
  heading: 'Towns and districts we cover beyond London',
  lead: 'Beyond the area guides above, our mobile fitters also work in the districts outside the Greater London boundary, around the M25 and the roads that feed it. There are no separate guides for these places yet, so call or message the team and say which road and which nearby junction or town you are at. Distance and traffic change from one job to the next, so we agree the arrangements on the phone before a fitter sets off.',
} as const;

export const hubSections = {
  services: [
    { heading: 'What to have ready', body: 'Start with where the car is and whether you and your passengers are safe. A road name, nearby junction or car park entrance is useful. Tell us what happened: a slow loss of pressure, a sudden blowout, a damaged wheel or a warning on the dashboard. Read the tyre size only if doing so keeps you away from traffic.\n\nLet us know if there is no locking wheel nut key, the wheel is visibly bent, or the car is in a basement with restricted access. These are practical details the fitter needs before travelling. You can still ask for help if you do not know the tyre size; explain the situation and we will discuss the next step.' },
    { heading: 'Choosing the right help', body: 'The service pages explain the differences between a repair, a replacement tyre and locking nut removal. A run-flat tyre needs particular attention to its condition and the manufacturer’s instructions. If you are on a motorway, use the safety and junction guides first rather than trying to carry out a roadside inspection.\n\nA matching tyre must have the right size, load and speed specification for the vehicle. Let us know about any manufacturer requirements when discussing options; the wheel diameter alone is not enough to identify a replacement. Once we have the details, we discuss the work and confirm the quote before dispatch. The call button is the quickest route to that conversation. If you cannot talk or the line is busy, the message form collects your mobile number, location and a short description so the team can ring you back.' },
  ],
  areas: [
    { heading: 'Choose the area where the vehicle is stopped', body: 'London roads often cross borough boundaries before the next convenient stopping place. Use the local guide for your present location, even if the journey started elsewhere. The area pages list roads, landmarks and nearby links to help you describe the place. You do not need to know the borough name to call us.\n\nIf you are on the A406, use the North Circular guide. If you are on the M25, choose a junction range instead of a London borough. A motorway direction and the last junction passed are more useful than a nearby town on a map. Share any driver location sign details with the emergency services when needed.' },
    { heading: 'Help us find a safe approach', body: 'A postcode can point to a whole estate, a shopping centre or several entrances. Tell us which road gives access, whether there is a barrier and whether the vehicle is inside a height-restricted car park. If you are near a station or venue, name the street or entrance rather than relying only on the landmark.\n\nDo not move an unsafe car simply to reach the centre of an area shown here. Explain where you are and agree a suitable meeting point. We confirm the arrival arrangements on the phone. The local pages also link to neighbouring areas, relevant services and M25 stretches, so you can find useful advice without restarting your search.' },
  ],
  contact: [
    { heading: 'What the dispatcher needs', body: 'Say whether you are safely parked and whether anyone is still close to moving traffic. Then give the vehicle’s location and a mobile number we can reach. A road, postcode, junction or named car park entrance helps. Tell us whether the tyre is slowly deflating, has blown out, or has damage you can see without going near traffic.\n\nIf the locking wheel nut key is missing or the vehicle has access restrictions, mention that before a fitter travels. You can read the tyre size from the sidewall when it is safe; otherwise tell us that you cannot inspect it.' },
    { heading: 'If the line is busy', body: 'Use "' + teamMessageText('label') + '" on this page. The short flow asks about safety, location, the tyre problem and your mobile number. Check the number before sending so the dispatcher can reach you. The result screen tells you whether the alert was sent and what to do next. If sending fails, use the call option shown rather than assuming the team has your message.\n\nFor an immediate danger on a motorway, call the emergency services first. A tyre booking does not replace traffic protection or recovery from a live lane. Once you are safe, we can discuss the work, confirm the quote and agree where the fitter can meet you.' },
  ],
} as const;
