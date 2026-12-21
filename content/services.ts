// Service pages — /services/{slug}. Lane D.
// Business policies not yet confirmed by the owner are listed in content/factcheck.ts (ownerToConfirm).
import { bankHolidayFaq, claim, teamMessageText } from '@/lib/claims';
import { affordableMeta, fromGbpNote, site } from '@/lib/config';
import type { ServiceEntry } from './types';

const phone = site.phone.display;
const holidayFaq = bankHolidayFaq();

const servicesRaw: ReadonlyArray<ServiceEntry> = [
  {
    slug: 'puncture-repair',
    updatedOn: '2026-11-24',
    answer: {
      q: 'Can a puncture be repaired at the roadside?',
      a: "Often, yes. If the hole is in the central tread and no more than about 6 mm across, we repair it to BS AU 159 at your car. Sidewall or shoulder damage can't be repaired, so we fit a new tyre instead.",
    },
    title: 'Mobile Puncture Repair London | Near Me, 24/7',
    metaDescription: `Puncture repair at your car, anywhere in London. Safe, legal repairs where possible; a new tyre${site.trust.tyresFromGbp ? `, from £${site.trust.tyresFromGbp},` : ''} where not. Call ${phone}.`,
    h1: 'Mobile puncture repair in London',
    intro:
      "Most punctures are caused by a nail or screw in the tread, and many can be repaired properly at the roadside. Our fitters inspect the tyre inside and out before deciding. If it isn't repairable, or if the tyre has been driven flat and damaged inside, we'll tell you, show you why, and fit a replacement instead. We'd rather lose a repair than send you off on an unsafe tyre.",
    sections: [
      {
        heading: 'Which punctures can be repaired',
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
    relatedAreaSlugs: ['croydon', 'enfield', 'newham', 'south-london', 'redbridge', 'hillingdon', 'lambeth', 'richmond', 'hammersmith-fulham', 'slough', 'sevenoaks', 'bexley', 'lewisham', 'barking-and-dagenham', 'merton', 'southwark', 'islington', 'reigate-and-banstead', 'windsor-and-maidenhead', 'tandridge', 'guildford', 'dartford', 'runnymede', 'welwyn-hatfield', 'epsom-and-ewell'],
  },
  {
    slug: 'tyre-blowout',
    updatedOn: '2026-11-24',
    answer: {
      q: 'What do I do after a tyre blowout?',
      a: "Hold the wheel firmly, ease off without braking hard and steer to a safe place, then call us with your location and tyre size. A blown tyre can't be repaired, so we bring a replacement and check the wheel rim before fitting it. On a motorway, follow our M25 safety steps first.",
    },
    title: `Tyre Blowout Service London | ${site.trust.tyresFromGbp ? `From £${site.trust.tyresFromGbp}, 24/7` : 'Mobile Fitter 24/7'}`,
    metaDescription: `Had a tyre blowout in London or on the M25? Get safe first, then call ${phone}. A mobile fitter brings a new tyre to you${site.trust.tyresFromGbp ? `, from £${site.trust.tyresFromGbp}` : ''}.`,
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
    relatedAreaSlugs: ['north-london', 'a406-north-circular', 'greenwich', 'bromley', 'harrow', 'spelthorne', 'sevenoaks', 'havering', 'waltham-forest', 'lewisham', 'haringey', 'sutton', 'southwark', 'camden', 'reigate-and-banstead', 'gravesham', 'beaconsfield-gerrards-cross', 'dacorum', 'runnymede', 'hertsmere', 'thurrock'],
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
    relatedAreaSlugs: ['north-london', 'brent', 'croydon', 'harrow', 'hammersmith-fulham', 'bexley', 'tower-hamlets', 'wandsworth', 'haringey', 'westminster', 'hackney', 'kensington-and-chelsea', 'windsor-and-maidenhead', 'dacorum', 'st-albans', 'elmbridge', 'epsom-and-ewell'],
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
    relatedAreaSlugs: ['west-london', 'hounslow', 'kingston', 'ealing', 'hillingdon', 'richmond', 'epping-forest', 'wandsworth', 'merton', 'sutton', 'kensington-and-chelsea', 'islington', 'tandridge', 'guildford', 'st-albans', 'welwyn-hatfield', 'elmbridge'],
  },
  {
    slug: 'motorway-m25-callout',
    updatedOn: '2026-12-20',
    answer: {
      q: 'Can you fit a tyre at my vehicle on the motorway?',
      a: 'We come to your vehicle on the M25, M4 and other covered motorways, including suitable hard shoulders where we can fit safely and lawfully. Once safe, call with the motorway, direction and nearest junction or location marker. If you are stranded in a live lane and cannot get out safely, stay belted with hazards on and call 999 for the police.',
    },
    title: 'M25 & Motorway Tyre Call-Out | Emergency 24/7',
    metaDescription: `24/7 emergency tyre fitting on the M25 and M4. We fit on suitable hard shoulders where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Motorway and M25 emergency tyre call-out',
    intro:
      `${claim('motorwayPolicy', 'serviceIntroClause')} You can call from where you are safely stopped. We assess access, conditions and any traffic protection needed before fitting. Follow police or National Highways instructions and leave any motorway tyre work to a professional.`,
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
        heading: 'We come to your vehicle',
        body: 'Tell us where the vehicle is stopped. A suitable hard shoulder or other protected location may allow us to fit the tyre in place. If you are already at services, in a car park or at a recovery location, we can come there too. Our M25 pages list junctions and services to help you describe where you are.',
      },
    ],
    faqs: [
      {
        q: 'Will you come to me on the hard shoulder?',
        a: claim('motorwayPolicy', 'serviceFaqA'),
      },
      {
        q: "Who do I call if I'm stuck in a live lane?",
        a: 'If you cannot get to a place of relative safety and cannot get out safely, stay in the car with your seatbelt and hazards on and call 999 for the police. Follow their instructions. Call us once you are safe to discuss where we can fit the tyre.',
      },
      {
        q: 'Do you cover motorways other than the M25?',
        a: `Yes. We cover the M4 and other motorway stretches around London, ${claim('motorwayPolicy', 'otherMotorwaysTail')}`,
      },
    ],
    relatedAreaSlugs: ['a406-north-circular', 'barnet', 'kingston', 'enfield', 'slough', 'spelthorne', 'epping-forest', 'beaconsfield-gerrards-cross'],
  },
  {
    slug: 'm4-emergency-tyre-fitting',
    updatedOn: '2026-12-21',
    answer: {
      q: 'Can I get a replacement tyre on the M4 near Heathrow or Slough?',
      a: `Our mobile tyre fitters cover the M4 around West London, Heathrow and Slough, day or night. We can fit a replacement at your vehicle on a suitable hard shoulder where access and conditions allow safe, lawful work. Once safe, call ${phone} with the junction and direction of travel.`,
    },
    title: 'M4 Emergency Tyre Fitting | Heathrow & Slough',
    metaDescription: `Flat tyre on the M4 near Heathrow or Slough? We fit at your vehicle where safe and lawful, including hard shoulders. ${fromGbpNote()}Call ${phone}.`,
    h1: 'M4 emergency tyre fitting near Heathrow and Slough',
    intro:
      'If you have a flat tyre or a blowout on this stretch of the M4, tell us where the vehicle has stopped. We cover the motorway around West London, the Heathrow approaches and Slough. The team checks access and tyre availability, then confirms the price and an arrival estimate by phone. At a suitable stopping place we can bring a replacement tyre to the vehicle. If the fitter cannot reach the site or work there safely, follow the instructions of police or National Highways. They may arrange traffic protection or recovery before the tyre can be fitted.',
    sections: [
      {
        heading: 'Get emergency help first',
        body: 'If you cannot leave the vehicle safely, stay belted in with hazards on. If you cannot get out safely, or are still stopped on the motorway without a nearby free emergency telephone, call 999 immediately and ask for the police. If you can use a nearby emergency telephone safely, use it for help and follow the operator’s instructions. Leave the tyre and wheel alone while you wait.',
      },
      {
        heading: 'Identify your part of the M4',
        body: 'Eastbound is towards London and westbound is towards Slough from Heathrow. If you are near the interchange, say whether you are on the M4 by junction 4b or the M25 by junction 15. Junction 5 is the Langley interchange. On the upgraded section from junctions 3 to 12 there are emergency areas and some retained hard shoulders. Follow the signs where you are. The layout at one junction does not tell us what space is available at your stop.',
      },
      {
        heading: 'What to tell the fitter',
        body: 'Start with the road, direction and junction. Add the driver location sign or marker if you can read it from safety. Tell us if the vehicle is in an emergency area, on a hard shoulder, at a service area or already at an off-motorway address. If you are at Heathrow, give the terminal or car park only if that is where you stopped. Share the tyre size if you already know it or can check it without going near traffic.',
      },
    ],
    faqs: [
      {
        q: 'Can I call from an M4 hard shoulder without moving the vehicle?',
        a: 'Yes. Once you are safe, call from your current location. We assess the actual stopping place and can fit there if access, traffic conditions and any required protection or permission allow it.',
      },
      {
        q: 'Can you find me if I only know I am close to Heathrow?',
        a: 'The airport name alone may not identify the carriageway. Tell us the last junction, whether you were heading eastbound or westbound and any road sign you can read from safety. If you have left the motorway, give the actual road, entrance or parking bay.',
      },
      {
        q: 'What if the M4 breakdown has damaged the tyre beyond repair?',
        a: 'We can bring a replacement if we have a suitable tyre. Tell the dispatcher if the tyre has burst or the wheel hit something. If you do not know the size, say so rather than going back to the vehicle to check.',
      },
    ],
    relatedAreaSlugs: ['west-london', 'hounslow', 'hillingdon', 'slough'],
    sources: [
      { label: 'Highway Code rules 275 to 278 on breakdowns', url: 'https://www.gov.uk/guidance/the-highway-code/breakdowns-and-incidents-274-to-287' },
      { label: 'National Highways M4 junctions 3 to 12 road layout', url: 'https://nationalhighways.co.uk/roads-and-travel/road-projects/south-east/m4-junctions-3-12/' },
      { label: 'National Highways Heathrow M4 and M25 interchange', url: 'https://nationalhighways.co.uk/roads-and-travel/road-projects/south-east/m25-junction-15-m4-junction-4b-bridge-repairs-near-heathrow-airport/' },
    ],
  },
  {
    slug: '24-7-emergency-tyre-fitting',
    updatedOn: '2026-12-13',
    answer: {
      q: 'Do you come out at night?',
      a: `Yes. We work 24 hours a day, 7 days a week, and the price is agreed on the phone before a fitter sets off. ${claim('dispatchMinutes', 'faq')}`,
    },
    title: `24 Hour Mobile Tyre Fitting London | ${site.trust.tyresFromGbp ? `From £${site.trust.tyresFromGbp}` : 'Emergency Help'}`,
    metaDescription: `Flat tyre at 3am? Emergency mobile tyre fitting across London and the M25, 24/7, 7 days a week. ${fromGbpNote()}Call ${phone}${claim('personAnswers247', 'serviceMetaTail')}`,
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
    relatedAreaSlugs: ['central-london', 'east-london', 'west-london', 'enfield', 'redbridge', 'lambeth', 'havering', 'waltham-forest', 'tower-hamlets', 'barking-and-dagenham', 'westminster', 'hackney', 'camden', 'gravesham', 'dartford', 'hertsmere', 'thurrock'],
  },
  {
    slug: 'van-tyres',
    updatedOn: '2026-12-14',
    offeringOnly: { eyebrow: 'Vans up to 3.5 t · C-rated tyres', ctaHeading: 'Need a van tyre fitted?', fromPrice: false },
    answer: {
      q: 'What does the C on a van tyre mean?',
      a: 'It marks a commercial tyre, reinforced to carry heavier loads than a car tyre. A van size such as 215/65 R16C 109/107T also has two load indexes: the first for a single wheel at each end of the axle, the second for twin wheels.',
    },
    title: 'Van Tyre Fitting London | C-Rated Tyres up to 3.5 t',
    metaDescription: `Van tyre fitting in London for vans up to 3.5 t: the right C-rated tyre for your size and load index, fitted at your van. Call ${phone} to arrange it.`,
    h1: 'Van tyre fitting (up to 3.5 t)',
    intro:
      'Van tyres work harder than car tyres. They are built to carry a payload, so the size on the sidewall usually ends with a C and carries two load numbers instead of one. Putting a car tyre on a van that needs a C-rated one can leave it running on rubber that is not rated for what it carries. Send us the full size from the sidewall and the fitter brings a matching tyre to your van at home, in the yard or at work. This page covers vans up to 3.5 tonnes; heavier vehicles have their own truck and HGV page.',
    sections: [
      {
        heading: 'Reading a van tyre size',
        body: 'Take 215/65 R16C 109/107T. 215 is the width in millimetres and 65 is the sidewall height as a percentage of that width. R means radial construction and 16 is the rim diameter in inches. The C straight after the rim size marks a reinforced commercial tyre. 109/107 are the two load indexes and T is the speed symbol.',
      },
      {
        heading: 'Two load indexes: single and twin wheels',
        body: 'The higher number is what the tyre may carry when it runs as a single wheel at each end of an axle, the usual layout on a van. The lower number applies when two tyres are paired on each side, as on twin-wheel vans. A replacement should meet the load index given in your van’s handbook, never fall below it.',
      },
      {
        heading: 'Pressures follow the load',
        body: 'The Highway Code says tyres must be inflated to the vehicle maker’s figure for the load being carried. For a van that often means a higher pressure when it is fully loaded, so use the handbook or the plate in the door frame rather than a car chart, and check the pressures when the tyres are cold.',
      },
      {
        heading: 'Legal tread on a van',
        body: 'Vans up to 3,500 kg share the car limit: at least 1.6 mm of tread across the central three-quarters of the tread, all the way round the tyre. A loaded van takes longer to stop, so many drivers change tyres well before they reach that line.',
      },
    ],
    faqs: [
      {
        q: 'Can I put car tyres on my van?',
        a: 'Only if the van maker lists a car-type tyre for it, as some smaller car-derived vans do. Most vans need a C-rated tyre with the load index shown in the handbook, and that is what we fit.',
      },
      {
        q: 'What do you need from me to fit a van tyre?',
        a: 'The full size from the sidewall, including the C and both load numbers, where the van is parked and whether it is loaded. A photo of the sidewall sent on WhatsApp is the easiest way to get the size right.',
      },
      {
        q: 'Do you fit tyres on vans over 3.5 tonnes?',
        a: 'Not under this service. Heavier vehicles are covered on our truck and HGV page, which also lists what to tell us when you ring.',
      },
    ],
    sources: [
      { label: 'Michelin UK: Van tyre load index, how to read a van tyre size', url: 'https://www.michelin.co.uk/auto/advice/van/van-tyre-size' },
      { label: 'Goodyear UK: Van tyres vs car tyres', url: 'https://www.goodyear.eu/en_gb/consumer/learn/van-tyres-vs-car-tyres.html' },
      { label: 'The Highway Code, Annex 6: vehicle maintenance (tyres)', url: 'https://www.gov.uk/guidance/the-highway-code/annex-6-vehicle-maintenance-safety-and-security' },
      { label: 'Road Vehicles (Construction and Use) Regulations 1986, regulation 27', url: 'https://www.legislation.gov.uk/uksi/1986/1078/regulation/27' },
    ],
    relatedAreaSlugs: ['central-london', 'north-london', 'south-london', 'east-london', 'west-london'],
  },
  {
    slug: 'booked-mobile-tyre-fitting',
    updatedOn: '2026-12-14',
    offeringOnly: { eyebrow: 'Booked visit · not an emergency', ctaHeading: 'Book a tyre fitting', fromPrice: true },
    answer: {
      q: 'Can I book a tyre fitting at my home or work?',
      a: 'Yes. Call or send us a WhatsApp message with your tyre size and where the car will be, and we agree a time with you on the phone. The price is agreed before the visit as well.',
    },
    title: 'Booked Mobile Tyre Fitting London | Home or Work',
    metaDescription: `Not an emergency? Book a mobile tyre fitting at your home or workplace in London. We agree a time with you on the phone. Call ${phone} to arrange it.`,
    h1: 'Booked mobile tyre fitting at home or work',
    intro:
      'Not every tyre job is an emergency. A slow puncture you keep topping up, a tyre worn close to the limit or an advisory from your MOT can all be sorted at a time that suits you, without a trip to a garage. Call us or send a WhatsApp message with the tyre size and where the car will be parked, and we agree a time with you on the phone. The fitter brings the tyre and the equipment to your driveway, street or workplace car park, then fits and balances it there.',
    sections: [
      {
        heading: 'How booking works',
        body: 'Tell us the tyre size, the make and model, and the address where the car will be. We confirm the price and agree a time with you, on the phone or over WhatsApp. If your plans change before the visit, ring us and we will sort out a new time together.',
      },
      {
        heading: 'Where the fitter can work',
        body: 'A driveway, a street where you can park legally, or a workplace car park where you have permission. The fitter needs firm, level ground to jack the car safely and space to work round the wheel. Mention barriers, parking permits or height limits when you book.',
      },
      {
        heading: 'Good reasons to book ahead',
        body: 'Tread close to the legal minimum of 1.6 mm, a slow puncture, a crack in the sidewall, or a pair of tyres you want replaced before a long drive. A bulge in the sidewall is different: do not drive on it, and tell us about it when you call.',
      },
    ],
    faqs: [
      {
        q: 'Do I need to be with the car during the fitting?',
        a: 'If the car has a locking wheel nut, the key needs to be with the car. Someone also needs to confirm the job. If you cannot be there, say so when you book and we will agree how the handover works.',
      },
      {
        q: 'Can you fit tyres in a workplace car park?',
        a: 'Yes, as long as you are allowed to have work done there. Some sites have barriers or rules for contractors, so check with the site before the visit.',
      },
      {
        q: 'What if the tyre gets worse before the visit?',
        a: 'If it goes flat or a bulge appears, stop driving on it. Ring us, explain what has changed, and we will talk through the next step with you.',
      },
    ],
    sources: [
      { label: 'The Highway Code, Annex 6: vehicle maintenance (tyres)', url: 'https://www.gov.uk/guidance/the-highway-code/annex-6-vehicle-maintenance-safety-and-security' },
    ],
    relatedAreaSlugs: ['central-london', 'north-london', 'south-london', 'east-london', 'west-london'],
  },
  {
    slug: 'truck-hgv-tyres',
    updatedOn: '2026-12-14',
    offeringOnly: { eyebrow: 'Trucks and HGVs · call to arrange', ctaHeading: 'Truck or HGV tyre? Call us', fromPrice: false },
    answer: {
      q: 'Do you do truck and HGV tyres?',
      a: 'Yes, we offer truck and HGV tyre work. Call us with the registration, which axle and side the tyre is on, the size from the sidewall and where the vehicle is, and we will talk it through with you.',
    },
    title: 'Truck & HGV Tyres London | Call to Arrange',
    metaDescription: `Truck and HGV tyre work in and around London. Call ${phone} with the vehicle, axle position and tyre size to talk it through.`,
    h1: 'Truck and HGV tyres',
    intro:
      'Heavy vehicle tyres are a different job from car tyres. They are larger, they carry far more weight, and the rules on tread depth and tyre age are stricter. We offer truck and HGV tyre work: ring us, tell us about the vehicle and the tyre, and we go through it with you before anything is arranged. Below is what the markings on a truck tyre mean, the legal tread limit for vehicles over 3.5 tonnes, the age rule for front axles, and the details that help when you call.',
    sections: [
      {
        heading: 'Reading an HGV tyre',
        body: 'DVSA lists what a heavy vehicle tyre must show: the size, a load index for a single tyre and another for a dual-mounted pair, the speed symbol, approval numbers and a manufacturing date code. Some tyres show a ply rating instead of a load index. A tyre built to be regrooved carries a regroovable marking, and any regroove has to follow the tyre maker’s recut pattern.',
      },
      {
        heading: 'Legal tread depth over 3.5 tonnes',
        body: 'Goods vehicles over 3,500 kg need at least 1 mm of tread in a continuous band across three-quarters of the tread width, round the whole circumference, and the base of the original grooves must still be visible on the remaining quarter. Cars and light vans need 1.6 mm instead.',
      },
      {
        heading: 'Tyre age on front steered axles',
        body: 'Tyres more than 10 years old must not be fitted to the front steered axles of heavy goods vehicles, buses and coaches. The age is read from the date code on the sidewall: its last four digits are the week and year of manufacture, so 3307 means week 33 of 2007.',
      },
      {
        heading: 'What to tell us when you call',
        body: 'The registration and the type of vehicle. Which axle and which side the tyre is on, and whether it is a single or twin fitment. The full size and both load indexes from the sidewall. Where the vehicle is, whether it is stopped somewhere safe, and whether it is loaded.',
      },
    ],
    faqs: [
      {
        q: 'Can a truck tyre be regrooved?',
        a: 'Only when the tyre is marked as regroovable, and only to the maker’s recut pattern. A regroove that is too deep or does not follow that pattern is a defect at a DVSA inspection.',
      },
      {
        q: 'Where do I find the size on an HGV tyre?',
        a: 'On the sidewall, usually in the largest characters, followed by the load indexes and the speed symbol. A photo of that part of the sidewall is the quickest way to share it with us.',
      },
      {
        q: 'Is the HGV tread limit the same as for a car?',
        a: 'No. Heavier goods vehicles need at least 1 mm across three-quarters of the tread width, with the original grooves visible on the rest. Cars and vans up to 3,500 kg need 1.6 mm across the central three-quarters.',
      },
    ],
    sources: [
      { label: 'DVSA: Tyre defects and damage, HGVs, buses and trailers (gov.uk)', url: 'https://www.gov.uk/government/publications/tyre-defects-and-damage-hgvs-buses-and-trailers/tyre-defects-and-damage-hgvs-buses-and-trailers' },
      { label: 'Road Vehicles (Construction and Use) Regulations 1986, regulation 27', url: 'https://www.legislation.gov.uk/uksi/1986/1078/regulation/27' },
      { label: 'The Highway Code, Annex 6: vehicle maintenance (tyres)', url: 'https://www.gov.uk/guidance/the-highway-code/annex-6-vehicle-maintenance-safety-and-security' },
    ],
    relatedAreaSlugs: ['central-london', 'north-london', 'south-london', 'east-london', 'west-london'],
  },
];

/** Titles and descriptions carry "affordable" with the from-price where it fits (see affordableMeta). */
// Left plain: booked fittings aren't offered, HGV is "call to arrange" with no from-price, run-flats start above £80.
const NOT_AFFORDABLE = new Set(['booked-mobile-tyre-fitting', 'truck-hgv-tyres', 'run-flat-tyres']);
export const services: ReadonlyArray<ServiceEntry> = servicesRaw.map((s) => (NOT_AFFORDABLE.has(s.slug) ? s : affordableMeta(s)));

/**
 * How the van, booked and HGV pages label their link to the emergency service: no 24/7 or timing words, so the
 * link does not suggest that cover applies to those offerings.
 */
export const EMERGENCY_SERVICE_SLUG = '24-7-emergency-tyre-fitting';
export const emergencyLinkLabel = 'For a flat or blowout right now, see our emergency tyre fitting';

export const serviceSlugs = services.map((s) => s.slug);
export const getService = (slug: string) => services.find((s) => s.slug === slug);
