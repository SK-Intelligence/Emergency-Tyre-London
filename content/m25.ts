// M25 junction-range pages — /emergency-tyre/m25/{range}. Lane D.
// Junction roads retain the reviewed junction table; layout and meeting-point evidence
// is linked by sourceRefs to the A3 register in content/factcheck.ts (2026-11-16).
import { claim } from '@/lib/claims';
import { site } from '@/lib/config';
import type { M25Entry } from './types';

const phone = site.phone.display;
const dispatch = claim('dispatchMinutes', 'm25Eta');
const dispatchPhrase = claim('dispatchMinutes', 'phrase');

/**
 * Shown once on every M25 page (and on the motorway service page), outside the unique intro.
 * Highway Code rule 277: do not attempt repairs on a motorway.
 */
export const m25Policy = claim('motorwayPolicy', 'm25Policy');

export const m25Ranges: ReadonlyArray<M25Entry> = [
  {
    slug: 'j1a-j5',
    name: 'M25 junctions 1a–5',
    routeLabel: 'Dartford to Sevenoaks',
    updatedOn: '2026-12-13',
    title: "Flat Tyre on the M25 J1a–J5 | Dartford to Sevenoaks",
    metaDescription: `Tyre trouble on the M25 between Dartford and Sevenoaks (J1a–J5)? Get safe, then call ${phone}. We fit tyres off the motorway, 24/7.`,
    h1: 'M25 junctions 1a–5: emergency tyre help, Dartford to Sevenoaks',
    intro:
      `The south-eastern corner of the M25 starts at the Dartford Crossing (technically the A282, not the M25) and climbs through Kent past the A2 at junction 2, the M20 at Swanley (junction 3), Orpington at junction 4, and the M26/A21 interchange for Sevenoaks at junction 5. It's heavy with freight heading to and from the Channel ports, so a tyre failure here often means lorries passing very close. If you still have control and the car will move, the best thing you can do is leave at the next junction: Bluewater, Swanley and Orpington all have places to stop nearby. If you can't, follow the steps below and get yourself safe first. Once you're off the motorway or recovered to a safe spot, call us and a fitter is normally dispatched ${dispatchPhrase}.`,
    junctions: [
      { number: '1a', name: 'A206 – Swanscombe, Erith, Bluewater' },
      { number: '1b', name: 'A225 – Dartford' },
      { number: '2', name: 'A2 – London (SE), Bexleyheath, Bluewater; M2 Canterbury; Ebbsfleet International' },
      { number: '3', name: 'M20 / A20 – Swanley, Maidstone, Dover, Channel Tunnel' },
      { number: '4', name: 'A21 / A224 – Bromley, Orpington' },
      { number: '5', name: 'A21 / M26 – Sevenoaks, Hastings' },
    ],
    roads: ['M25', 'A282 Dartford Crossing', 'A2', 'M20', 'A224', 'M26'],
    etaText: `${dispatch} ${claim('etaRanges', 'j1a-j5')} Timing depends on where we meet you.`,
    faqs: [
      {
        q: "Which road am I on at the Dartford Crossing?",
        a: "The crossing is the A282, linking the ends of the M25. Give the emergency operator the road, direction and nearest location sign. If you cannot reach a place of relative safety and leave the vehicle safely, keep everyone belted in, switch hazards on and call 999 for police.",
      },
      {
        q: "Does a breakdown change the Dart Charge deadline?",
        a: "GOV.UK says payment is due by midnight the day after crossing, with the charge usually applying from 6am to 10pm. Check the official eligibility and exemption rules; contact Dart Charge about your circumstances once the immediate breakdown has been dealt with.",
      },
      {
        q: "Is Clacket Lane between Dartford and junction 5?",
        a: "No: Roadchef lists its Clacket Lane sites between junctions 5 and 6, beyond this range. Do not pass a usable exit just to reach services with a damaged tyre. If you have already stopped at Clacket Lane, give the eastbound or westbound site name.",
      },
      {
        q: "What details help distinguish the A2 and M20 exits?",
        a: "Junction 2 connects with the A2; junction 3 is the M20/A20 interchange at Swanley. Once parked safely off the carriageway, tell us the road you actually reached and the car-park entrance. A junction number alone does not identify your stopping place.",
      },
    ],
    safetyTip:
      "At the Dartford end, describe whether you are on the A282 or an M25 approach. Do not walk along the carriageway to find a better landmark: use a location sign visible from safety or your phone map when speaking to the emergency services.",
    sourceRefs: ["junctions", "highwayCode", "dartCharge", "networkMap", "godstoneLayout", "clacketEast", "clacketWest"],
    meetingPoints: [
      {
        name: "Off-carriageway parking after J2 or J3",
        location: "A2 at J2 or M20/A20 at J3. There are no M25 services within J1a–J5.",
        access: "Choose a lawful parking place only if the vehicle can reach it safely; agree its exact entrance by phone. A named exit does not guarantee a suitable working space.",
        sourceRefs: ["junctions", "highwayCode"],
      },
      {
        name: "Clacket Lane — beyond J5",
        location: "Roadchef eastbound and westbound sites between J5 and J6, outside this range.",
        access: "Use the signed site on your route. Tell us which direction/site you entered; do not assume a public connection between the two sides.",
        sourceRefs: ["clacketEast", "clacketWest", "godstoneLayout"],
      },
    ],
    smartSections: [
      {
        heading: "J2–J3 controlled motorway",
        body: "National Highways lists J2–J3 as controlled motorway: variable speed limits with a retained hard shoulder. This does not describe the whole Dartford–Sevenoaks range. Follow the signs and any temporary restrictions at your location.",
        sourceRefs: ["networkMap", "godstoneLayout"],
      },
      {
        heading: "Beyond Sevenoaks",
        body: "The J5–J6 section towards Clacket Lane uses all lane running. A service-area entrance and an emergency area serve different purposes; do not plan a tyre change in an emergency area.",
        sourceRefs: ["godstoneLayout", "highwayCode"],
      },
    ],
    approachRoads: {
      heading: "A2, M20 and M26 approaches",
      body: "The A206 at J1a and A225 at J1b serve Dartford-side approaches; J2 joins the A2, J3 the M20/A20, J4 the A21/A224 and J5 the A21/M26. Quote the road after leaving, as well as the M25 junction you used.",
      sourceRefs: ["junctions"],
    },
    nearbyAreaSlugs: ['bromley', 'greenwich', 'sevenoaks', 'bexley', 'lewisham', 'southwark', 'gravesham', 'dartford'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'National Highways' },
  },
  {
    slug: 'j6-j10',
    name: 'M25 junctions 6–10',
    routeLabel: 'Godstone to Wisley',
    updatedOn: '2026-12-13',
    title: "Flat Tyre on the M25 J6–J10 | Godstone to Wisley",
    metaDescription: `Puncture on the M25 between Godstone and Wisley (J6–J10)? Once you're safe, call ${phone}. We meet you at services or off the motorway.`,
    h1: 'M25 junctions 6–10: tyre call-out from Godstone to Wisley',
    intro:
      `Junctions 6 to 10 cross Surrey from the A22 at Godstone to the A3 at Wisley, passing the M23 interchange, Reigate and Leatherhead. Cobham services sits between junctions 9 and 10; Clacket Lane is just outside this range, between junctions 5 and 6. These are useful location names, but only aim for a service area or exit if the vehicle can reach it safely. The motorway layout changes near Godstone: a short clockwise section west of junction 6 uses all lane running, while the remaining section to junction 7 retains a hard shoulder. Do not assume that every lane beside the verge is somewhere to stop. Give the emergency operator your direction and a location sign if visible from safety. Once you have reached suitable parking or been recovered, call us to agree where to meet; a fitter is normally dispatched ${dispatchPhrase}.`,
    junctions: [
      { number: '6', name: 'A22 / A25 – Godstone, Caterham, Redhill, Westerham' },
      { number: '7', name: 'M23 – Gatwick, Crawley, Brighton; Croydon' },
      { number: '8', name: 'A217 / A240 / A25 – Reigate, Sutton, Kingston' },
      { number: '9', name: 'A243 / A24 – Leatherhead, Dorking' },
      { number: '10', name: 'A3 – Guildford, Portsmouth, London (SW)' },
    ],
    roads: ['M25', 'A22', 'M23', 'A217', 'A243', 'A3'],
    etaText: `${dispatch} ${claim('etaRanges', 'j6-j10')}`,
    faqs: [
      {
        q: "Can I meet a fitter at Cobham services between J9 and J10?",
        a: "Cobham is an Extra service area, accessible from both M25 carriageways. Follow the signed entrance for your direction and tell us where you have parked. Agree the working location before the visit; neither a slip road nor an emergency area is a tyre-fitting bay.",
      },
      {
        q: "Does the motorway lose its hard shoulder all the way from Godstone to Wisley?",
        a: "No. National Highways identifies all lane running on J5–J6 and a short clockwise section west of J6. The remaining J6–J7 section retains a hard shoulder; J7–J10 is controlled motorway too. Read the signs where you are, especially during works or an incident.",
      },
      {
        q: "Is Clacket Lane inside the J6–J10 range?",
        a: "It lies between J5 and J6, immediately outside this range. Roadchef has separate eastbound and westbound listings. If that is where you stopped, give the site name and direction; do not use an unsigned service road to try to reach the other side.",
      },
      {
        q: "What should I tell you after leaving for the M23 at junction 7?",
        a: "Say whether you stayed on the M25 or joined the M23. Then give the road, travel direction and the actual parking location once safe. The M23 interchange is not itself a meeting point, and a Gatwick destination does not identify where the car is waiting.",
      },
    ],
    safetyTip:
      "Near Godstone, the presence of a hard shoulder changes by section and direction. If you cannot reach safety and cannot leave the vehicle safely, keep your seatbelt and hazards on and call 999 for police. Do not wait for a tyre fitter in a live lane.",
    sourceRefs: ["junctions", "highwayCode", "motorwaySigns", "godstoneLayout", "networkMap", "cobham", "clacketEast", "clacketWest"],
    meetingPoints: [
      {
        name: "Cobham services — Extra",
        location: "Between M25 J9 and J10.",
        access: "Extra confirms access from both carriageways. Follow the signed approach from your direction; agree a parking bay by phone rather than stopping on an entrance road.",
        sourceRefs: ["cobham", "highwayCode"],
      },
      {
        name: "Clacket Lane — just outside this range",
        location: "Roadchef sites between J5 and J6.",
        access: "Eastbound and westbound are separately listed sites. Give the side you reached; no public cross-carriageway route is promised here.",
        sourceRefs: ["clacketEast", "clacketWest", "godstoneLayout"],
      },
    ],
    smartSections: [
      {
        heading: "Godstone: J5–J7 has a layout boundary",
        body: "J5–J6 and a short clockwise section west of J6 use all lane running. Through J6 and on the remaining J6–J7 section, the hard shoulder is retained. National Highways calls the latter controlled motorway.",
        sourceRefs: ["godstoneLayout"],
      },
      {
        heading: "M23 to A3: J7–J10",
        body: "The National Highways network map identifies J7–J10 as controlled motorway, with variable limits and a retained hard shoulder. Temporary closures still apply: a red X closes the lane beneath it.",
        sourceRefs: ["networkMap", "godstoneLayout", "motorwaySigns"],
      },
    ],
    approachRoads: {
      heading: "Godstone, Reigate and Leatherhead approach roads",
      body: "J6 connects with the A22/A25, J7 with the M23, J8 with the A217 and routes towards the A240/A25, J9 with the A243/A24 and J10 with the A3. If recovered off the motorway, report the road and entrance where recovery leaves you.",
      sourceRefs: ["junctions"],
    },
    nearbyAreaSlugs: ['croydon', 'kingston', 'lambeth', 'wandsworth', 'merton', 'sutton', 'reigate-and-banstead', 'tandridge', 'guildford', 'elmbridge', 'epsom-and-ewell'],
    factChecked: { by: 'A3 primary-source review: National Highways and service operators', date: '2026-11-16', source: 'National Highways' },
  },
  {
    slug: 'j11-j15',
    name: 'M25 junctions 11–15',
    routeLabel: 'Chertsey to Heathrow',
    updatedOn: '2026-12-13',
    title: "Flat Tyre on the M25 J11–J15 | Chertsey to Heathrow",
    metaDescription: `Tyre problem on the M25 near Heathrow (J11–J15)? Get safe first, then call ${phone}. 24/7 mobile fitters meet you off the motorway.`,
    h1: 'M25 junctions 11–15: emergency tyres from Chertsey to Heathrow',
    intro:
      `The western side of the M25 between junctions 11 and 15 is one of the busiest stretches of motorway in the country. Junction 11 at Chertsey is followed by the M3 at junction 12, the A30 at Staines (junction 13), then the Heathrow junctions: 14 for Terminals 4 and 5 and cargo, and 15 for the M4 and Terminals 2 and 3. Much of the traffic is people on the way to a flight, so the pressure to keep going is high. Don't push on with a damaged tyre at motorway speed. Take the next exit, find a car park or petrol station, and call us. There are no motorway services on this stretch, so a safe spot just off a junction is the place to meet. A fitter is normally dispatched ${dispatchPhrase}.`,
    junctions: [
      { number: '11', name: 'A317 / A320 – Chertsey, Woking' },
      { number: '12', name: 'M3 – Basingstoke, Southampton; London (SW)' },
      { number: '13', name: 'A30 – Staines, Hounslow, London (W)' },
      { number: '14', name: 'A3113 – Heathrow Terminals 4, 5 and Cargo' },
      { number: '15', name: 'M4 – Slough, Reading, London (W); Heathrow Terminals 2, 3' },
    ],
    roads: ['M25', 'A320', 'M3', 'A30', 'A3113', 'M4'],
    etaText: `${dispatch} ${claim('etaRanges', 'j11-j15')}`,
    faqs: [
      {
        q: "Where can I stop between Chertsey and Heathrow without an M25 service area?",
        a: "There are no M25 services between J11 and J15. If the car can leave safely, use a suitable lawful parking place off an exit and agree its entrance with us. Cobham is back between J9 and J10; do not continue on a damaged tyre simply to reach a named service area.",
      },
      {
        q: "Which junction should I quote after taking the A30 towards Staines?",
        a: "The A30 connection is J13. Tell us that you have left the M25, give your current road and describe the car-park or premises entrance. We need the stopping location, rather than an airport name or the junction you passed earlier.",
      },
      {
        q: "Does a red X apply on the controlled motorway near Heathrow?",
        a: "Yes. A red X means the lane beneath it is closed and you must not drive in it. J10–J16 is listed as controlled motorway, retaining a hard shoulder. That shoulder does not make a closed traffic lane available, or provide a place to attempt a tyre repair.",
      },
      {
        q: "Can I choose an M3 or M4 slip road as a meeting point?",
        a: "J12 connects to the M3 and J15 to the M4, but a slip road remains part of the motorway. Leave the carriageway or arrange recovery before discussing tyre work. When safely parked, specify which motorway you left and the final road or car-park entrance.",
      },
    ],
    safetyTip:
      "Around junctions 14 and 15, traffic weaves heavily between lanes for the Heathrow exits. If a tyre goes, signal early, hold your lane and move left one lane at a time. Don't cut across to make an exit you're about to miss; go on to the next one.",
    sourceRefs: ["junctions", "highwayCode", "networkMap", "godstoneLayout", "motorwaySigns", "cobham"],
    meetingPoints: [
      {
        name: "Parking off a Chertsey or Staines exit",
        location: "J11 connects to the A317/A320; J13 to the A30. No M25 service area lies within J11–J15.",
        access: "Use a lawful parking place reached safely after leaving. Check access to the premises and agree the entrance; this is not a recommendation to stop on an exit slip.",
        sourceRefs: ["junctions", "highwayCode"],
      },
      {
        name: "Cobham services — outside this range",
        location: "Extra services between J9 and J10.",
        access: "Available from both carriageways via signed approaches. It is not within the Heathrow range; do not extend a journey on a damaged tyre to get there.",
        sourceRefs: ["cobham", "highwayCode"],
      },
    ],
    smartSections: [
      {
        heading: "J10–J16 controlled motorway",
        body: "National Highways lists the western M25 as controlled motorway. A hard shoulder is retained while signs vary speed limits. Obey a red X and any temporary lane closure rather than relying on the usual layout.",
        sourceRefs: ["networkMap", "godstoneLayout", "motorwaySigns"],
      },
    ],
    approachRoads: {
      heading: "A317, A320, A30 and airport approaches",
      body: "The local-road connections are A317/A320 at J11, A30 at J13 and A3113 at J14. J12 and J15 join the M3 and M4. Give the final approach road after leaving; an airport terminal destination is not your breakdown location.",
      sourceRefs: ["junctions"],
    },
    nearbyAreaSlugs: ['hounslow', 'kingston', 'hillingdon', 'richmond', 'hammersmith-fulham', 'slough', 'spelthorne', 'kensington-and-chelsea', 'windsor-and-maidenhead', 'runnymede'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'National Highways' },
  },
  {
    slug: 'j16-j21',
    name: 'M25 junctions 16–21a',
    routeLabel: 'M40 to M1 and A405',
    updatedOn: '2026-12-13',
    title: "Flat Tyre on the M25 J16–J21 | M40 to Watford",
    metaDescription: `Flat tyre on the M25 between the M40 and M1 (J16–J21)? Get off safely, then call ${phone}. Mobile fitters reach you 24 hours a day.`,
    h1: 'M25 junctions 16–21: tyre help from the M40 to the M1',
    intro:
      `North-west of London, the M25 links two of the busiest motorways in the country: the M40 at Denham (junction 16) and the M1 near St Albans (junction 21). In between are Maple Cross and Rickmansworth at junction 17, Chorleywood at junction 18, and junction 20, where the A41 gives access to Watford. The road runs through the Colne valley and the edge of the Chilterns, with long stretches of open countryside and fewer lit stopping places than inside London. If you have a puncture here, aim for the next exit: Watford and Rickmansworth both have plenty of safe places to stop close to the motorway. Once you are safe, call us with your location and we will send the nearest fitter, normally ${dispatchPhrase}.`,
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
    etaText: `${dispatch} ${claim('etaRanges', 'j16-j21')}`,
    faqs: [
      {
        q: "Is there an M25 service area between the M40 and M1?",
        a: "There is none within this range. South Mimms is further round at J23. If you can safely leave, identify suitable off-motorway parking near your actual exit and call with the entrance details. A nearby town name alone is not enough to arrange access.",
      },
      {
        q: "Should I say junction 21 or 21a when I call from the M1 side?",
        a: "Give the number you actually used: J21 is the M1 interchange and J21a connects to the A405. Tell us if you joined another motorway, then report your current road or a visible location sign. Do not stop to read a map on a slip road.",
      },
      {
        q: "Can I attempt the wheel change on the hard shoulder near Rickmansworth?",
        a: "The J16–J23 section is controlled motorway with a retained hard shoulder, but the Highway Code says not to attempt motorway repairs. Get clear of traffic if possible and safe, contact recovery and discuss a fitting location after the vehicle is moved.",
      },
      {
        q: "What if I leave at the Watford junction rather than reaching the M1?",
        a: "The A41 connection at J20 is a useful reference. Once the vehicle is parked lawfully, name the premises or car park and its entrance. Agree that location by phone instead of trying to drive back to a motorway interchange to meet the fitter.",
      },
    ],
    safetyTip:
      "In the Colne valley near junctions 16 and 17, mist can form quickly on autumn and winter nights. If you've stopped on the hard shoulder in fog, keep your hazard lights and sidelights on, and get well away from the car, behind the barrier.",
    sourceRefs: ["junctions", "highwayCode", "networkMap", "godstoneLayout", "northernLayout", "southMimms"],
    meetingPoints: [
      {
        name: "Parking after the A412, A404 or A41 exit",
        location: "Local connections at J17, J18 and J20; no M25 service area within J16–J21.",
        access: "Agree suitable off-road parking at the exit you safely reach, and give your approach direction and entrance. Do not treat J19 or an interchange slip as a place to wait.",
        sourceRefs: ["junctions", "highwayCode"],
      },
      {
        name: "South Mimms — beyond this range",
        location: "Welcome Break services at J23, EN6 3QQ.",
        access: "If already there, give the car-park position and entrance. Follow public road signs; no direct crossing between motorway carriageways is suggested.",
        sourceRefs: ["southMimms"],
      },
    ],
    smartSections: [
      {
        heading: "M40 to M1: part of J16–J23 controlled motorway",
        body: "The National Highways map marks J16–J23 as controlled motorway. It uses variable speed limits and keeps a hard shoulder. The all lane running section starts further round at J23; the two layouts should not be confused.",
        sourceRefs: ["networkMap", "godstoneLayout", "northernLayout"],
      },
    ],
    approachRoads: {
      heading: "Denham, Rickmansworth and Watford connections",
      body: "J16 joins the M40, J17 the A412, J18 the A404 and J20 the A41. The M1 connection is J21, followed by A405 at J21a. Quote the exit and present road separately so a motorway interchange is not mistaken for a parked-car location.",
      sourceRefs: ["junctions"],
    },
    nearbyAreaSlugs: ['brent', 'ealing', 'hillingdon', 'harrow', 'camden', 'beaconsfield-gerrards-cross', 'dacorum', 'st-albans'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'National Highways' },
  },
  {
    slug: 'j22-j27',
    name: 'M25 junctions 22–27',
    routeLabel: 'South Mimms to M11',
    updatedOn: '2026-12-13',
    title: "Flat Tyre on the M25 J22–J27 | South Mimms to M11",
    metaDescription: `Tyre trouble on the M25 between South Mimms and the M11 (J22–J27)? Get safe, then call ${phone}. We meet you at services or off the road.`,
    h1: 'M25 junctions 22–27: tyre call-out from South Mimms to the M11',
    intro:
      `The northern arc of the M25 runs from London Colney at junction 22 to the M11 interchange at junction 27, through Hertfordshire and into Essex. South Mimms services at junction 23, where the A1(M) joins, is the only motorway service area on the stretch, and the best place to meet us if you can get there. Beyond it come Potters Bar at junction 24, the A10 at junction 25, the Holmesdale Tunnel just beyond it, Waltham Abbey at junction 26, and the Bell Common Tunnel near Epping before the M11. Between junctions 23 and 27 the hard shoulder is used as a running lane as part of a smart motorway, so follow the overhead signs and use an emergency area if you need to stop. Get safe, then call: a fitter is typically dispatched ${dispatchPhrase}.`,
    junctions: [
      { number: '22', name: 'A1081 – St Albans, London Colney' },
      { number: '23', name: 'A1(M) / A1 / A1081 – Hatfield, Barnet; South Mimms services' },
      { number: '24', name: 'A111 – Potters Bar' },
      { number: '25', name: 'A10 – Enfield, Hertford' },
      { number: '26', name: 'A121 – Waltham Abbey, Loughton' },
      { number: '27', name: 'M11 – Cambridge, Stansted Airport, Harlow' },
    ],
    roads: ['M25', 'A1081', 'A1(M)', 'A111', 'A10', 'M11'],
    etaText: `${dispatch} ${claim('etaRanges', 'j22-j27')}`,
    faqs: [
      {
        q: "Where is the South Mimms service-area meeting point?",
        a: "Welcome Break lists South Mimms at J23, Bignells Corner, EN6 3QQ. When you are safely parked, describe your bay or nearby building and agree access by phone. Follow the signed public route from your approach; do not assume a shortcut across motorway carriageways.",
      },
      {
        q: "Which tunnels lie between the A10 and M11 junctions?",
        a: "National Highways places Holmesdale between J25 and J26 and Bell Common between J26 and J27. If the vehicle develops a problem, reach an exit or services if possible; if unable to reach safety and exit safely, stay belted with hazards on and call 999. Follow emergency signs and operator instructions.",
      },
      {
        q: "Is the hard shoulder available between South Mimms and the M11?",
        a: "J23–J27 is all lane running: the former hard shoulder is permanently a traffic lane. An emergency area is a separate stopping place for emergencies. Its blue SOS sign helps identify it; the surfacing may be orange; it is not a lay-by for checking tyre pressures.",
      },
      {
        q: "Can I leave a J25–J27 emergency area once the car seems driveable?",
        a: "You must use the emergency telephone and follow the operator’s advice before rejoining. A lane may need to be closed to let you leave safely. Do not try a tyre repair there or leave simply because you can see a gap in traffic.",
      },
    ],
    safetyTip:
      "From J23 to J27, a stopped vehicle may be in a traffic lane where an older road had a hard shoulder. If you cannot get to safety and cannot get out safely, remain belted in with hazards on and call 999 immediately. Do not rely on a camera detecting you.",
    sourceRefs: ["junctions", "highwayCode", "motorwaySigns", "networkMap", "godstoneLayout", "northernLayout", "southMimms"],
    meetingPoints: [
      {
        name: "South Mimms services — Welcome Break",
        location: "M25 J23, Bignells Corner, EN6 3QQ.",
        access: "Report your approach direction and precise parking position. The operator lists the junction location; use signed public access and confirm the entrance rather than assuming a carriageway link.",
        sourceRefs: ["southMimms"],
      },
      {
        name: "Parking off the A10 or A121 junction",
        location: "J25 joins the A10; J26 connects to the A121.",
        access: "If you have safely left or been recovered, give the actual premises entrance. Neither a tunnel approach nor an emergency area is an agreed tyre-fitting point.",
        sourceRefs: ["junctions", "northernLayout", "highwayCode"],
      },
    ],
    smartSections: [
      {
        heading: "J22–J23: controlled motorway boundary",
        body: "J22–J23 lies within the National Highways J16–J23 controlled motorway section, which retains a hard shoulder. Beyond J23 the layout changes; use the signs at your location.",
        sourceRefs: ["networkMap", "godstoneLayout"],
      },
      {
        heading: "J23–J27: all lane running and tunnels",
        body: "The hard shoulder is permanently used as a traffic lane between South Mimms and the M11. Holmesdale lies between J25–J26 and Bell Common between J26–J27. Emergency areas provide emergency stopping places; follow the SOS signs and operator advice.",
        sourceRefs: ["northernLayout", "highwayCode"],
      },
    ],
    approachRoads: {
      heading: "London Colney, Potters Bar and Enfield approaches",
      body: "A1081 meets J22, A1(M)/A1 connects at J23, A111 at J24, A10 at J25 and A121 at J26. J27 is the M11 interchange. Say which road you are on now, especially if your route has left the M25 for another motorway.",
      sourceRefs: ["junctions", "northernLayout"],
    },
    nearbyAreaSlugs: ['barnet', 'enfield', 'epping-forest', 'waltham-forest', 'haringey', 'hackney', 'islington', 'st-albans', 'welwyn-hatfield', 'hertsmere'],
    factChecked: { by: 'A3 primary-source review: National Highways and service operators', date: '2026-11-16', source: 'National Highways' },
  },
  {
    slug: 'j28-j31',
    name: 'M25 junctions 28–31',
    routeLabel: 'Brentwood to Thurrock',
    updatedOn: '2026-12-13',
    title: "Flat Tyre on the M25 J28–J31 | Brentwood to Thurrock",
    metaDescription: `Flat tyre on the M25 in Essex, Brentwood to Thurrock (J28–J31)? Get safe, then call ${phone}. Mobile fitters meet you off the motorway.`,
    h1: 'M25 junctions 28–31: emergency tyres from Brentwood to Thurrock',
    intro:
      `The Essex side of the M25 drops from the A12 interchange at Brook Street, Brentwood (junction 28) past the A127 for Romford and Southend (junction 29) to the A13 and Lakeside at junction 30, and finally junction 31 at West Thurrock and Purfleet, before the Dartford Crossing and the QEII Bridge. Thurrock services, reached from junctions 30 and 31, is the only service area on this stretch and the natural place to meet a fitter. The approach to the Dartford Crossing queues heavily at peak times, which means stop-start driving on a soft tyre. Watch for the car pulling or vibrating, and leave at junction 30 or 31 rather than queuing for the crossing. Once you're safe, call us. A fitter is usually on the way ${dispatchPhrase}.`,
    junctions: [
      { number: '28', name: 'A12 / A1023 – Chelmsford, Brentwood, London (E)' },
      { number: '29', name: 'A127 – Romford, Basildon, Southend' },
      { number: '30', name: 'A13 – Thurrock, Tilbury, Lakeside; Thurrock services' },
      { number: '31', name: 'A1306 / A1090 / A126 – West Thurrock, Lakeside, Purfleet; Thurrock services' },
    ],
    roads: ['M25', 'A12', 'A127', 'A13', 'A1306', 'A282 (Dartford Crossing)'],
    etaText: `${dispatch} ${claim('etaRanges', 'j28-j31')}`,
    faqs: [
      {
        q: "How do I identify Thurrock services when arranging a tyre visit?",
        a: "Use the name Moto Thurrock, M25 J30/J31, Arterial Road, RM16 3BG. Once parked, give the actual entrance and your position in the car park. Follow the signed public access for your approach; no route across carriageways or restricted service roads is assumed.",
      },
      {
        q: "What should I do if the car stops in a Dartford approach queue?",
        a: "Queuing traffic does not make the carriageway a safe inspection area. Switch on hazards. If you cannot reach a place of relative safety and cannot exit safely, remain in the vehicle with seatbelts on and call 999 for police. Explain your direction and road location.",
      },
      {
        q: "Am I still on the M25 as I head into the Dartford tunnels?",
        a: "The crossing itself is the A282. Quote that road if it is where you have stopped, together with your direction and a location marker visible from safety. Do not use the Brentwood–Thurrock page range as a substitute for your exact position.",
      },
      {
        q: "Does the Brentwood section have the same layout as J23–J27?",
        a: "No. National Highways lists J27–J30 as controlled motorway, with its hard shoulder retained; J23–J27 is all lane running. This does not establish the layout south of J30. On the approach you are using, follow the current signs and any lane closures.",
      },
    ],
    safetyTip:
      "On the long approach to the Dartford Crossing, don't use the queue to just check a tyre. Getting out between lanes of slow traffic is when people get hurt. Wait until you reach a junction exit or Thurrock services.",
    sourceRefs: ["junctions", "highwayCode", "motorwaySigns", "networkMap", "godstoneLayout", "northernLayout", "thurrock"],
    meetingPoints: [
      {
        name: "Thurrock services — Moto",
        location: "M25 J30/J31, Arterial Road, RM16 3BG.",
        access: "Follow signed access from your direction and give the entrance reached. Agree a safe parking position for the visit; do not assume an unrestricted link across the motorway.",
        sourceRefs: ["thurrock", "highwayCode"],
      },
      {
        name: "Off-motorway parking after Brentwood or Romford exits",
        location: "J28 connects with A12/A1023; J29 with A127.",
        access: "If you have left safely, describe the actual car park or premises rather than asking a fitter to meet on an exit slip. Check permission and access at your chosen stopping place.",
        sourceRefs: ["junctions", "highwayCode"],
      },
    ],
    smartSections: [
      {
        heading: "J27–J30 controlled motorway",
        body: "The National Highways map identifies this part of the eastern M25 as controlled motorway with a retained hard shoulder. It is a different layout from the all lane running section ending at J27.",
        sourceRefs: ["networkMap", "godstoneLayout", "northernLayout"],
      },
      {
        heading: "J30 towards the crossing",
        body: "Do not extend the J27–J30 classification to every Dartford approach. Read the lane signals where you are. A red X closes its lane, and an emergency stopping place is not a location for carrying out a wheel change.",
        sourceRefs: ["networkMap", "motorwaySigns", "highwayCode"],
      },
    ],
    approachRoads: {
      heading: "A12, A127 and Thurrock approach roads",
      body: "The A12/A1023 connection is J28, A127 is J29, A13 is J30 and A1306/A1090/A126 serve J31. Tell us which connecting road and parking entrance you reached; the A282 Dartford Crossing is a separate road from the M25.",
      sourceRefs: ["junctions"],
    },
    nearbyAreaSlugs: ['newham', 'east-london', 'redbridge', 'havering', 'tower-hamlets', 'barking-and-dagenham', 'thurrock'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'National Highways' },
  },
];

export const m25Slugs = m25Ranges.map((r) => r.slug);
export const getM25Range = (slug: string) => m25Ranges.find((r) => r.slug === slug);

/** The hub guide is content, so similarity and source checks cover it alongside range pages. */
export const m25Guide = {
  intro: 'A flat tyre on the M25 needs a safety decision before a booking. Use the Highway Code steps below, then pick your junction range for the connecting roads, service areas and motorway layout. Only arrange tyre work after you are somewhere suitable for a fitter to work.',
  steps: [
    'If possible, leave at the next exit or enter a service area. If you cannot, move left and use an emergency area or hard shoulder where available, stopping as far left as possible with hazards on.',
    'If it is safe to get out, leave on the side away from traffic and wait well clear of the vehicle, behind a safety barrier where there is one. Keep children away from the carriageway. Do not attempt a repair or put a warning triangle on the motorway.',
    'While stopped on the motorway carriageway, hard shoulder or in an emergency area, if you cannot get out safely, stay in your vehicle with seatbelts and hazards on. Call 999 immediately for police, or use the vehicle SOS button. This also applies if you reached a hard shoulder or emergency area but cannot leave the car safely.',
    'If you are still stopped on the motorway and can get out safely, use a nearby free emergency telephone for assistance. If you have not stopped near one, call 999 immediately for police or use SOS. Contact breakdown recovery and arrange tyre work only after reaching suitable parking or being recovered.',
  ],
  emergencyAreas: 'An emergency area is for emergencies, not a planned inspection or tyre change. Look for the blue SOS telephone sign; surfacing may be orange. Use the telephone provided. Before rejoining, you must speak to the operator and follow their advice: a lane may need closing to let you out safely.',
  redX: 'A red X above a lane means that lane is closed; you must not drive in it. A variable speed limit does not by itself tell you whether there is a hard shoulder. The M25 has both controlled sections, retaining a shoulder, and all lane running sections where the former shoulder is a traffic lane. Local pages identify the documented boundaries; current signs take priority.',
  location: 'When you are safe, give the road, direction of travel and nearest junction or driver location sign. Quote its letters and numbers if readable from safety. At services, add the site name, entrance and parking position. A map pin can help, but do not walk beside traffic to improve the description. If your car has been recovered, give the new location rather than the original breakdown point.',
  sourceRefs: ['highwayCode', 'motorwaySigns', 'networkMap', 'godstoneLayout', 'northernLayout'],
} as const;
