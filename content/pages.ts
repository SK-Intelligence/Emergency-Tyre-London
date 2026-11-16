// Static content pages: /prices, /faq, /safety and the homepage FAQ. Lane D.
import { site } from '@/lib/config';
import type { Faq, PriceRow, Updated } from './types';

const phone = site.phone.display;

export type StaticPage = Updated & {
  slug: string;
  title: string; // < 60 chars
  metaDescription: string;
  h1: string;
  intro: string;
};

// ───────────── Prices ─────────────
// Every figure is a draft. `ownerConfirmed: false` ⇒ the renderer must show
// "Price confirmed on the phone" instead of the figure until the owner signs it off.
export const pricesPage: StaticPage & {
  rows: ReadonlyArray<PriceRow>;
  included: ReadonlyArray<string>;
  noSurprises: string;
  faqs: ReadonlyArray<Faq>;
} = {
  slug: 'prices',
  title: 'Emergency Tyre Fitting Prices London | Clear Guide',
  metaDescription: `What does emergency mobile tyre fitting cost in London? Guide prices for call-outs, repairs and new tyres, confirmed before we set off. Call ${phone}.`,
  h1: 'Emergency tyre fitting prices',
  intro:
    'You get a fixed price on the phone before a fitter sets off. It depends on your tyre size, the tyre you choose and where you are. The figures below are guide prices so you know roughly what to expect.',
  rows: [
    { item: 'Emergency call-out, Greater London', from: '£49', note: 'Includes fitting labour', ownerConfirmed: false },
    { item: 'M25 and outer-area call-out', from: '£69', note: 'Met at a safe point off the motorway', ownerConfirmed: false },
    { item: 'Puncture repair to BS AU 159', from: '£35', note: 'Plus call-out; only if the tyre is repairable', ownerConfirmed: false },
    { item: 'New budget tyre, fitted (e.g. 205/55 R16)', from: '£89', note: 'Per tyre, including valve and balancing', ownerConfirmed: false },
    { item: 'New mid-range tyre, fitted', from: '£119', note: 'Per tyre', ownerConfirmed: false },
    { item: 'New premium or run-flat tyre, fitted', from: '£169', note: 'Stock checked before dispatch', ownerConfirmed: false },
    { item: 'Locking wheel nut removal', from: '£45', note: 'Per wheel; proof of ownership may be needed', ownerConfirmed: false },
  ],
  included: ['Fitting at your car', 'New valve', 'Wheel balancing', 'Safe disposal of the old tyre'],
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
  title: 'Emergency Tyre FAQs | Mobile Fitting in London',
  metaDescription: `Answers to common questions about emergency mobile tyre fitting in London: arrival times, prices, tyre sizes, motorways. Call ${phone}.`,
  h1: 'Emergency tyre fitting: your questions answered',
  intro: 'Quick answers to the questions drivers ask us most. If yours is not here, call us: a person answers, day or night.',
  groups: [
    {
      heading: 'Getting help',
      faqs: [
        {
          q: 'How do I get help?',
          a: `Call ${phone}, or tap "Join the callback queue" and answer four quick questions. A dispatcher rings you back.`,
        },
        {
          q: 'How quickly will a fitter arrive?',
          a: `A fitter is typically dispatched within ${site.fitterEtaMin} minutes of your call. Arrival time depends on where you are and the traffic; the dispatcher gives you a realistic estimate before anyone sets off.`,
        },
        {
          q: 'Where do you cover?',
          a: 'All of Greater London and the M25. On the motorway we meet you at services or a safe point off the junction. See our areas pages for local details.',
        },
        {
          q: 'Are you really open 24/7?',
          a: 'Yes, every day of the year, including nights, weekends and bank holidays.',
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
          a: 'No. The Highway Code says not to attempt repairs on a motorway, so we meet you somewhere safe instead. See our motorway page.',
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
          q: 'How much will it cost?',
          a: 'You get a fixed price on the phone before we set off. Our prices page has guide prices.',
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
    a: `We aim to dispatch a fitter within ${site.fitterEtaMin} minutes of your call. How long they take to reach you depends on where you are and the traffic. The dispatcher gives you a realistic arrival time before the fitter sets off.`,
  },
  {
    q: 'Do I need to know my tyre size?',
    a: "It helps, but don't worry if you can't find it. It's printed on the side of the tyre and looks like 205/55 R16 91V; a photo works. If you can't reach it safely, tell us the car's make, model and year and we'll work it out.",
  },
  {
    q: 'What does it cost?',
    a: "You'll get a fixed price on the phone before anyone sets off, based on your tyre size and the tyre you choose. Guide prices are on our prices page.",
  },
  {
    q: 'Can you remove a locking wheel nut?',
    a: 'Yes. If the key is lost or broken, our fitters carry specialist tools that usually remove the nut without damaging the wheel. We may ask for proof that the car is yours.',
  },
];
