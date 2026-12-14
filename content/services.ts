// Service pages — /services/{slug}. Lane D.
// Business policies not yet confirmed by the owner are listed in content/factcheck.ts (ownerToConfirm).
import { bankHolidayFaq, claim, teamMessageText } from '@/lib/claims';
import { site } from '@/lib/config';
import type { ServiceEntry } from './types';

const phone = site.phone.display;
const holidayFaq = bankHolidayFaq();

export const services: ReadonlyArray<ServiceEntry> = [
  {
    slug: 'puncture-repair',
    updatedOn: '2026-11-24',
    answer: {
      q: 'Can a puncture be repaired at the roadside?',
      a: "Often, yes. If the hole is in the central tread and no more than about 6 mm across, we repair it to BS AU 159 at your car. Sidewall or shoulder damage can't be repaired, so we fit a new tyre instead.",
    },
    title: 'Mobile Puncture Repair London | BS AU 159, 24/7',
    metaDescription: `Puncture repair at your car, anywhere in London. Repairs to BS AU 159 where safe, a new tyre where not. Open 24/7. Call ${phone}.`,
    h1: 'Mobile puncture repair in London',
    intro:
      "Most punctures are caused by a nail or screw in the tread, and many can be repaired properly at the roadside. Our fitters inspect the tyre inside and out before deciding. If it isn't repairable, or if the tyre has been driven flat and damaged inside, we'll tell you, show you why, and fit a replacement instead. We'd rather lose a repair than send you off on an unsafe tyre.",
    sections: [
      {
        heading: 'What BS AU 159 allows',
        body: 'For car tyres, repairs are only allowed in the minor repair area, roughly the central three-quarters of the tread, and the hole must be no more than about 6 mm across. Sidewall and shoulder damage cannot be repaired under BS AU 159. The tyre has to come off the wheel so the inside can be inspected; a plug pushed in from outside is not a BS AU 159 repair.',
      },
      {
        heading: "When a repair isn't possible",
        body: "Damage in the sidewall or shoulder, a hole larger than the limit, internal damage from driving on a flat, an earlier repair too close to the new one, or a run-flat tyre whose manufacturer doesn't allow repairs. In each case we fit a new tyre.",
      },
      {
        heading: 'Tyre pressure warning light',
        body: 'If your tyre pressure warning light is on, the fitter checks the sensor and resets the system after the repair where the car allows it.',
      },
    ],
    faqs: [
      {
        q: 'Can every puncture be repaired?',
        a: 'No. Only damage within the central tread area and under the size limit can be repaired to BS AU 159. Sidewall damage always means a new tyre.',
      },
      {
        q: 'Is a plug from the outside a proper repair?',
        a: "Not under BS AU 159. A proper repair means removing the tyre, inspecting it inside and using an approved repair. We don't do outside-only plugs.",
      },
      {
        q: 'I drove on the flat for a bit. Can it still be repaired?',
        a: 'Possibly, but driving on a flat often damages the sidewall from inside. The fitter will check the inner liner before deciding.',
      },
    ],
    relatedAreaSlugs: ['croydon', 'enfield', 'newham', 'south-london', 'redbridge', 'hillingdon', 'lambeth', 'richmond', 'hammersmith-fulham', 'slough', 'sevenoaks', 'bexley', 'lewisham', 'barking-and-dagenham', 'merton', 'southwark', 'islington', 'reigate-and-banstead', 'windsor-and-maidenhead', 'tandridge', 'guildford', 'dartford', 'runnymede'],
  },
  {
    slug: 'tyre-blowout',
    updatedOn: '2026-11-24',
    answer: {
      q: 'What do I do after a tyre blowout?',
      a: "Hold the wheel firmly, ease off without braking hard and steer to a safe place, then call us with your location and tyre size. A blown tyre can't be repaired, so we bring a replacement and check the wheel rim before fitting it. On a motorway, follow our M25 safety steps first.",
    },
    title: 'Tyre Blowout Service London | Mobile Fitter 24/7',
    metaDescription: `Had a tyre blowout in London or on the M25? Get safe first, then call ${phone}. A mobile fitter brings a new tyre to you, day or night.`,
    h1: 'Tyre blowout? Emergency replacement at your car',
    intro:
      "A blowout is frightening: a bang, the car pulls hard, and the steering feels heavy. The first job is yours: hold the wheel firmly, don't brake hard, let the car slow, and steer to a safe stop. The second job is ours. Once you're safe, call us with your location and tyre size, and we'll send a fitter with a matching tyre. A blown tyre can't be repaired, and the wheel may be damaged too, so the fitter checks the rim before fitting.",
    sections: [
      {
        heading: 'In the moment',
        body: 'Grip the wheel, ease off the accelerator, avoid heavy braking, put your hazards on and steer gently to the left when it is safe.',
      },
      {
        heading: 'Once you have stopped',
        body: 'Get everyone out on the side away from traffic if it is safe, stand behind a barrier if there is one, then call. On a motorway, follow our safety guide.',
      },
      {
        heading: 'Your tyre size',
        body: 'It is printed on the sidewall of your other tyres, for example 225/45 R17 94W. A photo of it helps the dispatcher pick the right tyre.',
      },
      {
        heading: 'If the wheel is damaged',
        body: 'If the rim is cracked or badly bent, the fitter will tell you. We can fit your spare where there is one, or advise on recovery.',
      },
    ],
    faqs: [
      {
        q: 'Can I drive on a blown tyre to the next exit?',
        a: 'Not normally. Stop in the safest place you can. On a motorway, use the hard shoulder or an emergency area and do not crawl along a live lane. Only move on if stopping where you are is clearly more dangerous.',
      },
      {
        q: 'Why do tyres blow out?',
        a: 'Common causes are running under-inflated, hitting a pothole or kerb, overloading, or an old tyre. Checking pressures monthly is the best prevention.',
      },
      {
        q: 'Do I need to replace both tyres on the axle?',
        a: 'Not always. If the other tyre on the same axle is very worn or a different type, the fitter may recommend replacing both to keep the car balanced.',
      },
    ],
    relatedAreaSlugs: ['north-london', 'a406-north-circular', 'greenwich', 'bromley', 'harrow', 'spelthorne', 'sevenoaks', 'havering', 'waltham-forest', 'lewisham', 'haringey', 'sutton', 'southwark', 'camden', 'reigate-and-banstead', 'gravesham', 'beaconsfield-gerrards-cross', 'dacorum', 'runnymede'],
  },
  {
    slug: 'locking-wheel-nut-removal',
    updatedOn: '2026-11-24',
    answer: {
      q: "What if I've lost my locking wheel nut key?",
      a: "Check the glovebox, boot floor and door pockets first. If it's gone, our fitters remove the locking nuts at your car and then change the tyre. We may ask to see the V5C or ID to show the car is yours.",
    },
    title: 'Locking Wheel Nut Removal London | Lost Key? 24/7',
    metaDescription: `Lost your locking wheel nut key? Our mobile fitters remove locking nuts at your car across London, then change the tyre. Call ${phone}.`,
    h1: 'Locking wheel nut removal when the key is lost',
    intro:
      "Locking wheel nuts stop thieves taking your wheels, and they stop you changing a flat if the key is missing. It's usually in the glovebox, under the boot floor or in a door pocket, so check there first. If it's gone or broken, our fitters carry specialist removal tools that take the locking nut off without damaging the wheel in most cases. We then fit the tyre and replace the locking nut with a standard nut.",
    sections: [
      {
        heading: 'Where to look first',
        body: 'Glovebox, under the boot floor with the spare wheel or tool kit, door pockets and the centre console.',
      },
      {
        heading: 'Proof the car is yours',
        body: 'We may ask to see the V5C logbook or ID that matches the car before removing locking nuts. It protects you as much as us.',
      },
      {
        heading: 'Risk to the wheel',
        body: 'Removal is normally clean, but on some alloy wheel designs a small mark is possible. The fitter will tell you before starting.',
      },
    ],
    faqs: [
      {
        q: 'Will removing the locking nut damage my alloy wheel?',
        a: "Usually not. Our fitters use tools designed for it. On some designs there's a small risk of a mark, and you'll be told before we start.",
      },
      {
        q: 'Can I get a new key from the dealer?',
        a: 'Often yes, using the code on the card that came with the car, but it can take days. Removal gets you moving now.',
      },
      {
        q: 'Why do you ask for proof that the car is mine?',
        a: 'Because removing locking nuts is exactly what a wheel thief needs. Checking ownership protects you as well as us.',
      },
    ],
    relatedAreaSlugs: ['north-london', 'brent', 'croydon', 'harrow', 'hammersmith-fulham', 'bexley', 'tower-hamlets', 'wandsworth', 'haringey', 'westminster', 'hackney', 'kensington-and-chelsea', 'windsor-and-maidenhead', 'dacorum', 'st-albans'],
  },
  {
    slug: 'run-flat-tyres',
    title: 'Run-Flat Tyre Replacement London | Mobile 24/7',
    metaDescription: `Run-flat tyre warning in London? We bring the right run-flat tyre to your car, check stock first and fit it on the spot. Call ${phone}.`,
    h1: 'Run-flat tyre replacement at your car',
    intro:
      "Run-flat tyres let you keep driving for a limited distance after a puncture. The exact limit is in your car's handbook, and is commonly around 50 miles at up to 50 mph. Don't treat that as a target: get to a safe place, check the handbook, and call us. Many cars with run-flats have no spare wheel, and many manufacturers don't approve repairing run-flat tyres, so a replacement is the usual fix. Because run-flat sizes are less common, we confirm we have your exact tyre before a fitter sets off.",
    sections: [
      {
        heading: 'Do you have run-flats?',
        body: 'Look for markings such as RFT, ROF, SSR, ZP and others, or a run-flat symbol on the sidewall, or check the handbook.',
      },
      {
        heading: 'Tyre pressure warning light',
        body: 'Run-flats rely on the tyre pressure warning system. If the light came on, the fitter checks the sensors and resets the system.',
      },
      {
        heading: 'Mixing tyre types',
        body: "We don't recommend mixing run-flat and standard tyres on the same axle, because they behave differently when cornering and braking.",
      },
    ],
    faqs: [
      {
        q: 'Can a run-flat tyre be repaired?',
        a: 'It depends on the manufacturer and how far it was driven deflated. Many say no. The fitter will check and tell you honestly.',
      },
      {
        q: 'How far can I drive on a run-flat after a puncture?',
        a: "Check your handbook. It's commonly around 50 miles at no more than 50 mph, but it varies by car and load.",
      },
      {
        q: 'Why do you need my exact tyre size before setting off?',
        a: 'Run-flat sizes and ratings vary more than standard tyres. Confirming stock first saves you a wasted wait.',
      },
    ],
    relatedAreaSlugs: ['west-london', 'hounslow', 'kingston', 'ealing', 'hillingdon', 'richmond', 'epping-forest', 'wandsworth', 'merton', 'sutton', 'kensington-and-chelsea', 'islington', 'tandridge', 'guildford', 'st-albans'],
  },
  {
    slug: 'motorway-m25-callout',
    updatedOn: '2026-12-13',
    answer: {
      q: 'Where do you meet me after an M25 tyre failure?',
      a: "Get out by the left-hand doors if it's safe and wait behind the barrier. If you can't leave the car because you're in a live lane, stay belted in with hazards on and call 999. Once you're safe, call us with the junction number or the last marker post you passed, and we'll meet you at services or the first safe place off the junction.",
    },
    title: 'M25 & Motorway Tyre Call-Out | Emergency 24/7',
    metaDescription: `Tyre problem on the M25 or a London motorway? Get safe, then call ${phone}. We meet you at services or off the motorway, 24/7.`,
    h1: 'Motorway and M25 emergency tyre call-out',
    intro:
      `A tyre failure on a motorway is a safety problem first and a tyre problem second. The Highway Code is clear that you shouldn't attempt repairs on a motorway, ${claim('motorwayPolicy', 'serviceIntroClause')} What we do is meet you somewhere a fitter can work safely, such as a service area, a car park just off the junction, or wherever you've been recovered to, and get you back on the road from there. Call us once you're safe and we'll agree the meeting point with you.`,
    sections: [
      {
        heading: 'Go left (Highway Code rule 277)',
        body: "If you can, leave at the next exit or pull into services. Otherwise move into the left lane and stop on the hard shoulder or in an emergency area, as far left as possible. Get out by the left-hand doors if it's safe, wait behind the barrier and don't go back to the car. If you can't get out safely, stay in the car with your seatbelt and hazards on and call 999.",
      },
      {
        heading: 'Emergency areas',
        body: 'Emergency areas usually have an orange road surface, and a blue sign with an orange SOS telephone symbol is the reliable marker. Use the emergency telephone there to tell National Highways you have stopped. Do not leave the emergency area until you have spoken to them.',
      },
      {
        heading: 'Where we meet you',
        body: 'At motorway services, the first safe car park off the junction, or the place you have been recovered to. Our M25 pages list every junction and the services on each stretch.',
      },
    ],
    faqs: [
      {
        q: 'Will you come to me on the hard shoulder?',
        a: claim('motorwayPolicy', 'serviceFaqA'),
      },
      {
        q: "Who do I call if I'm stuck in a live lane?",
        a: '999, straight away. Keep your seatbelt and hazards on and stay in the car. Call us once you have been moved somewhere safe. Press your car’s SOS button if it has one.',
      },
      {
        q: 'Do you cover motorways other than the M25?',
        a: `We can meet you just off the other motorways around London as well, ${claim('motorwayPolicy', 'otherMotorwaysTail')}`,
      },
    ],
    relatedAreaSlugs: ['a406-north-circular', 'barnet', 'kingston', 'enfield', 'slough', 'spelthorne', 'epping-forest', 'beaconsfield-gerrards-cross'],
  },
  {
    slug: '24-7-emergency-tyre-fitting',
    updatedOn: '2026-12-13',
    answer: {
      q: 'Do you come out at night?',
      a: `Yes. We work 24 hours a day, 7 days a week, and the price is agreed on the phone before a fitter sets off. ${claim('dispatchMinutes', 'faq')}`,
    },
    title: '24 Hour Mobile Tyre Fitting London | Emergency Help',
    metaDescription: `Flat tyre at 3am? Emergency mobile tyre fitting across London and the M25, 24 hours a day, 7 days a week. Call ${phone}${claim('personAnswers247', 'serviceMetaTail')}`,
    h1: '24/7 emergency mobile tyre fitting in London',
    intro:
      `Tyres don't fail to a schedule, so we don't work to one. ${claim('personAnswers247', 'serviceIntro')} If nobody picks up straight away, or you'd rather not talk, use "${teamMessageText('label')}": tap through four quick steps and the team will ring you back. Either way, a fitter is typically dispatched ${claim('dispatchMinutes', 'phrase')} of your call.`,
    sections: [
      {
        heading: 'What happens when you call',
        body: 'We check you are safe, confirm your location and tyre size, give you a price and a realistic arrival time, and dispatch the nearest fitter. The dispatcher tells you who is coming and roughly when, and the tyre is fitted where you are.',
      },
      {
        heading: 'At night',
        body: "The fitter rings ahead so you aren't surprised by someone knocking on the window. If you feel unsafe and you're off the main road, you can wait in the locked car until they arrive.",
      },
      {
        heading: 'Nights and weekends: arrange the visit',
        body: 'Give the entrance or side road where the car is waiting, not just a destination postcode. At a hotel, hospital or apartment block, say whether there is a barrier or a height limit. If the vehicle is on a main road, describe the direction of travel so the approach can be planned. A nearby landmark helps, but the street and entrance are usually more precise.\n\nKeep your mobile where you can hear it and let us know if someone else will meet the fitter. There is no need to stand outside a parked car on a quiet street while waiting. On a motorway, follow the separate safety advice and the instructions of the emergency services.',
      },
      {
        heading: 'Information that helps at any hour',
        body: 'A tyre size, the problem you noticed and whether the locking wheel nut key is available all help us plan the work. Explain if the car was driven while the tyre was flat or if the wheel struck a kerb. Do not put yourself beside moving traffic to find this information.\n\nIf you use the message option, read the result screen after sending. A failed alert needs another attempt or a call; it does not mean the team has your message. A ring-back and an arrival estimate are different things. The dispatcher discusses the job, location and price with you before a fitter travels.',
      },
      {
        heading: 'Keep your message details accurate',
        body: 'Enter a mobile number that you can answer at the vehicle. If the location was shared automatically, check that it describes where the car is stopped rather than a nearby street. A manually entered location should include enough detail to distinguish the entrance or side of the road.\n\nThe result screen is for the team’s ring-back, not a fitter arrival countdown. Keep it open if you want to see updates, and use the call option if you need to explain a change. If your connection drops, the last position may become unavailable until contact with the service returns. Do not repeatedly submit a new request simply to refresh the screen.',
      },
    ],
    faqs: [
      {
        q: 'Is it more expensive at night?',
        a: "Whatever the price, it's confirmed on the phone before a fitter sets off, so you know exactly what you'll pay.",
      },
      {
        q: claim('personAnswers247', 'serviceFaqQ'),
        a: claim('personAnswers247', 'serviceFaqA'),
      },
      // Rendered only when the owner confirms bank-holiday working (site.claims.bankHolidaysConfirmed).
      ...(holidayFaq ? [holidayFaq] : []),
    ],
    relatedAreaSlugs: ['central-london', 'east-london', 'west-london', 'enfield', 'redbridge', 'lambeth', 'havering', 'waltham-forest', 'tower-hamlets', 'barking-and-dagenham', 'westminster', 'hackney', 'camden', 'gravesham', 'dartford'],
  },
];

export const serviceSlugs = services.map((s) => s.slug);
export const getService = (slug: string) => services.find((s) => s.slug === slug);
