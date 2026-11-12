// M25 junction-range pages — /emergency-tyre/m25/{range}. Lane D.
// Junction numbers/roads checked against the Wikipedia M25 junction table (2026-11-09);
// see content/factcheck.ts. `factChecked` stays null until a verifier/human signs off.
import { site } from '@/lib/config';
import type { M25Entry } from './types';

const phone = site.phone.display;
const dispatch = `Dispatch typically within ${site.fitterEtaMin} minutes of your call once you're somewhere safe.`;

/**
 * Shown once on every M25 page (and on the motorway service page), outside the unique intro.
 * Highway Code rule 277: do not attempt repairs on a motorway.
 */
export const m25Policy =
  "We don't change tyres on a live hard shoulder, in an emergency area or in a live lane: the Highway Code (rule 277) says not to attempt repairs on a motorway. We fit tyres at services, just off the junction, in a safe side road, or once you've been recovered off the motorway.";

export const m25Ranges: ReadonlyArray<M25Entry> = [
  {
    slug: 'j1a-j5',
    name: 'M25 junctions 1a–5',
    title: 'M25 J1a–J5 Emergency Tyre Help | Dartford to Sevenoaks',
    metaDescription: `Tyre trouble on the M25 between Dartford and Sevenoaks (J1a–J5)? Get safe, then call ${phone}. We fit tyres off the motorway, 24/7.`,
    h1: 'M25 junctions 1a–5: emergency tyre help, Dartford to Sevenoaks',
    intro:
      "The south-eastern corner of the M25 starts at the Dartford Crossing (technically the A282, not the M25) and climbs through Kent past the A2 at junction 2, the M20 at Swanley (junction 3), Orpington at junction 4, and the M26/A21 interchange for Sevenoaks at junction 5. It's heavy with freight heading to and from the Channel ports, so a tyre failure here often means lorries passing very close. If you still have control and the car will move, the best thing you can do is leave at the next junction: Bluewater, Swanley and Orpington all have places to stop nearby. If you can't, follow the steps below and get yourself safe first. Once you're off the motorway or recovered to a safe spot, call us and a fitter is normally dispatched within ten minutes.",
    junctions: [
      { number: '1a', name: 'A206 – Swanscombe, Erith, Bluewater' },
      { number: '1b', name: 'A225 – Dartford' },
      { number: '2', name: 'A2 – London (SE), Bexleyheath, Bluewater; M2 Canterbury; Ebbsfleet International' },
      { number: '3', name: 'M20 / A20 – Swanley, Maidstone, Dover, Channel Tunnel' },
      { number: '4', name: 'A21 / A224 – Bromley, Orpington' },
      { number: '5', name: 'A21 / M26 – Sevenoaks, Hastings' },
    ],
    roads: ['M25', 'A282 Dartford Crossing', 'A2', 'M20', 'A224', 'M26'],
    etaText: `${dispatch} Arrival is typically 40–75 minutes, depending on where we meet you.`,
    faqs: [
      {
        q: "I've got a flat on the Dartford Crossing. What do I do?",
        a: "Don't stop on the bridge or in the tunnels if the car can still move. National Highways monitors the crossing; call 999 if you cannot move or are in danger. Stay in the car with hazards on if you've stopped. Once you're clear, call us.",
      },
      {
        q: 'Do I still need to pay the Dart Charge if I broke down on the crossing?',
        a: "The crossing charge still applies when you use it. It applies 6am–10pm and must be paid by midnight the day after you cross. If your breakdown caused problems, explain it to Dart Charge directly; it's not something we can settle for you.",
      },
      {
        q: 'Where can you meet me near junctions 2 or 3?',
        a: "A safe car park just off the junction is far better than the verge: Bluewater for junction 2, or a petrol station near Swanley for junction 3. Tell us where you've stopped and we'll agree the spot on the phone.",
      },
    ],
    safetyTip:
      "This stretch carries a lot of HGVs whose drivers can't see a small car on the hard shoulder until late. If you do stop on the hard shoulder, get out by the left-hand doors, climb behind the barrier if there is one and wait well away from your car and the traffic.",
    nearbyAreaSlugs: ['bromley', 'greenwich'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'National Highways' },
  },
  {
    slug: 'j6-j10',
    name: 'M25 junctions 6–10',
    title: 'M25 J6–J10 Tyre Call-Out | Godstone to Wisley, 24/7',
    metaDescription: `Puncture on the M25 between Godstone and Wisley (J6–J10)? Once you're safe, call ${phone}. We meet you at services or off the motorway.`,
    h1: 'M25 junctions 6–10: tyre call-out from Godstone to Wisley',
    intro:
      'Junctions 6 to 10 cross the North Downs through Surrey: the A22 at Godstone, the M23 for Gatwick at junction 7, Reigate Hill at junction 8, Leatherhead at junction 9 and the A3 Wisley interchange at junction 10. Two motorway service areas sit on this stretch, Clacket Lane between junctions 5 and 6 and Cobham between junctions 9 and 10, and if your car can reach either, that is where you want your tyre changed. On much of the stretch between junctions 5 and 7 the M25 is a smart motorway where the hard shoulder is used as a running lane, so check the overhead signs: a red X means a lane is closed for a reason. Get safe first. Then call us, and a fitter is usually on the way within ten minutes to meet you off the motorway.',
    junctions: [
      { number: '6', name: 'A22 / A25 – Godstone, Caterham, Redhill, Westerham' },
      { number: '7', name: 'M23 – Gatwick, Crawley, Brighton; Croydon' },
      { number: '8', name: 'A217 / A240 / A25 – Reigate, Sutton, Kingston' },
      { number: '9', name: 'A243 / A24 – Leatherhead, Dorking' },
      { number: '10', name: 'A3 – Guildford, Portsmouth, London (SW)' },
    ],
    roads: ['M25', 'A22', 'M23', 'A217', 'A243', 'A3'],
    etaText: `${dispatch} Arrival is typically 45–90 minutes in this part of Surrey.`,
    faqs: [
      {
        q: 'Can you change my tyre at Cobham or Clacket Lane services?',
        a: "Yes. Services are the safest place on a motorway for a tyre change. Park in the main car park, not on the slip road or in the lorry park, and tell us which side (clockwise or anticlockwise) you're on, as the two sides aren't always connected.",
      },
      {
        q: "There's no hard shoulder where I've stopped. What should I do?",
        a: "If you can, get to an emergency area (usually an orange surface; look for the blue sign with an orange SOS telephone symbol) or the next exit. If you're stuck in a live lane, keep your seatbelt and hazards on, stay in the car, and call 999.",
      },
      {
        q: "I'm heading to Gatwick and have a slow puncture near junction 7. Should I keep going?",
        a: "A slow puncture can fail suddenly at motorway speed. Leave at the next junction or services, check the tyre, and call us. If your flight is close, tell the dispatcher, who will say honestly whether we can make it in time.",
      },
    ],
    safetyTip:
      "If a tyre goes on a descent, don't brake hard. Keep a firm grip, ease off the accelerator, let the car slow, then move left when it's safe.",
    nearbyAreaSlugs: ['croydon', 'kingston'],
    factChecked: null,
  },
  {
    slug: 'j11-j15',
    name: 'M25 junctions 11–15',
    title: 'M25 J11–J15 Emergency Tyres | Chertsey to Heathrow',
    metaDescription: `Tyre problem on the M25 near Heathrow (J11–J15)? Get safe first, then call ${phone}. 24/7 mobile fitters meet you off the motorway.`,
    h1: 'M25 junctions 11–15: emergency tyres from Chertsey to Heathrow',
    intro:
      "The western side of the M25 between junctions 11 and 15 is one of the busiest stretches of motorway in the country. Junction 11 at Chertsey is followed by the M3 at junction 12, the A30 at Staines (junction 13), then the Heathrow junctions: 14 for Terminals 4 and 5 and cargo, and 15 for the M4 and Terminals 1 to 3. Much of the traffic is people on the way to a flight, so the pressure to keep going is high. Don't push on with a damaged tyre at motorway speed. Take the next exit, find a car park or petrol station, and call us. There are no motorway services on this stretch, so a safe spot just off a junction is the place to meet. A fitter is normally dispatched within ten minutes.",
    junctions: [
      { number: '11', name: 'A317 / A320 – Chertsey, Woking' },
      { number: '12', name: 'M3 – Basingstoke, Southampton; London (SW)' },
      { number: '13', name: 'A30 – Staines, Hounslow, London (W)' },
      { number: '14', name: 'A3113 – Heathrow Terminals 4, 5 and Cargo' },
      { number: '15', name: 'M4 – Slough, Reading, London (W); Heathrow Terminals 1, 2, 3' },
    ],
    roads: ['M25', 'A320', 'M3', 'A30', 'A3113', 'M4'],
    etaText: `${dispatch} Arrival is typically 40–75 minutes.`,
    faqs: [
      {
        q: 'Are there any services between junctions 11 and 15?',
        a: "No. If you need to stop, leave at the next junction and find a petrol station, retail car park or side road. That's where we'll meet you.",
      },
      {
        q: "I've had a puncture on the way to Heathrow. Can you get me there in time?",
        a: "We'll give you an honest arrival time on the call. If it's too tight, it may be better to take a taxi to the airport and sort the tyre out later. We won't pretend we can be quicker than we can.",
      },
      {
        q: 'What do the red X signs on the M25 mean?',
        a: "A red X over a lane means that lane is closed, often because there's a stopped vehicle or people in it ahead. Driving in a red X lane is illegal and dangerous. If you're stopped in a lane, On smart motorways, a red X appearing behind a stopped vehicle is part of how it is protected.",
      },
    ],
    safetyTip:
      "Around junctions 14 and 15, traffic weaves heavily between lanes for the Heathrow exits. If a tyre goes, signal early, hold your lane and move left one lane at a time. Don't cut across to make an exit you're about to miss; go on to the next one.",
    nearbyAreaSlugs: ['hounslow', 'kingston'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'National Highways' },
  },
  {
    slug: 'j16-j21',
    name: 'M25 junctions 16–21',
    title: 'M25 J16–J21 Tyre Help | Denham to the M1, 24/7',
    metaDescription: `Flat tyre on the M25 between the M40 and M1 (J16–J21)? Get off safely, then call ${phone}. Mobile fitters reach you 24 hours a day.`,
    h1: 'M25 junctions 16–21: tyre help from the M40 to the M1',
    intro:
      'North-west of London, the M25 links two of the busiest motorways in the country: the M40 at Denham (junction 16) and the M1 near St Albans (junction 21). In between are Maple Cross and Rickmansworth at junction 17, Chorleywood at junction 18, and junction 20, where the A41 gives access to Watford. The road runs through the Colne valley and the edge of the Chilterns, with long stretches of open countryside and fewer lit stopping places than inside London. If you have a puncture here, aim for the next exit: Watford and Rickmansworth both have plenty of safe places to stop close to the motorway. Once you are safe, call us with your location and we will send the nearest fitter, normally within ten minutes.',
    junctions: [
      { number: '16', name: 'M40 – Oxford, Birmingham; Uxbridge, London (W)' },
      { number: '17', name: 'A412 – Maple Cross, Rickmansworth' },
      { number: '18', name: 'A404 – Chorleywood, Amersham' },
      { number: '19', name: 'Limited-access junction; use junction 20 for Watford (A41)' },
      { number: '20', name: 'A41 – Watford, Hemel Hempstead, Aylesbury' },
      { number: '21', name: 'M1 (north) – Luton' },
      { number: '21a', name: 'A405 – St Albans; M1 (south)' },
    ],
    roads: ['M25', 'M40', 'A412', 'A404', 'A41', 'M1'],
    etaText: `${dispatch} Arrival is typically 45–90 minutes.`,
    faqs: [
      {
        q: "It's dark and the motorway isn't lit here. How do I make myself visible?",
        a: "Keep hazards and sidelights on. Get out by the left-hand doors, climb behind the barrier and stand up the bank. Don't wave a torch at traffic, and never put a warning triangle on a motorway.",
      },
      {
        q: 'I took the wrong exit at junction 19. Can you still find me?',
        a: "Yes. If you've left at the wrong junction, tell us the road you're on or share your location and we'll come to you.",
      },
      {
        q: 'Do you cover the M1 near junction 21 as well?',
        a: "We'll meet you once you've left the motorway, near any M25 or M1 junction in this area. The same safety rules apply on both motorways.",
      },
    ],
    safetyTip:
      "In the Colne valley near junctions 16 and 17, mist can form quickly on autumn and winter nights. If you've stopped on the hard shoulder in fog, keep your hazard lights and sidelights on, and get well away from the car, behind the barrier.",
    nearbyAreaSlugs: ['brent', 'ealing'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'National Highways' },
  },
  {
    slug: 'j22-j27',
    name: 'M25 junctions 22–27',
    title: 'M25 J22–J27 Tyre Call-Out | South Mimms to the M11',
    metaDescription: `Tyre trouble on the M25 between South Mimms and the M11 (J22–J27)? Get safe, then call ${phone}. We meet you at services or off the road.`,
    h1: 'M25 junctions 22–27: tyre call-out from South Mimms to the M11',
    intro:
      'The northern arc of the M25 runs from London Colney at junction 22 to the M11 interchange at junction 27, through Hertfordshire and into Essex. South Mimms services at junction 23, where the A1(M) joins, is the only motorway service area on the stretch, and the best place to meet us if you can get there. Beyond it come Potters Bar at junction 24, the A10 at junction 25, the Holmesdale Tunnel just beyond it, Waltham Abbey at junction 26, and the Bell Common Tunnel near Epping before the M11. Between junctions 23 and 27 the hard shoulder is used as a running lane as part of a smart motorway, so follow the overhead signs and use an emergency area if you need to stop. Get safe, then call: a fitter is typically dispatched within ten minutes.',
    junctions: [
      { number: '22', name: 'A1081 – St Albans, London Colney' },
      { number: '23', name: 'A1(M) / A1 / A1081 – Hatfield, Barnet; South Mimms services' },
      { number: '24', name: 'A111 – Potters Bar' },
      { number: '25', name: 'A10 – Enfield, Hertford' },
      { number: '26', name: 'A121 – Waltham Abbey, Loughton' },
      { number: '27', name: 'M11 – Cambridge, Stansted Airport, Harlow' },
    ],
    roads: ['M25', 'A1081', 'A1(M)', 'A111', 'A10', 'M11'],
    etaText: `${dispatch} Arrival is typically 40–75 minutes, and often quicker at South Mimms.`,
    faqs: [
      {
        q: 'Can you meet me at South Mimms services?',
        a: "Yes, and it's the best place on this stretch for a tyre change. Park in the main car park away from the fuel station and tell us roughly where you are when you call.",
      },
      {
        q: 'What should I do if a tyre fails inside the Holmesdale or Bell Common tunnel?',
        a: "Keep going out of the tunnel if the car will move. If it won't, put your hazards on and follow the tunnel's emergency signs. Use an emergency telephone or call 999. Don't wait for us in the tunnel; we'll come once you're out.",
      },
      {
        q: 'How do I recognise an emergency area on a smart motorway?',
        a: "Look for a blue sign with an orange SOS telephone symbol and an orange road surface. Pull in, use the emergency telephone to tell National Highways you're there, and wait behind the barrier. They'll tell you how to rejoin safely.",
      },
    ],
    safetyTip:
      "If you have to stop in a live lane on the smart motorway section, don't try to cross to the verge. Stay in the car with your seatbelt on and hazards on, and call 999. Cameras and detection systems can close the lane behind you with a red X.",
    nearbyAreaSlugs: ['barnet', 'enfield'],
    factChecked: null,
  },
  {
    slug: 'j28-j31',
    name: 'M25 junctions 28–31',
    title: 'M25 J28–J31 Emergency Tyres | Brentwood to Thurrock',
    metaDescription: `Flat tyre on the M25 in Essex, Brentwood to Thurrock (J28–J31)? Get safe, then call ${phone}. Mobile fitters meet you off the motorway.`,
    h1: 'M25 junctions 28–31: emergency tyres from Brentwood to Thurrock',
    intro:
      "The Essex side of the M25 drops from the A12 interchange at Brook Street, Brentwood (junction 28) past the A127 for Romford and Southend (junction 29) to the A13 and Lakeside at junction 30, and finally junction 31 at West Thurrock and Purfleet, before the Dartford Crossing and the QEII Bridge. Thurrock services, reached from junctions 30 and 31, is the only service area on this stretch and the natural place to meet a fitter. The approach to the Dartford Crossing queues heavily at peak times, which means stop-start driving on a soft tyre. Watch for the car pulling or vibrating, and leave at junction 30 or 31 rather than queuing for the crossing. Once you're safe, call us. A fitter is usually on the way within ten minutes.",
    junctions: [
      { number: '28', name: 'A12 / A1023 – Chelmsford, Brentwood, London (E)' },
      { number: '29', name: 'A127 – Romford, Basildon, Southend' },
      { number: '30', name: 'A13 – Thurrock, Tilbury, Lakeside; Thurrock services' },
      { number: '31', name: 'A1306 / A1090 / A126 – West Thurrock, Lakeside, Purfleet; Thurrock services' },
    ],
    roads: ['M25', 'A12', 'A127', 'A13', 'A1306', 'A282 (Dartford Crossing)'],
    etaText: `${dispatch} Arrival is typically 40–75 minutes.`,
    faqs: [
      {
        q: 'Can you change a tyre at Thurrock services?',
        a: "Yes. Park in the main car park, away from the fuel area and lorry parking, and tell us where. It's much safer than waiting on the hard shoulder.",
      },
      {
        q: 'My tyre went in the queue for the Dartford Crossing. What now?',
        a: "Don't get out in moving or queuing traffic. Hazards on, stay in the car. National Highways monitors the approaches; call 999 if you're in danger. Once you're clear, call us.",
      },
      {
        q: 'Do you cover Lakeside and West Thurrock off the motorway?',
        a: 'Yes. A Lakeside car park is an easy place for us to work. Tell us which car park and the nearest store.',
      },
    ],
    safetyTip:
      "On the long approach to the Dartford Crossing, don't use the queue to just check a tyre. Getting out between lanes of slow traffic is when people get hurt. Wait until you reach a junction exit or Thurrock services.",
    nearbyAreaSlugs: ['newham', 'east-london'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'National Highways' },
  },
];

export const m25Slugs = m25Ranges.map((r) => r.slug);
export const getM25Range = (slug: string) => m25Ranges.find((r) => r.slug === slug);
