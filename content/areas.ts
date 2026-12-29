// London area pages — /mobile-tyre-fitting/{slug}. Lane D.
// Every local fact (road, landmark, junction) is listed in content/factcheck.ts.
// `factChecked` stays null until a verifier or human ticks those claims (blocks go-live).
// Dispatch and ETA wording comes from lib/claims.ts (owner-claim gating; see factcheck.ts ownerToConfirm).
import { claim } from '@/lib/claims';
import { affordableMeta, fromGbpNote, site } from '@/lib/config';
import type { AreaEntry } from './types';

const phone = site.phone.display;
const dispatch = claim('dispatchMinutes', 'areaEta');
const townArrival = claim('townArrival', 'area');
const dispatchPhrase = claim('dispatchMinutes', 'phrase');
const dispatchAbout = claim('dispatchMinutes', 'aboutPhrase');

const areasRaw: ReadonlyArray<AreaEntry> = [
  // ───────────── Hubs ─────────────
  {
    slug: 'central-london',
    updatedOn: '2026-11-16',
    name: 'Central London',
    kind: 'hub',
    title: 'Mobile Tyre Fitting Central London | 24/7 Call-Out',
    metaDescription: `Flat tyre in central London? A mobile fitter comes to your car, 24/7, in and around the Congestion Charge zone. ${fromGbpNote()}Call ${phone} now.`,
    h1: 'Emergency mobile tyre fitting in central London',
    intro:
      'A puncture in central London rarely happens somewhere convenient. It happens on the Euston Road at rush hour, in a Marylebone side street with no space to jack the car, or three levels down in a hotel car park. Our fitters work out of vans built for exactly that: compact enough for narrow mews, carrying common tyre sizes on board, with the tools to fit roadside without a tow. Call us and a dispatcher takes your location, tyre size and what has happened, then sends the nearest available fitter. Inside the zone, traffic decides more than distance does, so we tell you a realistic arrival time rather than a hopeful one. If you are on a red route or somewhere you cannot safely stay, say so on the call and we will agree a nearby place to meet.',
    roads: [
      'Euston Road (A501)',
      'Marylebone Road (A501)',
      'Park Lane (A4202)',
      'Victoria Embankment (A3211)',
      'Vauxhall Bridge Road (A202)',
      'Shaftesbury Avenue (A401)',
    ],
    landmarks: ["King's Cross St Pancras", 'Hyde Park Corner', 'Marble Arch', 'Elephant and Castle'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Can you fit a tyre in an underground or multi-storey car park?',
        a: 'Often, yes. Tell us the height limit at the entrance when you call. If the van cannot get in, the fitter can usually carry the wheel and tools to your car, or ask you to drive slowly to an open level if the tyre allows.',
      },
      {
        q: "Do I pay the Congestion Charge for the fitter's van?",
        a: 'No. Any charge for the van is included in the price we quote on the phone, so there is no extra bill afterwards.',
      },
      {
        q: "I've stopped on a red route. Will I get a fine while I wait?",
        a: 'Red route rules still apply to broken-down vehicles, although enforcement normally allows for genuine breakdowns. If you can move a short distance on a slow puncture to a side street or loading bay, do. If the tyre is shredded, stay put with hazards on and tell the dispatcher exactly where you are.',
      },
    ],
    safetyTip:
      'Central streets carry a lot of cyclists and buses close to the kerb. If you have to wait by the car, stand on the pavement away from the traffic side, and keep your hazard lights on even in daylight so buses pulling out of stops can see you.',
    hubSlug: null,
    neighbourSlugs: ['north-london', 'south-london', 'east-london', 'west-london', 'a406-north-circular', 'westminster', 'kensington-and-chelsea'],
    m25RangeSlugs: [],
    serviceSlugs: ['24-7-emergency-tyre-fitting', 'puncture-repair'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'north-london',
    updatedOn: '2026-11-16',
    name: 'North London',
    kind: 'hub',
    title: 'Mobile Tyre Fitting North London | Emergency 24/7',
    metaDescription: `Puncture or blowout in north London? We send a mobile fitter to your car on the A1, A10, A406 or your driveway. 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile emergency tyre fitting across north London',
    intro:
      `North London's main routes are long, fast and often dual carriageway: the A1 out through Archway and Mill Hill, the A10 Great Cambridge Road, the A41 Watford Way and the North Circular tying them together. A blowout on any of them leaves you on a narrow verge with traffic close by, which is why the first thing our dispatcher asks is whether you are safe. After that it is practical: where you are, what size the tyre is (it's printed on the sidewall, something like 205/55 R16) and whether the wheel is damaged. We cover the whole of north London from Barnet and Enfield down to Camden and Islington, and the M25 between junctions 22 and 27. A fitter is usually dispatched ${dispatchAbout} of your call.`,
    roads: [
      'A1 (Archway Road / Barnet Bypass)',
      'A10 Great Cambridge Road',
      'A41 Watford Way',
      'A406 North Circular Road',
      'A598 Finchley Road',
      'A1000 Great North Road',
    ],
    landmarks: ['Brent Cross Shopping Centre', 'Alexandra Palace', 'Emirates Stadium', 'Hampstead Heath'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Which parts of north London do you cover?',
        a: 'All of it, including Barnet, Enfield, Haringey, Camden and Islington, plus the A406 North Circular and the M25 from junction 22 (London Colney) to junction 27 (M11). Barnet and Enfield have their own pages with local detail.',
      },
      {
        q: 'My tyre went on the A1 dual carriageway. What should I do first?',
        a: "If the car is still drivable, carry on slowly to the next lay-by, slip road or petrol station rather than stopping on the verge. If you can't move, get everyone out on the side away from traffic, stand well back behind any barrier, then call us.",
      },
      {
        q: 'Can you come to my home if I find a flat in the morning?',
        a: "Yes. A flat on the driveway or outside your house is one of the most common call-outs. Have the locking wheel nut key ready if your car uses one; if it's lost, we can usually remove the nut too.",
      },
    ],
    safetyTip:
      "On the A1 and A41 stretches with steep grass verges, don't stand on the slope just behind the car. A car leaving the road would come straight up it. Stand further back and higher up, behind the barrier if there is one.",
    hubSlug: 'central-london',
    neighbourSlugs: ['barnet', 'enfield', 'harrow', 'a406-north-circular', 'haringey', 'islington', 'camden', 'dacorum', 'st-albans', 'welwyn-hatfield', 'hertsmere', 'watford'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'south-london',
    updatedOn: '2026-11-16',
    name: 'South London',
    kind: 'hub',
    title: 'Mobile Tyre Fitting South London | We Come to You',
    metaDescription: `Stuck with a flat in south London? Mobile fitters cover Croydon, Bromley, Kingston and the South Circular, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Emergency tyre fitting in south London, at your car',
    intro:
      'South London is mostly suburban streets, steep hills and a handful of busy arteries: the A3, the A23 through Streatham and Purley, the A24 and the South Circular. That mix shapes the job. On a residential road a fitter can usually work at the kerb without fuss. On the A3 near Tolworth or the A23 at Purley Cross, getting you off the main carriageway first matters more than speed. Our dispatcher will help you decide whether to move on a slow puncture or stay put on a blowout. We cover every south London borough, from Lambeth and Southwark out to Croydon, Bromley and Kingston, and the M25 from junction 6 to junction 10. Fitters carry common sizes on board; for less common or run-flat sizes we confirm stock before anyone sets off.',
    roads: ['A3 (Kingston Bypass)', 'A23 Brighton Road', 'A24', 'A205 South Circular Road', 'A232', 'A214'],
    landmarks: ['Crystal Palace transmitter', 'Clapham Common', 'Brixton Academy', 'Wimbledon Common'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Do you cover all of south London or just a few boroughs?',
        a: 'All of it: Lambeth, Southwark, Lewisham, Wandsworth, Merton, Sutton, Croydon, Bromley and Kingston among others. Croydon, Bromley and Kingston have their own pages because we get the most calls from their main roads.',
      },
      {
        q: "I'm parked on a steep hill. Can you still change the wheel?",
        a: 'Usually yes. The fitter chocks the wheels and uses a jack suited to the slope. Tell us on the call if the hill is very steep (Crystal Palace and Sydenham have some) so the fitter brings extra chocks.',
      },
      {
        q: 'Is the South Circular a safe place to wait?',
        a: "It's single carriageway in many parts with no hard shoulder, so if you can crawl into a side street on a slow puncture, do. If the tyre has blown, stop as far left as you can, hazards on, and get out on the pavement side.",
      },
    ],
    safetyTip:
      "Many south London residential roads are narrow with cars parked on both sides. If you've stopped in the running lane, put your hazards on and wait on the pavement, not between your car and the parked cars, where a passing van could pin you.",
    hubSlug: 'central-london',
    neighbourSlugs: ['croydon', 'bromley', 'kingston', 'lambeth', 'sevenoaks', 'lewisham', 'wandsworth', 'merton', 'sutton', 'southwark', 'reigate-and-banstead', 'tandridge', 'guildford', 'elmbridge', 'epsom-and-ewell', 'woking'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['puncture-repair', 'run-flat-tyres'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'east-london',
    updatedOn: '2026-12-13',
    name: 'East London',
    kind: 'hub',
    title: 'Mobile Tyre Fitting East London | 24/7 Call-Out',
    metaDescription: `Flat tyre in east London? 24/7 mobile fitters for the A12, A13, A406 and Blackwall Tunnel approaches. ${fromGbpNote()}Call ${phone}.`,
    h1: '24/7 mobile tyre fitting in east London',
    intro:
      `East London's busiest roads are built for moving traffic, not for stopping: the A12 through Bow and Leytonstone, the A13 out past Canning Town and Beckton, the Blackwall Tunnel approaches and the eastern end of the North Circular. A puncture on any of them can leave you with no hard shoulder and lorries passing close. If you can still drive slowly, the nearest exit or retail car park is almost always a better place to be fitted than the carriageway. If you can't, stay safe first and call. We cover Newham, Tower Hamlets, Hackney, Waltham Forest, Redbridge, Barking and Dagenham, Havering and across the river to Greenwich, plus the M25 from junction 28 to 31. ${claim('personAnswers247', 'introAllDay')} and a fitter is normally on the way ${dispatchAbout}.`,
    roads: [
      'A12',
      'A13 Newham Way',
      'A11',
      'A102 Blackwall Tunnel Northern Approach',
      'A406 North Circular (eastern end)',
      'A118 Romford Road',
    ],
    landmarks: ['Canary Wharf', 'Queen Elizabeth Olympic Park', 'ExCeL London', 'Blackwall Tunnel'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My tyre went in the Blackwall Tunnel. What happens?',
        a: "Put your hazard lights on and use the tunnel emergency phone or call 999. Don't try to work on the car in the tunnel. The tunnel operator can close it and arrange recovery, and once you're clear we'll fit the tyre somewhere safe.",
      },
      {
        q: 'Do you cover outer east London as well, like Romford and Hornchurch?',
        a: 'Yes. Havering, Barking and Dagenham, and Redbridge are all covered, as is the M25 between the A12 at junction 28 and Thurrock at junction 31, up to the Dartford Crossing.',
      },
      {
        q: 'Can a fitter come to a retail park or supermarket car park?',
        a: "Yes, and on the A12 or A13 that is often the best option. Retail park car parks give the fitter space to work well away from traffic. Just tell us the store name and roughly where you're parked.",
      },
    ],
    safetyTip:
      "The A12 and A13 have several stretches with no hard shoulder and concrete barriers close to the lane. If you stop there, don't walk along the carriageway to an exit. Get behind the barrier only if you can reach it safely; if you can't, stay belted in with hazards on and call 999.",
    hubSlug: 'central-london',
    neighbourSlugs: ['newham', 'greenwich', 'redbridge', 'havering', 'epping-forest', 'bexley', 'waltham-forest', 'tower-hamlets', 'barking-and-dagenham', 'hackney', 'gravesham', 'dartford', 'thurrock'],
    m25RangeSlugs: ['j28-j31'],
    serviceSlugs: ['tyre-blowout', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'west-london',
    updatedOn: '2026-12-21',
    name: 'West London',
    kind: 'hub',
    title: 'Mobile Tyre Fitting West London | 24 Hour Call-Out',
    metaDescription: `Flat tyre near Heathrow or on the M4? 24/7 mobile fitters come to your vehicle where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Emergency tyre fitting in west London, day or night',
    intro:
      "West London's traffic runs east to west: the A40 Westway and Western Avenue, the A4 and M4 towards Heathrow, the A316 out through Richmond. Add the Hanger Lane gyratory and Chiswick Roundabout and you have some of the busiest junctions in the country. A flat here often means a driver heading to the airport against the clock, so our dispatcher will tell you honestly whether a fitter can reach you in time, or whether you would be better off arranging other transport first. We cover Brent, Ealing, Hounslow, Hillingdon, Hammersmith and Fulham, Kensington and Chelsea and Richmond, and the M25 from junction 11 to 21. Common sizes are on the van; premium and run-flat sizes are checked before dispatch.",
    roads: [
      'A40 Westway / Western Avenue',
      'A4 Great West Road',
      'M4',
      'A316',
      'A406 North Circular (Hanger Lane to Chiswick)',
      'A312 The Parkway',
    ],
    landmarks: ['Heathrow Airport', 'Westfield London (White City)', 'Hammersmith Flyover', 'Wembley Stadium'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "I've got a flight to catch. Can you get to me quickly near Heathrow?",
        a: "We'll give you a realistic arrival time on the call, not a sales promise. If the timing is too tight, the dispatcher will say so, so you can decide whether to wait or arrange other transport.",
      },
      {
        q: 'Do you work on the Hanger Lane gyratory or Chiswick Roundabout?',
        a: "We won't change a tyre on the gyratory itself. If you can, crawl to a nearby side road or car park on a slow puncture. If you're stuck, stay safe and call; we'll arrange to meet you once the car is somewhere a fitter can work.",
      },
      {
        q: 'Which west London boroughs do you cover?',
        a: 'We cover west London from Hammersmith and Fulham out to Hillingdon. Brent, Ealing, Hounslow, Hillingdon, Richmond, and Hammersmith and Fulham each have their own page with local roads and safety notes. Slough and Windsor and Maidenhead, in Berkshire, Spelthorne and Runnymede, in Surrey, and Beaconsfield and Gerrards Cross, in Buckinghamshire, are just outside London and also have pages.',
      },
    ],
    safetyTip:
      "Around Heathrow, don't stop on the perimeter or tunnel approach roads to look at a tyre. Stopping on airport roads is closely policed. Use the next car park or petrol station, then call us.",
    hubSlug: 'central-london',
    neighbourSlugs: ['brent', 'ealing', 'hounslow', 'hillingdon', 'richmond', 'hammersmith-fulham', 'slough', 'spelthorne', 'windsor-and-maidenhead', 'beaconsfield-gerrards-cross', 'runnymede'],
    m25RangeSlugs: ['j11-j15', 'j16-j21'],
    serviceSlugs: ['run-flat-tyres', '24-7-emergency-tyre-fitting', 'm4-emergency-tyre-fitting'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },

  // ───────────── Boroughs (spokes) ─────────────
  {
    slug: 'barnet',
    updatedOn: '2026-12-20',
    name: 'Barnet',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Barnet | 24/7 Emergency Call-Out',
    metaDescription: `Flat tyre in Barnet, Hendon or Finchley? Our mobile fitter comes to you on the A1, A41, M1 or at home. 24 hours a day. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Emergency mobile tyre fitting in Barnet',
    intro:
      `The M1, A1 and A41 all carry traffic north out of London through Barnet. Drivers often notice a tyre problem near Brent Cross or Staples Corner. London Gateway services, between M1 junctions 2 and 4, is one place we can meet you. If you've already stopped elsewhere, call from safety with your exact location. Our fitters come to the vehicle where they can work safely and lawfully, including suitable M1 locations. We also cover driveways in Finchley, Mill Hill and High Barnet and car parks around Brent Cross. Once the dispatcher confirms the location and the tyre you need, a fitter is usually sent ${dispatchPhrase}. Say which carriageway you were travelling on.`,
    roads: [
      'A1 Barnet Bypass',
      'A41 Watford Way',
      'M1 (junctions 2–4)',
      'A406 North Circular Road',
      'A1000 High Road, Whetstone',
      'A5 Edgware Road',
    ],
    landmarks: ['Brent Cross Shopping Centre', 'London Gateway services (M1)', 'RAF Museum London, Colindale', 'Barnet Hospital'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Can you meet me at London Gateway services on the M1?',
        a: 'Yes. If you are already at the services, tell us where in the car park you are. If you have stopped elsewhere on this stretch of the M1, give us your location so we can check whether we can fit a tyre there safely and lawfully.',
      },
      {
        q: "I'm at Brent Cross with a flat. Will the fitter find me in the car park?",
        a: 'Tell us which car park, the level and the nearest entrance or store. The fitter will ring you on arrival. Mention any height barrier on the way in, as some vans may not clear it.',
      },
      {
        q: 'My tyre went on the A1 Barnet Bypass. Is the verge safe?',
        a: "It's fast and the verges are narrow, so treat it like a motorway. If the car will roll slowly, head for the next exit. If it won't, get out on the left, stand well back from the road and call.",
      },
    ],
    safetyTip:
      "At Staples Corner the M1, A5 and A406 meet in a tight, multi-level junction. If you are stranded in a live lane, call 999 first. Once safe, tell us which road and level you are on so we can check whether we can reach and fit at your vehicle.",
    hubSlug: 'north-london',
    neighbourSlugs: ['enfield', 'brent', 'harrow', 'a406-north-circular', 'haringey', 'camden', 'st-albans', 'hertsmere'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['tyre-blowout', 'motorway-m25-callout'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'enfield',
    updatedOn: '2026-12-20',
    name: 'Enfield',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Enfield | Mobile Fitters 24/7',
    metaDescription: `Puncture in Enfield or Edmonton? 24/7 mobile tyre fitting on the A10, A406, M25 J24–J25 or your driveway. ${fromGbpNote()}Call ${phone}.`,
    h1: '24/7 mobile tyre fitting in Enfield',
    intro:
      `Enfield sits at London's northern edge, where the A10 Great Cambridge Road runs up from the North Circular to meet the M25 at junction 25, with the Holmesdale Tunnel just beyond it. It's a borough of long dual carriageways and busy industrial estates along the Lee Valley, so we work with vans as well as cars. We cover Edmonton, Ponders End, Southgate and Enfield Town, plus the M25 near junctions 24 and 25. Call from safety and tell us where you've stopped. A fitter can come to suitable motorway locations where the work is safe and lawful and is typically on the way ${dispatchPhrase} of your call once we confirm the location.`,
    roads: [
      'A10 Great Cambridge Road',
      'A406 North Circular Road',
      'A1055 Mollison Avenue / Meridian Way',
      'A110 Southbury Road',
      'A105 Green Lanes',
      'A1010 Hertford Road',
    ],
    landmarks: ['Enfield Town', 'North Middlesex University Hospital', 'Lee Valley Athletics Centre', 'Forty Hall'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Do you fit tyres on vans as well as cars in Enfield?',
        a: 'Yes, for cars and most small vans. Tell us the vehicle and tyre size when you call so the fitter brings the right tyre and jack. Van tyres are often load-rated: look for a "C" after the size.',
      },
      {
        q: "I'm on the A10 near the North Circular junction. Where should I stop?",
        a: 'If you can move slowly, pull into one of the retail park car parks along the A10 rather than stopping on the dual carriageway. Put your hazards on and give us the store or car park name.',
      },
      {
        q: 'Can you reach me near the Holmesdale Tunnel on the M25?',
        a: "Call 999 if you are stranded in a live lane and follow the operator's instructions. Once you are safe, tell us where the vehicle has stopped. We come to you where a fitter can work safely and lawfully, including on suitable motorway sections if the authorities permit it.",
      },
    ],
    safetyTip:
      'The A10 has frequent bus stops and lay-bys that look tempting to stop in. Avoid bus stops and the bus lane where you can; a bus pulling in behind you is a real risk. A side road or petrol station a little further on is safer.',
    hubSlug: 'north-london',
    neighbourSlugs: ['barnet', 'a406-north-circular', 'epping-forest', 'waltham-forest', 'haringey'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['puncture-repair', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'brent',
    updatedOn: '2026-11-16',
    name: 'Brent',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Brent & Wembley | 24/7',
    metaDescription: `Flat tyre in Wembley, Neasden or Kilburn? A mobile tyre fitter comes to your car in Brent, 24/7, including event days. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Brent and Wembley',
    intro:
      `Brent's roads change character on event days. When Wembley Stadium or the arena has a crowd in, the roads around Wembley Park, Engineers Way and the Harrow Road can be at a standstill for hours, and a flat tyre in that queue is a different job from one on a quiet Tuesday. We plan for it: on event days we'll tell you if traffic around the stadium is going to slow the fitter down, and suggest somewhere just outside the worst of it to meet if your car can still move. Away from Wembley, our Brent calls come from the North Circular at Neasden and Staples Corner, the A5 Edgware Road through Kilburn and Cricklewood, and the industrial estates of Park Royal. Call us and a fitter is normally dispatched ${dispatchPhrase}.`,
    roads: [
      'A406 North Circular Road',
      'A5 Edgware Road',
      'A404 Harrow Road',
      'A4088 Neasden Lane',
      'Ealing Road, Wembley',
      'Engineers Way',
    ],
    landmarks: ['Wembley Stadium', 'BAPS Shri Swaminarayan Mandir (Neasden Temple)', 'IKEA Wembley (Brent Park)', 'Park Royal'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "There's a match at Wembley and I've got a flat. Can you still get to me?",
        a: 'Yes, but traffic around the stadium can add a lot of time. If the tyre lets you drive slowly, moving even half a mile away from Wembley Park can save a long wait. The dispatcher will suggest where.',
      },
      {
        q: "I'm on the North Circular at Neasden. Is it safe to stop?",
        a: "It's a fast dual carriageway with little verge. Exit at the next junction if you can, or pull into the Brent Park retail area. If you're stuck, get out on the left and stand well back.",
      },
      {
        q: 'Do you come out to Park Royal industrial estates?',
        a: "Yes, including at night. Give us the unit or business name and any gate code so the fitter isn't stuck outside a locked yard.",
      },
    ],
    safetyTip:
      "On event days, crowds walk along roads around Wembley Park that are normally quiet. If you're stopped there, keep hazards on and stay with the car on the pavement side; drivers looking for parking are distracted and pedestrians often step out between cars.",
    hubSlug: 'west-london',
    neighbourSlugs: ['barnet', 'ealing', 'harrow', 'a406-north-circular', 'westminster', 'kensington-and-chelsea', 'camden'],
    m25RangeSlugs: ['j16-j21'],
    serviceSlugs: ['puncture-repair', 'locking-wheel-nut-removal'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'ealing',
    updatedOn: '2026-11-16',
    name: 'Ealing',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Ealing | Mobile Call-Out 24/7',
    metaDescription: `Puncture in Ealing, Southall or Acton? Mobile tyre fitters cover the A40, A406 and Hanger Lane, 24/7. ${fromGbpNote()}Call ${phone} for help.`,
    h1: 'Emergency tyre fitting in Ealing, at your car',
    intro:
      `Hanger Lane gyratory is the junction everyone in Ealing knows, and the one you least want a blowout on. The A40 Western Avenue and the North Circular cross there, and stopping anywhere on the gyratory is dangerous. If a tyre goes as you approach it, keep going slowly to the first side road or the next junction off the A40. Elsewhere in the borough, our calls come from the Uxbridge Road through Ealing Broadway, Acton and Southall, from Greenford and Perivale along the A40 near the Hoover Building, and from the A312 Parkway towards Northolt. We cover every Ealing postcode and the M25 via the A40 and M40 to junction 16. Phone us, tell us where you are, and a fitter is usually dispatched ${dispatchAbout}.`,
    roads: [
      'A40 Western Avenue',
      'A406 North Circular Road (Hanger Lane gyratory)',
      'A4020 Uxbridge Road',
      'A312 The Parkway',
      'A4127 Greenford Road',
      'Horn Lane, Acton',
    ],
    landmarks: ['Hanger Lane gyratory', 'Hoover Building, Perivale', 'Ealing Broadway', 'Pitzhanger Manor and Walpole Park'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My tyre burst on Hanger Lane gyratory. What should I do?',
        a: "Don't stop on the gyratory unless the car won't move. If it will, crawl with hazards on to the nearest exit and a side road. If it won't, stay belted in with hazards on and call 999, because the gyratory is too busy for you to stand beside the car. We'll fit the tyre once you've been moved somewhere safe.",
      },
      {
        q: "I'm on Western Avenue near Perivale. Where's a safe place to meet?",
        a: "The service roads and retail car parks alongside the A40 at Perivale and Greenford are much safer than the main carriageway. Tell us the nearest building or store and we'll meet you there.",
      },
      {
        q: 'Can you come to a street in Ealing with residents-only parking?',
        a: "Yes. The fitter works next to your car wherever it's parked. Keep any permit or visitor voucher on show while the work is done, and tell us if the bay has a time limit.",
      },
    ],
    safetyTip:
      'On the Uxbridge Road through Ealing and Southall, cars park on both sides and buses run constantly. If you have a flat there, pull into a side street rather than stopping in the bus lane. A bus lane stop can also bring a penalty charge.',
    hubSlug: 'west-london',
    neighbourSlugs: ['brent', 'hounslow', 'hillingdon', 'a406-north-circular', 'hammersmith-fulham'],
    m25RangeSlugs: ['j16-j21'],
    serviceSlugs: ['tyre-blowout', 'run-flat-tyres'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'hounslow',
    updatedOn: '2026-12-21',
    name: 'Hounslow',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Hounslow & Chiswick | 24/7',
    metaDescription: `Flat tyre in Hounslow or on the M4 near Heathrow? 24/7 fitters come to your vehicle where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: '24/7 mobile tyre fitting in Hounslow',
    intro:
      `Hounslow runs from Chiswick Roundabout at its eastern tip, where the M4, A4 and North Circular meet, out along the Great West Road and Bath Road to the edge of Heathrow. Our fitters work on hire cars, taxis and private cars around the airport, on driveways in Isleworth and Feltham, and on vans along the Great West Road. We come directly to suitable M4 locations when we can work safely and lawfully. The elevated stretch through Chiswick and Brentford has little room to stop, so tell us the exact location once you are safe. We cover the whole borough, from Chiswick and Brentford to Hanworth. A fitter is typically on the way ${dispatchPhrase} of your call once we confirm the location.`,
    roads: [
      'M4 (junctions 1–3)',
      'A4 Great West Road / Bath Road',
      'A30 Great South West Road',
      'A316 Great Chertsey Road',
      'A315 London Road / Staines Road',
      'A312 Hampton Road West',
    ],
    landmarks: ['Chiswick Roundabout', 'Syon Park', 'Osterley Park', 'Kew Bridge'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "I've got a flat in an airport car park. Can you come to me there?",
        a: "Usually, yes, for public car parks. Some airport and hotel car parks restrict vehicle access, so tell us the car park name and we'll check before the fitter sets off. You may need to meet the fitter at the barrier.",
      },
      {
        q: 'My hire car has a puncture. Can you fit a tyre to it?',
        a: "Physically yes, but check your rental agreement first. Many hire companies want you to use their own roadside service and won't refund outside repairs. If they allow it, ask them which tyre specification they need.",
      },
      {
        q: 'Is the M4 elevated section near Brentford a safe place to stop?',
        a: "This stretch has very little space to stop. If you are stranded in a live lane, call 999 and follow the operator's instructions. Once safe, tell us where the vehicle is. We can attend suitable M4 locations where the fitter can work safely and lawfully.",
      },
    ],
    safetyTip:
      "Chiswick Roundabout has traffic joining from several directions at once. If a tyre goes as you approach it, don't stop on the roundabout itself. Take the first exit with hazards on and find a side road before you get out.",
    hubSlug: 'west-london',
    neighbourSlugs: ['ealing', 'kingston', 'hillingdon', 'richmond', 'hammersmith-fulham', 'spelthorne'],
    m25RangeSlugs: ['j11-j15'],
    serviceSlugs: ['run-flat-tyres', '24-7-emergency-tyre-fitting', 'm4-emergency-tyre-fitting'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'croydon',
    updatedOn: '2026-11-16',
    name: 'Croydon',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Croydon | 24/7 Mobile Fitter',
    metaDescription: `Puncture in Croydon, Purley or Thornton Heath? A mobile tyre fitter comes to you on the A23, A232 or at home, 24/7. ${fromGbpNote()}Call ${phone} now.`,
    h1: 'Emergency mobile tyre fitting in Croydon',
    intro:
      `Croydon's traffic funnels through a few big roads: the A23 Purley Way with its retail parks, the A232 over the Croydon Flyover, Wellesley Road through the town centre, and the A23/A22 junction at Purley Cross. Purley Way is the most common place we're called out to in the borough, often to a retail car park where a driver has noticed the tyre on the way back to the car. That's an easy job: plenty of space and well lit. Wellesley Road and the flyover are harder, with tram crossings and no stopping places, so if the car will move, head off them first. We cover the whole borough from Thornton Heath and Norbury down to Coulsdon and New Addington, with the M25 reached via the A22 and M23. A fitter is usually sent ${dispatchPhrase}.`,
    roads: [
      'A23 Purley Way',
      'A232 (Croydon Flyover / Croydon Road)',
      'A212 Wellesley Road',
      'A235 Brighton Road',
      'A22 Godstone Road',
      'Mitcham Road',
    ],
    landmarks: [
      'East Croydon station',
      'Purley Way retail parks and the former power station chimneys',
      'Croydon University Hospital',
      'Fairfield Halls',
    ],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My tyre went on the Croydon Flyover. Where do I stop?',
        a: "Not on the flyover. If the car will roll, come off at the end and pull into a side street or car park, hazards on. If it won't, stay in the car with your belt on and hazards on, and call 999 if you're blocking a lane.",
      },
      {
        q: "I'm in a Purley Way retail park. Can you fit the tyre in the car park?",
        a: "Yes, it's one of the easiest places for us to work. Tell us the store you're parked near and which part of the car park. The fitter will ring when they arrive.",
      },
      {
        q: 'Do tram lines in central Croydon cause problems?',
        a: "They can. Never stop on or across tram tracks, even briefly, and the fitter won't work near them. If you've stopped near a tram line, move away if you can and tell us; we'll meet you somewhere clear.",
      },
    ],
    safetyTip:
      "Croydon's trams are quiet and come round corners quickly. If your car has stopped anywhere near the tracks, get everyone well away from the rails and, if you can't move the car off them, call 999 straight away.",
    hubSlug: 'south-london',
    neighbourSlugs: ['bromley', 'kingston', 'lambeth', 'sevenoaks', 'merton', 'sutton', 'reigate-and-banstead', 'tandridge'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['puncture-repair', 'locking-wheel-nut-removal'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'bromley',
    updatedOn: '2026-12-20',
    name: 'Bromley',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Bromley & Orpington | 24/7',
    metaDescription: `Flat tyre in Bromley, Orpington or Beckenham? 24/7 mobile tyre fitting on the A21, A232, M25 J4 or your driveway. ${fromGbpNote()}Call ${phone} now.`,
    h1: 'Mobile emergency tyre fitting in Bromley',
    intro:
      `Bromley is London's largest borough by area, and it feels it. Out past Orpington and Biggin Hill the roads are narrow country lanes with no pavements; closer in, Beckenham and Bromley town are busy suburbs. That range is why we ask for a precise location: a postcode, a road name, or the share-location button in our quick-help chat. The A21 runs through the borough from Bromley town past Farnborough towards the M25, and the A232 links Croydon to Orpington. Both are fast enough that a slow puncture can turn into a blowout if you keep driving. On lanes around Downe and Cudham, stop in a gateway or on a verge with good visibility rather than on a bend. We cover the whole borough. A fitter is typically on the way ${dispatchPhrase}.`,
    roads: [
      'A21 Farnborough Way / Hastings Road',
      'A232 Croydon Road / Spur Road',
      'A222 Bromley Road',
      'A224 Court Road',
      'A233 Westerham Road',
      'A20 Sidcup Road',
    ],
    landmarks: [
      'Bromley South station',
      'The Glades shopping centre',
      'Biggin Hill Airport',
      'Crystal Palace Park',
      'Princess Royal University Hospital',
    ],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "I'm on a country lane near Biggin Hill with no postcode. How will you find me?",
        a: 'Use the share-location option in our quick-help chat, or read us the nearest house name and road sign. The fitter will also call you as they get close.',
      },
      {
        q: 'Can you fit a tyre on the A21 near the M25?',
        a: "We come to your vehicle if the location is safe and legal for fitting, including suitable roadside stopping places. If you are stranded in a live lane, call 999 first. Once safe, give us the road, direction and nearest junction so we can check access.",
      },
      {
        q: 'Do you cover Crystal Palace and Penge?',
        a: 'Yes. Crystal Palace Park is inside Bromley borough, and Penge, Anerley and Beckenham are all covered.',
      },
    ],
    safetyTip:
      'On the unlit lanes in the south of the borough, a stopped car is very hard to see after dark. Put your hazards and sidelights on, stand off the road well back from the car (not in front of it), and wear something light if you have it.',
    hubSlug: 'south-london',
    neighbourSlugs: ['croydon', 'greenwich', 'sevenoaks', 'bexley', 'lewisham', 'tandridge'],
    m25RangeSlugs: ['j1a-j5'],
    serviceSlugs: ['tyre-blowout', 'puncture-repair'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'greenwich',
    updatedOn: '2026-12-13',
    name: 'Greenwich',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Greenwich | 24/7 Mobile Help',
    metaDescription: `Puncture in Greenwich, Woolwich or Eltham? Mobile fitters cover the A2, A102 and Blackwall Tunnel approach, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: '24/7 emergency tyre fitting in Greenwich',
    intro:
      `Greenwich is where three river crossings meet south-east London: the Blackwall Tunnel, the newer Silvertown Tunnel from Greenwich Peninsula, and the Woolwich Ferry. The A102 tunnel approach and the A2 towards Kent carry heavy traffic all day, with very little room to stop. If a tyre goes on the A102 near the O2, the safest thing is usually to keep going slowly to the next slip road. Away from the main routes, our Greenwich calls come from Woolwich and Plumstead, the A207 over Shooters Hill, Charlton near The Valley, and Eltham and Kidbrooke along the A20 and A2. We cover the whole borough and the M25 between junctions 1a and 5 via the A2 and A20. ${claim('personAnswers247', 'introDayNight')}, and a fitter is usually dispatched ${dispatchPhrase}.`,
    roads: [
      'A102 Blackwall Tunnel Southern Approach',
      'A2 Rochester Way Relief Road',
      'A206 Woolwich Road',
      'A207 Shooters Hill Road',
      'A205 South Circular Road',
      'A20 Sidcup Road',
    ],
    landmarks: [
      'The O2, Greenwich Peninsula',
      'Royal Observatory and Greenwich Park',
      'Woolwich Ferry',
      'Queen Elizabeth Hospital, Woolwich',
      'Eltham Palace',
    ],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My tyre went on the A102 near the Blackwall Tunnel. What now?',
        a: "If you can, keep moving slowly to the next exit and stop somewhere off the carriageway. If you can't, hazards on, stay belted in and call 999 if you're blocking a lane. Once the car is somewhere safe, call us and we'll come to you.",
      },
      {
        q: "Can you fit a tyre while I'm queuing for the Woolwich Ferry?",
        a: 'Not in the ferry queue itself (the ferry does not run overnight). Ask the ferry staff where you can pull out, then call us with that location. If the tyre has only a slow leak, you may prefer to cross first and have it done on the other side.',
      },
      {
        q: 'Do you cover Thamesmead and Abbey Wood?',
        a: "Yes, both the Greenwich and the Bexley sides. Give us the postcode and we'll send the nearest fitter.",
      },
    ],
    safetyTip:
      "Shooters Hill on the A207 is long and steep. If a tyre fails on the hill, don't try to coast down to the bottom: brake gently to a stop in a side road or parking bay and leave the car in gear (or Park) with the handbrake firmly on.",
    hubSlug: 'east-london',
    neighbourSlugs: ['newham', 'bromley', 'lambeth', 'bexley', 'tower-hamlets', 'lewisham'],
    m25RangeSlugs: ['j1a-j5'],
    serviceSlugs: ['tyre-blowout', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'newham',
    updatedOn: '2026-11-16',
    name: 'Newham',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Newham & Stratford | 24/7',
    metaDescription: `Flat tyre in Stratford, East Ham or Canning Town? Mobile tyre fitting on the A13, A406 and near ExCeL, any hour. ${fromGbpNote()}Call ${phone} to book.`,
    h1: 'Mobile tyre fitting in Newham, 24 hours a day',
    intro:
      `Newham is crossed by some of east London's heaviest freight routes. The A13 runs through Canning Town and Beckton towards the Thames ports, the North Circular finishes at Beckton, and the Silvertown Tunnel now feeds traffic in from Greenwich. Busy event venues add to it: ExCeL London, the London Stadium and Westfield Stratford City all draw big crowds. A puncture on the A13 Newham Way leaves little room to stop, so if you can drive slowly, the retail parks at Beckton or the side roads off the A13 are much safer places for a fitter to work. In Stratford, East Ham, Forest Gate and Plaistow, most of our call-outs are kerbside on residential streets. We cover the whole borough, around the clock, and normally dispatch a fitter ${dispatchPhrase}.`,
    roads: [
      'A13 Newham Way',
      'A406 North Circular (Beckton end)',
      'A118 Stratford High Street',
      'A118 Romford Road',
      'A1020 Royal Albert Way',
      'A112 Prince Regent Lane',
    ],
    landmarks: [
      'London Stadium and Queen Elizabeth Olympic Park',
      'Westfield Stratford City',
      'ExCeL London',
      'London City Airport',
    ],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "I've got a flat after an exhibition at ExCeL. Can you come to the car park?",
        a: "Yes. Tell us which ExCeL car park and the level or bay. On big event days the exit roads get busy, so it's often quicker to stay parked and let us come to you than to drive on a flat.",
      },
      {
        q: 'Is it safe to stop on the A13 through Canning Town?',
        a: "It's a fast, raised dual carriageway in places, with no hard shoulder. If the car moves, take the next exit. If it won't, follow our motorway advice: hazards on, and if you can't get safely behind a barrier, stay belted in and call 999.",
      },
      {
        q: 'Do you cover London City Airport?',
        a: "We can meet you in public car parks around the airport. The airport's own short-stay and drop-off zones have strict rules, so move to a nearby car park or side street first if you can.",
      },
    ],
    safetyTip:
      "Around Stratford and the Olympic Park, many streets have segregated cycle lanes. If you stop, check the lane before opening a door on the kerb side, and don't let the fitter's van or your car block the cycle track.",
    hubSlug: 'east-london',
    neighbourSlugs: ['greenwich', 'redbridge', 'a406-north-circular', 'waltham-forest', 'tower-hamlets', 'barking-and-dagenham', 'hackney'],
    m25RangeSlugs: ['j28-j31'],
    serviceSlugs: ['puncture-repair', 'tyre-blowout'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },
  {
    slug: 'kingston',
    updatedOn: '2026-11-16',
    name: 'Kingston upon Thames',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Kingston upon Thames | 24/7',
    metaDescription: `Puncture in Kingston, Surbiton or Chessington? A mobile tyre fitter comes to your car on the A3, A240 or at home. 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Emergency tyre fitting in Kingston upon Thames',
    intro:
      `The A3 Kingston Bypass is the road that defines this borough for drivers: a fast dual carriageway with the Tolworth junction and the Hook underpass, carrying traffic between central London and the M25 at Wisley. A blowout there needs the same care as a motorway. Come off at the next junction if the car allows, or stop as far left as possible and get out on the verge side. Off the A3, Kingston is a mix of town-centre one-way streets around the Bentall Centre and quiet residential roads in Surbiton, New Malden and Chessington. We also get summer call-outs near Chessington World of Adventures, where traffic queues on the A243 on busy days. A fitter is usually dispatched ${dispatchPhrase}, and the M25 at junctions 9 and 10 is covered too.`,
    roads: [
      'A3 Kingston Bypass',
      'A240 Kingston Road / Ewell Road',
      'A243 Hook Road',
      'A307 Portsmouth Road',
      'A308 (Kingston Bridge)',
      'A238 Coombe Road',
    ],
    landmarks: ['Kingston Bridge', 'Bentall Centre', 'Chessington World of Adventures', 'Kingston Hospital'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My tyre went in the Hook underpass on the A3. What should I do?',
        a: "Don't stop in the underpass if the car can still move. Carry on slowly to the next slip road with hazards on. If it's stopped, stay belted in, keep hazards on and call 999, as there's nowhere safe to stand. We'll come once you're off the A3.",
      },
      {
        q: "Can you reach me in Kingston town centre's one-way system?",
        a: 'Yes. If you can, pull into a car park or side street off the one-way system so the fitter can work without blocking a lane. Tell us the car park name and level.',
      },
      {
        q: "I'm in the Chessington World of Adventures car park with a flat. Can you help?",
        a: 'Usually, yes. Tell us which car park zone you are in. On busy days the A243 queues can slow the fitter down, and the dispatcher will tell you if so.',
      },
    ],
    safetyTip:
      "The A3's slip roads at Tolworth and Hook are short. If you're limping off on a damaged tyre, signal early, move left in plenty of time and keep your speed low; don't brake hard on the slip road itself.",
    hubSlug: 'south-london',
    neighbourSlugs: ['hounslow', 'croydon', 'lambeth', 'richmond', 'merton', 'sutton', 'elmbridge', 'epsom-and-ewell'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['run-flat-tyres', 'motorway-m25-callout'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },

  {
    slug: "redbridge",
    updatedOn: '2026-11-16',
    name: "Redbridge",
    kind: 'borough',
    title: "Mobile Tyre Fitting Redbridge | Ilford and Fairlop",
    metaDescription: `Flat tyre in Redbridge? Mobile fitting around Ilford, Cranbrook Road and Fairlop Waters, at home or where safely parked. ${fromGbpNote()}Call ${phone}.`,
    h1: "Mobile tyre fitting across Redbridge",
    intro: "Redbridge tyre calls need a more precise location than a park name or an A-road number. Valentines Park is on Cranbrook Road, while Fairlop Waters Country Park has its visitor address on Forest Road in Barkingside. For a flat near Redbridge Town Hall, give your actual parking position on or near Ilford High Road: the venue has no on-site parking. These are different arrival points, and telling us the entrance or bay helps us plan access before sending a van. We cover the borough for puncture assessment and replacement tyres, including homes and legally parked vehicles. Cranbrook Road is the A123; Eastern Avenue carries the A12 and Woodford Avenue the A1400. When you call, describe any barrier or parking restriction and have your tyre size ready if you can read it without entering traffic.",
    roads: ["Cranbrook Road (A123)", "Eastern Avenue (A12)", "Woodford Avenue (A1400)", "High Road, Ilford (A118)", "Chigwell Road (A113)"],
    landmarks: ["Valentines Park", "Fairlop Waters Country Park", "Redbridge Town Hall"],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "Which Valentines Park entrance should I give when booking tyre help?",
        a: "Tell us the road beside your car, not just the park name. The visitor address is Cranbrook Road, but we need your parked position and a map pin to identify the approach. If you are in a car park, include its entrance and any barrier details.",
      },
      {
        q: "Can you arrange tyre fitting at Fairlop Waters Country Park?",
        a: "Call with the Forest Road entrance, car park and bay where your vehicle is standing. Fairlop Waters parking uses RingGo and does not accept cash; check the posted terms and any permission needed for a service van. Accessible walking paths do not establish vehicle access, so the fitter must confirm a suitable working position.",
      },
      {
        q: "Is there a Town Hall car park where I can meet the fitter?",
        a: "Redbridge Town Hall has no on-site parking. Its address is 128–142 High Road, Ilford, and the council describes nearby pay-and-display parking as limited. Give us your existing location rather than driving on a flat tyre to search for a space. We will assess whether work is possible there.",
      },
    ],
    safetyTip: "On Eastern Avenue or another through route, do not step into traffic to photograph the tyre. If you are safely parked off the road, leave enough room around the wheel for an assessment; hazards do not override stopping restrictions. If anyone is in immediate danger, call 999 first. Contact us once you are somewhere safe.",
    hubSlug: "east-london",
    neighbourSlugs: ["newham", "a406-north-circular", "havering", "epping-forest", "waltham-forest", "barking-and-dagenham"],
    m25RangeSlugs: ["j28-j31"],
    serviceSlugs: ["puncture-repair", "24-7-emergency-tyre-fitting"],
    factChecked: { by: 'OSM borough-area checks and primary council/operator review, 2026-11-16', date: '2026-11-16', source: 'OSM' },
  },
  {
    slug: "hillingdon",
    updatedOn: '2026-12-21',
    name: "Hillingdon",
    kind: 'borough',
    title: "Mobile Tyre Fitting Hillingdon | Uxbridge to Ruislip",
    metaDescription: `Tyre trouble in Hillingdon? Mobile fitters cover Uxbridge, Ruislip and Pield Heath Road, with access checked first. ${fromGbpNote()}Call ${phone}.`,
    h1: "Mobile tyre help in Hillingdon and Ruislip",
    intro: "A flat at Hillingdon Hospital presents a different access problem from one beside Ruislip Lido. The hospital is on Pield Heath Road and its parking is limited, so a car park name and bay are more useful than the hospital postcode alone. At the lido, Reservoir Road leads towards separate parking areas: Willow Lawn and the main lido car park are council operated, while the Waters Edge pub parking has its own terms. Our Hillingdon coverage also includes vehicles near the Battle of Britain Bunker on Wren Avenue and residential addresses across the borough. Tell us whether you need a replacement or have a puncture for inspection, then describe the space beside the affected wheel. Cowley Road, Long Lane and West End Road provide further location references; the exact stretch matters when we plan the approach.",
    roads: ["Cowley Road (A408 section)", "Long Lane (A437 section)", "West End Road (A4180)", "Pield Heath Road", "Reservoir Road"],
    landmarks: ["Ruislip Lido", "Hillingdon Hospital", "Battle of Britain Bunker"],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "What information helps with a flat at Hillingdon Hospital?",
        a: "Give the car park or entrance, bay number and any access control on the Pield Heath Road site. The NHS warns that parking is limited. Keep hospital routes clear and tell the parking or security team if your vehicle is obstructing access; the fitter needs permission and sufficient room before work can begin.",
      },
      {
        q: "Are all the parking areas at Ruislip Lido interchangeable?",
        a: "No. Willow Lawn and the main lido car park are council operated; the Waters Edge pub car park is separate and for pub customers. Name the area you are actually in and read its current entry terms. Do not move a damaged tyre between car parks simply to meet the van.",
      },
      {
        q: "Where should I direct a fitter near the Battle of Britain Bunker?",
        a: "Use the Wren Avenue visitor address and your precise vehicle position, with a pin if possible. Tell us whether you are inside the visitor car park or on a surrounding road. Bunker admission does not give a service van permission to enter or carry out tyre work, so site access must be checked.",
      },
    ],
    safetyTip: "At the Pield Heath Road hospital site, protect ambulance and pedestrian access while you report the breakdown. Do not jack the car in an access lane or ask the van to block a crossing. Stay in a safe waiting place and let site staff and the fitter agree the working position.",
    hubSlug: "west-london",
    neighbourSlugs: ["harrow", "ealing", "hounslow", "slough", "beaconsfield-gerrards-cross"],
    m25RangeSlugs: ["j11-j15", "j16-j21"],
    serviceSlugs: ["run-flat-tyres", "puncture-repair", "m4-emergency-tyre-fitting"],
    factChecked: { by: 'OSM borough-area checks and primary council/operator review, 2026-11-16', date: '2026-11-16', source: 'OSM' },
  },
  {
    slug: "harrow",
    updatedOn: '2026-11-16',
    name: "Harrow",
    kind: 'borough',
    title: "Mobile Tyre Fitting Harrow | Hill, Manor and Pinner",
    metaDescription: `Flat tyre in Harrow, Pinner or near Harrow School? Mobile tyre help with the right entrance and a safe working space. ${fromGbpNote()}Call ${phone}.`,
    h1: "Mobile tyre fitting for Harrow and Pinner",
    intro: "Harrow School on the Hill and Harrow High School are different destinations, so naming the school correctly matters when arranging tyre help. Harrow School lists its general visitor parking at the bottom of Garlands Lane, with a steep walk back to High Street; admissions parking uses Football Lane instead. A pin for the vehicle avoids sending a fitter to the wrong entrance. Elsewhere, Headstone Manor Park has access points on Pinner View, Headstone Lane and Parkside Way, while Pinner Memorial Park can be approached from Chapel Lane, Marsh Road, West End Avenue or West End Lane. We arrange mobile fitting throughout Harrow, from a puncture outside your home to a replacement in an authorised car park. Tell us about slopes, gates and the clearance around the wheel before we agree where the work can take place.",
    roads: ["Pinner Road (A404)", "Northolt Road (A312)", "Uxbridge Road (A410)", "Station Road (A409)", "Kenton Road (A4006)"],
    landmarks: ["Harrow School", "Headstone Manor", "Pinner Memorial Park"],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "What location should I give for tyre help at Harrow School?",
        a: "Confirm that you mean Harrow School on the Hill, then identify High Street, Garlands Lane or Football Lane as appropriate. General parking and admissions use different approaches. Tell us if the car stands on a gradient; do not drive downhill on a damaged tyre to make the meeting easier.",
      },
      {
        q: "Can you locate a car near Headstone Manor without a postcode?",
        a: "A map pin and the road beside the vehicle help. The council lists Pinner View, Headstone Lane and Parkside Way as park access points, but these do not all establish a driving route. Describe your parking space and any gate rather than asking the fitter to enter along a footpath.",
      },
      {
        q: "What should I check when waiting near Pinner Memorial Park?",
        a: "Name the Chapel Lane, Marsh Road, West End Avenue or West End Lane side, and give the actual bay or car park. Harrow controlled parking zones have entry signs and separate bay restrictions. Check those signs and any site terms; a park entrance is not permission to park or carry out repairs.",
      },
    ],
    safetyTip: "Harrow School describes a steep route between Garlands Lane and High Street. If your car is on a slope, report that before the fitter sets off and leave the wheel change to a professional assessment. A school visitor space or park entrance alone does not establish a level, authorised working area.",
    hubSlug: "north-london",
    neighbourSlugs: ["hillingdon", "brent", "barnet", "dacorum", 'watford'],
    m25RangeSlugs: ["j16-j21"],
    serviceSlugs: ["locking-wheel-nut-removal", "tyre-blowout"],
    factChecked: { by: 'OSM borough-area checks and primary council/operator review, 2026-11-16', date: '2026-11-16', source: 'OSM' },
  },
  {
    slug: "lambeth",
    updatedOn: '2026-11-16',
    name: "Lambeth",
    kind: 'borough',
    title: "Mobile Tyre Fitting Lambeth | Oval to Herne Hill",
    metaDescription: `Need a mobile tyre fitter in Lambeth? Help near the Oval, Brixton and Herne Hill, with access checked first. ${fromGbpNote()}Call ${phone}.`,
    h1: "Mobile tyre fitting around Lambeth",
    intro: "Lambeth landmarks can identify the neighbourhood while still leaving several possible approaches to a stranded car. At the Kia Oval, major match days bring road closures around Kennington and Oval, and the ground offers no general match-day parking. Give us the street where the vehicle stands rather than a stadium gate alone. Brixton Village has its visitor address on Coldharbour Lane, with other entrances described on Atlantic Road, Popes Road and Brixton Station Road; those market entrances are not routes for a fitting van. Farther south, Brockwell Park is a hilly site with its council address on Norwood Road in Herne Hill. We cover Lambeth for mobile tyre replacement and puncture assessment. Your exact position, tyre size and any access restriction let us discuss a workable plan without asking you to drive a damaged tyre elsewhere.",
    roads: ["Brixton Road (A23)", "Clapham Road (A3)", "Kennington Park Road (A3)", "Norwood Road (A215)", "South Lambeth Road (A203)"],
    landmarks: ["Brockwell Park", "Kia Oval", "Brixton Village"],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "Can an Oval match affect the route to my car?",
        a: "Yes. The ground operator warns that major match-day closures can affect side streets around Kennington and Oval. Report the vehicle location and any signed closure when you call. Alec Stewart Gate is at the Vauxhall end and Hobbs Gate at the Pavilion end, but a gate name alone does not establish road access.",
      },
      {
        q: "Which entrance should I use to describe a flat near Brixton Village?",
        a: "Tell us the actual road and parking position. The market lists Coldharbour Lane, Atlantic Road, Popes Road and Brixton Station Road access, with walking directions via Electric Avenue and Electric Lane. We need the location of the car outside the covered market, plus any restriction affecting the van, rather than a shop name alone.",
      },
      {
        q: "Can a tyre be changed inside Brockwell Park?",
        a: "Do not assume that park access includes a service vehicle. Brockwell Park has ponds, a walled garden and a hilly landscape; its normal public hours begin at 7.30am and finish before sunset. Give the position of your car and obtain any site permission required. The fitter must assess the surface and access before agreeing to work.",
      },
    ],
    safetyTip: "Around the Oval, follow signed match-day closures and never enter a closed street to shorten the approach. At a covered market such as Brixton Village, keep pedestrian entrances clear. If the car is already stranded, describe its position from somewhere safe instead of moving it onto a pavement or walking into traffic.",
    hubSlug: "south-london",
    neighbourSlugs: ["croydon", "greenwich", "kingston", "wandsworth", "merton", "westminster", "southwark"],
    m25RangeSlugs: ["j6-j10"],
    serviceSlugs: ["24-7-emergency-tyre-fitting", "puncture-repair"],
    factChecked: { by: 'OSM borough-area checks and primary council/operator review, 2026-11-16', date: '2026-11-16', source: 'OSM' },
  },

  {
    slug: 'richmond',
    updatedOn: '2026-11-16',
    name: 'Richmond',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Richmond | Twickenham & Kew',
    metaDescription: `Flat tyre in Richmond, Twickenham or Kew? Mobile tyre fitting at your car, with event-day and park access checked. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Richmond and Twickenham',
    intro:
      'Richmond upon Thames tyre calls often turn on where the car is parked rather than which road it came along. On big event days at Allianz Stadium, Twickenham, the council runs the Twickenham Event Zone, a one-day controlled parking zone, and temporary road closures can affect Rugby Road, Whitton Road and London Road before and after the event. Inside Richmond Park, visitors can drive between Richmond Gate and Kingston Gate, but other park roads provide access to the car parks only. Car parking in Richmond Park is free of charge, yet a park car park is not automatically somewhere a van may work. Across the river, Marble Hill has its address on Richmond Road in Twickenham. We cover the borough from Kew and Sheen to Teddington and Hampton for punctures and replacement tyres. Give us the street, car park or gate nearest the wheel, plus the tyre size if you can read it safely.',
    roads: ['Great Chertsey Road (A316)', 'Upper Richmond Road (A205)', 'Kew Road (A307)', 'Staines Road, Twickenham (A305)', 'London Road, Twickenham (A310)'],
    landmarks: ['Allianz Stadium, Twickenham', 'Richmond Park', 'Marble Hill Park', 'Royal Botanic Gardens, Kew'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Will a Twickenham event day affect getting a fitter to my car?',
        a: 'It can. On large event days the council signs Zone R at its entry points and may close roads around the stadium for a while before kick-off and after the final whistle. Tell us your street and any closure sign you can see, and we will plan an approach that avoids the closed roads.',
      },
      {
        q: 'Can you change a tyre in a Richmond Park car park?',
        a: 'Tell us which car park you are in, for example Pembroke Lodge, Sheen Gate or Kingston Gate, and where the car stands. Vehicle gates close at dusk, so ring early if you are inside the park late in the day. The fitter checks the surface and space first, and Royal Parks rules still apply.',
      },
      {
        q: 'I have a flat near Kew or on the A316. Where should I wait?',
        a: 'If the car will roll slowly, leave the Great Chertsey Road for a side street or a car park rather than stopping on the dual carriageway. Near Kew, give us the road name, such as Kew Road, and the nearest gate or junction. Call 999 if the car is stuck somewhere dangerous.',
      },
    ],
    safetyTip:
      'Around Allianz Stadium on event days, crowds walk in the road near the closures. Never inspect a tyre where stewards are marshalling pedestrians; wait until signs or stewards let the car move, or ring us from the pavement with the exact street. Hazard lights do not make it acceptable to stop in a closed road.',
    hubSlug: 'west-london',
    neighbourSlugs: ['hounslow', 'kingston', 'hammersmith-fulham', 'spelthorne', 'wandsworth'],
    m25RangeSlugs: ['j11-j15'],
    serviceSlugs: ['run-flat-tyres', 'puncture-repair'],
    factChecked: { by: 'OSM borough-area checks and primary council/operator review, 2026-11-16', date: '2026-11-16', source: 'OSM' },
  },
  {
    slug: 'hammersmith-fulham',
    updatedOn: '2026-11-16',
    name: 'Hammersmith & Fulham',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Hammersmith & Fulham | W6 & SW6',
    metaDescription: `Flat tyre in Hammersmith, Fulham or White City? Mobile tyre fitting, with bridge and car park access planned. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Hammersmith and Fulham',
    intro:
      'Hammersmith and Fulham sits between the A40 Westway and the Thames, and several of its best-known places change how a fitter reaches you. Hammersmith Bridge is closed to motor traffic, with its main carriageway open for pedestrians and cyclists, so a car stranded on the Barnes side is not a short hop from Hammersmith for our van. At White City, Westfield London parking is split across car parks A, B and C, and the entrance routes are the West Cross Route and Holland Park roundabout or Wood Lane. Charing Cross Hospital is on Fulham Palace Road, a busy A219 route where ambulances need a clear kerb. We cover W6, W12, W14 and SW6 for puncture checks, replacement tyres and locking wheel nut removal. Tell us the street, or the car park, level and bay, and anything that blocks access to the wheel.',
    roads: ['A4 Hammersmith Flyover', 'A40 Westway', 'A3220 West Cross Route', 'A315 Hammersmith Road', 'A219 Fulham Palace Road', 'A217 Wandsworth Bridge Road'],
    landmarks: ['Westfield London', 'Charing Cross Hospital', 'Craven Cottage', 'Eventim Apollo', 'Hammersmith Bridge'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Can you reach me in a Westfield London car park?',
        a: 'Usually. Tell us whether you are in car park A, B or C, plus the level and bay, and we will check the height restriction before the fitter drives in. If the van cannot enter, we will agree a meeting spot near the barrier. Do not drive round the ramps on a flat to find us.',
      },
      {
        q: 'My car is on the Barnes side of Hammersmith Bridge. Does that change anything?',
        a: 'Yes. With the bridge shut to cars, the van has to cross the river elsewhere, such as Putney Bridge, so tell us which bank you are on. Give the road name and a map pin rather than just saying you are near the bridge.',
      },
      {
        q: 'Is the Hammersmith Flyover a safe place to stop?',
        a: 'No. The A4 flyover is an elevated dual carriageway, so do not stop on it to look at a tyre if the car will still move. Carry on to the next exit and a side road. If the car will not move, switch on your hazards, get out on the side away from traffic if it is safe, and call 999.',
      },
    ],
    safetyTip:
      'On Fulham Palace Road near the hospital, keep ambulance routes and bus stops clear. If a tyre fails there, ease off the main road into a side street if the car can manage it, then wait on the pavement away from traffic. Hazard lights never excuse stopping where you obstruct emergency vehicles.',
    hubSlug: 'west-london',
    neighbourSlugs: ['ealing', 'hounslow', 'richmond', 'wandsworth', 'kensington-and-chelsea'],
    m25RangeSlugs: ['j11-j15'],
    serviceSlugs: ['puncture-repair', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM borough-area checks and primary council/operator review, 2026-11-16', date: '2026-11-16', source: 'OSM' },
  },
  {
    slug: 'slough',
    updatedOn: '2026-12-21',
    name: 'Slough',
    outsideLondon: true,
    kind: 'borough',
    title: 'Mobile Tyre Fitting Slough | Langley & the M4',
    metaDescription: `Flat tyre in Slough, Langley or on the M4? A mobile fitter comes to your vehicle where it is safe and lawful to fit. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Slough and Langley',
    intro:
      'Slough is in Berkshire, west of London, and many of our calls here start on the M4. On the stretch between junctions 3 and 12 the hard shoulder has been converted to a traffic lane, and National Highways says places to stop include retained sections of hard shoulder and junction slip roads as well as emergency areas. Once safe, give us your exact location. We fit tyres at the vehicle, including on suitable sections of the M4 where the fitter can work safely and lawfully. We follow any traffic protection and access requirements from the authorities. In town, Slough Ice Arena is on Montem Lane, and its operator warns that ice arena on-site parking is limited, with overflow at Herschel Car Park. Slough station has its address on Brunel Way. Those names help us find you, but your exact bay or kerb matters more. We cover SL1 and SL2 for punctures and replacement tyres.',
    roads: ['M4', 'A4 Bath Road', 'A355 Tuns Lane', 'A332 Windsor Road', 'A412 Uxbridge Road'],
    landmarks: ['Slough Ice Arena', 'Observatory Shopping Centre', 'Salt Hill Park', 'Upton Court Park', 'Slough station'],
    etaText: `${dispatch} ${townArrival}`,
    faqs: [
      {
        q: 'I have a puncture on the M4 near Slough. What should I do?',
        a: 'If stranded in a live lane, call 999 and follow the operator’s instructions. Once safe, call us with your junction, direction and exact stopping place. If the fitter can work safely and lawfully where you are, including on a suitable hard shoulder, we come straight to your vehicle.',
      },
      {
        q: 'Can you meet me at the Observatory Shopping Centre or Slough Ice Arena?',
        a: 'Tell us the car park and the level or bay. At the ice arena, spaces can fill up, so if you have moved to an overflow car park, name it. The fitter needs room beside the wheel, and in a private car park the operator’s terms still apply.',
      },
      {
        q: 'Do you cover Langley and Colnbrook as well as Slough town centre?',
        a: 'Yes, the whole borough, including Langley and Colnbrook in the east. Give the road name and a nearby landmark, because the A4 here is called Bath Road in one place and London Road in another, and a pin removes any doubt.',
      },
    ],
    safetyTip:
      'Off the M4 in Slough, wait in a car park or quiet side street rather than on a slip road or the Bath Road kerb. Hazard lights do not make it legal to stop where you would block traffic. Anyone in danger should ring 999 before anything else; phone us once everyone is clear of the road.',
    hubSlug: 'west-london',
    neighbourSlugs: ['hillingdon', 'spelthorne', 'windsor-and-maidenhead', 'beaconsfield-gerrards-cross'],
    m25RangeSlugs: ['j11-j15'],
    serviceSlugs: ['motorway-m25-callout', 'puncture-repair', 'm4-emergency-tyre-fitting'],
    factChecked: { by: 'OSM borough-area checks and primary council/operator review, 2026-11-16', date: '2026-11-16', source: 'OSM' },
  },
  {
    slug: 'spelthorne',
    updatedOn: '2026-12-20',
    name: 'Spelthorne',
    outsideLondon: true,
    kind: 'borough',
    title: 'Mobile Tyre Fitting Spelthorne | Staines & Sunbury',
    metaDescription: `Flat tyre near Staines or Sunbury on the M25 or M3? Mobile tyre fitting at your vehicle where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Spelthorne, from Staines to Shepperton',
    intro:
      'Spelthorne is a Surrey borough south-west of London, covering Staines-upon-Thames, Ashford, Sunbury-on-Thames, Shepperton and Stanwell. The M25 passes Staines and the M3 begins at Sunbury Cross. We come to your vehicle on either motorway where a fitter can safely and lawfully work. In Staines, two Elmsleigh car parks are accessible from South Street, and the shopping centre points out that the car parks are not managed by the shopping centre: the council runs them, so its signs set the rules. Spelthorne Borough Council also says no lorry parking is permitted in any of its car parks. Manor Park car park in Shepperton has the postcode TW17 9JT, and Kempton Park is on Staines Road East in Sunbury on Thames. Give us the junction and direction, car park, street or postcode. Share the tyre size if you already know it or can check from a safe place.',
    roads: ['M25 near Staines', 'M3 (junction 1, Sunbury Cross)', 'A30 Staines By-Pass', 'A308 Staines Road West', 'Country Way (A316)', 'A244 Windmill Road'],
    landmarks: ['Elmsleigh Shopping Centre', 'Kempton Park Racecourse', 'Shepperton Studios'],
    etaText: `${dispatch} ${townArrival}`,
    faqs: [
      {
        q: "I've come off the M25 or M3 with a flat. Where in Spelthorne should I wait?",
        a: 'Somewhere off the main road where the car is legally parked and you can stand clear of traffic: a council car park, a retail car park with the owner’s agreement, or a quiet residential street. Avoid the Sunbury Cross roundabout and the Staines By-Pass. Tell us the exact spot and we will plan the approach.',
      },
      {
        q: 'Can a fitter work in the Elmsleigh car parks in Staines?',
        a: 'Tell us whether you are in the multi-storey or the surface car park, plus the level and bay. The council sets the terms there, and the fitter needs enough clear space beside the wheel before starting.',
      },
      {
        q: 'Do you cover Ashford, Stanwell and Shepperton too?',
        a: 'Yes, the whole borough, across TW15 to TW19. In Shepperton, a council car park such as Manor Park is easier to describe than a riverside lane. Around Kempton Park, give us the road or gate you are on rather than just the racecourse name.',
      },
    ],
    safetyTip:
      'At Sunbury Cross, the M3 meets the A316 and A308. If you are stranded in a live lane, call 999. Once safe, tell us the road and direction so we can check whether your vehicle is in a location where we can safely and lawfully fit a tyre.',
    hubSlug: 'west-london',
    neighbourSlugs: ['hounslow', 'richmond', 'slough', 'windsor-and-maidenhead', 'runnymede', 'elmbridge'],
    m25RangeSlugs: ['j11-j15'],
    serviceSlugs: ['motorway-m25-callout', 'tyre-blowout'],
    factChecked: { by: 'OSM borough-area checks and primary council/operator review, 2026-11-16', date: '2026-11-16', source: 'OSM' },
  },

  // ───────────── Pilot district pages (L4, 2026-11-24) ─────────────
  {
    slug: 'sevenoaks',
    updatedOn: '2026-12-20',
    name: 'Sevenoaks',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Sevenoaks | Swanley & Otford',
    metaDescription: `Flat tyre near Sevenoaks, Swanley or M25 junction 5? A mobile fitter comes to your vehicle where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Sevenoaks, Swanley and Otford',
    intro:
      'Sevenoaks is a Kent town south-east of M25 junction 5, where the A21 Sevenoaks Bypass and the M26 meet the motorway. Further out, the A25 runs west towards Westerham and the A225 runs north through Otford towards Dartford. Car park limits matter to a fitter: the Sevenoaks Town car park has a maximum headroom clearance of 2.1 metres, so a van may not fit inside. Suffolk Way has 221 short stay spaces and Bradbourne car park has 420 spaces, which is why a bay or row number helps. Away from the centre, Park Road car park in Swanley has 34 spaces and Otford Village Car Park has 122 spaces. Tell us the car park or road, the nearest junction and the tyre size if you can read it from the pavement side.',
    roads: [
      'M25 junction 5 (A21 and M26)',
      'A21 Sevenoaks Bypass',
      'A25 Westerham Road',
      'A225 Otford Road',
      'A224 London Road',
      'A20 Swanley By-pass',
    ],
    landmarks: ['Knole House and Knole Park', 'Sevenoaks station', 'Swanley Park', 'Otford station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'I have a flat on the A21 Sevenoaks Bypass. Where should I wait?',
        a: 'If the car will still roll, ease off, indicate and leave at the next junction, then stop in a side road or car park. A fast dual carriageway is no place to change a wheel, so do not try. If you cannot move, hazards on, belts on, and ring 999 for the police. Once you are clear, call us with the road name and the last junction you passed.',
      },
      {
        q: 'Can a fitter work in a Sevenoaks town-centre car park?',
        a: 'Often, but the car park decides. The Sevenoaks Town car park has a maximum headroom clearance of 2.1 metres, which a van may not clear, while Suffolk Way has 221 short stay spaces on a fixed maximum stay. Tell us which one you are in and the bay, and we will agree where the work can safely happen.',
      },
      {
        q: 'Do you cover Swanley and Otford as well as Sevenoaks itself?',
        a: 'Yes, the Sevenoaks district including Swanley and Otford. Park Road car park in Swanley has 34 spaces and Otford Village Car Park has 122 spaces, so say which one you mean and where in it you are parked. For a roadside stop, the road name and house number opposite are better than a postcode.',
      },
    ],
    safetyTip:
      'On the A21 bypass and the quicker stretches of the A25 and A225 there is rarely room to pull over safely. If a tyre fails, hold your line, indicate early and aim for a side road or car park instead of the verge. Anyone in danger should ring 999 first, and phone us once everybody is clear of the carriageway.',
    hubSlug: 'south-london',
    neighbourSlugs: ['bromley', 'croydon', 'tandridge', 'gravesham', 'dartford', 'maidstone'],
    m25RangeSlugs: ['j1a-j5'],
    serviceSlugs: ['puncture-repair', 'tyre-blowout'],
    factChecked: { by: 'OSM checks and primary council review, 2026-11-24', date: '2026-11-24', source: 'OSM' },
  },
  {
    slug: 'epping-forest',
    updatedOn: '2026-12-20',
    name: 'Epping Forest',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Epping Forest | Loughton & Epping',
    metaDescription: `Flat tyre near Epping or on the M25 or M11? A mobile fitter comes to your vehicle where it is safe and lawful to fit. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Epping Forest, Loughton and Waltham Abbey',
    intro:
      'Epping Forest is the Essex district north-east of London, taking in Epping, Loughton, Waltham Abbey and the forest itself. The M25 meets the A121 at junction 26 and the M11 at junction 27, and between the two it passes through the Bell Common Tunnel near Epping. Parking is split between owners. The council runs the Cottis Yard multi-storey car park, CM16 4BL, and in Waltham Abbey it runs council car parks at Cornmill, Darby Drive and Quaker Lane. On-street parking in the Epping Forest district is the responsibility of the North Essex Parking Partnership, so kerbside rules are not the district council’s. Give us the car park or road name, which way you were heading and the nearest junction, and a fitter will plan the approach from there.',
    roads: [
      'M25 junction 26 (A121, Waltham Abbey)',
      'M25 junction 27 (M11)',
      'A121 Honey Lane',
      'A104 Epping New Road',
      'A414 Chelmsford Road',
      'A1168 Chigwell Lane',
      'B194 Abbey View',
    ],
    landmarks: ['Waltham Abbey Gatehouse', 'Royal Gunpowder Mills', 'High Beach', 'Loughton station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre failed on the M25 or M11 near Epping. What now?',
        a: 'If you are stranded in a live lane, call 999 and follow the operator’s instructions. Once safe, tell us your junction, direction and where the vehicle has stopped. We come directly to suitable motorway locations where we can work safely and lawfully, with any traffic protection or permission the authorities require.',
      },
      {
        q: 'Can you meet me in a car park on the forest land?',
        a: 'Often yes. The car park gates across the Forest are opened manually by staff, and the City of London warns that car parks can close at short notice, for example in high winds. So tell us the car park, and if it is late, we will say plainly whether the work can happen there or somewhere safer nearby.',
      },
      {
        q: 'Where do I wait in Waltham Abbey town?',
        a: 'Waltham Abbey Gardens has its car park off the roundabout on the B194 at the junction of Abbey View and Crooked Mile, and English Heritage says it does not manage that car park. Name the one you are in, or the street, and mention if you are near the Gatehouse so we can find the entrance.',
      },
    ],
    safetyTip:
      'Do not wait in a live lane of the A121, A104 or A414 for us to arrive. If the car will roll, move to a car park or side road, switch the hazards on and stand well clear of the carriageway behind a barrier or fence. Anyone in danger should call 999 before anything else.',
    hubSlug: 'east-london',
    neighbourSlugs: ['havering', 'redbridge', 'enfield', 'waltham-forest', 'harlow'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['run-flat-tyres', 'motorway-m25-callout'],
    factChecked: { by: 'OSM checks and primary council/operator review, 2026-11-24', date: '2026-11-24', source: 'OSM' },
  },
  {
    slug: 'havering',
    updatedOn: '2026-11-24',
    name: 'Havering',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Havering | Romford & Upminster',
    metaDescription: `Flat tyre in Romford, Upminster or Hornchurch? A mobile fitter comes to your car in Havering, 24/7, once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Havering, from Romford to Upminster',
    intro:
      'Havering is the outer London borough on the Essex border, so a flat can happen anywhere from the Romford ring road to a lane near Upminster. The A12 Colchester Road and the A127 meet at the Gallows Corner flyover, and the A13 and A1306 New Road run through the south. Romford Market is open every Wednesday, Friday and Saturday, which changes what is easy to reach in the town centre. Car access to Queen’s Hospital is through the main entrance on Rom Valley Way. On the M25 the hospital’s directions use junction 28 (A12) for the A125, or junction 29 (A127) for the A118. Tell us the road, the nearest junction or the car park and level, and we will plan the approach with you on the phone.',
    roads: [
      'A12 Colchester Road',
      'A127 Southend Arterial Road (Gallows Corner)',
      'A1251 Romford ring road (Mercury Gardens)',
      'A125 Waterloo Road',
      'A13 and A1306 New Road (south Havering)',
      'M25 junctions 28 and 29',
    ],
    landmarks: ['Romford Market', 'Queen’s Hospital', 'Bedfords Park', 'Upminster Windmill'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'I have a flat near Gallows Corner. Where should I stop?',
        a: 'Not on the flyover or its slip roads. If the car will roll, indicate early and head for a side road or the retail park car park near the junction, and wait there away from the kerb. If it will not move, stay belted in with hazards on and ring 999. When you are somewhere safe, tell us which road you came from.',
      },
      {
        q: 'Can you meet me at Queen’s Hospital?',
        a: 'Yes, once you are parked. Car access is through the main entrance on Rom Valley Way, and the multi-storey car park is operated by automatic number plate recognition, so you pay at the machines when leaving. Tell us the level or area, and whether you are a Blue Badge holder in the car park at the front.',
      },
      {
        q: 'Do you reach Upminster and Bedfords Park as well as Romford?',
        a: 'Yes, across the whole borough. There is no car parking at Windmill Field, the site of Upminster Windmill, but across the road, on the opposite side of St Mary’s Lane, is the car park for Upminster Park. At Bedfords Park there is a free car park at the Broxhill Road entrance, closed approximately at dusk, so tell us if it is getting dark.',
      },
    ],
    safetyTip:
      'Around Gallows Corner and the Romford ring road, lanes split fast and traffic is heavy. If a tyre goes, hold your lane, signal early and head for a side road or retail car park instead of stopping on a flyover or the ring road. If you cannot, stay belted in with the hazards on and ring 999.',
    hubSlug: 'east-london',
    neighbourSlugs: ['redbridge', 'epping-forest', 'barking-and-dagenham', 'thurrock'],
    m25RangeSlugs: ['j28-j31'],
    serviceSlugs: ['tyre-blowout', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'OSM checks and primary council/NHS review, 2026-11-24', date: '2026-11-24', source: 'OSM' },
  },

  // ───────────── Round 3, batch 1 (2026-12-09) ─────────────
  {
    slug: 'bexley',
    updatedOn: '2026-12-09',
    name: 'Bexley',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Bexley | Bexleyheath & Sidcup',
    metaDescription: `Flat tyre in Bexleyheath, Sidcup, Welling or Erith? A mobile fitter comes to your car anywhere in Bexley, day or night. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Bexley, from Erith to Sidcup',
    intro:
      'Bexley sits on the south-eastern edge of London, between the Thames marshes at Erith and the A20 Sidcup Road, and most calls here come from long suburban through-routes rather than town-centre streets. The A2 Rochester Way crosses the borough as a trunk road, Broadway carries the A207 through Bexleyheath, and Hall Place stands on the A223 Bourne Road. The M25 does not cross Bexley: for the motorway, drivers follow the A2 east out of the borough to junction 2 near Dartford. Danson Park is on Danson Road in Welling. Lesnes Abbey is situated off the B213 Abbey Road in Abbey Wood, and there is limited parking on Abbey Road and New Road. In Sidcup, Queen Mary’s Hospital car parks no longer accept cash payments, so keep a card or phone app to hand if you are waiting there. Tell us the road, the nearest junction or the car park, and the tyre size if you can read it safely.',
    roads: ['A2 Rochester Way', 'A20 Sidcup Road', 'A207 Broadway, Bexleyheath', 'A223 Bourne Road', 'A221 Danson Road', 'B213 Abbey Road'],
    landmarks: ['Danson Park', 'Lesnes Abbey Woods', 'Queen Mary’s Hospital, Sidcup', 'Hall Place', 'Red House'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My tyre went on the A2 Rochester Way. Should I stop on the main road?',
        a: 'Not if the car will still roll. Carry on slowly to the next slip road, then into a side street or a car park, and stop there with the hazards on. If it will not move, get out on the verge side when it is safe, stand well back from the traffic and ring 999 if the car is in a live lane. Once you are clear, tell us which way you were heading.',
      },
      {
        q: 'Can you meet me near Lesnes Abbey Woods?',
        a: 'Yes. The park’s own directions point drivers to two car parks about 10 minutes walk away, near Abbey Wood station, on Gayton Road and Felixstowe Road. Street spaces close to the abbey ruins are few, so tell us exactly where the car is and which entrance you are nearest, and the fitter will find you.',
      },
      {
        q: 'My car is at Queen Mary’s Hospital in Sidcup. Can a fitter come there?',
        a: 'Usually, once the car is parked in a bay. The hospital is on Frognal Avenue. Tell us which car park you are in and roughly where the car stands, and leave room around the flat wheel if you can. Hospital parking rules still apply while you wait for us.',
      },
    ],
    safetyTip:
      'If a tyre fails on Broadway in Bexleyheath or on Bourne Road, pull into a side road or a car park rather than stopping beside a bus stop or a pedestrian crossing, then wait on the pavement away from the traffic. Hazard lights never make it acceptable to block a bus lane or a junction.',
    hubSlug: 'east-london',
    neighbourSlugs: ['greenwich', 'bromley', 'gravesham', 'dartford'],
    m25RangeSlugs: ['j1a-j5'],
    serviceSlugs: ['puncture-repair', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-09', date: '2026-12-09', source: 'OSM' },
  },

  {
    slug: 'waltham-forest',
    updatedOn: '2026-12-09',
    name: 'Waltham Forest',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Waltham Forest | Walthamstow',
    metaDescription: `Flat tyre in Walthamstow, Leyton, Leytonstone or Chingford? A mobile fitter comes to your car in Waltham Forest, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Waltham Forest, Leyton to Chingford',
    intro:
      'Waltham Forest runs north from Leyton and Leytonstone through Walthamstow to Chingford, with the A406 North Circular cutting across the middle and Epping Forest on its doorstep. Lea Bridge Road (A104) and Forest Road (A503) carry most of the east–west traffic, while Hoe Street and Chingford Road share the A112. Off Lea Bridge Road there is car parking available at Lee Valley Ice Centre. Whipps Cross Hospital has its main entrance on Whipps Cross Road (A114) and around 400 parking spaces for patients and visitors across four car parks; car park 3 sits behind the maternity unit, via James Lane. The William Morris Gallery has a small pay and display car park on Bedford Road beside it. For the motorway, the North Circular leads east to the M11, which runs north to junction 27 of the M25. Give us the street, or the car park and roughly where the car stands, and we will plan the approach with you.',
    roads: ['A406 North Circular Road', 'A104 Lea Bridge Road', 'A503 Forest Road', 'A112 Hoe Street and Chingford Road', 'A114 Whipps Cross Road'],
    landmarks: ['Whipps Cross University Hospital', 'William Morris Gallery, Lloyd Park', 'Lee Valley Ice Centre', 'Chingford Plain'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My tyre went on the North Circular near Walthamstow. Where should I stop?',
        a: 'Not on the North Circular itself or on a roundabout. If the car will roll, leave at the next junction, for example the Billet roundabout onto the A112 Chingford Road, and find a side street with space at the kerb. If it will not move, put the hazards on, get out away from the traffic if that is safe and ring 999. Then tell us which way you were going.',
      },
      {
        q: 'Can you reach me in a Whipps Cross Hospital car park?',
        a: 'Usually, once the car is in a bay. Car parks 1A, 1B and 2 are reached via Hospital Road, and car park 4, near A&E, is in high demand. Tell us which one you are in and roughly where the car is. The hospital car parks are pay on exit, so you settle up as you leave after the wheel is done.',
      },
      {
        q: 'I am parked at Chingford Plain. Can a fitter find me there?',
        a: 'Yes. The City of London lists Barn Hoppitt and Bury Road among the car parks for Chingford Plain. Tell us which car park you are in and where the car stands, and check the closing time on the sign, because forest car parks keep their own hours. If it is getting dark, ring us early.',
      },
    ],
    safetyTip:
      'If a tyre fails on Hoe Street or Lea Bridge Road, ease into a side road rather than stopping at a bus stop, on a crossing or in a bus lane, then wait on the pavement until the fitter arrives. Do not stand in the carriageway to wave the van down; we will ring you when we are close.',
    hubSlug: 'east-london',
    neighbourSlugs: ['redbridge', 'newham', 'enfield', 'epping-forest', 'haringey', 'hackney'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['tyre-blowout', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'OSM checks and primary NHS/operator/City of London review, 2026-12-09', date: '2026-12-09', source: 'OSM' },
  },
  {
    slug: 'tower-hamlets',
    updatedOn: '2026-12-09',
    name: 'Tower Hamlets',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Tower Hamlets | Bow & Isle of Dogs',
    metaDescription: `Flat tyre in Whitechapel, Bow, Wapping or the Isle of Dogs? A mobile fitter comes to your car in Tower Hamlets, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Tower Hamlets, Whitechapel to Bow',
    intro:
      'Tower Hamlets packs a lot of road into a small borough. Whitechapel Road and Mile End Road carry the A11, Commercial Road carries the A13 towards Limehouse, The Highway (A1203) runs along Wapping and Aspen Way (A1261) skirts Poplar. The Royal London Hospital in Whitechapel sits just outside the congestion charging zone, and there is no public parking at the hospital itself; drop-offs use a one-way system along Stepney Way. Cars are not allowed inside Victoria Park unless they are blue badge holders, so a flat near the park means meeting on Grove Road or a side street. The Rotherhithe Tunnel is closed to vehicles more than 2 metres high or wide, and to goods vehicles over 2 tonnes, so a larger van coming from south of the river may need a longer route. On market days, one hour free parking spaces for shoppers are marked by sign plates near several street markets. Tell us the street and the nearest junction, and we will work out the approach.',
    roads: ['A11 Whitechapel Road and Mile End Road', 'A13 Commercial Road', 'A1203 The Highway', 'A1261 Aspen Way', 'A1205 Grove Road', 'A101 Rotherhithe Tunnel'],
    landmarks: ['Royal London Hospital', 'Victoria Park', 'Columbia Road', 'Rotherhithe Tunnel'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Can you get to me at the Royal London Hospital?',
        a: 'Yes, but on the street rather than inside the hospital grounds. There is limited metered parking on the streets around it, including Turner Street and Cavell Street. Tell us which street you are on. Do not wait for us in the Stepney Way drop-off laybys, which allow a 10-minute stay.',
      },
      {
        q: 'Will the Rotherhithe Tunnel slow a fitter down?',
        a: 'It can. TfL cameras enforce the tunnel size limits around the clock and point larger vehicles to Tower Bridge instead. If the fitter is coming from south of the river, that can add to the journey, so tell us exactly where you are on this side of the river and we will be straight with you about timing on the call.',
      },
      {
        q: 'I have a flat by Victoria Park. Where should I wait?',
        a: 'Outside the park. Ordinary cars cannot drive in, and the few blue badge drivers who can are held to 5mph. If you are on Grove Road, where the Royal Gates and Crown Gates are, pull into a side street if the car will roll, then tell us the nearest gate so the fitter can find you.',
      },
    ],
    safetyTip:
      'On Whitechapel Road and Mile End Road, do not swerve across a cycle track or into a bus stop to stop. If the car will still roll, carry on slowly to a side street and wait on the pavement, well clear of cyclists. Flashing hazard lights do not make it safe to sit in a cycle lane.',
    hubSlug: 'east-london',
    neighbourSlugs: ['newham', 'greenwich', 'lewisham', 'southwark', 'hackney'],
    m25RangeSlugs: ['j28-j31'],
    serviceSlugs: ['24-7-emergency-tyre-fitting', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/TfL/NHS review, 2026-12-09', date: '2026-12-09', source: 'OSM' },
  },
  {
    slug: 'lewisham',
    updatedOn: '2026-12-09',
    name: 'Lewisham',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Lewisham | Catford & Forest Hill',
    metaDescription: `Flat tyre in Lewisham, Catford, Deptford or Forest Hill? A mobile tyre fitter comes to where your car is, day or night. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Lewisham, Catford and Forest Hill',
    intro:
      'Lewisham is where several of the main roads into south-east London meet: the A2 New Cross Road, the A20 along Lewisham Way and Lee High Road, the A21 down Lewisham High Street and Bromley Road through Catford, and the A205 South Circular on Stanstead Road. In Catford, Catford Broadway became a Pedestrian Zone to improve the area and its market, so a van cannot simply pull up there in the daytime. There is very limited parking available at University Hospital Lewisham. In Forest Hill, the Horniman Museum has no onsite parking, other than limited parking for Blue Badge holders. At Beckenham Place Park you enter the car park via Beckenham Hill Road, and the vehicle gates are closed at 9.30pm daily. For the M25, the A20 heads south-east out of London towards junction 3 at Swanley. Tell us the road and the nearest junction, or the car park, and we will plan the route with you.',
    roads: ['A2 New Cross Road', 'A20 Lewisham Way and Lee High Road', 'A21 Lewisham High Street and Bromley Road', 'A205 Stanstead Road (South Circular)', 'A2015 Beckenham Hill Road'],
    landmarks: ['University Hospital Lewisham', 'Horniman Museum', 'Beckenham Place Park', 'Catford Broadway'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My car is near Catford Broadway. Can a fitter reach it?',
        a: 'Yes, from a street that is open to traffic. Delivery vehicles that enter the pedestrian zone between 10am and 4pm without an exemption are liable for a penalty charge, so do not drive in on a flat. Tell us the nearest open street, and the fitter will meet you there.',
      },
      {
        q: 'Can you meet me near the Horniman Museum?',
        a: 'Yes. The museum points drivers to a pay-and-display car park behind Sainsbury’s and to two at Forest Hill station, one at the front and one at the back. Tell us which car park you are in and roughly where the car stands, or the street name if you stopped on the road.',
      },
      {
        q: 'I am at University Hospital Lewisham. Where should I wait for the fitter?',
        a: 'In a parking bay, never in an ambulance bay or on a service road. The hospital’s cameras issue an automatic penalty if an unauthorised vehicle stays in those areas for more than five minutes. Once you are parked, tell us which car park you are in.',
      },
    ],
    safetyTip:
      'If a tyre fails on Bromley Road through Catford or on Lewisham High Street, signal early, turn into a side street and stop clear of bus stops before looking at the wheel. If the car cannot move, stay inside with your belt on and the hazards flashing, and ring 999 if the spot is dangerous.',
    hubSlug: 'south-london',
    neighbourSlugs: ['greenwich', 'bromley', 'tower-hamlets', 'southwark'],
    m25RangeSlugs: ['j1a-j5'],
    serviceSlugs: ['puncture-repair', 'tyre-blowout'],
    factChecked: { by: 'OSM checks and primary council/NHS/museum review, 2026-12-09', date: '2026-12-09', source: 'OSM' },
  },
  {
    slug: 'wandsworth',
    updatedOn: '2026-12-09',
    name: 'Wandsworth',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Wandsworth | Putney & Tooting',
    metaDescription: `Flat tyre in Putney, Battersea, Balham or Tooting? A mobile fitter comes to your car anywhere in Wandsworth, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Wandsworth, Putney to Tooting',
    intro:
      'Wandsworth stretches from the Thames at Putney and Battersea down to Tooting. Its busiest roads are the A3 through Wandsworth High Street and up West Hill, the A205 Upper Richmond Road, the A214 Trinity Road and the A24 Balham High Road. In Nine Elms, the car parks at Battersea Power Station are accessible via Pump House Lane and Circus Road West, and the height restriction for each car park is 2.2 metres, so tell us the level before the fitter drives in. At St George’s Hospital in Tooting, visitors can use the pay-on-exit car park, accessible from Blackshaw Road, and only staff and disabled badge holders are permitted to park along the hospital’s perimeter road. Battersea Park closes at dusk, so a car inside the park late in the day needs an early call. For the M25, the A3 runs south-west from Wandsworth to junction 10. Give us the street or car park, and the tyre size if you can read it safely.',
    roads: ['A3 Wandsworth High Street and West Hill', 'A205 Upper Richmond Road', 'A214 Trinity Road', 'A24 Balham High Road', 'A3205 Battersea Park Road', 'A219 Putney Hill'],
    landmarks: ['St George’s Hospital, Tooting', 'Battersea Power Station', 'Battersea Park', 'Tooting Bec Lido'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Can you change a tyre in a Battersea Power Station car park?',
        a: 'Usually, if the van fits under the barrier. The car parks can fill up at weekends and peak times, when a traffic management system guides drivers to other car parks nearby. Tell us which car park, level and bay you are in, and the fitter can check the clearance before arriving.',
      },
      {
        q: 'My car is at St George’s Hospital in Tooting. Where should I wait?',
        a: 'In a marked bay in the visitor car park, not on the perimeter road. Tell us roughly where the car stands and which part of the hospital it is nearest. Hospital parking rules still apply while the wheel is changed, and you pay as you leave.',
      },
      {
        q: 'I am parked in Battersea Park. Can a fitter come in?',
        a: 'Tell us which car park or road you are on inside the park. Permits for the Battersea Park Area parking zone are not valid inside the park itself, and the park shuts at dusk, so in winter ring early in the afternoon. If the gates are about to close, we may suggest meeting just outside.',
      },
    ],
    safetyTip:
      'If a tyre fails on the A3 at West Hill or on Trinity Road, do not stop on the climb or across a junction. Carry on slowly to a side road where the car can sit level and away from passing traffic, then wait on the pavement. Hazard lights are a warning to others, not permission to stop anywhere.',
    hubSlug: 'south-london',
    neighbourSlugs: ['lambeth', 'richmond', 'hammersmith-fulham', 'merton', 'westminster', 'kensington-and-chelsea'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-09', date: '2026-12-09', source: 'OSM' },
  },

  // ───────────── Round 3, batch 2 (2026-12-10) ─────────────
  {
    slug: 'haringey',
    updatedOn: '2026-12-10',
    name: 'Haringey',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Haringey | Tottenham & Wood Green',
    metaDescription: `Flat tyre in Tottenham, Wood Green, Hornsey or Muswell Hill? A mobile fitter comes to your car in Haringey, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Haringey, Tottenham to Muswell Hill',
    intro:
      'Haringey stretches from the Lea Valley at Tottenham Hale west to the hilltop streets of Muswell Hill, and its roads change character quickly. Seven Sisters Road carries the A503 as a TfL trunk road, Green Lanes is the A105, Bounds Green Road and Lordship Lane share the A109, and Muswell Hill Broadway is the A504. At Tottenham Hale, TfL removed the gyratory system around Tottenham Hale and returned it to two-way traffic, with a 20 mph speed limit along Broad Lane, so older sat-nav routes can mislead. The council lists no entry and no right turn cameras at Station Road and Watermead Way in Tottenham Hale. Further west there is a bus stop camera on Fortis Green Road outside the Everyman Cinema. For the M25, the A10 heads north from Tottenham towards junction 25. Tell us the road and the nearest junction, or the car park, and the tyre size if you can read it safely.',
    roads: ['A503 Seven Sisters Road', 'A105 Green Lanes', 'A109 Bounds Green Road and Lordship Lane', 'A504 Muswell Hill Broadway', 'A503 Ferry Lane', 'Watermead Way, Tottenham Hale'],
    landmarks: ['Tottenham Hotspur Stadium', 'Tottenham Hale Retail Park', 'The Mall Wood Green', 'Muswell Hill Broadway'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Can you reach me near Tottenham Hotspur Stadium on a match day?',
        a: 'It depends on the timing. Haringey’s extra event-day controls apply to games and events with more than 10,000 attendees. From 8am on event days, Worcester Avenue will close, and 2 hours before any match or event, marshals close the northern section of the High Road from White Hart Lane to Bromley Road. Tell us the street and the event time, and we can agree a meeting point outside the closures.',
      },
      {
        q: 'My tyre went on Seven Sisters Road. Should I stop in the bus lane?',
        a: 'No. Seven Sisters Road is a TfL road with a 20 mph limit and frequent buses, so if the car will still roll, carry on slowly into a side street before you stop. If it will not move, put the hazards on, get out on the pavement side and ring us from somewhere safe, saying which way you were heading.',
      },
      {
        q: 'Will a camera catch me if I stop at a bus stop in Haringey?',
        a: 'It can. The council lists bus stop cameras on Fortis Green Road and on West Green Road, near Stanley Road and opposite Blackboy Lane, among others. Pull into a side street or a marked bay instead, then tell us exactly where the car is so the fitter can find it.',
      },
    ],
    safetyTip:
      'On the High Road through Tottenham, do not pull into a bus lane or a yellow box junction to look at a flat: the council enforces both by camera near the stadium. Carry on slowly to a side road, stop where the car sits level, and wait on the pavement away from passing buses.',
    hubSlug: 'north-london',
    neighbourSlugs: ['barnet', 'enfield', 'waltham-forest', 'a406-north-circular', 'hackney', 'islington', 'camden'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/TfL review, 2026-12-10', date: '2026-12-10', source: 'OSM' },
  },
  {
    slug: 'barking-and-dagenham',
    updatedOn: '2026-12-10',
    name: 'Barking and Dagenham',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Barking and Dagenham | A13',
    metaDescription: `Flat tyre in Barking, Dagenham, Becontree or Barking Riverside? A mobile fitter comes to your car in the borough, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Barking and Dagenham, along the A13',
    intro:
      'Barking and Dagenham is cut in two by the A13, and many calls here come from its junctions rather than its town centres. Lodge Avenue is the A1153, Ripple Road carries the A123 past Barking town centre, and the Goresbrook junction sits at the eastern end of the busiest stretch. The council’s A13 Riverside Tunnel booklet describes two notorious bottlenecks at the Lodge Avenue and Renwick Road junctions, so allow for queues there at peak times. South of the A13, Renwick Road is a Healthy Active Travel Corridor linking Barking Riverside and the station. In Dagenham, Chequers Lane runs down to Dagenham Dock, with Thames Road and Merrielands Crescent close by. If you are in the council’s London Road multi-storey car park, note the height restriction of 2.05m (6ft 9in) before the fitter sets off. For the M25, the A13 runs east to junction 30. Give us the road, the nearest junction or the car park, and the tyre size if you can read it.',
    roads: ['A1153 Lodge Avenue', 'A123 Ripple Road', 'Renwick Road', 'Chequers Lane', 'Thames Road', 'Merrielands Crescent'],
    landmarks: ['Barking Town Hall', 'Eastbrookend Country Park', 'Mayesbrook Park', 'Barking Riverside station', 'Goresbrook junction'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My tyre failed on the A13 near Lodge Avenue. What should I do?',
        a: 'Keep going slowly if the car will roll, leave at the next junction and stop in a side road or car park with the hazards on. If it will not move, get out on the side away from the traffic when it is safe, stand well back and ring 999 if you are in a live lane. Then tell us which junction you passed last.',
      },
      {
        q: 'Can I wait for the fitter in an on-street pay by phone bay?',
        a: 'Usually. The council offers an initial 1 hour parking without charge at its on-street pay by phone locations, booked through PayByPhone, with a maximum 4 hours stay, no return within 2 hours. Blue Badge holders are entitled to 4 hours free parking in a designated disabled bay. Check the sign, then tell us the street and bay.',
      },
      {
        q: 'Can you get to me near Foxlands Road in Dagenham?',
        a: 'Yes. There is a left turn only restriction for vehicles exiting Foxlands Road onto Rainham Road South, so tell us which side of that junction you are on and which way the car faces. The fitter can then plan an approach that does not need a banned turn.',
      },
    ],
    safetyTip:
      'Around the Goresbrook junction and Lodge Avenue, the slip roads are short and busy. If a tyre fails there, do not stop on a slip road or a roundabout; ease into a side road or a car park, switch the hazards on and wait well away from the traffic until the fitter rings you.',
    hubSlug: 'east-london',
    neighbourSlugs: ['newham', 'redbridge', 'havering'],
    m25RangeSlugs: ['j28-j31'],
    serviceSlugs: ['puncture-repair', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'OSM checks and primary council review, 2026-12-10', date: '2026-12-10', source: 'OSM' },
  },
  {
    slug: 'merton',
    updatedOn: '2026-12-10',
    name: 'Merton',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Merton | Wimbledon & Mitcham',
    metaDescription: `Flat tyre in Wimbledon, Morden, Mitcham or Raynes Park? A mobile fitter comes to your car in Merton, day or night. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Merton, Wimbledon to Mitcham',
    intro:
      'Merton runs from Wimbledon and Raynes Park in the west to Mitcham in the east, with Morden in the south. The A24 is a TfL trunk road here, as Merantun Way at South Wimbledon and London Road in Morden; Kingston Road at Raynes Park is the A238 at 20 mph, and the A3 Beverley Way passes the western edge at 50 mph. AFC Wimbledon’s Cherry Red Records stadium is situated off Plough Lane in Merton, and on home match days the event zone restrictions apply between 1 and 8.30pm on match days in nearby Wandsworth streets. In Morden, the council’s Peel House lower level car park is next to Sainsbury’s, London Road, while Morden Park car park is at the rear of Merton College, London Road; both have a 2 metre height limit. During Wimbledon fortnight there are parking restrictions throughout Wimbledon Village, Wimbledon Park and parts of Wimbledon town centre. For the M25, the A3 heads south-west to junction 10. Tell us the street or car park, and the tyre size if you can read it.',
    roads: ['A24 Merantun Way and London Road', 'A238 Kingston Road', 'A3 Beverley Way', 'B235 Plough Lane', 'Willow Lane, Mitcham'],
    landmarks: ['Cherry Red Records Stadium', 'Merton Abbey Mills', 'Mitcham Common'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Can a fitter reach me near AFC Wimbledon’s stadium on a match day?',
        a: 'Yes, though nearby streets get busy. Wandsworth’s event zone covers parking zones on the Earlsfield and Garratt Green side, and its yellow line restrictions there also run from 1pm to 8.30pm. Tell us the road you are on and whether a match is on, and we can agree a spot clear of the crowds.',
      },
      {
        q: 'I am in a Morden car park with a flat. Can the van get in?',
        a: 'Perhaps not under the barrier. Both the Peel House lower level and Morden Park car parks have a 2 metre height restriction, so the fitter may park outside and carry the wheel and tools to your car. Tell us the car park, the level and roughly where the car stands.',
      },
      {
        q: 'A tyre blew on the A3 Beverley Way near Raynes Park. Is it safe to change it there?',
        a: 'No. Beverley Way carries a 50 mph limit, which is far too fast for anyone to work beside a car. Limp on to the first slip road if the wheel allows and park somewhere quieter. Stranded in a lane? Leave by the passenger side, wait behind the barrier and dial 999 before calling us.',
      },
    ],
    safetyTip:
      'On London Road through Morden and on Merantun Way, the A24 is a busy TfL road with frequent buses. If a tyre fails there, do not stop in a bus lane or at a stop; carry on slowly to a side road, park where the car sits level and wait on the pavement for the fitter.',
    hubSlug: 'south-london',
    neighbourSlugs: ['croydon', 'kingston', 'lambeth', 'wandsworth', 'sutton'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['puncture-repair', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary council review, 2026-12-10', date: '2026-12-10', source: 'OSM' },
  },
  {
    slug: 'sutton',
    updatedOn: '2026-12-10',
    name: 'Sutton',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Sutton | Carshalton & Cheam',
    metaDescription: `Flat tyre in Sutton, Carshalton, Cheam or Wallington? A mobile fitter comes to your car anywhere in the borough, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Sutton, Cheam to Wallington',
    intro:
      'Sutton sits on the southern edge of London, and TfL trunk roads carry most of its through traffic. Cheam Road and Carshalton Road share the A232, Epsom Road is the A24, and the A217 crosses Rosehill Roundabout at 30 mph, while Sutton Common Road (B279) runs north towards Merton. In the town centre, the Times Square Multi-Storey Car Park on Throwley Way has a maximum height of 6ft 6in (1.98 m), so a fitter’s van is unlikely to fit inside. At St Helier Hospital the visitor car park is pay on foot: you take a ticket at the barrier when you enter the car park and pay at the machine before going back to the car. In Beddington, the energy recovery facility run by Viridor replaced the Beddington landfill site, which is being restored as a nature reserve. For the M25, the A217 heads south to junction 8 near Reigate. Tell us the road or the car park, and the tyre size if you can read it safely.',
    roads: ['A232 Cheam Road and Carshalton Road', 'A24 Epsom Road', 'A217 Rosehill Roundabout', 'B279 Sutton Common Road', 'Throwley Way'],
    landmarks: ['St Helier Hospital', 'Royal Marsden Hospital, Sutton', 'Times Square Shopping Centre', 'Beddington Park', 'Beddington Energy Recovery Facility'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My car is at St Helier Hospital. Can the fitter come to the car park?',
        a: 'Usually, once you are parked in a bay. Blue Badge bays outside A&E are time-restricted to 3 hours, and the other Blue Badge bays are in the main visitor car park. Tell us which car park you are in and roughly where the car stands; hospital parking rules still apply while you wait.',
      },
      {
        q: 'Can you change a tyre in the Times Square car park in Sutton?',
        a: 'Often, but not from inside the van. With the height limit under 2 metres, the fitter can park outside and bring the wheel and tools up to your level. Tell us the level, the bay and which way the car faces. The car park has set opening hours, so ring early if it is late in the day.',
      },
      {
        q: 'I have a flat near the Beddington Energy Recovery Facility. Where should I wait?',
        a: 'Away from the site entrance. The facility has been treating waste from households in Sutton since 2018, so keep its access clear for site vehicles. Pull into a side road if the car will roll, put the hazards on and stand clear of the traffic, then tell us the nearest road name.',
      },
    ],
    safetyTip:
      'At Rosehill Roundabout and on the A232 Cheam Road, do not stop on the roundabout or in a bus lane to look at a flat. Carry on slowly to a side road where the car can sit level, then wait on the pavement, away from passing traffic, until the fitter calls.',
    hubSlug: 'south-london',
    neighbourSlugs: ['croydon', 'kingston', 'merton', 'reigate-and-banstead', 'epsom-and-ewell'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['tyre-blowout', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary council/NHS review, 2026-12-10', date: '2026-12-10', source: 'OSM' },
  },
  {
    slug: 'westminster',
    updatedOn: '2026-12-10',
    name: 'Westminster',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Westminster | Mayfair & Paddington',
    metaDescription: `Flat tyre in Mayfair, Paddington, Pimlico or St John’s Wood? A mobile fitter comes to your car in Westminster, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Westminster, Paddington to Pimlico',
    intro:
      'Westminster covers the West End, Paddington, St John’s Wood and the riverside down to Pimlico. Piccadilly carries the A4, Regent Street is the A4201, Whitehall and Millbank are the A3212, and Parliament Square and Grosvenor Place form part of the A302, all with 20 mph limits. In Paddington, Harrow Road (A404) and Lisson Grove (B507) lead towards St Mary’s Hospital. Oxford Street between Orchard Street and Great Portland Street is now closed to private motorised vehicles, buses, taxis, private hire vehicles and cycles, so a fitter has to meet you off it. The roads open north and south across this stretch operate as usual, including Duke Street, New Bond Street and Regent Street. Further west, TfL says the Westway structures carry the elevated A40 from Wood Lane flyover to the west side of Marylebone flyover. Tell us the street, the nearest junction and whether you are on a red route.',
    roads: ['A4 Piccadilly', 'A4201 Regent Street', 'A3212 Whitehall and Millbank', 'A302 Parliament Square and Grosvenor Place', 'A404 Harrow Road', 'B507 Lisson Grove'],
    landmarks: ['Lord’s Cricket Ground', 'St Mary’s Hospital, Paddington', 'Oxford Street', 'Marylebone Flyover'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'I have a flat near Lord’s on a match day. Where can I wait?',
        a: 'Not in a resident bay. On major match days, nearby resident bays are for the relevant resident permit holders only from 8.30am to 6.30pm, shown on flap-down signs, and this applies at weekends too. Tell us where the car is and we can agree a lawful spot nearby for the fitter.',
      },
      {
        q: 'Can you meet me in St John’s Wood High Street on a Sunday?',
        a: 'Yes. From 10am to 4pm every Sunday there is a 2 hour maximum stay in Pay to Park bays in St John’s Wood High Street, so tell us how long the car has already been there when you call, along with the bay and which way the car faces.',
      },
      {
        q: 'Can the fitter drive onto Oxford Street?',
        a: 'No. The traffic-free section is closed to vans as well as cars, although emergency services keep access. If your car is near it, move to a side street only if the tyre allows; otherwise tell us the nearest cross street, such as Duke Street, and we can arrange to meet you there.',
      },
    ],
    safetyTip:
      'Around Parliament Square and Whitehall, do not stop on the square or beside security barriers to inspect a tyre. Carry on slowly to a side street if the car will roll, then wait on the pavement; if police or traffic wardens direct you, follow their instructions first.',
    hubSlug: 'central-london',
    neighbourSlugs: ['lambeth', 'wandsworth', 'brent', 'kensington-and-chelsea', 'camden'],
    m25RangeSlugs: [],
    serviceSlugs: ['24-7-emergency-tyre-fitting', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary GLA/council/TfL review, 2026-12-10', date: '2026-12-10', source: 'OSM' },
  },

  // ───────────── Round 3, batch 3 (2026-12-12) ─────────────
  {
    slug: 'southwark',
    updatedOn: '2026-12-12',
    name: 'Southwark',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Southwark | Peckham & Bermondsey',
    metaDescription: `Flat tyre in Bermondsey, Peckham, Walworth or Dulwich? A mobile fitter comes to your car anywhere in Southwark, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Southwark, Bermondsey to Dulwich',
    intro:
      'Southwark runs south from the Thames at Bankside and Bermondsey through Walworth and Peckham to Dulwich. The A2 Old Kent Road and the A202 Peckham Road are TfL roads at 20 mph, Borough High Street carries the A3 towards London Bridge, Jamaica Road and Tooley Street share the A200, and Walworth Road is the A215. Bricklayers Arms, where the Old Kent Road meets the New Kent Road, is a TfL junction on the A201. Hospital parking is tight on both sides of the borough. At King’s College Hospital on Denmark Hill there is no general public car parking at the hospital, and at Guy’s you can only enter the car park from Crosby Row. The Surrey Quays Shopping Centre car park has a 3 hour maximum stay period, and Dulwich Park’s gates open daily at 7.30am, with closing times that change through the year. For the M25, the A2 heads south-east from the Old Kent Road towards junction 2. Say which road you are on and which way the car faces, and we can plan the approach.',
    roads: ['A2 Old Kent Road', 'A202 Peckham Road', 'A3 Borough High Street', 'A200 Jamaica Road and Tooley Street', 'A215 Walworth Road', 'A100 Tower Bridge Road'],
    landmarks: ['Surrey Quays Shopping Centre', 'Guy’s Hospital', 'King’s College Hospital', 'Dulwich Park'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My car is at Guy’s Hospital. Can the fitter get to it?',
        a: 'Possibly, but not from the obvious street. The hospital car park is entered from Crosby Row only, not St Thomas Street or Snowsfields, and it is kept for Blue Badge holders with an appointment. Drivers parked elsewhere are pointed to a private car park at the junction of Snowsfields and Kipling Street. Tell us which one you are in.',
      },
      {
        q: 'Can a van reach me in the Surrey Quays car park?',
        a: 'Usually, from a standard bay. The centre has 650 parking spaces, but there are no marked bays in Surrey Quays Shopping Centre for larger vehicles, and it asks drivers to get in touch with customer services in regards to parking large vehicles. Tell us the nearest entrance and roughly where the car stands.',
      },
      {
        q: 'I am visiting someone at King’s College Hospital. Where should I wait?',
        a: 'Away from the hospital site. The trust asks people to use public transport to get here where possible. If you drove, find a legal bay on a nearby street, check the sign, then give us the street name and which side of Denmark Hill you are on, so the fitter can find the car without circling.',
      },
    ],
    safetyTip:
      'At Bricklayers Arms, traffic from several directions merges quickly. If a tyre fails there, keep rolling gently until you reach a side road off the Old Kent Road or New Kent Road, then stop with the hazards on. Never get out on the traffic side near the junction.',
    hubSlug: 'south-london',
    neighbourSlugs: ['lambeth', 'lewisham', 'tower-hamlets'],
    m25RangeSlugs: ['j1a-j5'],
    serviceSlugs: ['puncture-repair', 'tyre-blowout'],
    factChecked: { by: 'OSM checks and primary NHS/council/operator review, 2026-12-12', date: '2026-12-12', source: 'OSM' },
  },
  {
    slug: 'hackney',
    updatedOn: '2026-12-12',
    name: 'Hackney',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Hackney | Dalston & Clapton',
    metaDescription: `Flat tyre in Dalston, Clapton, Homerton or Stoke Newington? A mobile fitter comes to your car in Hackney, at any hour. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Hackney, Dalston to Stamford Hill',
    intro:
      'Hackney stretches from Shoreditch and Dalston up to Stamford Hill, and east to the River Lea at Hackney Marshes. Kingsland Road and Stoke Newington High Street carry the A10 as TfL roads, Mare Street and Lower Clapton Road are the A107, and Dalston Lane is the A104, which runs on towards Lea Bridge Roundabout. TfL’s scheme for that roundabout was designed with segregated cycle lanes and dedicated signals for people cycling, so an older sat-nav picture of the junction may be out of date. Many residential streets sit inside low traffic neighbourhoods. Cyclists, emergency vehicles and waste vehicles can drive through the filters; a fitter’s van cannot, and the council does not offer general exemptions to drive through filters. Every address can still be reached by car, just not always by the shortest route. For the M25, the A10 runs north through Stoke Newington towards junction 25. Give us the street and the nearest filter or junction, and we can plan the way in.',
    roads: ['A10 Kingsland Road and Stoke Newington High Street', 'A107 Mare Street and Lower Clapton Road', 'A104 Dalston Lane', 'A104 Lea Bridge Roundabout', 'Homerton Road'],
    landmarks: ['Homerton University Hospital', 'Hackney Marshes Centre', 'Springfield Park', 'Clapton Common'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Can a fitter drive through a Hackney traffic filter to reach me?',
        a: 'No. The van gets no exemption, and in many places the filters are enforced by camera rather than by a physical barrier, so a sat-nav may still route through them. Tell us which end of the street you are nearer and the filter or bus gate close by, so the fitter can come in from the open side.',
      },
      {
        q: 'I have a flat in the Hackney Marshes Centre car park. Can the van get in?',
        a: 'Perhaps not under the barrier: the maximum headroom is 2.1 metres, so the fitter may park outside and walk the wheel and tools in. The gates close at set times, and a car that is locked in has to wait until you collect it the next day when the car park opens, so ring us early in the afternoon.',
      },
      {
        q: 'My tyre went near Lea Bridge Roundabout. Where should I stop?',
        a: 'Not on the roundabout and not in a cycle lane. If the car will still roll, take the exit you were heading for, turn into the first side street and stop with the hazards on. Then tell us which exit you took and which way the car faces, so the fitter does not have to go round twice.',
      },
    ],
    safetyTip:
      'On Kingsland Road and Stoke Newington High Street the kerb is busy with buses, bikes and loading vans. If a tyre fails, signal, slow right down and turn into the next side street rather than stopping on the A10 itself, then wait on the pavement with the hazards flashing.',
    hubSlug: 'east-london',
    neighbourSlugs: ['tower-hamlets', 'waltham-forest', 'haringey', 'islington', 'newham'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['24-7-emergency-tyre-fitting', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/TfL review, 2026-12-12', date: '2026-12-12', source: 'OSM' },
  },
  {
    slug: 'kensington-and-chelsea',
    updatedOn: '2026-12-12',
    name: 'Kensington and Chelsea',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Kensington and Chelsea | 24/7',
    metaDescription: `Flat tyre in Kensington, Chelsea, Earl’s Court or Notting Hill? A mobile fitter comes to you in the Royal Borough, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Kensington and Chelsea',
    intro:
      'Kensington and Chelsea runs from North Kensington and Notting Hill down to the river at Chelsea. Cromwell Road carries the A4 as a TfL road, Warwick Road is the A3220 at 30 mph, King’s Road and Brompton Road share the A308, Holland Park Avenue is the A402 and Chelsea Embankment is the A3212. On the river, the council enforces a three-tonne weight restriction on Albert Bridge against goods vehicles, with cameras installed at the north side of the bridge, so a heavier van can need another crossing. Chelsea and Westminster Hospital has an underground public car park accessed via Nightingale Place, off Fulham Road, with a height restriction of 1.9m. In Notting Hill, barriers close Portobello Road to vehicle access during market hours. For the M25, Cromwell Road leads west onto the A4 and the M4 towards junction 15. Give us the street, the nearest cross street and whether you are by a museum, a market or the river.',
    roads: ['A4 Cromwell Road', 'A3220 Warwick Road', 'A308 King’s Road and Brompton Road', 'A402 Holland Park Avenue', 'A3212 Chelsea Embankment', 'B316 Earl’s Court Road'],
    landmarks: ['Natural History Museum', 'Chelsea and Westminster Hospital', 'Albert Bridge', 'Portobello Road'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My car is in the Chelsea and Westminster Hospital car park. Can the van get in?',
        a: 'Not inside, because of the height limit at the entrance. Take a ticket at the barrier as usual, then tell us the level and the bay; the fitter can park nearby and bring the wheel and tools down to you. Parking outside the main entrance is not permitted, so do not wait for us there.',
      },
      {
        q: 'Can you meet me near the Natural History Museum?',
        a: 'Yes, on a street rather than at the museum, which has no parking of its own for visitors. Maps often direct vehicles to the Central Gates on Cromwell Road which are now closed, so give us the street name, such as Exhibition Road or Queen’s Gate, instead of the museum address.',
      },
      {
        q: 'My car is on Portobello Road on a market day. What happens?',
        a: 'Vehicles parked in the closed section can still exit, but not return until after 4pm. If the tyre lets you, move slowly to a side road and park there; if not, tell us the nearest junction with the market stretch, and we can arrange to meet you outside the barriers.',
      },
    ],
    safetyTip:
      'Cromwell Road is a wide TfL road with buses in the kerb lane. If a tyre fails, do not stop on the carriageway beside the museums; keep going slowly into a side street off it, switch on the hazards and step onto the pavement before you look at the wheel.',
    hubSlug: 'central-london',
    neighbourSlugs: ['westminster', 'hammersmith-fulham', 'brent', 'wandsworth'],
    m25RangeSlugs: ['j11-j15'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/museum review, 2026-12-12', date: '2026-12-12', source: 'OSM' },
  },
  {
    slug: 'islington',
    updatedOn: '2026-12-12',
    name: 'Islington',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Islington | Angel & Highbury',
    metaDescription: `Flat tyre in Angel, Highbury, Holloway or Clerkenwell? A mobile fitter comes to your car anywhere in Islington, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Islington, Angel to Holloway',
    intro:
      'Islington is a narrow borough running from Clerkenwell and Angel up through Highbury and Holloway to the slopes of Highgate Hill. Upper Street and Holloway Road carry the A1 as TfL roads at 20 mph, Pentonville Road and City Road form the A501 along the southern edge, and Liverpool Road is the B515. At Highbury Corner, TfL and the council set out to remove the intimidating 1960s roundabout and replace it with two-way roads, and in 2019 traffic switched to two-way operation for the first time in 60 years, so an old map of the one-way loop will mislead you. At the Whittington Hospital, the main entrance on Magdala Avenue has the pick up and drop off point, and the hospital asks drivers to use the entrance on Highgate Hill if you are dropping someone off to go to the emergency department. For the M25, the A1 heads north from Holloway towards junction 23. Name the street and the nearest junction on the A1, and we can work out the route in.',
    roads: ['A1 Upper Street and Highbury Corner', 'A1 Holloway Road', 'A501 Pentonville Road and City Road', 'B515 Liverpool Road', 'Magdala Avenue', 'Drayton Park'],
    landmarks: ['Whittington Hospital', 'Highbury Corner', 'Sadler’s Wells', 'Angel Central'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'Can I park at the Whittington Hospital while I wait for a fitter?',
        a: 'Not on a weekday daytime, apart from a limited number of disabled spaces. Parking is allowed between 6pm and 8am Mondays to Fridays and all day at the weekends. At other times, find pay and display on a nearby street, check the sign and tell us the street name.',
      },
      {
        q: 'My car is near Drayton Park on an Arsenal match day. Where should I wait?',
        a: 'Check the signs first. Islington adds match day parking controls around the stadium, and you cannot use parking bays on Drayton Park, between Benwell Road and Bryantwood Road, when they are needed for coach parking. Tell us the street and the kick-off time, and we can agree a spot clear of the controls.',
      },
      {
        q: 'I have a flat at Highbury Corner. Is it safe to stop there?',
        a: 'Not on the junction itself. The new layout has two-way traffic and segregated cycle lanes on three sides, so stopping at the kerb can block a cycle lane. Carry on slowly into a quieter side street, then tell us which arm of the junction you left by.',
      },
    ],
    safetyTip:
      'Holloway Road is a long, straight TfL road with buses and cyclists close to the kerb. If a tyre fails on it, do not stop at a bus stop or across a side turning; ease into the next side street, park where the car is level and stand on the pavement while you call.',
    hubSlug: 'north-london',
    neighbourSlugs: ['haringey', 'hackney', 'camden'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['puncture-repair', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary TfL/NHS/council review, 2026-12-12', date: '2026-12-12', source: 'OSM' },
  },
  {
    slug: 'camden',
    updatedOn: '2026-12-12',
    name: 'Camden',
    kind: 'borough',
    title: 'Mobile Tyre Fitting Camden | Kentish Town & Holborn',
    metaDescription: `Flat tyre in Camden Town, Kentish Town, Hampstead or Holborn? A mobile fitter comes to your car in Camden, 24/7. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Camden, Holborn to Hampstead',
    intro:
      'Camden reaches from Holborn and Bloomsbury in the south, through Camden Town and Kentish Town, up to Hampstead and the edge of Highgate. Camden High Street, Hampstead Road and Kentish Town Road carry the A400, Chalk Farm Road is the A502, Kingsway and Southampton Row form the A4200, and Gray’s Inn Road is the A5200. TfL brought in 20mph speed limits on its roads in Camden from 31 March 2023. In Camden Town, the council has made the traffic-free stretch of the High Street permanent between the Britannia Junction and the junction with Jamestown Road and Hawley Crescent, and buses towards Chalk Farm now travel along Kentish Town Road and then Hawley Crescent, so a van has to come in from a side street. On the northern edge, Kenwood House visitors park at the West Lodge car park, and parking is only available within opening hours. For the M25, the A41 Finchley Road heads north-west towards junctions 19 and 20. Give us the street and the nearest crossing road, and we can plan the approach.',
    roads: ['A400 Camden High Street, Hampstead Road and Kentish Town Road', 'A502 Chalk Farm Road', 'A4200 Kingsway and Southampton Row', 'A5200 Gray’s Inn Road', 'A41 Finchley Road, Swiss Cottage'],
    landmarks: ['Kenwood House', 'Camden Lock Market', 'Royal Free Hospital', 'British Museum', 'Primrose Hill'],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: 'My car is near Camden Lock. Can a fitter reach me?',
        a: 'Yes, from a road that is open to traffic. The pedestrianised part of the High Street has barriers at each end, so do not drive into it on a flat. Tell us the nearest open street, such as Jamestown Road, Hawley Crescent or Kentish Town Road, and the fitter can meet you there.',
      },
      {
        q: 'I have a flat in the Kenwood House car park. Can the van get in?',
        a: 'Perhaps not into a bay. English Heritage says parking is available only for vehicles that can fit within a marked bay (4.6m x 2.3m), so the fitter may stop on Hampstead Lane and carry the wheel and tools to your car. The car park closes every evening, so ring early if it is getting late.',
      },
      {
        q: 'I am on Finchley Road at Swiss Cottage with a flat. What now?',
        a: 'Leave the A41 at the first left turn you can take safely. Finchley Road is a busy TfL road here, and a fitter cannot work beside moving traffic. Pull up in a residential street where the car sits level, note a house number or a shop name opposite, and we can send the fitter straight to it.',
      },
    ],
    safetyTip:
      'On Kingsway and Southampton Row, the kerbside lanes carry buses and cyclists all day. If a tyre fails, keep moving at walking pace until you can turn into a side street, stop clear of any bus stop or loading bay, and get out on the pavement side.',
    hubSlug: 'north-london',
    neighbourSlugs: ['islington', 'westminster', 'brent', 'barnet', 'haringey'],
    m25RangeSlugs: ['j16-j21'],
    serviceSlugs: ['tyre-blowout', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'OSM checks and primary council/TfL/English Heritage review, 2026-12-12', date: '2026-12-12', source: 'OSM' },
  },

  // ───────────── Surrounding towns, batch S1 (2026-12-13) ─────────────
  {
    slug: 'reigate-and-banstead',
    updatedOn: '2026-12-20',
    name: 'Reigate and Banstead',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Reigate & Redhill | Banstead',
    metaDescription: `Flat tyre in Reigate, Redhill, Banstead or Horley? A mobile fitter comes to your vehicle where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Reigate, Redhill and Banstead',
    intro:
      'Reigate and Banstead is the Surrey borough that stretches from Banstead and Kingswood on the North Downs, through Reigate and Redhill, to Horley near Gatwick. The A217 is its spine. At Kingswood, Brighton Road is a 40 mph trunk section, and in Reigate the same route turns into Bancroft Road, a one-way street with a 20 mph limit. In Redhill, London Road takes the A23 one way through the centre. Of the council’s Reigate car parks, Bancroft Road car park has 357 spaces, the most of any of them. South of Redhill, East Surrey Hospital asks every visitor to park in the visitors/public car park which is located along Canada Avenue, in between the Main Entrance and East Entrance. Say which car park, road or entrance you are at and the direction you were travelling, and read us the tyre size from the kerb side if you can.',
    roads: ['A217 Brighton Road, Kingswood', 'A217 Bancroft Road, Reigate', 'A23 London Road, Redhill', 'Canada Avenue (East Surrey Hospital)', 'Three Arch Road', 'Margery Lane'],
    landmarks: ['East Surrey Hospital', 'Priory Park, Reigate', 'Reigate Hill and Wray Lane', 'The Belfry Shopping Centre, Redhill'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre is flat near East Surrey Hospital. Where will the fitter find me?',
        a: 'In the visitor car park off Canada Avenue if you have already parked, so name the entrance you are closest to. The trust says traffic congestion has been a historic issue for East Surrey Hospital due to the layout of Three Arch Road, so expect queues at busy times. Stay with the car rather than walking out to the road to look for the van.',
      },
      {
        q: 'I am parked at Margery Wood on Reigate Hill. Can you come up there?',
        a: 'Usually. Surrey County Council describes Margery Wood car park as minutes from J8 of M25, taking the A217 north towards Sutton, then first left into Margery Lane. Blue Badge parking is at Fort Lane and Margery Wood, and the café at Wray Lane car park is not run by the National Trust. Tell us which of those car parks you are in, as they are a fair walk apart.',
      },
      {
        q: 'Do you cover Banstead and Horley as well as Reigate?',
        a: 'Yes, the whole borough. In Reigate, the Town Hall and London Road car parks are weekends only, so on a weekday use Bancroft Road, Bell Street or Upper West Street and give us the row. On the Kingswood stretch of the A217, do not pull onto the verge; turn into the next side road and call from there.',
      },
    ],
    safetyTip:
      'Bancroft Road in Reigate and London Road in Redhill are both one-way, so circling back to a car park takes longer than you expect. If a tyre fails on either, keep rolling slowly with the traffic to the next car park entrance or side street instead of halting in the lane, and climb out on the pavement side.',
    hubSlug: 'south-london',
    neighbourSlugs: ['sutton', 'croydon', 'tandridge', 'guildford', 'epsom-and-ewell', 'crawley'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['puncture-repair', 'tyre-blowout'],
    factChecked: { by: 'OSM checks and primary council/NHS review, 2026-12-13', date: '2026-12-13', source: 'OSM' },
  },
  {
    slug: 'windsor-and-maidenhead',
    updatedOn: '2026-12-13',
    name: 'Windsor and Maidenhead',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Windsor & Maidenhead | Ascot',
    metaDescription: `Flat tyre in Windsor, Maidenhead or Ascot? A mobile fitter comes to your car in Berkshire once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Windsor, Maidenhead and Ascot',
    intro:
      'The Royal Borough of Windsor and Maidenhead follows the Thames through Berkshire, from Maidenhead in the north-west past Windsor to Ascot and Sunninghill in the south. Headroom is the first thing a fitter asks about here, because so much parking is in decks. In Windsor, Victoria Street is a pay and display multi-storey car park with 206 spaces and a height restriction of 1.8 metres. In Maidenhead, Hines Meadow is entered from St Cloud Way (A4) only, and Vicus Way has 503 spaces over 10 levels with 2.1 metres of clearance. South of the town, Legoland Windsor Resort is on the B3022 Winkfield Road, a 60 mph road, and the resort warns that some sat nav systems may incorrectly direct you into a residential street. Give us the car park, deck and bay, or the road and nearest turning, and say whether the car can still move.',
    roads: ['A4 St Cloud Way, Maidenhead', 'B3022 Winkfield Road', 'B3022 Thames Street, Windsor', 'Vicus Way, Maidenhead', 'Stafferton Way, Maidenhead', 'Victoria Street, Windsor'],
    landmarks: ['Windsor Castle', 'Legoland Windsor Resort', 'Home Park, Windsor', 'Braywick Park', 'Maidenhead station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Can you meet me in a Home Park car park below Windsor Castle?',
        a: 'Often. Windsor Great Park, which lists the Home Park Public car parks, says that at weekends and during events, these car parks may be closed, and there is no overnight parking. If you are already parked inside, give us the car park name and where the car is. If the gates are shut, pick a town car park instead and tell us which.',
      },
      {
        q: 'A tyre went as we left Legoland. What should we do?',
        a: 'Stay in the resort car park if you can, rather than stopping on Winkfield Road. The resort asks guests not to park in local roads nearby, and a marked bay gives the fitter room to work beside the wheel. Tell us the row or the nearest sign, plus the tyre size printed on the sidewall.',
      },
      {
        q: 'Will a fitter’s van fit inside a Maidenhead multi-storey?',
        a: 'It depends which one. Hines Meadow and Stafferton Way each have a 1.9 metre height restriction, while Vicus Way allows 2.1 metres. If you are on an upper deck and the car rolls safely at walking pace, coming down to the lowest level or out to the street makes the job quicker.',
      },
    ],
    safetyTip:
      'Thames Street in Windsor carries the B3022 past the castle, with crowds on the pavements and coaches pulling in. If a tyre fails there, do not stop by the castle walls or on a crossing; creep on to a town car park, put the hazards on and wait on the footway, clear of the kerb.',
    hubSlug: 'west-london',
    neighbourSlugs: ['slough', 'spelthorne', 'beaconsfield-gerrards-cross', 'runnymede', 'bracknell', 'reading'],
    m25RangeSlugs: ['j11-j15'],
    serviceSlugs: ['puncture-repair', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/operator/Crown Estate review, 2026-12-13', date: '2026-12-13', source: 'OSM' },
  },
  {
    slug: 'gravesham',
    updatedOn: '2026-12-20',
    name: 'Gravesham',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Gravesend | Northfleet & the A2',
    metaDescription: `Flat tyre in Gravesend, Northfleet or near the A2? A mobile fitter comes to your vehicle in Kent where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Gravesend and Northfleet',
    intro:
      'Gravesham is the Kent borough around Gravesend and Northfleet, reaching south from the Thames towards Meopham, with the A2 dual carriageway crossing it on the way to the Medway towns. In Gravesend, West Street carries the A226 one way beside the river, Rochester Road takes the A226 east at 40 mph, and Wrotham Road is the one-way A227 leading into the centre. The council’s Parrock Street ANPR car park has 569 spaces and no height restrictions, so a van can get in, and you can pay by contactless at the exit barrier. West Street car park, nearer the river, has 76 spaces. Out by the A2, Cyclopark is just off the A2 at the Gravesend (A227) junction. Tell us the car park, street or junction you are at, and the tyre size if you can see it without standing in the road.',
    roads: ['A2 (Gravesend junctions)', 'A226 West Street, Gravesend', 'A226 Rochester Road', 'A227 Wrotham Road', 'Parrock Street', 'Brewers Road, Shorne'],
    landmarks: ['Cyclopark', 'Shorne Woods Country Park', 'Gravesend station', 'St George’s car park, Gravesend', 'Gravesham Civic Centre'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Can a fitter reach me at Shorne Woods Country Park?',
        a: 'Yes, while the car park is open. The height restriction for Shorne Woods Country Park is 2m, and Kent County Council locks the car park daily at dusk, so on a winter afternoon ring early and say how long you have before the gates close. Tell us whether you are on the hard standing or the gravel.',
      },
      {
        q: 'I have a puncture at Cyclopark. Where should I wait?',
        a: 'In the car park, in a bay away from the entrance road. Its 200-space car park is run on a pay on exit, ANPR, barrierless system, so the fitter can drive straight in without a ticket. Tell us whether you are in the main car park or the overflow one.',
      },
      {
        q: 'Which Gravesend car park is easiest for a roadside tyre change?',
        a: 'An open deck or surface car park with room beside the wheel. Parrock Street is open 24 hours a day with no height limit, and West Street is handy if you broke down near the river. Avoid waiting on West Street itself: it is a one-way A road, so we would rather meet you in a bay.',
      },
    ],
    safetyTip:
      'The A2 through Gravesham is a fast dual carriageway with short slip roads at the Gravesend junctions. If a tyre fails, do not stop on a slip road or the verge; carry on to the top of the junction, leave the main road and find a car park or a quiet street. If you cannot move, switch the hazards on and call 999.',
    hubSlug: 'east-london',
    neighbourSlugs: ['sevenoaks', 'bexley', 'dartford', 'maidstone'],
    m25RangeSlugs: ['j1a-j5'],
    serviceSlugs: ['tyre-blowout', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'OSM checks and primary council/operator/KCC review, 2026-12-13', date: '2026-12-13', source: 'OSM' },
  },
  {
    slug: 'tandridge',
    updatedOn: '2026-12-13',
    name: 'Tandridge',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Oxted & Caterham | Tandridge',
    metaDescription: `Flat tyre in Oxted, Caterham, Godstone or Lingfield? A mobile fitter comes to your car in east Surrey once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Tandridge: Oxted, Caterham and Lingfield',
    intro:
      'Tandridge is the east Surrey district that runs from Caterham and Whyteleafe, on the edge of Croydon, down through Godstone and Oxted to Lingfield and the Sussex border. The A22 is the main north–south road: at Whyteleafe, Godstone Road is the A22 trunk road with a 30 mph limit, and Godstone itself is at the junction of the A22 and A25. Further south, Eastbourne Road is the B2236 at 40 mph. The district council’s car parks share one rule that matters for a mobile fitter: no vehicles over two metres in height (including any load), with height barriers in place, and no caravans, motor homes or trailers. In Oxted, Ellice Road is an automatic number plate recognition barrier car park, where you pay on exit at the machine. Tell us the car park or road and the nearest village, and the tyre size if you can read it.',
    roads: ['A22 Godstone Road, Whyteleafe', 'A25 Oxted Road, Godstone', 'B2236 Eastbourne Road', 'Harestone Valley Road, Caterham', 'Station Road East, Oxted', 'Ellice Road, Oxted'],
    landmarks: ['Lingfield Park Racecourse', 'Godstone Green', 'Oxted station', 'Caterham station', 'Caterham War Memorial, Town End'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Can you meet me at Godstone Green?',
        a: 'Yes. Surrey County Council places the parish car park by the pond at Godstone Green, opposite the White Hart pub, postcode RH9 8DU, and it is free for 3 hours. Say where in the car park you are. If it was full and you have pulled onto a roadside space instead, tell us which side of the green.',
      },
      {
        q: 'I have a flat at Lingfield Park. What should I tell you?',
        a: 'The racecourse says there is a lot of free parking at Lingfield Park and asks sat nav users to use the postcode RH7 6PQ. Give us that postcode first, then the car park and the row or a nearby sign, because the parking areas are large and the van needs to find the right one.',
      },
      {
        q: 'Will the van get into an Oxted or Caterham council car park?',
        a: 'Not always. The council’s height barriers keep out anything over two metres, and some fitting vans are taller than that. If ours cannot get in, we will agree a lawful spot close by, such as a side street, and you can roll the car there slowly if the tyre allows.',
      },
    ],
    safetyTip:
      'The A22 through Whyteleafe and Caterham is a busy trunk road with few places to pull in. If a tyre fails, keep moving gently to the next side road or car park entrance rather than stopping on the carriageway, and once out of the car, stand back behind a wall or verge.',
    hubSlug: 'south-london',
    neighbourSlugs: ['croydon', 'bromley', 'sevenoaks', 'reigate-and-banstead', 'crawley'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['run-flat-tyres', 'puncture-repair'],
    factChecked: { by: 'OSM checks and primary council/operator review, 2026-12-13', date: '2026-12-13', source: 'OSM' },
  },
  {
    slug: 'beaconsfield-gerrards-cross',
    updatedOn: '2026-12-20',
    name: 'Beaconsfield and Gerrards Cross',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Beaconsfield & Gerrards Cross',
    metaDescription: `Flat tyre in south Bucks or on the M40 near Beaconsfield? A mobile fitter comes to your vehicle where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Beaconsfield and Gerrards Cross',
    intro:
      'Beaconsfield and Gerrards Cross are the main towns of the former South Bucks district, now part of Buckinghamshire, between the M40 and the M25. The A40 Oxford Road crosses Gerrards Cross at 50 mph, and Packhorse Road carries the B416 through the town. Beaconsfield Services sits at M40 junction 2, about four miles north of the M25, and parking there is free for the first 3 hours. In Gerrards Cross, the council’s Station Road car park has 114 standard parking spaces and is open 24 hours, and in Beaconsfield the Penncroft car park on Burkes Road has 98 standard parking spaces. At Beaconsfield station, the multi-storey on Penn Road has a maximum entrance height of 2.10m. Tell us the car park and level, or the road and the nearest junction, and whether the car can still be driven slowly.',
    roads: ['M40 junction 2 (Beaconsfield)', 'A40 Oxford Road, Gerrards Cross', 'B416 Packhorse Road', 'Station Road, Gerrards Cross', 'B474 Penn Road, Beaconsfield', 'Burkes Road, Beaconsfield'],
    landmarks: ['Beaconsfield Services', 'Bekonscot Model Village', 'Burnham Beeches', 'Gerrards Cross station', 'Beaconsfield station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre went on the M40. Can I wait at Beaconsfield Services?',
        a: 'Yes, if you are already there or can reach it safely. Extra lists 585 car parking spaces, and parking is free for the first 3 hours. If you are stopped elsewhere on the M40, call from safety with your location. We can fit at suitable motorway locations where it is safe and lawful.',
      },
      {
        q: 'Will a fitter’s van fit in the Gerrards Cross car parks?',
        a: 'The council ones, yes: Packhorse Road and Station Road both have no height restrictions and are open around the clock. Give us the bay or the nearest pay machine, and say if you are parked in a disabled bay so the fitter can bring the van alongside.',
      },
      {
        q: 'I am parked at Beaconsfield station. Can the fitter get to me?',
        a: 'Check the sign at the entrance first. The Penn Road multi-storey is run by APCOA and its entrance is too low for some vans. If you are on an upper level and the car rolls safely, come down and out, or move to Penncroft on Burkes Road, and tell us where you end up.',
      },
    ],
    safetyTip:
      'The A40 through Gerrards Cross and on towards Beaconsfield is a 50 mph road with very few safe places to stop. If a tyre fails, slow down, signal and turn into the next side road or car park instead of stopping on the verge, then wait well back from passing traffic.',
    hubSlug: 'west-london',
    neighbourSlugs: ['slough', 'hillingdon', 'windsor-and-maidenhead', 'high-wycombe'],
    m25RangeSlugs: ['j16-j21'],
    serviceSlugs: ['motorway-m25-callout', 'tyre-blowout'],
    factChecked: { by: 'OSM checks and primary council/operator review, 2026-12-13', date: '2026-12-13', source: 'OSM' },
  },

  // ───────────── Surrounding towns, batch S2 (2026-12-14) ─────────────
  {
    slug: 'guildford',
    updatedOn: '2026-12-20',
    name: 'Guildford',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Guildford | Ripley & the A3',
    metaDescription: `Flat tyre in Guildford, Ripley or near A3 Wisley? A mobile fitter comes to your vehicle where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Guildford, Ripley and Wisley',
    intro:
      'Guildford borough follows the A3 through west Surrey, from Ripley and Wisley in the north-east down to the town itself. Through the town the A3 is the Guildford and Godalming Bypass, a trunk road, while Ladymead carries the A25 at 40 mph and Woodbridge Road carries the A322 north. In the centre, the council’s multi-storeys are ANPR barrier car parks where you pay on foot before driving out, and their headroom differs. York Road multi-storey, on Denmark Road, has 595 spaces and a height restriction of 1.83m, while Castle multi-storey on Sydenham Road has 342 spaces and allows 2.00m. On the west side of town, the Royal Surrey County Hospital says on-site parking is very limited. Tell us the car park and level, or the road and the nearest junction, and read us the tyre size if you can do it from the kerb side.',
    roads: ['A3 Guildford and Godalming Bypass', 'A25 Ladymead', 'A322 Woodbridge Road', 'Gill Avenue (Royal Surrey County Hospital)', 'Denmark Road (York Road multi-storey)', 'B2215 Portsmouth Road, Ripley'],
    landmarks: ['Royal Surrey County Hospital', 'RHS Garden Wisley', 'The Friary, Guildford', 'Guildford station', 'Guildford Cathedral'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre is flat at the Royal Surrey. Where will the fitter find me?',
        a: 'Tell us which side of the hospital you are on. The trust warns that the post code will take you to the rear of the hospital on sat navs, where the Oncology Car Park is reached via Egerton Road. The Main Car Park is directly outside the front, with overflow further along Gill Avenue in front of the Cedar Centre. Stay with the car in its bay rather than walking out to the road.',
      },
      {
        q: 'I am at RHS Wisley. What should I do?',
        a: 'Stay in your bay and tell us which car park you are in; if site staff ask, the fitter will move to where they direct. Car parking is free at the garden. The way in has changed: drivers now use the Ockham Park roundabout and go onto the new bridge and over the A3 to the existing RHS Wisley entrance. The RHS suggests checking your sat nav before you travel, so mention the bridge when you call.',
      },
      {
        q: 'Will the van fit inside a Guildford multi-storey?',
        a: 'Not always. York Road has a 1.83m limit and Castle 2.00m, and some fitting vans are taller. Both are open 24 hours, so only if the tyre is still on the rim and the car steers normally, and it can move at walking pace, pay at the machine, bring it down and out to a spot where it is legal to stop, then call us with where you have ended up.',
      },
    ],
    safetyTip:
      'The A3 through Guildford is a trunk road carrying fast traffic. If a tyre fails there, do not stop on a slip road or the verge; carry on slowly to the next exit, leave the A3 and pull into a car park or side street. Get out on the side away from traffic, and ring 999 first if anyone is in danger.',
    hubSlug: 'south-london',
    neighbourSlugs: ['runnymede', 'reigate-and-banstead', 'woking'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['puncture-repair', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary council/NHS/RHS review, 2026-12-14', date: '2026-12-14', source: 'OSM' },
  },
  {
    slug: 'dacorum',
    updatedOn: '2026-12-20',
    name: 'Dacorum',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Hemel Hempstead | Berkhamsted',
    metaDescription: `Flat tyre in Hemel Hempstead, Berkhamsted or near the A41? A mobile fitter comes to your vehicle where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Hemel Hempstead, Berkhamsted and Tring',
    intro:
      'Dacorum is the west Hertfordshire borough around Hemel Hempstead, Berkhamsted and Tring, with the A41 passing Berkhamsted as a 70 mph trunk road. In Hemel, Breakspear Way carries the A414 as a dual carriageway, and the same route runs through the Plough Roundabout at 30 mph near the town centre. Marlowes is the main shopping street, and London Road through Apsley is the A4251. Winter matters for where you wait. When there is snow or heavy frost the council aims to treat only a short list of Hemel car parks: High Street, Moor End Road, Queensway, Water Gardens (South) and Water Gardens (North) upper deck only. Tell us the car park and deck, or the road and the roundabout you are nearest, and whether the car can still roll.',
    roads: ['A414 Breakspear Way', 'The Plough Roundabout (A414)', 'A41 (Berkhamsted)', 'Marlowes, Hemel Hempstead', 'A4251 London Road, Apsley', 'Boundary Way, Maylands'],
    landmarks: ['Hemel Hempstead Hospital', 'Water Gardens, Hemel Hempstead', 'Bridgewater Monument, Ashridge', 'Hemel Hempstead station', 'Berkhamsted station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre went at Hemel Hempstead Hospital. Where should I wait?',
        a: 'In a marked bay off Hillfield Road, not in a drop-off lane. West Hertfordshire Teaching Hospitals has drop off areas outside the level 3 and level 1 Verulam wing entrance, and those need to stay clear for patients. If you are unsure where you may leave the car, the parking office is a blue hut located on level 3, Verulam Wing, to the side of the entrance.',
      },
      {
        q: 'Is the Water Gardens car park a good place to meet the fitter?',
        a: 'Often. The council lists 15 disabled bays at Water Gardens (North), lower deck only, so if you are in one of them with a Blue Badge, say so and the fitter can plan where to put the van. On an icy morning, remember the lower deck of the North car park is not on the council’s treatment list.',
      },
      {
        q: 'A tyre is losing air near the Dutch-style roundabout on Boundary Way. What should I do?',
        a: 'Carry on round, leave the roundabout and stop in a side road in Maylands. Hertfordshire County Council built it for safer and more accessible journeys for those walking, wheeling and cycling, so expect people crossing on foot and by bike, and never stop on the roundabout or its approaches.',
      },
    ],
    safetyTip:
      'If a tyre fails on Breakspear Way, a dual carriageway stretch of the A414, or on the A41 trunk road past Berkhamsted, do not stop on the verge. Keep moving steadily to the next exit and a car park or quiet road. If you cannot get off, stay belted in with the hazards on and call 999.',
    hubSlug: 'north-london',
    neighbourSlugs: ['st-albans', 'harrow', 'watford', 'luton'],
    m25RangeSlugs: ['j16-j21'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/county review, 2026-12-14', date: '2026-12-14', source: 'OSM' },
  },
  {
    slug: 'dartford',
    updatedOn: '2026-12-14',
    name: 'Dartford',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Dartford | Greenhithe & Bluewater',
    metaDescription: `Flat tyre in Dartford, Greenhithe or at Bluewater? A mobile fitter comes to your car in Kent once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Dartford, Greenhithe and Swanscombe',
    intro:
      'Dartford is the Kent borough between Bexley and Gravesham, covering Dartford town, Stone, Greenhithe and Swanscombe, with Bluewater between Stone and Greenhithe. Crossways Boulevard in Greenhithe takes the A206 as a 40 mph dual carriageway, Watling Street near Bluewater is the A296 at 40 mph, and Bluewater Parkway is a 30 mph road. Parking at Bluewater is free of charge all day, everyday, and there are 13,000 car parking spaces, all of which are extra wide. Motorhomes, minibuses and other large vehicles go to the 15 designated open air spaces in the Bluewater Coach Park, inside the Village Car Park. Tell us the car park, road or entrance you are at, and the tyre size if you can read it safely.',
    roads: ['A206 Crossways Boulevard, Greenhithe', 'A296 Watling Street', 'Bluewater Parkway', 'Princes Road, Dartford', 'Darenth Wood Road'],
    landmarks: ['Bluewater', 'Darent Valley Hospital', 'Priory Shopping Centre, Dartford', 'Central Park, Dartford', 'Dartford Heath', 'Dartford station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre is flat at Bluewater. What should I tell you?',
        a: 'The car park and the nearest entrance. Bluewater names its car parks by colour, such as Red, Green and Yellow, and the bays are extra wide. Stay in your bay and tell us which car park; if site staff ask, the fitter will move to where they direct. If you came in a motorhome or minibus and have not parked yet, follow the bright blue signs for the Coach Park and call us from there.',
      },
      {
        q: 'Can you reach me at Darent Valley Hospital?',
        a: 'Yes, but think about where the car sits. Dartford and Gravesham NHS Trust says car parking spaces at Darent Valley Hospital are limited, and the bays by the main entrance are for picking up or dropping off passengers only, so do not wait there. If the car can roll, move it into an allocated bay and tell us which car park you are in.',
      },
      {
        q: 'Do you cover Greenhithe and Swanscombe as well as Dartford?',
        a: 'Yes, the whole borough. On Crossways Boulevard, a 40 mph dual carriageway, do not stop in the lane; turn into the next side road or retail car park and ring from there. Watling Street by Bluewater runs at the same speed, so the same rule applies.',
      },
    ],
    safetyTip:
      'Princes Road and Watling Street, the roads you take to Darent Valley Hospital and Bluewater, both run at 40 mph. If a tyre fails on either, do not stop on a roundabout or its approach; carry on to the hospital or Bluewater car parks, or a side road, and only put the hazards on once you are parked out of the traffic.',
    hubSlug: 'east-london',
    neighbourSlugs: ['bexley', 'gravesham', 'sevenoaks', 'thurrock'],
    m25RangeSlugs: ['j1a-j5'],
    serviceSlugs: ['puncture-repair', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-14', date: '2026-12-14', source: 'OSM' },
  },
  {
    slug: 'st-albans',
    updatedOn: '2026-12-14',
    name: 'St Albans',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting St Albans | Harpenden & Redbourn',
    metaDescription: `Flat tyre in St Albans, Harpenden or London Colney? A mobile fitter comes to your car in Herts once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in St Albans and Harpenden',
    intro:
      'St Albans district runs from the city itself north to Harpenden and Redbourn and south-east to London Colney. The A414 North Orbital Road crosses the south of the district as a trunk road and meets the A1081 at the London Colney trunk roundabout. In the city, Holywell Hill carries the A5183 at 20 mph and Hatfield Road is the A1057. The council’s Drovers Way and Russell Avenue multi-storeys are barrier-controlled car parks in St Albans City Centre, and their lifts operate daily between 8:00am and 6:00pm, so after six you take the stairs. Verulamium is a short stay car park on St Michaels Street with 150 spaces, and Westminster Lodge, off Holywell Hill, has 325 spaces. Tell us the car park and deck, or the road and nearest junction, and the tyre size if you can see it.',
    roads: ['A414 North Orbital Road', 'London Colney Roundabout (A414/A1081)', 'A5183 Holywell Hill', 'A1057 Hatfield Road', 'Drovers Way', 'St Michael’s Street'],
    landmarks: ['St Albans City Hospital', 'St Albans Cathedral', 'Verulamium Park', 'St Albans City station', 'Westminster Lodge'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre is flat at St Albans City Hospital. Where do I wait?',
        a: 'Off Waverley Road in a parking bay, not in the drop off area located outside the main Gloucester building entrance, which needs to stay clear. If you need to check where you can leave the car, West Hertfordshire Teaching Hospitals has its parking office in the blue hut located along the main road to the front of the main entrance.',
      },
      {
        q: 'Can I meet the fitter at the cathedral?',
        a: 'Not on its grounds: visitor parking is not available at St Albans Cathedral, and its few accessible spaces must be pre-booked by Blue Badge holders at least one working day ahead. Use Verulamium, Westminster Lodge or the council’s London Road car park instead, and tell us which.',
      },
      {
        q: 'I am on an upper deck at Drovers Way after 6pm. What now?',
        a: 'The lifts will be off, so use the stairs and keep children close. If the car rolls safely at walking pace, bring it down to the lowest level near the exit barrier, which gives the fitter more room. If it will not move, tell us the deck and bay number.',
      },
    ],
    safetyTip:
      'On the A414 North Orbital Road and at the London Colney Roundabout traffic is fast. If a tyre fails, do not stop on the roundabout or the verge; keep going to the next exit, turn into a side road or car park, then call us. If you cannot get off the main road, stay belted in with the hazards on and ring 999.',
    hubSlug: 'north-london',
    neighbourSlugs: ['dacorum', 'barnet', 'welwyn-hatfield', 'hertsmere', 'watford', 'luton'],
    m25RangeSlugs: ['j16-j21', 'j22-j27'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/cathedral review, 2026-12-14', date: '2026-12-14', source: 'OSM' },
  },
  {
    slug: 'runnymede',
    updatedOn: '2026-12-14',
    name: 'Runnymede',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Egham & Chertsey | Runnymede',
    metaDescription: `Flat tyre in Egham, Chertsey or Addlestone? A mobile fitter comes to your car in Surrey once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Egham, Chertsey and Addlestone',
    intro:
      'Runnymede is the Surrey borough of Egham, Chertsey, Addlestone and Virginia Water, beside the Thames. The Egham By-Pass carries the A30 as a 50 mph dual carriageway, Guildford Road past St Peter’s Hospital is the A320 at 40 mph, and Staines Road at Thorpe is the A320 again at 50 mph. Height limits matter in the council’s car parks. Chertsey Meads A car park on Mead Lane has a maximum height of 2.1 m and is a free stay car park, while Hummer Road in Egham allows 2.25m and has 75 marked bays. At Thorpe, the resort warns that some Sat Navs aren’t so savvy and may lead you to Norlands Lane, a 60 mph lane; its main entrance is on Staines Road, under the big rollercoaster track. Tell us the car park, road or entrance you are at, and read us the tyre size if you can.',
    roads: ['A30 Egham By-Pass', 'A320 Guildford Road, Lyne', 'A320 Staines Road, Thorpe', 'Norlands Lane', 'Mead Lane, Chertsey', 'Hummer Road, Egham'],
    landmarks: ['St Peter’s Hospital', 'Thorpe Park', 'Royal Holloway', 'Runnymede Pleasure Ground', 'Egham station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre is flat at St Peter’s Hospital. Where will the fitter find me?',
        a: 'Say which car park you are in. The trust lists barriered car parking on levels 2 and 2.5 of the multi deck car park, in the Urgent and Emergency Care Car Park and on the top floor of Abbey Wing, and all patient car parks are now ANPR. If you parked in the council’s Woodland car park on Guildford Road instead, note that NHS concessions do not apply in this car park, and it has a 2.1 m height limit.',
      },
      {
        q: 'We have a flat at Thorpe Park. What should we do?',
        a: 'If you are already in the resort car park, stay there and read us the nearest sign, as parking is signposted on the day. If you are still arriving, look for the rollercoaster over the main entrance on Staines Road rather than following a sat nav down Norlands Lane, and do not stop on the lane to check the tyre.',
      },
      {
        q: 'Is Chertsey Meads a good place to wait?',
        a: 'It can be. The council lists 43 marked bays there, a 2.1 m maximum height and no return within 2 hours, so tell us if the car has a roof box or you are in a tall vehicle. Give us your spot in the car park, and stay with the car rather than walking out to Mead Lane.',
      },
    ],
    safetyTip:
      'The A30 Egham By-Pass is a 50 mph dual carriageway and the A320 past St Peter’s Hospital runs at 40 mph. If a tyre fails on either, do not pull onto the verge; go on to the next turning or car park and stop where the car sits level. Get everyone out on the side away from traffic.',
    hubSlug: 'west-london',
    neighbourSlugs: ['spelthorne', 'windsor-and-maidenhead', 'guildford', 'elmbridge', 'bracknell', 'woking'],
    m25RangeSlugs: ['j11-j15'],
    serviceSlugs: ['tyre-blowout', 'puncture-repair'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-14', date: '2026-12-14', source: 'OSM' },
  },

  // ───────────── Surrounding towns, batch S3 (2026-12-15) ─────────────
  {
    slug: 'welwyn-hatfield',
    updatedOn: '2026-12-15',
    name: 'Welwyn Hatfield',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Hatfield & Welwyn Garden City',
    metaDescription: `Flat tyre in Hatfield or Welwyn Garden City? A mobile fitter comes to your car in Hertfordshire once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Hatfield and Welwyn Garden City',
    intro:
      'Welwyn Hatfield is the Hertfordshire borough of two towns, Welwyn Garden City and Hatfield. In Hatfield, Comet Way carries the A1001 as a dual carriageway past The Galleria, mapped at 50 mph with a 60 mph stretch, and the A1000 Great North Road runs up the east side of the town. Two council multi-storeys serve the town centres, and their headroom differs: Campus West car park in Welwyn Garden City has 433 spaces with a height restriction of 2.3m, while The Common multi-storey in Hatfield has 420 spaces and a 2.1m limit. On the south-east side of Welwyn Garden City, the New QEII Hospital’s main public car park is accessed from Howlands, a 30 mph road. Tell us the car park and level, or the road and the nearest roundabout, and read us the tyre size if you can see it from the pavement side.',
    roads: ['A1001 Comet Way, Hatfield', 'A1000 Great North Road', 'B195 The Campus, Welwyn Garden City', 'Howlands, Welwyn Garden City', 'The Common, Hatfield'],
    landmarks: ['New QEII Hospital', 'Hatfield House', 'The Galleria, Hatfield', 'Welwyn Garden City station', 'Hatfield station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre is flat at the New QEII Hospital. Where should I wait?',
        a: 'In a bay in the main car park, not at the kerb. The East and North Hertfordshire trust keeps a 20-minute drop-off zone outside the Urgent Care Centre and Howlands Clinic entrances, so leave that clear for patients. The car park is pay on exit when charging, and the pay point is situated next to the main hospital entrance, so settle up there before the car leaves.',
      },
      {
        q: 'Can you reach me at Hatfield House?',
        a: 'Yes, in the visitor car park. Hatfield Park says that if your Sat Nav tries to take you through Old Hatfield, ignore it and follow the brown tourist signs; the car park is accessed through George’s Gate, a few hundred yards on from the Station Lodge entrance. If the gate is shut, the park says to press ‘Security’ on the access panel and it will be opened remotely.',
      },
      {
        q: 'Will the van fit inside Campus West or The Common?',
        a: 'Campus West allows 2.3m and The Common 2.1m, which suits many fitting vans but not every one. At The Common the stairwells and top floor are closed 7pm to 7am, so after dark bring the car down to a lower deck if it rolls safely at walking pace. Tell us the deck and bay number when you call.',
      },
    ],
    safetyTip:
      'A burst on Comet Way, where the A1001 dual carriageway sweeps past The Galleria at up to 60 mph, will tug the steering hard. Grip the wheel, ease off without stamping on the brake, and leave at the next turning towards the business park or a retail car park; the grass beside the carriageway is no place to change a wheel.',
    hubSlug: 'north-london',
    neighbourSlugs: ['st-albans', 'hertsmere', 'stevenage'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['puncture-repair', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary council/NHS/estate review, 2026-12-15', date: '2026-12-15', source: 'OSM' },
  },
  {
    slug: 'elmbridge',
    updatedOn: '2026-12-15',
    name: 'Elmbridge',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Esher, Walton & Weybridge',
    metaDescription: `Flat tyre in Esher, Walton-on-Thames or Weybridge? A mobile fitter comes to your car in Surrey once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Esher, Walton and Weybridge',
    intro:
      'Elmbridge is the Surrey borough of Esher, Walton-on-Thames, Weybridge, Hersham and Cobham. The A3 Esher Bypass is a National Highways trunk road, mapped at 70 mph with 50 mph sections, and Portsmouth Road through Esher is the A307. In Cobham, Between Streets carries the A245 at 30 mph, and in Walton-on-Thames, Hersham Road is the A244. Two of the borough’s historic gardens shut their car parks at night. Claremont Landscape Garden sits on the east side of the A307 Portsmouth Road, and the National Trust says its car parks are locked at closing time; Painshill, on Between Streets, says its car park is closed and locked after closing time as well. Tell us the car park, road or entrance you are at, and the tyre size if you can read it.',
    roads: ['A3 Esher Bypass', 'A307 Portsmouth Road, Esher', 'A245 Between Streets, Cobham', 'A244 Hersham Road, Walton-on-Thames', 'More Lane, Esher', 'Station Avenue, Walton-on-Thames'],
    landmarks: ['Sandown Park Racecourse', 'Claremont Landscape Garden', 'Painshill, Cobham', 'Brooklands Museum', 'Mercedes-Benz World', 'Esher station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre went at Sandown Park. Where should I wait?',
        a: 'In your bay. The Jockey Club asks drivers using a Sat Nav to enter ‘Portsmouth Road’ rather than the Sandown Park postcode, which brings you to the main car park just off the A307, so give the fitter the same. On a raceday, if you parked free in the centre of the racecourse from the More Lane entrance, the course will be shut for approximately 10 minutes before and after each race, so the van may have to wait for it to reopen.',
      },
      {
        q: 'Can a fitter reach me at Claremont Landscape Garden?',
        a: 'Yes, in the National Trust car park by the entrance kiosk. Ring early in the afternoon if you can, because the car park is locked when the garden closes. The four 11kW electric vehicle charging points in the main car park make a handy landmark, so tell us how far you are from them.',
      },
      {
        q: 'We are at Painshill and our vehicle is tall. Is that a problem?',
        a: 'It can be. Painshill says the entrance to the car park has a barrier preventing access to high vehicles, and staff open it if high-vehicle drivers ring ahead. If our van cannot pass the barrier, we will agree a lawful spot close by on the phone, so call well before closing.',
      },
    ],
    safetyTip:
      'On the A3 Esher Bypass, a 70 mph trunk road, a tyre that lets go at speed needs a steady hand: keep straight and let the car slow by itself before indicating left. Aim for the A245 Painshill or A244 junction and a car park beyond it, not the verge or a slip road. Stranded in a lane? Keep your belt on, hazards on, and phone 999.',
    hubSlug: 'south-london',
    neighbourSlugs: ['kingston', 'spelthorne', 'runnymede', 'epsom-and-ewell'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['locking-wheel-nut-removal', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary operator review, 2026-12-15', date: '2026-12-15', source: 'OSM' },
  },
  {
    slug: 'hertsmere',
    updatedOn: '2026-12-15',
    name: 'Hertsmere',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Borehamwood | Potters Bar',
    metaDescription: `Flat tyre in Borehamwood, Elstree or Potters Bar? A mobile fitter comes to your car in Hertfordshire once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Borehamwood, Elstree and Potters Bar',
    intro:
      'Hertsmere is the south Hertfordshire borough of Borehamwood, Elstree and Potters Bar, just over the boundary from Barnet. In Borehamwood, Elstree Way carries the A5135 as a 30 mph dual carriageway, and Shenley Road is the B5378 through the shops, carrying on as Allum Lane towards Elstree. Check before leaving a car in a council car park late: the council says its car parks are accessible 24-hours a day apart from Furzehill Road car park, Borehamwood, which is locked overnight and has 208 spaces. The Civic Offices car park on Elstree Way has 391 spaces and is accessible 24 hours. In Potters Bar, Manor Road car park, off Darkes Lane, has 122 spaces and 4x DC Fast charging points. Tell us the car park, road or station you are at, and whether the car can still move.',
    roads: ['A5135 Elstree Way', 'B5378 Shenley Road', 'B5378 Allum Lane', 'Furzehill Road, Borehamwood', 'Darkes Lane, Potters Bar', 'Aldenham Road, Elstree'],
    landmarks: ['Aldenham Country Park', 'Elstree & Borehamwood station', 'Civic Offices, Borehamwood', 'Potters Bar station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Can the fitter reach me in the Elstree & Borehamwood station car park?',
        a: 'Usually, but check the height first. APCOA runs the car park on Allum Lane and lists the entrance height as Max. 2.00m, which can stop a taller van. There are 200 spaces in total, so tell us the row or the nearest sign, and if the van cannot get in we will agree a lawful spot outside.',
      },
      {
        q: 'I am at Aldenham Country Park. What should I tell you?',
        a: 'That you are inside the park off Aldenham Road. The park says some Sat Navs may lead you to other roads, so keep on Aldenham Road and look for its large signs. The car park is paid on the way out, by contactless card at the exit barrier, so stay in your bay and let the fitter come in to you.',
      },
      {
        q: 'My car is in Furzehill Road car park and it is getting late. What now?',
        a: 'Ring us straight away and say so, because the council locks that car park overnight. If the car will roll safely, move it to Brook Road or the Civic Offices car park, which stay open around the clock, and tell us which one you are in.',
      },
    ],
    safetyTip:
      'Elstree Way, the A5135 dual carriageway through Borehamwood, and Shenley Road through the shops are busy with buses and kerbside parking. After a blowout, do not stop in the traffic lane or across a bus stop; creep on to the Civic Offices car park on Elstree Way, which is open 24 hours, or the first side street, and step out onto the pavement rather than into the road.',
    hubSlug: 'north-london',
    neighbourSlugs: ['barnet', 'st-albans', 'welwyn-hatfield', 'watford'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['tyre-blowout', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'OSM checks and primary council/operator review, 2026-12-15', date: '2026-12-15', source: 'OSM' },
  },
  {
    slug: 'thurrock',
    updatedOn: '2026-12-15',
    name: 'Thurrock',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Grays & Tilbury | Thurrock',
    metaDescription: `Flat tyre in Grays, Tilbury or Purfleet? A mobile fitter comes to your car in Thurrock once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Grays, Tilbury and Purfleet',
    intro:
      'Thurrock is the Essex borough on the north bank of the Thames, taking in Grays, Tilbury, Purfleet and Corringham. In Tilbury, Dock Road carries the A126 at up to 50 mph, and Thames Road in Grays is the B189 at 20 mph down to the river. The council’s off-street car parks are all pay-and-display and open 24 hours a day, but its machines no longer accept or contain cash, so have a debit or credit card ready if you need to buy time while you wait. Grays Beach, on Thames Road, has 182 spaces, the largest of the council’s Grays car parks. Tell us the car park, road or landmark you are at, and the tyre size if you can read it safely.',
    roads: ['A126 Dock Road, Tilbury', 'B189 Thames Road, Grays', 'Argent Street, Grays', 'Fort Road, Tilbury', 'New Tank Hill Road, Purfleet'],
    landmarks: ['Tilbury Fort', 'Grays Beach Riverside Park', 'Grays station', 'RSPB Rainham Marshes car park, Purfleet', 'Purfleet station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Can you reach me at Tilbury Fort?',
        a: 'Yes. English Heritage lists free parking in front of the fort, with further parking available adjacent to World’s End Pub, and gives RM18 7NR for sat navs; the fort is half a mile east of Tilbury, off the A126. Tell us which of the two you are in, and stay with the car rather than walking out along Fort Road to look for the van.',
      },
      {
        q: 'I am at RSPB Rainham Marshes. Where should I wait?',
        a: 'In the reserve car park at Purfleet, off New Tank Hill Road. Parking there is free for RSPB members and Blue Badge holders, and other visitors pay through the Pay by Phone app, entering location number 809101, so you can stay in your bay while the fitter comes to you. Tell us where in the car park you are.',
      },
      {
        q: 'Which Grays car park is easiest for a roadside tyre change?',
        a: 'A surface car park with room beside the wheel, such as Grays Beach on Thames Road. Station House, opposite Grays rail station main entrance, has only 10 spaces, so a bay there may be hard to find. Remember the council machines take cards only.',
      },
    ],
    safetyTip:
      'Dock Road, the A126 into Tilbury, carries traffic for the Port of Tilbury at up to 50 mph. If a tyre goes, hold your line and slow gradually; do not stop on the verge, where large vehicles pass close. Indicate early, pull into the next side road or car park, such as off Fort Road, and once parked wait well back from the carriageway.',
    hubSlug: 'east-london',
    neighbourSlugs: ['havering', 'dartford', 'basildon'],
    m25RangeSlugs: ['j28-j31'],
    serviceSlugs: ['24-7-emergency-tyre-fitting', 'tyre-blowout'],
    factChecked: { by: 'OSM checks and primary council/English Heritage/RSPB review, 2026-12-15', date: '2026-12-15', source: 'OSM' },
  },
  {
    slug: 'epsom-and-ewell',
    updatedOn: '2026-12-15',
    name: 'Epsom and Ewell',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Epsom & Ewell | Stoneleigh',
    metaDescription: `Flat tyre in Epsom, Ewell or Stoneleigh? A mobile fitter comes to your car in Surrey once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Epsom and Ewell',
    intro:
      'Epsom and Ewell is the Surrey borough of Epsom town, Ewell, Stoneleigh and the racecourse on Epsom Downs. Dorking Road, past Epsom Hospital, is a 30 mph main road (A24); Ashley Road is the B290, partly one way in the town, and Hook Road is the B284 heading north, mapped at 30 and 40 mph. In the town, the council points medium-stay drivers to the Ashley Centre or Depot Road car park located at each end of town. Take care at Hook Road: Hook Road car park is closed and locked at 11pm Monday-Friday, 8pm on a Saturday and 5pm on a Sunday, while all other car parks remain open 24/7. In Ewell there are two car parks located close to the centre of Ewell, Dorset House and Ewell High Street. Tell us the car park and level, or the road and nearest junction, and the tyre size if you can see it.',
    roads: ['A24 Dorking Road, Epsom', 'B290 Ashley Road, Epsom', 'B284 Hook Road', 'B289 Downs Road, Epsom', 'Grandstand Road, Epsom Downs', 'B2200 High Street, Ewell'],
    landmarks: ['Epsom General Hospital', 'Epsom Downs Racecourse', 'The Ashley Centre', 'Depot Road car park', 'Nonsuch Park', 'Epsom station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre is flat at Epsom Hospital. Where will the fitter find me?',
        a: 'In a visitor bay if you have one. The Epsom and St Helier trust says parking on site is very limited for visitors, and lists 252 spaces at Epsom Hospital, including 32 disabled bays and 6 drop-off and pick-up spaces, so do not wait in a drop-off space. You take a ticket at the barrier on the way in, so keep it with you, and tell us which part of the car park you are in.',
      },
      {
        q: 'I have a flat at Epsom Downs Racecourse. What should I do?',
        a: 'Stay in the car park and give the fitter KT18 5LQ, the postcode the racecourse asks drivers to key in. On a non-raceday, the racecourse has two Polar fast charge points in operation in the main car park, which make a useful landmark; they are not available on racedays, so read us the nearest car park sign instead.',
      },
      {
        q: 'My car is in Hook Road car park and it is nearly closing time. What now?',
        a: 'Ring us at once and say so, because the council locks it at 11pm on weekdays, 8pm on Saturdays and 5pm on Sundays. If the car will roll safely, move it to the Ashley Centre multi-storey, which is open 24 hours, and tell us which level you are on.',
      },
    ],
    safetyTip:
      'Through Epsom the A24 Dorking Road runs past the hospital gates, bus stops and crossings. If a tyre fails there, or on the one-way stretch of Ashley Road, do not block the hospital entrance or a bus stop; roll on slowly to a side street or one of the town car parks, then get out on the pavement side and wait clear of the kerb.',
    hubSlug: 'south-london',
    neighbourSlugs: ['sutton', 'kingston', 'reigate-and-banstead', 'elmbridge'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['puncture-repair', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-15', date: '2026-12-15', source: 'OSM' },
  },

  // ───────────── Corridor ─────────────
  {
    slug: 'a406-north-circular',
    updatedOn: '2026-12-20',
    name: 'A406 North Circular',
    kind: 'corridor',
    title: 'Mobile Tyre Fitting A406 North Circular | 24/7',
    metaDescription: `Flat tyre on the A406 North Circular? From Chiswick to Beckton, our mobile fitters reach you 24/7 once you're safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Emergency tyre help on the A406 North Circular',
    intro:
      `The North Circular runs from Chiswick Roundabout in the west to Beckton in the east. Some stretches are fast dual carriageway and others pass through residential streets. The route includes Hanger Lane gyratory, Staples Corner, Brent Cross, the Great Cambridge Roundabout at the A10, Waterworks Corner and the Redbridge Roundabout. Most of it has no hard shoulder. Once safe, tell us where you have stopped and which direction you were travelling. We cover the whole route and can fit at the vehicle wherever it is safe and lawful to work. Once we've confirmed the location, we normally dispatch a fitter ${dispatchPhrase}. Include your direction and the nearest road joining the North Circular.`,
    roads: [
      'Chiswick Roundabout (A4 / M4)',
      'Hanger Lane gyratory (A40)',
      'Staples Corner (M1 / A5)',
      'Brent Cross (A41)',
      'Great Cambridge Roundabout (A10)',
      'Redbridge Roundabout (A12)',
    ],
    landmarks: [
      'Brent Cross Shopping Centre',
      'IKEA Wembley (Brent Park)',
      "Charlie Brown's Roundabout, Woodford",
      'Beckton retail parks',
    ],
    etaText: `${dispatch} ${claim('londonArrival', 'area')}`,
    faqs: [
      {
        q: "Where's the safest place to stop on the North Circular with a flat?",
        a: "Off it. Petrol stations and retail car parks along the route, at Brent Park, Brent Cross, Edmonton and Beckton, are all good. If you can't get off, stop as far left as possible, get out on the left if safe, and stand behind any barrier.",
      },
      {
        q: 'Is the A406 treated like a motorway?',
        a: "No, it's an A road, but parts have motorway-like speeds and no hard shoulder. Use the same caution: never stand between your car and the traffic, and call 999 if you're stuck in a live lane.",
      },
      {
        q: "I've stopped at Hanger Lane or Staples Corner. Can you come there?",
        a: "Not onto the junction itself. Once the car has been moved to a side road or car park nearby, we'll fit the tyre there. If you're stuck in the junction, stay belted in with hazards on and call 999.",
      },
    ],
    safetyTip:
      "The North Circular has many short slip roads and sudden lane drops. If you feel a tyre go, don't swerve across lanes to reach an exit. Hold your lane, ease off gently, signal left and move over only when it's clear.",
    hubSlug: 'north-london',
    neighbourSlugs: ['barnet', 'brent', 'ealing', 'enfield', 'newham', 'redbridge', 'haringey'],
    m25RangeSlugs: [],
    serviceSlugs: ['tyre-blowout', '24-7-emergency-tyre-fitting'],
    factChecked: { by: 'Fact-check 2026-11-12 (OSM, Wikipedia, gov.uk Highway Code, National Highways)', date: '2026-11-12', source: 'OSM' },
  },

  // ───────────── Far towns (county set: no London hub, no M25 range), batch F1 (2026-12-29): Milton Keynes to Leicester ─────────────
  {
    slug: 'milton-keynes',
    updatedOn: '2026-12-29',
    name: 'Milton Keynes',
    outsideLondon: true,
    county: 'Buckinghamshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Milton Keynes | Bletchley',
    metaDescription: `Flat tyre in Milton Keynes, Bletchley or Newport Pagnell? A fitter comes to your car once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Milton Keynes and Bletchley',
    intro:
      'We come out to flat and burst tyres across Milton Keynes, from Central Milton Keynes to Bletchley, Wolverton, Stony Stratford, Great Linford, Broughton and Newport Pagnell. If you are parked in the centre, the height limit decides how the fitter reaches you. The Midsummer Place multi-storey has a 2.1m height restriction and you drive in from Saxon Gate. The one at centre:mk, directly behind John Lewis on Marlborough Gate, gives 2.6m on the ground floor and 2.2m on all other floors, so say which floor you are on. Next to the station, the Elder Gate multi-storey has a 2.1 metre height barrier and is closed at weekends. Out on the road, tell us whether it is the A5, the A421 or the A509, which way you were heading and the last junction you remember. Leave the tyre size until you can read it without standing near traffic.',
    roads: ['M1 junction 14', 'A421 Standing Way', 'A509 Portway', 'A5', 'V7 Saxon Gate', 'Marlborough Gate'],
    landmarks: ['Milton Keynes University Hospital', 'centre:mk', 'Stadium MK', 'Bletchley Park', 'Willen Lake'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My tyre is flat at Milton Keynes University Hospital. Where should I stay?',
        a: 'In the bay you are already in. The hospital is on Standing Way, MK6 5LD, and multi-storey Car Park D is opposite the main entrance. Its public car parks have barriers and read your number plate on the way in, so let us know the car park letter and the level, and the fitter can plan for the barrier before arriving.',
      },
      {
        q: 'Can you come to Stadium MK on a match day?',
        a: 'Yes, but tell us there is an event on, as the van may be held up by the crowd. The ground is on Stadium Way West in Bletchley, MK1 1ST. Give us the car park sign closest to you and which side of the stadium it is on, then wait by the car and keep your phone switched on.',
      },
      {
        q: 'A tyre is going down on the M1 near Milton Keynes. Which exit do I want?',
        a: 'If the car still steers normally, take junction 14 and follow the signs to Central Shopping, then pull in somewhere quiet and ring us. If it will not make the exit, pull into an emergency area or onto the hard shoulder if you can; if not, stop as far left as possible. Leave by the left-hand doors when it is safe and get behind the barrier. Stuck in a live lane, keep your belt on, put your hazards on and dial 999.',
      },
    ],
    safetyTip:
      'Parts of Standing Way, the A421, and Portway, the A509, are mapped at 70 mph, so a burst there needs a calm reaction. Hold the wheel straight, lift off the accelerator and let the speed drop before you signal. Turn off at the next exit and find a side road or car park. If the car will not get that far, stop as far left as you can, get out on the left if it is safe and wait behind the barrier; keep children close and leave pets in the car.',
    neighbourSlugs: ['bedford', 'northampton', 'aylesbury'],
    serviceSlugs: ['tyre-blowout', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'bedford',
    updatedOn: '2026-12-29',
    name: 'Bedford',
    outsideLondon: true,
    county: 'Bedfordshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Bedford | Kempston, 24/7',
    metaDescription: `Flat tyre in Bedford, Kempston or Elstow? A mobile fitter comes to your vehicle where it is safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Bedford and Kempston',
    intro:
      'Flat tyre in Bedford? Get everyone somewhere safe, then ring us and a fitter will come to the car. We cover Kempston, Brickhill, Biddenham, Great Denham, Bromham, Clapham, Elstow, Wixams, Cardington and Great Barford, at home, at work or by the road. For a village, send the road name and a house number or pub nearby. For the A421, A6 or A428, the direction of travel comes first. In the town centre, name the car park, because the roofs are low. River Street car park has a 1.98m height restriction, Lurke Street car park is limited to 1.9 metres and Allhallows to 6ft 2in, while St Mary’s Gardens car park is limited to 2.1m. At the station, the Ashburnham Road car park lists a 2.00m entrance height. When a van will not fit under the bar, we agree a lawful spot outside on the phone, as long as the car can be rolled there.',
    roads: ['A421', 'A6 Paula Radcliffe Way', 'A428', 'A4280', 'B531 Kempston Road', 'A600 River Street'],
    landmarks: ['Bedford Hospital South Wing', 'Bedford station', 'Harpur Centre', 'Priory Country Park', 'The Embankment'],
    etaText: townArrival,
    faqs: [
      {
        q: 'I have a flat outside Bedford Hospital. Is it all right to wait there?',
        a: 'In a marked bay, yes. If you are at the doors or a drop-off point and the car can still creep forward, clear the way for ambulances first. The South Wing is on Kempston Road, MK42 9DJ. Read us the car park sign closest to you, or the name over the nearest entrance, so the fitter comes straight to the right side of the building.',
      },
      {
        q: 'I got back to Elstow Park and Ride and found a flat. Can a fitter get in?',
        a: 'Only while it is open, so ring the moment you spot the tyre. The council lists closing at 11.15pm from Monday to Saturday but 5.30pm on Sundays and public holidays, and a car left inside cannot be collected until the following morning. The site is on the A6 just north of the A421 junction and has a 2.1 metre limit, so a taller van would have to meet you outside.',
      },
      {
        q: 'Where should I leave the M1 for Bedford with a soft tyre?',
        a: 'Junction 13, where the A421 leads towards Bedford. That only makes sense while the tyre is holding some air and the car runs straight. Once it is flat, do not chase the exit. Pull into an emergency area or onto the hard shoulder if you can; if not, stop as far left as possible. Get out on the left if it is safe and stand behind the barrier. If you cannot get out safely, keep your belt on, hazards flashing, and call 999.',
      },
    ],
    safetyTip:
      'The A421 and the A6 Paula Radcliffe Way are both mapped at 70 mph near Bedford. A wobble or a pull to one side is your cue to leave at the next junction, not to press on into town. If you cannot reach it, pull in as far left as possible and wait well away from the traffic. On Lurke Street or River Street, roll into a marked bay instead of stopping in the road, and stand on the footway rather than between parked cars.',
    neighbourSlugs: ['milton-keynes', 'northampton', 'cambridge', 'stevenage', 'luton'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'aylesbury',
    updatedOn: '2026-12-29',
    name: 'Aylesbury',
    outsideLondon: true,
    county: 'Buckinghamshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Aylesbury | Wendover',
    metaDescription: `Flat tyre in Aylesbury, Wendover or Stoke Mandeville? A fitter comes to your car once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Aylesbury and nearby villages',
    intro:
      'Call us from wherever the car has stopped, in Aylesbury or out in the villages, and a fitter brings the tyre to you. We cover Bierton, Watermead, Berryfields, Coldharbour, Stoke Mandeville, Aston Clinton, Wendover, Haddenham and Waddesdon. Village postcodes can take in a long lane, so add a house name, a farm entrance or the next turning. On the A41, A413 or A418, tell us the place you last drove through and where you were going. In the town centre, headroom matters. Waterside car park has a 2.3 metre height restriction and Walton Street car park is limited to 2.2 metres. Upper Hundreds car park is limited to 2.13 metres. Friarscroft car park has a 2.1 metre height limit, and you need to watch the clock there, because it is locked at 8.30pm.',
    roads: ['A41', 'A413 Walton Street', 'A418', 'A4157 Douglas Road', 'A4010', 'Station Way West'],
    landmarks: ['Stoke Mandeville Hospital', 'Waddesdon Manor', 'Waterside Theatre', 'Aylesbury station', 'Friars Square', 'Stoke Mandeville Stadium'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Which car park letter do you need at Stoke Mandeville Hospital?',
        a: 'The one on the sign nearest your car. Stoke Mandeville Hospital has five car parks marked A, B, C, D and E, all sharing the postcode HP21 8AL, so the postcode alone does not find you. Add the row or a building you can see. If you have an appointment, go in and keep your phone on; just let us know who will be with the car.',
      },
      {
        q: 'How does a fitter find me at Waddesdon Manor?',
        a: 'Waddesdon Manor is just off the A41 between Bicester and Aylesbury, and visitors go in by Silk Street, HP18 0JH for a sat nav. Tell us you are in the visitor car park and roughly how far from the Welcome Pavilion. The estate shuts for part of the winter, so if the gates are closed, describe where on the road you have pulled up.',
      },
      {
        q: 'It is almost 8.30pm and my car has a flat in Friarscroft. What now?',
        a: 'Ring straight away and tell us the time you have left. If there is enough air to roll at walking pace, move to Walton Street or an upper level of Waterside, which are open 24 hours with no time limit, and the rush is over. If the gates shut first, the council’s number for locked-in cars is 01296 382 310. The council says releasing a car outside opening hours can take up to an hour and costs £75; that is the car park’s charge, not ours. Friarscroft reopens at 6.30am.',
      },
    ],
    safetyTip:
      'Between Aylesbury and the villages, do not hold out for a perfect stopping place on the A413 or A418. Slow down early, pick a lay-by, side road or pub car park where other drivers can see you, and leave your sidelights on after dark. Everyone gets out on the verge side and waits well back from the road.',
    neighbourSlugs: ['milton-keynes', 'oxford', 'high-wycombe'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/estate review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'oxford',
    updatedOn: '2026-12-29',
    name: 'Oxford',
    outsideLondon: true,
    county: 'Oxfordshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Oxford | Headington, Cowley',
    metaDescription: `Flat tyre in Oxford, Headington or Cowley? We bring the tyre to your car once you are safely parked. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Oxford, Headington and Cowley',
    intro:
      'Flat tyre in Oxford? Once you are out of the traffic, call us and a fitter comes to the car, whether it is on a street, on a driveway or in a car park. We cover Headington, Cowley, Summertown, Jericho, Marston, Botley, Littlemore, Blackbird Leys, Kennington and Kidlington. In a car park, start with its name. The Westgate underground car park takes vehicles up to two metres, with no roof boxes, so a van may have to meet you above ground. At the park and rides, Pear Tree has a 2.3 metre height restriction, Seacourt park and ride on the Botley Road has a 2.2 metre limit and Thornhill park and ride is limited to 2.1 metres. Oxford has a zero emission zone, so mention it if you know your street is inside, and we will plan the route. On the A34, A40 or A4142, give us your direction and the exit you last went past.',
    roads: ['A34', 'A40 North Way', 'A4142 Eastern By-pass Road', 'A420 Botley Road', 'B4495 Windmill Road', 'M40 junction 8'],
    landmarks: ['John Radcliffe Hospital', 'Westgate', 'Oxford Parkway station', 'Kassam Stadium', 'Ashmolean Museum'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Which postcode do I give you for the John Radcliffe Hospital?',
        a: 'Use OX3 9DU to reach the correct John Radcliffe entrance; that is the one the trust recommends. Then add the number of the car park. Check you are not at the Nuffield Orthopaedic Centre, which is a separate site with its main entrance on Windmill Road, because the two are easy to mix up when you are worried about an appointment.',
      },
      {
        q: 'Will a van get under the bar at Redbridge park and ride?',
        a: 'Redbridge’s main entrance is limited to 2.1 metres. Taller vehicles have their own area, reached by the entrance opposite Go Outdoors on Old Abingdon Road. So tell us which part of the site you parked in, and we will send the fitter to the right way in.',
      },
      {
        q: 'My tyre pressure light came on while driving to Oxford on the M40. What should I do?',
        a: 'Ease your speed down and take the first exit you can reach safely. Coming from London, junction 8 is the A40 Oxford spur, and Thornhill park and ride is off the A40 before the ring road. Coming from the north, junction 9 (A34) comes first and junction 8A is the next one marked for Oxford. If the steering goes heavy or you hear flapping, stop as far left as you can, leave by the left-hand doors if it is safe and get behind the barrier. If you cannot, stay belted with your hazards on and call 999.',
      },
    ],
    safetyTip:
      'If a tyre fails on the A34 or on the Eastern By-pass, the middle of Oxford is the wrong target. Leave at the first exit and stop on a side road or in a park and ride. If the car will not make it, stop hard over to the left, hazard lights on, and wait behind the barrier. In town, keep cycle lanes and bus stops clear and look over your shoulder for bikes before opening a door.',
    neighbourSlugs: ['aylesbury'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'cambridge',
    updatedOn: '2026-12-29',
    name: 'Cambridge',
    outsideLondon: true,
    county: 'Cambridgeshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Cambridge | Emergency 24/7',
    metaDescription: `Flat tyre in Cambridge, Trumpington or Histon? A mobile fitter comes to you where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Cambridge and nearby villages',
    intro:
      'If a tyre has gone in Cambridge, get clear of the traffic and ring us, day or night, and a fitter will come out to the car. We cover Chesterton, Arbury, Cherry Hinton, Trumpington and Newnham, and out to Girton, Histon, Milton, Fulbourn, Great Shelford and Sawston. In the centre, tell us the car park and the hour. Grand Arcade car park has a 1.98 metre height limit and Grafton East car park is limited to 1.98 metres as well, while Queen Anne Terrace car park allows 2.1 metres. In the historic centre, the King’s Parade security barrier closes from 9.30am to 7pm, and nobody may drive past it between those times. If you are trapped behind it, the city council’s number is 01223 457000. Drivers on the M11, A14 or A10 should give us the carriageway, the last junction and anything visible from the car, such as a bridge or a sign.',
    roads: ['M11 junction 11', 'A14', 'A10', 'A1303 Chesterton Road', 'A1134 Trumpington Road', 'Addenbrooke’s Road'],
    landmarks: ['Addenbrooke’s Hospital', 'Royal Papworth Hospital', 'Trumpington Park and Ride', 'Grand Arcade', 'The Grafton', 'Fitzwilliam Museum'],
    etaText: townArrival,
    faqs: [
      {
        q: 'I am in a car park at Addenbrooke’s with a flat. Will the van fit?',
        a: 'Addenbrooke’s Car Parks 1 and 2 have a 2.1 metre height restriction, so it depends on the van being sent. Tell us 1 or 2, the level, and whether the wheel still turns. The hospital asks drivers of taller vehicles to speak to the car park staff about other parking, and a quick word with them can help us as well.',
      },
      {
        q: 'I am on the M11 with a slow puncture and a hospital appointment. Where do I come off?',
        a: 'At junction 11, as long as the car still steers normally. From outside the city, you reach Addenbrooke’s by Addenbrooke’s Road from junction 11 of the M11, and Royal Papworth Hospital, CB2 0AY, uses the same junction. If the tyre is already flat, forget the exit. Stop as far left as you can, leave by the left-hand doors if it is safe, and get behind the barrier. If you can’t get out safely, stay belted, put your hazards on and call 999. The ward can wait for your call.',
      },
      {
        q: 'Can I leave the car outside the Fitzwilliam Museum while I wait?',
        a: 'Only in a marked space. The Fitzwilliam Museum on Trumpington Street has no visitor parking of its own, just limited pay and display on the street. If you are already in one of those bays, stay put and watch the time on your ticket. If you are on yellow lines, tell us, and we will agree the nearest lawful place the car can be rolled to.',
      },
    ],
    safetyTip:
      'Cyclists pass close to parked cars in Cambridge, so check the mirror before any door opens and get out on the pavement side. Keep off cycle lanes on Trumpington Road and Chesterton Road. If a tyre goes at speed on the A14, avoid sharp braking, coast to the next junction, and if you cannot reach it, stop hard left and climb over the barrier.',
    neighbourSlugs: ['bedford', 'stevenage'],
    serviceSlugs: ['tyre-blowout', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary council/NHS/museum review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'northampton',
    updatedOn: '2026-12-29',
    name: 'Northampton',
    outsideLondon: true,
    county: 'Northamptonshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Northampton | Flat Tyre Help',
    metaDescription: `Flat tyre in Northampton, Kingsthorpe or Duston? Tell us where the car is and a mobile fitter comes to you. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Northampton, Kingsthorpe and Duston',
    intro:
      'Whether the car is on a drive in Kingsthorpe or in a multi-storey in the middle of Northampton, the fitter comes to it with the tyre. In the centre, start with the car park name. The Grosvenor multi-storey has a 1.9 metre height restriction, so do not count on a van getting inside; Commercial Street car park is limited to 2.3 metres, which leaves more room. At the theatre, Albion Place is the closest car park to Royal & Derngate’s main entrance and can fill up on show days. Further out we cover Duston, Abington, Far Cotton, Hardingstone, Wootton, East Hunsbury, Moulton and Harpole. If you broke down on the A45, A43, A508 or A4500, tell us which way you were pointing and the last sign you passed, and say straight away if any part of the car is still in a traffic lane.',
    roads: ['M1 junctions 15, 15a and 16', 'A45', 'A43', 'A508', 'A4500', 'Weedon Road'],
    landmarks: ['Northampton General Hospital', 'Franklin’s Gardens', 'Sixfields Stadium', 'Royal & Derngate', 'Grosvenor Centre'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My car has a flat at Northampton General Hospital. What do you need to know?',
        a: 'Which side of the site you are on. The hospital’s main reception is on the Cliftonville side, NN1 5BD. Northampton General uses number plate recognition in all its car parks, and you type your registration in to pay before leaving, so sort that out once the new tyre is on and not while you are still waiting.',
      },
      {
        q: 'Why not just give you the postcode for Franklin’s Gardens?',
        a: 'Because the club itself warns that using the main stadium postcode may direct you to the wrong entrance. The supporter car parks have letters, A to D, and separate postcodes. Read us the letter from the sign, tell us if there is a match on, and we will send the van to that gate on or off Weedon Road.',
      },
      {
        q: 'Which M1 junction is right for Northampton if a tyre is losing air?',
        a: 'It depends on your direction. From the south, leave the M1 at junction 15 for the A45. For the Franklin’s Gardens side of town, the rugby club sends northbound drivers to junction 15a and southbound drivers to junction 16. Take whichever comes first, park off the main road and call. If the car will not reach an exit, pull into an emergency area or onto the hard shoulder if you can; if not, stop as far left as possible. Get out on that side if it is safe and wait behind the barrier; if you are stuck in the car, belt on, hazards on, and dial 999.',
      },
    ],
    safetyTip:
      'The A45 at Northampton has stretches mapped at 70 mph. If the back of the car starts to sway there, that is often a rear tyre going: keep the steering steady, do not brake hard, and drift left as the speed falls. Get off at the next junction and stop on level ground with the handbrake on. If you will not make the junction, stop as far left as you can and wait behind the barrier. Never reach for the spare on the traffic side.',
    neighbourSlugs: ['milton-keynes', 'bedford', 'coventry', 'leicester'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/venue review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'coventry',
    updatedOn: '2026-12-29',
    name: 'Coventry',
    outsideLondon: true,
    county: 'West Midlands',
    kind: 'district',
    title: 'Emergency Tyre Fitting Coventry | Mobile, 24/7',
    metaDescription: `Flat tyre in Coventry, Earlsdon or Foleshill? A mobile fitter comes to your street, drive or car park. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Coventry',
    intro:
      'Stuck with a flat in Coventry? Say first whether you are inside or outside the Ring Road. Inside it you are probably in a multi-storey, and the council lists a limit for each one. West Orchards car park is limited to 2.0 m. The Salt Lane multi-storey has a 2.1 m height restriction and its way in is on Little Park Street. The Railway Station multi-storey allows 2.5 m, and you enter it from Eaton Road. Read us the level and the bay markings, as phone signal and sat nav can both be poor under concrete. Outside the ring, our fitters come to streets and driveways in Earlsdon, Foleshill, Tile Hill, Canley, Coundon, Radford, Longford, Binley, Allesley and Keresley. On the A45 Birmingham Road or the A444, start with the road and the direction, then a shop, a bridge or a junction close by.',
    roads: ['M6 junctions 2 and 3', 'A444 Jimmy Hill Way', 'A45 Birmingham Road', 'A4053', 'B4544 Little Park Street', 'Eaton Road'],
    landmarks: ['Coventry Building Society Arena', 'Coventry Cathedral', 'Coventry Transport Museum', 'West Orchards', 'War Memorial Park'],
    etaText: townArrival,
    faqs: [
      {
        q: 'I came out of the Arena to a flat tyre. How will you find the car?',
        a: 'The Arena is 800 yards from junction 3 of the M6 and uses CV6 6AQ for sat navs. There are about 2,000 spaces on site, so we need more than that: the car park name, the row and a landmark such as a gate number. After a concert or match, stay by the car with your hazards off to save the battery, and ring again if you are asked to move.',
      },
      {
        q: 'Where can the van reach me near Coventry Cathedral or the Transport Museum?',
        a: 'At the car park rather than the door. Coventry Cathedral is 300m from the Salt Lane car park, CV1 2GY. The Transport Museum has no parking of its own; Belgrade Plaza car park is reached from junction 9 of the Coventry Ring Road. Tell us which one you used and we will work out where the fitter can pull up beside it.',
      },
      {
        q: 'My tyre is failing where the M69 meets the M6. What is the plan?',
        a: 'From the M69, you join the M6 at junction 2, and the next exit towards the Arena is junction 3. If the car is under control, take the first exit you can, leave the slip road and stop on a quiet side road. If it is not, put your hazard lights on, get left, get out on the left when safe, and wait behind the barrier away from the car. Stay belted if you cannot get out safely, or if you are stopped in a running lane, and ring 999 first.',
      },
    ],
    safetyTip:
      'If a tyre goes on the Coventry Ring Road, a sudden stop is hard for the drivers behind to avoid. Put your hazards on, ease down gently and take the first way off, even if it is not yours. Once you are on a quieter street, switch off, apply the handbrake and wait on the pavement.',
    neighbourSlugs: ['birmingham', 'leicester', 'northampton'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/venue/museum review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'birmingham',
    updatedOn: '2026-12-29',
    name: 'Birmingham',
    outsideLondon: true,
    county: 'West Midlands',
    kind: 'district',
    title: 'Mobile Tyre Fitting Birmingham | Emergency 24/7',
    metaDescription: `Flat tyre in Birmingham, Edgbaston or Sutton Coldfield? A mobile fitter comes to your car once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Birmingham and Sutton Coldfield',
    intro:
      'Flat tyre in Birmingham? Wait somewhere safe, ring us, and a fitter will come to the car. The city is too big for "near the centre" to be enough, so begin with the district and the road. We cover Edgbaston, Harborne, Selly Oak, Moseley, Kings Heath, Northfield, Yardley, Handsworth, Erdington and Sutton Coldfield. In the city centre the name of the car park matters more. The multi-storey next to Millennium Point has a 2.1m height restriction and is reached by Curzon Street, B4 7AP. At Utilita Arena, vehicles over 2m should use the North Car Park, which is where a taller van would come in. Utilita Arena and its car parks are inside the Clean Air Zone, so if you plan to roll the car somewhere else, check whether the zone affects you before you move. On the M5, M6, M42 or Aston Expressway, look for the last junction number and the nearest marker post, but only from a safe place.',
    roads: ['M6 junction 6', 'M5 junction 4', 'M42 junction 9', 'A38(M) Aston Expressway', 'A45 Coventry Road', 'A4540 Highgate Middleway'],
    landmarks: ['Queen Elizabeth Hospital', 'Good Hope Hospital', 'Utilita Arena', 'Millennium Point', 'Bullring', 'Villa Park'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Where at the Queen Elizabeth Hospital should I tell the fitter to go?',
        a: 'To the lettered car park you are in. Queen Elizabeth visitor parking includes Car Park A and Car Park D, and the site postcode is B15 2GW. Give us the letter, the level and your registration. If you are staying with a patient, leave a number that will be answered while the fitter is on the way, in case the barrier causes a delay.',
      },
      {
        q: 'Do you go out as far as Good Hope Hospital?',
        a: 'Yes. Good Hope Hospital is on Rectory Road in Sutton Coldfield, and visitor car parks A and B are by Ward 27 and the Homeward Centre. It is reached from junction 6 of the M6 or junction 9 of the M42, so if the tyre is only soft and you are heading there anyway, tell us which way you are coming and where you expect to stop.',
      },
      {
        q: 'Does the Clean Air Zone matter if my car needs a tyre in the centre?',
        a: 'It can, if you drive into it or move around inside it. Birmingham’s Clean Air Zone minimum is Euro 6 diesel or Euro 4 petrol, and older cars may have to pay a daily charge. Having the tyre changed where you are parked avoids an extra trip. Check your car on the GOV.UK service if you are unsure, then ring us with the street name.',
      },
    ],
    safetyTip:
      'The Aston Expressway, the A38(M), is a motorway, so treat a blowout there as you would on the M6. Look for the next exit and, if you cannot make it, move as far left as possible, switch on your hazards and leave by the left-hand doors only if that is safe. Get behind a barrier. If you are trapped in the car with traffic passing, stay belted in and call 999.',
    neighbourSlugs: ['coventry'],
    serviceSlugs: ['tyre-blowout', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary NHS/venue/GOV.UK review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'leicester',
    updatedOn: '2026-12-29',
    name: 'Leicester',
    outsideLondon: true,
    county: 'Leicestershire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Leicester | Oadby, Wigston',
    metaDescription: `Flat tyre in Leicester, Oadby or Wigston? Stop somewhere safe and a mobile fitter comes to you. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Leicester, Oadby and Wigston',
    intro:
      'Wherever the tyre went in Leicester, leave the car where it is if that is safe, and a fitter will come to it. Give us the road or the car park when you ring. If you were out shopping, you may be at Highcross. Highcross’s two multi-storey car parks have a 1.98m height restriction, one signed Rooftop and the other John Lewis, and both are reached from Vaughan Way. Tell us which it is; if the van is too tall, we will agree where to meet you at street level. Away from the centre we come to Clarendon Park, Stoneygate, Evington, Belgrave, Aylestone, Braunstone, Glenfield, Birstall, Oadby and Wigston, at home, at work or at the kerb. For main roads, the number and the local name together pin you down faster: A6 London Road, A47 Hinckley Road, A563 Watermead Way or A5460 Narborough Road. On the M1 or the M69, give your direction of travel first, then the junction behind you.',
    roads: ['M1 junction 21', 'M69', 'A6 London Road', 'A47 Hinckley Road', 'A563 Watermead Way', 'A5460 Narborough Road'],
    landmarks: ['Leicester Royal Infirmary', 'Highcross', 'King Power Stadium', 'National Space Centre'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Can a fitter get to my car at Leicester Royal Infirmary?',
        a: 'Yes, once we know where it is. The Royal Infirmary’s main multi-storey is accessed via Havelock Street and is open 24 hours a day. A one-way system means most vehicles leave via Aylestone Road, so the van cannot simply turn round if it misses you. Tell us the floor, and pay at the machine only when the wheel is back on.',
      },
      {
        q: 'We are at the National Space Centre with children and a flat. What helps you most?',
        a: 'Knowing which of its car parks you are in. The National Space Centre is just off the A6, two miles north of the city centre, on Exploration Drive, LE4 5NS. Take the children back inside if it is open, leave one adult near the car with a charged phone, and describe the wheel: front or back, left or right.',
      },
      {
        q: 'Is a King Power Stadium match day a problem for a call-out?',
        a: 'It can slow the last stretch, so mention the kick-off time. Match-day parking includes the club’s Filbert Street car park, and full time is a poor moment for a van to arrive. From the M1, the club’s route is to leave at junction 21 and follow the A5460 into the city; if you are still on that road when the tyre goes, turn into a side street and call from there.',
      },
    ],
    safetyTip:
      'On Narborough Road or London Road, do not pull up in a bus stop or across a junction because the wheel feels wrong. Carry on slowly to the next side street and choose the flat part of it, since a jack needs firm, level ground. Stand on the pavement with a coat on, and leave the wheel nuts for the fitter.',
    neighbourSlugs: ['coventry', 'northampton'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary NHS/venue/operator review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },

  // ───────────── Batch F2 (2026-12-29): Stevenage to Basingstoke ─────────────
  {
    slug: 'stevenage',
    updatedOn: '2026-12-29',
    name: 'Stevenage',
    outsideLondon: true,
    county: 'Hertfordshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Stevenage | A1(M) & Old Town',
    metaDescription: `Flat tyre in Stevenage, at Lister Hospital or off the A1(M)? A fitter comes to your car once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Stevenage',
    intro:
      'A flat tyre at Lister Hospital is the last thing you need, so ring us and a fitter will come out to the car while you get to your appointment. The hospital’s multi-storey has a maximum vehicle height of 2.1 metres, so tell us your level and, if the van cannot get in, we will agree where to meet. In the town centre, the St George’s Way multi-storey has 996 spaces, which makes the floor and the bay worth reading out. We also cover the Old Town, Chells, Bedwell, Symonds Green, Shephall, Pin Green, Broadwater and Great Ashby. On the A1(M), say whether you were heading for London or the north. On Gunnels Wood Road, Fairlands Way or Six Hills Way, name the nearest roundabout or business.',
    roads: ['A1(M) junctions 7 and 8', 'A602 Lytton Way', 'A1072 Gunnels Wood Road', 'A1155 Fairlands Way', 'A1070 Six Hills Way', 'Coreys Mill Lane'],
    landmarks: ['Lister Hospital', 'Stevenage station', 'St George’s Way car park', 'Southgate car park', 'Gordon Craig Theatre'],
    etaText: townArrival,
    faqs: [
      {
        q: 'I have found a flat in the Lister Hospital multi-storey. Do I need to move?',
        a: 'No, stay in the bay if the car is not blocking anyone. No ticket or token will be provided upon entry there, because the barrier reads your number plate, so have your registration to hand when you pay on the way out. The hospital is on Coreys Mill Lane, SG1 4AB. Give us the level and one thing you can see, such as the lifts.',
      },
      {
        q: 'It is late and my car is in Southgate. Will I be shut in?',
        a: 'No. The council’s Southgate car park is open 24 hours a day, seven days a week, at SG1 1AR. Like Westgate and St George’s Way, its barrier lifts when the camera has read your plate, and prints a ticket if it cannot. If you were given one, keep it safe until you drive out.',
      },
      {
        q: 'Which A1(M) exit should I use for Stevenage with a tyre losing air?',
        a: 'Junction 7 is the southern one and junction 8, by Coreys Mill, is the northern one, so use the first you reach. If the tyre goes before then, put your hazard lights on and pull into an emergency area or onto the hard shoulder if you can; if not, stop as far left as possible. Leave by the left-hand doors if it is safe and wait behind the barrier. Unable to get out safely? Belt on, hazards on, and call 999.',
      },
    ],
    safetyTip:
      'Lytton Way, Fairlands Way and Six Hills Way all have one-way stretches mapped at 40 mph, so nobody behind expects you to stop dead. Signal, slow gently and roll on to a side street or a car park. Please do not walk along the A1(M) to look for a junction number; wait well away from the traffic and describe what you can see.',
    neighbourSlugs: ['welwyn-hatfield', 'bedford', 'cambridge'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/station review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'harlow',
    updatedOn: '2026-12-29',
    name: 'Harlow',
    outsideLondon: true,
    county: 'Essex',
    kind: 'district',
    title: 'Mobile Tyre Fitting Harlow | Old Harlow & M11',
    metaDescription: `Flat tyre in Harlow, Old Harlow or Church Langley? A mobile fitter comes to your car where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Harlow and Old Harlow',
    intro:
      'Found a flat in Harlow late at night? The Harvey Centre’s 731 space car park is open 24 hours a day and so is our phone line, so you can ring from your bay. It has a height restriction of 2.1 metres, and the Water Gardens lists the same, so a taller van would meet you outside. The Water Gardens has 1200 parking spaces over an upper and a lower level; say which one you came in on. Away from the shops we come to Old Harlow, Church Langley, Potter Street, Bush Fair, Netteswell, Great Parndon and The Stow. Several main roads here are called avenues, so read us the whole sign: Third Avenue is the A1169, Velizy Avenue is the A1019, and Edinburgh Way is part of the A414.',
    roads: ['M11 junctions 7 and 7A', 'A414 Edinburgh Way', 'A1169 Third Avenue', 'A1019 Velizy Avenue', 'A1025 Gilden Way', 'A1184 Cambridge Road'],
    landmarks: ['Harvey Centre', 'The Water Gardens', 'Princess Alexandra Hospital', 'Harlow Town station', 'Harlow Town Park'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Where can I wait with a flat at Princess Alexandra Hospital?',
        a: 'In one of the visitor areas. Visitors use the blue parking areas P2, P3, P4, P7 and P8, and the P number is the first thing we need from you. The hospital is on Hamstel Road, CM20 1QX. Right outside the main entrance and the emergency department is for setting down only, with a strict no waiting rule, so leave that clear if the car can still roll.',
      },
      {
        q: 'My train is in and the car has a flat at Harlow Town. How do you find me?',
        a: 'Harlow Town station is on Station Approach, off Edinburgh Way, and lists 649 parking spaces, so the station name is only half the answer. Walk to the car, tell us the row or the closest lamp post number, and say which wheel it is. If the car park has emptied, put your sidelights on when the van is close.',
      },
      {
        q: 'A tyre is going down on the M11. Which junction is for Harlow?',
        a: 'From London, junction 7 is the first one for Harlow, on the A414. From the north, junction 7A comes first and leads to Gilden Way, the A1025. Only use one if the car still feels normal. With a tyre already flat, switch the hazard lights on and pull into an emergency area or onto the hard shoulder if you can; if not, stop as far left as possible. Get out on the left when that is safe, and stand behind the barrier. If anyone has to stay in the car, keep belts on and dial 999.',
      },
    ],
    safetyTip:
      'Third Avenue has a stretch mapped at 70 mph, and Edinburgh Way one at 40 mph. If the steering suddenly pulls, grip the wheel, ease off the pedal and let the car lose speed by itself. Turn into the next side road, well past any roundabout, and keep everybody on the footway until the wheel is done. If the car will not get that far, hazards on, stop close to the left edge, and climb out on that side when it is safe. Cannot get out? Stay belted in and ring 999.',
    neighbourSlugs: ['epping-forest', 'chelmsford'],
    m25RangeSlugs: ['j22-j27'],
    serviceSlugs: ['tyre-blowout', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary operator/NHS/station review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'chelmsford',
    updatedOn: '2026-12-29',
    name: 'Chelmsford',
    outsideLondon: true,
    county: 'Essex',
    kind: 'district',
    title: 'Mobile Tyre Fitting Chelmsford | Emergency 24/7',
    metaDescription: `Flat tyre in Chelmsford, Great Baddow or Springfield? A mobile fitter comes to your car once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Chelmsford and Great Baddow',
    intro:
      'Flat tyre in a Chelmsford multi-storey tonight? Ring us before you do anything else, because three of the main ones are locked after midnight. They are High Chelmer, which you enter from Bellmead, Townfield Street, entered from Railway Street, and the council’s Meadows floors, entered from Wharf Road. Tell us which one, the level and the time. Headroom is tight as well: Townfield Street has a height restriction of 1.9 metres and High Chelmer 2 metres, so the van may have to meet you outside. If you are parked on the flat, the Meadows Surface car park on Can Bridge Way allows 2.1 metres. We also come to Moulsham, Springfield, Chelmer Village, Beaulieu Park, Great Baddow, Broomfield, Galleywood, Writtle, Danbury and Boreham. For the A12 or A130, start with your direction.',
    roads: ['A12 Chelmsford Bypass', 'A130', 'A131', 'A138 Chelmer Road', 'A414 Greenbury Way', 'A1114 Essex Yeomanry Way'],
    landmarks: ['High Chelmer', 'Hylands House', 'Chelmsford City Racecourse', 'Broomfield Hospital', 'Sandon Park and Ride'],
    etaText: townArrival,
    faqs: [
      {
        q: 'What if the car park locks before my tyre is sorted?',
        a: 'The council has a number for drivers who are locked in, 01245 606299. It says a car may not be released straight away, as that depends on staffing, and there is a charge. So if midnight is close, tell us the time first. Where the tyre still holds some air, moving the car out to a street space while the gates are open keeps your options open.',
      },
      {
        q: 'Can you meet me at a Chelmsford park and ride?',
        a: 'Yes, during its opening times. Sandon Park and Ride has a height restriction of 2.1 m. Chelmer Valley is just off the A130, reached from Pratts Farm Roundabout, and is open from 6.30am to 7.30pm on weekdays only, and is closed on public holidays. Your car can be retrieved after that, but tell us if the last bus has gone so we know how long you have been waiting.',
      },
      {
        q: 'I have a flat after racing at Chelmsford City Racecourse. Where are you coming to?',
        a: 'The racecourse car park is at the main entrance off the A131 bypass, and the course gives CM3 1QP for sat navs. Let the rush clear before you move the car. Stay in your row, switch your headlights off to save the battery, and tell us roughly how far you are from the way out.',
      },
    ],
    safetyTip:
      'The A12 Chelmsford Bypass, Essex Yeomanry Way and Chelmer Road all have sections mapped at 70 mph. If a tyre bursts, keep both hands on the wheel and lose speed without braking hard. Use the next slip road if the car will get there. If not, put your hazard lights on, stop as far left as possible, get out on the verge side and wait behind the barrier. If you cannot get out, stay belted in and call 999. Keep children close and leave pets in the car.',
    neighbourSlugs: ['basildon', 'harlow'],
    m25RangeSlugs: ['j28-j31'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/operator/racecourse review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'basildon',
    updatedOn: '2026-12-29',
    name: 'Basildon',
    outsideLondon: true,
    county: 'Essex',
    kind: 'district',
    title: 'Mobile Tyre Fitting Basildon | Billericay, Wickford',
    metaDescription: `Flat tyre in Basildon, Laindon, Billericay or Wickford? A fitter comes to your car once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Basildon, Billericay and Wickford',
    intro:
      'Lost a tyre on the A127 or the A13 near Basildon? Get everyone well back from the traffic, then ring and tell us which way you were going. Both are split roads, so a van sent to the wrong side cannot simply cross over to you. Off the main roads, a fitter comes to homes, workplaces and kerbs in Laindon, Langdon Hills, Lee Chapel, Vange, Noak Bridge, Billericay and Wickford. Some spots need an extra word. Basildon station has no parking spaces, so if you were collecting someone from Station Way, tell us which street you pulled into. Basildon Sporting Village is on Cranes Farm Road, the A1235, which is one way on each side. Wat Tyler Country Park is beyond a level crossing at the Pitsea end of town, and the directions are below.',
    roads: ['A127 Southend Arterial Road', 'A13', 'A132 Golden Jubilee Way', 'A176', 'A1235 Cranes Farm Road', 'A1321 Broadmayne'],
    landmarks: ['Wat Tyler Country Park', 'Basildon Sporting Village', 'Festival Leisure Park', 'Basildon University Hospital', 'Basildon station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'How does a van get to Wat Tyler Country Park?',
        a: 'The park’s main entrance is in Pitsea Hall Lane, SS16 4UH. From the A13 roundabout, drivers take the exit for the superstore, stay left past it and go straight on over the level crossing. If your tyre goes before the crossing, stop well short of it and do not drive over. If the car stops on the crossing, get everyone out and clear straight away, then use the railway telephone if there is one, or call 999. Ring us once you are safe.',
      },
      {
        q: 'We were walking at Langdon Hills and came back to a flat. Will the gates close?',
        a: 'It depends where you parked. At Westley Heights, Gravel Hill and Hall Wood car parks open 24 hours, while two others are open from 8am to dusk. The main car park is off High Road, SS16 6HU. Ring as soon as you see the tyre, tell us the name on the car park sign, and mention it if the light is already going.',
      },
      {
        q: 'I commute from Laindon or Pitsea. Can the tyre be done at the station?',
        a: 'Yes, where the car park rules and the space around the car allow it. Laindon station lists 243 parking spaces and Pitsea 114, so give us the station and the row. If you are still on the train, call before you get off, and we can take the details before you reach the car.',
      },
    ],
    safetyTip:
      'The A13 here is mapped at 70 mph and the A127 at 50 mph. A tyre that lets go on either will tug the car to one side: steer straight, come off the accelerator and leave at the next slip road. If you cannot get that far, stop tight to the left with your hazards on, climb out on the left if it is safe, and keep behind the barrier. If you are unable to get out, leave your seat belt on and phone 999.',
    neighbourSlugs: ['chelmsford', 'thurrock'],
    m25RangeSlugs: ['j28-j31'],
    serviceSlugs: ['tyre-blowout', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary council/park/station review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'maidstone',
    updatedOn: '2026-12-29',
    name: 'Maidstone',
    outsideLondon: true,
    county: 'Kent',
    kind: 'district',
    title: 'Mobile Tyre Fitting Maidstone | Bearsted & M20',
    metaDescription: `Flat tyre in Maidstone, Bearsted or off the M20? A mobile fitter comes to you where it is safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Maidstone and Bearsted',
    intro:
      'Flat tyre in Maidstone or on the M20? Get yourself safe, then ring us and a fitter will come to the car once it is somewhere safe to work. On the M20, do not chase an exit: put your hazard lights on and pull into an emergency area or onto the hard shoulder if you can; if not, stop as far left as possible. Leave by the left-hand doors if it is safe and get behind the barrier. If you cannot get out, stay belted in and call 999. If the tyre is only going soft, Maidstone is signposted from junctions 5, 6, 7 and 8, so take the nearest one and park somewhere quiet. In town, the shopping centre car parks are low. The Mall’s multi-storey height clearance is 1.95m and its rooftop is lower, at 1.92m. Fremlin Walk has 760 spaces and a limit of 2 metres. Tell us which one, and we will agree where to meet. We also come to Penenden Heath, Ringlestone, Allington, Barming, Tovil, Shepway, Grove Green, Bearsted, Loose, Coxheath, Detling and Hollingbourne.',
    roads: ['M20 junctions 5 to 8', 'A20', 'A229', 'A249', 'A26 Tonbridge Road', 'A274'],
    landmarks: ['The Mall', 'Fremlin Walk', 'Leeds Castle', 'Mote Park', 'Maidstone Hospital'],
    etaText: townArrival,
    faqs: [
      {
        q: 'I am on the roof level at The Mall with a flat. What do you need?',
        a: 'Just that: the word rooftop. The main entrances are via Romney Place, with King Street for the rooftop, so the level tells the fitter which street to head for. The rooftop is listed as open 24 hours, but the multi-storey closes at 7.30pm, so if you are in there, tell us the time first. The centre gives ME15 6AT for sat navs.',
      },
      {
        q: 'Does Fremlin Walk stay open overnight if the tyre takes a while?',
        a: 'Yes. The operator lists it as open 24/7. It is an automatic number plate recognition car park and takes no cash, so have a card or phone ready to pay before you leave. The address for sat navs is 62 Earl Street, ME14 1PS. If the camera missed your plate you will have been given a ticket, so look for it now.',
      },
      {
        q: 'My sat nav sent me the wrong way near Leeds Castle and now I have a flat. Where am I?',
        a: 'You may be at a private entrance. The castle warns that your navigation system may incorrectly direct you to one, and asks drivers to follow the brown and white signs once they reach the A20. It is by junction 8 of the M20. Share your phone location with us if you can, or read out the last sign you passed.',
      },
    ],
    safetyTip:
      'The A249 at Maidstone has stretches mapped at 70 mph, and parts of the A20 and Tonbridge Road are mapped at 60 mph. Country sections can have little verge, so if the wheel starts to thump, look early for a side turning, a farm gateway or a pub car park. Leave your lights on after dark and stand well back from the road, behind a barrier if there is one.',
    neighbourSlugs: ['sevenoaks', 'gravesham'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary operator/castle/station review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'bracknell',
    updatedOn: '2026-12-29',
    name: 'Bracknell',
    outsideLondon: true,
    county: 'Berkshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Bracknell | Crowthorne, 24/7',
    metaDescription: `Flat tyre in Bracknell, Binfield or Crowthorne? A mobile fitter comes to your car where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Bracknell and Crowthorne',
    intro:
      'Flat tyre while shopping at The Lexicon in Bracknell? Ring us from the car, and we will work out with you where the fitter can get to it. The Avenue multi-storey is open 24 hours a day but has a 2 metre height barrier. Weather Way, a small surface car park next to it, has no height barrier, so say if your car can still roll that far. Two other town centre car parks are lower still: 1.98 metres at Princess Square and 1.9 metres at Albert Road. Further out we cover Birch Hill, Great Hollands, Easthampstead, Priestwood, Bullbrook, Harmans Water, Binfield, Warfield, Winkfield and Crowthorne. On the A322 or A329, the name of the last roundabout and the way you were heading will find you faster than a postcode.',
    roads: ['A322 Bagshot Road', 'A329 Skimped Hill Lane', 'A330 Hatchet Lane', 'A332 Windsor Road', 'B3430 Nine Mile Ride'],
    landmarks: ['The Lexicon', 'South Hill Park', 'The Look Out', 'Coral Reef Waterworld', 'Bracknell station', 'Martins Heron station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My sat nav cannot find The Look Out. How will yours?',
        a: 'We will not rely on the postcode. The council says RG12 7QW does not work in all sat navs and gives coordinates instead, N51.388 W0.740. The Look Out is opposite Coral Reef Waterworld, so tell us which of the two you are parked at. Brown signs lead there from junction 3 of the M3 and junction 10 of the M4.',
      },
      {
        q: 'I parked for a show at South Hill Park and have a flat. Which car park is it?',
        a: 'There are a few, so check the sign. South Hill Park is just off the A322 Bagshot Road near the Hilton Bracknell Hotel. Overflow parking is opposite the arts centre and in the Leppington car park, which is off Birch Hill Road behind the mansion grounds. Those two are on different roads, and the fitter needs to know which.',
      },
      {
        q: 'Can I still get down to my car at Braccan Walk at night?',
        a: 'Yes, the car park is open 24 hours a day, but the lifts are closed from 9pm until 8am, so allow for the stairs. A short covered bridge links it to the town centre. It has a 2 metre height barrier too. Tell us the level before you lose signal, and wait somewhere lit near the pay machines if you are alone.',
      },
    ],
    safetyTip:
      'Nine Mile Ride and the A322 have stretches mapped at 50 mph. After dark, a car stopped on either is hard to see, so keep the hazards on and get well away from it. If the tyre is only soft, crawl to a side road or a car park entrance; if it is flat, do not drive on the rim just to reach the town centre. On the M3 or M4, switch the hazards on and make for an emergency area or the hard shoulder. If neither is in reach, stop right over on the left. Get out on that side if it is safe and wait behind the barrier; if you are stuck in the car, stay belted in and call 999.',
    neighbourSlugs: ['windsor-and-maidenhead', 'runnymede', 'basingstoke', 'reading'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/operator/arts centre review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'basingstoke',
    updatedOn: '2026-12-29',
    name: 'Basingstoke',
    outsideLondon: true,
    county: 'Hampshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Basingstoke | Chineham, M3',
    metaDescription: `Flat tyre in Basingstoke, Chineham or Old Basing? A mobile fitter comes to your car once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Basingstoke and Chineham',
    intro:
      'If you have come back to a flat at Festival Place in Basingstoke, ring us from the car and try to remember which way you drove in. It is one car park with two entrances, and their height limits differ: the Festival Way entrance allows 2.1m, while Alencon Link is only 1.82m. That tells us where a van can and cannot meet you. Around the town, the ring road is made of separate Ringways, so say which side you are on: Ringway North is the A339, Ringway West the A340 and Ringway South the A30. We also come to Popley, Brighton Hill, Hatch Warren, Kempshott, South Ham, Winklebury, Chineham, Old Basing, Rooksdown, Oakley, Sherborne St John and Bramley. For a village lane, a house name or the nearest pub helps.',
    roads: ['M3 junctions 6 and 7', 'A30 Ringway South', 'A339 Ringway North', 'A340 Ringway West', 'A33', 'A3010 Churchill Way'],
    landmarks: ['Festival Place', 'Basingstoke and North Hampshire Hospital', 'Milestones Museum', 'Basing House', 'Basingstoke station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'How do I direct a fitter to the hospital in Basingstoke?',
        a: 'Say Basingstoke and North Hampshire, as the trust runs other hospitals too. It is on the A340, Aldermaston Road: follow the Hospital signs from the Ring Road. The public car parks are barrier controlled and you pay on exit, so leave payment until the tyre is done. Tell us which entrance you can see from the bay.',
      },
      {
        q: 'My van is too tall for a multi-storey. Where can it be parked while I wait?',
        a: 'The council lists two surface options. Castons car park is suitable for large transit-type vans, and Churchill Way car park takes oversized vehicles, at RG21 7QU. A big van may have to sit across two bays, and the council wants a ticket for each. Get there only if the tyre is still holding air; otherwise stay where you are, out of the traffic.',
      },
      {
        q: 'I am visiting Basing House and the tyre is flat. Is there parking by the ruins?',
        a: 'Not by the visitor centre, apart from accessible spaces. The Basing House car park is off Barton’s Lane near the Millstone public house, and RG24 8AE is the sat nav postcode. Follow the brown signs if the car can still be driven gently. When you call, say Barton’s Lane, not just Old Basing, so the fitter does not end up in the village.',
      },
    ],
    safetyTip:
      'All three Ringways have sections mapped at 70 mph. A blowout at that speed is loud, but the car will usually still steer: hold it straight, let it slow and head for the next exit. If it will not reach one, stop at the left edge with the hazard lights flashing and get well back from the road. On the M3, switch the hazards on and steer for an emergency area or the hard shoulder if the car will get there; otherwise stop as far over to the left as you can. Climb out on the left when it is safe and stand behind the barrier. If you cannot get out, keep your seat belt on and call 999.',
    neighbourSlugs: ['bracknell', 'reading'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },

  // ───────────── Batch F3 (2026-12-29): Watford to Crawley and Gatwick ─────────────
  {
    slug: 'watford',
    updatedOn: '2026-12-29',
    name: 'Watford',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Watford | Garston & Cassiobury',
    metaDescription: `Flat tyre in Watford, Garston or Cassiobury? A mobile fitter comes to your car where it is safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Watford and Garston',
    intro:
      'Flat tyre at Watford General Hospital? Ring us and a fitter will come to the car, but tell us which road you came in from, because the site has two sides. The multi-storey is accessed via Thomas Sawyer Way, not via the Vicarage Road entrance, while every drop-off point is reached from Vicarage Road. In the town centre, the Harlequin has four car parks with 2,773 spaces between them: Palace, Charter, Queens and Kings. Each has a height limit of 1.93m, so a van may have to meet you at street level. Give us the car park name, the level and the entrance you used. We also come to homes, workplaces and kerbs in North Watford, Cassiobury and Garston. On the A41, A405 or A412, start with the direction and the last roundabout you passed.',
    roads: ['M1 junction 5', 'A41 North Western Avenue', 'A405 North Orbital Road', 'A412 Rickmansworth Road', 'A411 Elstree Road', 'A4145 Tolpits Lane'],
    landmarks: ['Watford General Hospital', 'Vicarage Road Stadium', 'Cassiobury Park', 'Watford Junction station', 'Watford Colosseum'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Which Harlequin car park is best to be in late in the evening?',
        a: 'Charter is the one listed as open 24 hours, and at Kings only level 1 is. The other levels at Kings, and all of Palace and Queens, close at 9pm, or 6pm on Sundays, so ring us early. Keep your ticket, or the card you tapped to get in, because you need it to get out.',
      },
      {
        q: 'How should a fitter approach the Warner Bros. Studio Tour?',
        a: 'Its postcode is WD25 7LR and brown signs lead in. Coming clockwise on the M25, you leave at junction 19; anti-clockwise, it is junction 20. The car park is directly outside the building, and staff ask to see a booking at the entrance. So tell them a tyre fitter is on the way, and ask where the van should wait.',
      },
      {
        q: 'Is Cassiobury Park car park all right for a tyre change?',
        a: 'Often, as it is a surface car park rather than a multi-storey. There is a height restriction of 2.1 metres at Cassiobury Park car park, so a tall van stays outside it. It is listed as open from 7.30am to 10pm, so do not leave the call until late. Tell us the entrance you used and whether the car is on firm ground, as a jack will not sit safely on grass or loose gravel.',
      },
    ],
    safetyTip:
      'North Western Avenue, the A41, is mapped at 60 mph near Watford, so other traffic closes in fast. If you feel a tyre going, do not join the motorway to look for help. Take the next side road instead, put the hazards on, and get passengers out on the pavement side. If you cannot reach a side road, or you are already on the M1 or M25, hazards on and use an emergency area or the hard shoulder if there is one, or stop as far left as the car will go. Leave by the left-hand doors when it is safe and stand behind the barrier. If you cannot leave the car, keep belts on and dial 999.',
    hubSlug: 'north-london',
    neighbourSlugs: ['hertsmere', 'dacorum', 'st-albans', 'harrow'],
    m25RangeSlugs: ['j16-j21'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'luton',
    updatedOn: '2026-12-29',
    name: 'Luton',
    outsideLondon: true,
    county: 'Bedfordshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Luton & Near Luton Airport',
    metaDescription: `Flat tyre in Luton, near Luton Airport or off the M1? A fitter comes to you once you are safely parked. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Luton and near Luton Airport',
    intro:
      'Found a flat near Luton Airport after your trip? Ring us and we will agree where the fitter can meet you. We are not part of the airport and cannot promise to enter its car parks or restricted roads, so the meeting point may be outside them. Tell us the name of the car park, whether the car can still roll, and whether you have luggage and children with you. If it cannot be moved, ask the car park’s own staff for help first. In town we cover Leagrave, Limbury, Stopsley, Bury Park, High Town, Farley Hill and Wigmore, at home, at work or at the kerb. Vicarage Street car park has a height restriction of 2.05 metres and is open 24 hours a day. On the M1, A6 or A505, we need your direction first.',
    roads: ['M1 junctions 10 and 11', 'A505', 'A6 Barton Road', 'A5065 Hatters Way', 'A1081 New Airport Way'],
    landmarks: ['London Luton Airport', 'Luton and Dunstable University Hospital', 'Luton Airport Parkway station', 'Kenilworth Road Stadium', 'Wardown Park', 'Stockwood Park'],
    etaText: townArrival,
    faqs: [
      {
        q: 'What is the right way in at Luton and Dunstable Hospital?',
        a: 'It depends on the car park, and a wrong turn costs time. St Mary’s car park is only accessible from Dunstable Road, the dual carriageway. For the Lewsey Road multi-storey, opposite the Emergency Department, you can only turn left in to the car park from Lewsey Road. The hospital is at LU4 0DZ. Tell us which one you parked in, and keep your ticket.',
      },
      {
        q: 'I stopped in the airport drop-off zone with a flat. Can I wait there?',
        a: 'Not for long, as the zone is timed and charged. If the car still rolls, move it to a place where you are allowed to stay and ring from there. Your sat nav may not help: the airport tells drivers using LU2 9QT to ignore it on approach to the roundabout before the tunnel and follow the signs. Once you have stopped, tell us where the car is and we will agree a meeting point.',
      },
      {
        q: 'My flight leaves soon and I have a flat near Luton Airport. What should I do?',
        a: 'Call before you go through security. Tell us which car park the car is in and when your flight is, and we’ll tell you what’s possible. The airport’s own sat nav postcodes are LU2 9DH for Terminal Car Park 1, LU2 9QT and then the signs for Terminal Car Park 2, and LU2 9NW for the Long Stay Car Park.',
      },
    ],
    safetyTip:
      'New Airport Way and Hatters Way are both mapped at 40 mph, and drivers behind you may be watching the airport signs, not your car. If your tyre goes, indicate early and roll clear of the roundabout before you stop. Do not unload suitcases on the traffic side to reach the boot floor; get the car somewhere level first. If you are on the M1, turn the hazards on and pull into an emergency area or onto the hard shoulder; failing that, stop as near to the left as possible. Use the left-hand doors if it is safe and wait behind the barrier. If you cannot get out, sit tight with your belt on and call 999.',
    neighbourSlugs: ['bedford', 'dacorum', 'st-albans'],
    serviceSlugs: ['locking-wheel-nut-removal', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary airport/council/NHS review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'high-wycombe',
    updatedOn: '2026-12-29',
    name: 'High Wycombe',
    outsideLondon: true,
    county: 'Buckinghamshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting High Wycombe | M40 & Eden',
    metaDescription: `Flat tyre in High Wycombe, Hazlemere or Loudwater? A fitter comes to your car once you are safely parked. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in High Wycombe and nearby villages',
    intro:
      'If a tyre lets you down in High Wycombe, on the M40 at Handy Cross or out in the villages, get yourself safe and ring us; a fitter will come to the car. Handy Cross park and ride is outdoors at ground level and open 24 hours, which makes it a calmer place to stop than the roundabout, though it has a 2.06 metre height restriction. In the town, Eden’s car park has a height barrier of 2m and over 1600 spaces, so give us the colour on the sign, the floor and the nearest shop entrance. The Swan car park, by the theatre on St Mary Street, is also limited to 2.06 metres. We cover Totteridge, Castlefield, Sands, Booker, Daws Hill, Downley, Hazlemere, Loudwater, Flackwell Heath and West Wycombe.',
    roads: ['M40 junctions 3 and 4', 'A404', 'A40 West Wycombe Road', 'A4010 John Hall Way', 'A4128 Arch Way'],
    landmarks: ['Eden Shopping Centre', 'Wycombe Swan Theatre', 'Adams Park', 'Hughenden Manor', 'St Paul’s Church, West Wycombe'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Will your sat nav find Hughenden if mine did not?',
        a: 'Perhaps not, as the National Trust says the postcode for Hughenden does not work for all sat navs. It is on the west side of Valley Road, north of the town, off the A4128. The entrance to the car park is locked in the afternoon, so ring early in your visit if you notice the tyre, and ask the staff about the gate.',
      },
      {
        q: 'I parked at Eden for the cinema and the tyre is flat. What happens with the ticket?',
        a: 'There is no paper one: Eden reads your number plate at the barrier, and you pay before driving out. Hold off paying until the new tyre is on, so the time you paid for does not run out. When you ring, say Green, Orange or Purple car park, and which floor.',
      },
      {
        q: 'My tyre is losing air on the M40. Which junction should I use?',
        a: 'Coming from London, junction 3 is first, marked High Wycombe (E) and the A40. Junction 4, Handy Cross, is next. From the Oxford direction, junction 5 (Stokenchurch) comes first and junction 4 is about 8 miles further on, so take the first one you can reach safely. Leave only if the car is steering properly. If the tyre is flat, put the hazard lights on and pull into an emergency area or onto the hard shoulder if you can; if not, stop as far left as possible. Leave the car by the left-hand side when it is safe, and stand behind the barrier. If you are stuck inside, seat belts on, hazards on, and phone 999.',
      },
    ],
    safetyTip:
      'The A404 at Handy Cross is mapped at 70 mph, so slow down gradually there. In town, look out for hills. A car on a slope can roll off a jack, so if the tyre goes on a hill, ease down to a flat stretch before you stop. Leave it in gear or in Park with the handbrake on, and keep everyone uphill of it on the pavement.',
    neighbourSlugs: ['beaconsfield-gerrards-cross', 'aylesbury'],
    serviceSlugs: ['tyre-blowout', 'run-flat-tyres'],
    factChecked: { by: 'OSM checks and primary council/operator/National Trust review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'reading',
    updatedOn: '2026-12-29',
    name: 'Reading',
    outsideLondon: true,
    county: 'Berkshire',
    kind: 'district',
    title: 'Mobile Tyre Fitting Reading | Caversham & M4',
    metaDescription: `Flat tyre in Reading, Caversham or Whitley? A mobile fitter comes to your car where it is safe and lawful. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Reading and Caversham',
    intro:
      'Flat tyre in Reading? Tell us which side of the river you are on, Caversham or the town, then the street or car park, and a fitter will come out to you. Roofs in the town centre are low. Broad Street Mall car park has a height restriction of 1.83m, Queens Road is limited to 2m and Hills Meadow to 2.05m. All three are open day and night, so there is no closing time to beat, but the van may need to meet you on the street. Away from the shops we cover Caversham, Emmer Green, Southcote, Whitley, Coley and Katesgrove. If the car is on the A33 or near the M4, say whether you were heading into Reading or away from it, and give the last junction or superstore you passed.',
    roads: ['M4 junctions 10, 11 and 12', 'A33 Basingstoke Road', 'A4 Pell Street', 'A329 King’s Road', 'A327 Silver Street'],
    landmarks: ['The Oracle', 'Royal Berkshire Hospital', 'Reading station', 'Forbury Gardens', 'Select Car Leasing Stadium', 'Reading Green Park station'],
    etaText: townArrival,
    faqs: [
      {
        q: 'What should I tell you if I am parked at the Royal Berkshire Hospital?',
        a: 'Whether you are in the multi-storey or on North Block. The hospital’s multi-storey is on Craven Road, RG1 5LF, and patients and visitors use levels 0 to 3 only; North Block car park is on London Road. Cameras log your registration, so there is no ticket to show, but remember to pay before you leave.',
      },
      {
        q: 'Which postcode finds the Queens Road car park?',
        a: 'Use RG1 4AR. The council gives Queens Road a separate satnav postcode, RG1 4AR, because the address one is RG1 4PX. Tell us the floor as well, since there are 700 spaces, and mention any pillars or parked cars tight against the flat wheel. The fitter needs room to kneel beside it.',
      },
      {
        q: 'I have come back to a flat at The Oracle. Riverside or Holy Brook?',
        a: 'Check the sign by the lifts, because those are two separate car parks: The Riverside and Holy Brook. Say which when you call. You pay by card on the way out and there is no ticket. If a spare bay beside you is empty, ask security whether it can be kept clear.',
      },
    ],
    safetyTip:
      'Around Reading’s inner roads, such as King’s Road and Pell Street, lanes split and merge quickly. A soft tyre makes the car slow to turn, so choose your lane early and keep out of the bus lanes. Pull into a side street, switch the hazards on, and let passengers wait inside a shop or a station if the weather is bad. The M4 is different: hazards on, then an emergency area or the hard shoulder if the car will reach it, or as far over to the left as you can. Get everyone out through the left-hand doors if it is safe, and behind the barrier. Anyone who cannot get out should stay belted in and call 999.',
    neighbourSlugs: ['bracknell', 'windsor-and-maidenhead', 'basingstoke'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary council/NHS/operator review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'woking',
    updatedOn: '2026-12-29',
    name: 'Woking',
    outsideLondon: true,
    kind: 'district',
    title: 'Mobile Tyre Fitting Woking | Knaphill & Horsell',
    metaDescription: `Flat tyre in Woking, Knaphill or Horsell? A mobile fitter comes to your car in Surrey once you are safe. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Woking, Knaphill and Horsell',
    intro:
      'Back at your car in Woking to find a tyre on its rim? Leave it where it is if it is safely parked, call us, and a fitter will come to you. If you are in the centre at Victoria Place, the car parks go by colour: Red, Green, Yellow and Blue. We need the colour and the level, because the centre has more than 3,000 spaces and a 2.1m height limit. Victoria Place East is a separate one, and you enter this car park from Victoria Way. We also come to houses, offices and roadsides in Horsell, Knaphill, Old Woking, Mayford, Westfield, Sheerwater, Hook Heath and Brookwood. If you are in an unlit lane between them, share your phone location if you can.',
    roads: ['A320 Guildford Road', 'A245 Shore’s Road', 'A324 Hermitage Road', 'A247 Claremont Avenue', 'A322 Bagshot Road', 'M25 junction 11'],
    landmarks: ['Victoria Place', 'New Victoria Theatre', 'Woking station', 'The Lightbox', 'Woking Park', 'Horsell Common'],
    etaText: townArrival,
    faqs: [
      {
        q: 'Which car park goes with the New Victoria Theatre?',
        a: 'The blue one. From the A320 or junction 11 of the M25, you follow the signs to the theatre and shoppers car park, then the signs to the blue car park once inside. The sat nav postcode is GU21 6GH. If you spot the flat before the show, ring us then rather than afterwards.',
      },
      {
        q: 'I commute from Woking station. What do you need from me?',
        a: 'The row, the registration and the side of the railway. Woking station is on Station Approach, GU22 7AE, and lists 590 parking spaces. Phone from the train if someone at home has told you about the tyre. Otherwise walk to the car first, see whether it is one wheel or two, and call with that.',
      },
      {
        q: 'My tyre went on Horsell Common. Is soft ground a problem?',
        a: 'It can be, since a jack needs something firm beneath it. If the car will still creep, bring it to the hardest, flattest patch near the entrance, but stay off the road itself. Describe the surface when you ring. If you are not sure which car park you used, a shared phone location settles it.',
      },
    ],
    safetyTip:
      'Shore’s Road and Bagshot Road are mapped at 40 mph, and drivers do not expect a stationary car round a bend. If a tyre fails there, keep rolling slowly to a straight stretch with a verge or a driveway. Put the hazards on, set everyone well back from the edge, and leave the warning triangle in the boot if placing it means walking in the road. On the M25, never put one out. Put your hazards on, aim for an emergency area or the hard shoulder, and if you cannot make it, stop hard over to the left. Leave on the left when safe and get behind the barrier. If you cannot, stay in with your belt fastened and call 999.',
    hubSlug: 'south-london',
    neighbourSlugs: ['guildford', 'runnymede'],
    m25RangeSlugs: ['j11-j15'],
    serviceSlugs: ['run-flat-tyres', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary operator/Shopmobility/station review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
  {
    slug: 'crawley',
    updatedOn: '2026-12-29',
    name: 'Crawley',
    outsideLondon: true,
    county: 'West Sussex',
    kind: 'district',
    title: 'Mobile Tyre Fitting Crawley & Near Gatwick',
    metaDescription: `Flat tyre in Crawley or near Gatwick Airport? We agree a meeting point and a mobile fitter comes out. ${fromGbpNote()}Call ${phone}.`,
    h1: 'Mobile tyre fitting in Crawley and near Gatwick Airport',
    intro:
      'Flat tyre in Crawley or near Gatwick Airport? Ring us and say which street or terminal you are closest to. We are not part of the airport and cannot promise to enter its car parks or restricted roads, so we will agree a meeting point outside with you. We settle that on the phone before the fitter sets off, so tell us whether the car can still roll and whether anyone with you needs to stay warm or sit down. In Crawley itself we come to Three Bridges, Pound Hill, Maidenbower, Broadfield, Bewbush, Ifield, Langley Green, Tilgate, Furnace Green and Manor Royal, on driveways, at work or by the road. On the A23 or the A264, give us your direction and the last roundabout you passed.',
    roads: ['M23 junctions 9, 10 and 11', 'A23 London Road', 'A2011 Crawley Avenue', 'A2220 Haslett Avenue East', 'A264 Copthorne Common Road'],
    landmarks: ['London Gatwick Airport', 'County Mall', 'Crawley Hospital', 'Tilgate Park', 'The Hawth', 'Broadfield Stadium'],
    etaText: townArrival,
    faqs: [
      {
        q: 'My car is in a Gatwick Long Stay car park and cannot be moved. What do I do?',
        a: 'Ask the car park’s own staff for help first, because we may not be able to come in to you. Give them the terminal and the nearest zone sign, not a postcode: the airport says there is no accurate post code for the North Terminal Long Stay car park, while the South Terminal one is RH6 0NY. Then ring us with what they said, and we will tell you what is possible.',
      },
      {
        q: 'Can I have the tyre changed in the Gatwick drop-off area?',
        a: 'No, please do not plan on it. The drop-off zones are for quick stops and are charged. The North Terminal drop off area is on the lower level between the Sofitel and the multi-storey car park, so a stopped car is in the way there. If it still rolls, drive slowly to somewhere you are allowed to stay, away from the terminal roads, and ring us from there.',
      },
      {
        q: 'Which Crawley town centre car park has the most headroom?',
        a: 'Of the council’s multi-storeys, Kingsgate multi-storey on Queensway has a 2.1m height restriction, while the Town Hall multi-storey on Exchange Road and the High Street one are both 2m. None suits a tall van, so expect to meet the fitter outside if the car can be moved, and tell us the level if it cannot.',
      },
    ],
    safetyTip:
      'Crawley Avenue has a stretch mapped at 70 mph, the same as the M23. If a tyre goes on the motorway, leave at the next junction only if the car still handles normally. Otherwise put your hazard lights on and pull into an emergency area or onto the hard shoulder if you can; if not, stop as far left as possible. Get out by the left-hand doors if it is safe and wait behind the barrier. If you cannot get out, stay belted in and call 999.',
    neighbourSlugs: ['reigate-and-banstead', 'tandridge'],
    m25RangeSlugs: ['j6-j10'],
    serviceSlugs: ['tyre-blowout', 'locking-wheel-nut-removal'],
    factChecked: { by: 'OSM checks and primary airport/council/station review, 2026-12-29', date: '2026-12-29', source: 'OSM' },
  },
];

/** Titles and descriptions carry "affordable" with the from-price where it fits (see affordableMeta). */
export const areas: ReadonlyArray<AreaEntry> = areasRaw.map((a) => affordableMeta(a));

/** Towns well beyond the M25 (types.ts FarTownEntry), in page order. */
export const farTowns = areas.filter((a) => a.county !== undefined);

export const areaSlugs = areas.map((a) => a.slug);
export const getArea = (slug: string) => areas.find((a) => a.slug === slug);
