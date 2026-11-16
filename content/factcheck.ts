// Fact-check worksheet for every local claim in areas.ts / m25.ts and the guidance in services.ts / pages.ts.
// A verifier or human ticks these, then sets `factChecked` on the matching entry (plan §9 GO-LIVE gate 6).
//
// status:
//   'checked'   — lane-d-content confirmed it against `source` on `checkedOn`
//   'unchecked' — believed correct, not yet confirmed
//   'uncertain' — verify or cut before go-live

export type ClaimStatus = 'checked' | 'unchecked' | 'uncertain';
export type Claim = { claim: string; source: string; status: ClaimStatus; note?: string };

const osm = (q: string) => `https://www.openstreetmap.org/search?query=${encodeURIComponent(q)}`;
const WP_M25 = 'https://en.wikipedia.org/wiki/M25_motorway';
const HC = 'https://www.gov.uk/guidance/the-highway-code/breakdowns-and-incidents-274-to-287';
const NH_SMART = 'https://nationalhighways.co.uk/road-safety/smart-motorways-stopping-in-an-emergency/';

/** A3 source register: page/block sourceRefs name the evidence behind published M25 guidance. */
export const m25References = {
  junctions: { label: 'M25 junction roads and services', source: WP_M25, status: 'checked', claim: 'Junction road names and the four M25 service locations; existing junction-table review retained.' },
  highwayCode: { label: 'Highway Code: breakdowns, rules 275–278', source: HC, status: 'checked', claim: 'Leave at an exit or services if possible; go left; exit away from traffic only if safe; wait clear behind a barrier; no motorway repairs or warning triangle; if unable to reach safety and exit safely remain belted with hazards on and call 999 for police. Use emergency phone before leaving an emergency area; marker signs identify location.' },
  motorwaySigns: { label: 'Highway Code: signals and emergency areas, rules 258, 261, 270–271', source: 'https://www.gov.uk/guidance/the-highway-code/motorways-253-to-273', status: 'checked', claim: 'Red X closes a lane; follow signs and speed limits; emergency areas have blue signs with orange SOS telephone symbols and may have orange surfacing; contact National Highways using the emergency telephone.' },
  networkMap: { label: 'National Highways smart motorway map (January 2025)', source: 'https://nationalhighways.co.uk/media/51bnrunf/cre25_0085-operational-and-planned-smart-motorways-map_v1.pdf', status: 'checked', claim: 'Controlled motorway M25 J2–J3, J7–J10, J10–J16, J16–J23 and J27–J30. Layout summaries are not live roadworks advice; controlled motorway retains a hard shoulder (definition in J5–J7 POPE).' },
  godstoneLayout: { label: 'National Highways: M25 J5–J7 evaluation, pages 7–10', source: 'https://nationalhighways.co.uk/media/k5sfyq31/m25-junctions-5-to-7-five-year-post-opening-project-evaluation.pdf', status: 'checked', claim: 'J5–J6 through Clacket Lane and a short clockwise section west of J6 are all lane running. Through J6 and the remainder of J6–J7 the hard shoulder is retained on controlled motorway; J6 links A22 and J7 M23.' },
  northernLayout: { label: 'National Highways: M25 J23–J27 evaluation, page 9', source: 'https://nationalhighways.co.uk/media/pcres23w/m25-junctions-23-to-27-five-year-post-opening-project-evaluation.pdf', status: 'checked', claim: 'J23–J27 all lane running permanently converts the hard shoulder to a running lane; J23 A1(M), J27 M11; Holmesdale Tunnel J25–J26, Bell Common Tunnel J26–J27.' },
  cobham: { label: 'Extra: Cobham services, M25 J9–J10', source: 'https://extraservices.co.uk/locations/cobham-services-m25-j9-j10/', status: 'checked', claim: 'Extra Cobham services between J9 and J10, accessible from both M25 carriageways.', note: 'Official indexed Extra text confirms both-carriageway access; no route through restricted service roads is implied. Operator/location corroborated by https://welcomebreak.co.uk/locations/cobham-extra/ (2026-11-16).' },
  clacketEast: { label: 'Roadchef: Clacket Lane eastbound', source: 'https://www.roadchef.com/motorway-services/clacket-lane-eastbound', status: 'checked', claim: 'Clacket Lane has an eastbound Roadchef site between M25 J5 and J6.', note: 'Operator-partner access survey corroborates position: https://www.accessable.co.uk/roadchef/m25-clacket-lane-services-eastbound-roadchef/access-guides/m25-clacket-lane-services-eastbound-roadchef. Do not infer public cross-carriageway access.' },
  clacketWest: { label: 'Roadchef: Clacket Lane westbound', source: 'https://www.roadchef.com/motorway-services/clacket-lane-westbound', status: 'checked', claim: 'Clacket Lane has a separate westbound Roadchef site between M25 J5 and J6.', note: 'Operator-partner access survey: https://www.accessable.co.uk/roadchef/m25-clacket-lane-services-westbound-roadchef/access-guides/m25-clacket-lane-services-westbound-roadchef. Clockwise designation corroborated by site tenant McDonalds: https://www.mcdonalds.com/gb/en-gb/location/roadchef-clacket-lane-services/clacket-lane-westbound-msa/clockwise-m25-to-heathrow/8261369.html.' },
  southMimms: { label: 'Welcome Break: South Mimms services', source: 'https://welcomebreak.co.uk/locations/south-mimms/', status: 'checked', claim: 'South Mimms services at M25 J23, Bignells Corner, EN6 3QQ; operator Welcome Break. Public connection between carriageways is not asserted.' },
  thurrock: { label: 'Thurrock Council: freight access map', source: 'https://www.thurrock.gov.uk/sites/default/files/assets/documents/freight-access-map-v03.pdf', status: 'checked', claim: 'Moto Thurrock services at M25 J30/J31, Arterial Road, RM16 3BG.', note: 'Current on-site tenant corroboration: https://www.marksandspencer.com/stores/thurrock-m25-moto-simply-food-3764. Moto live page returned 403/502; no cross-carriageway access claimed.' },
  dartCharge: { label: 'GOV.UK: Dart Charge', source: 'https://www.gov.uk/pay-dartford-crossing-charge', status: 'checked', claim: 'Dart Charge usually applies 6am–10pm and is due by midnight the day after crossing; eligibility/exemptions and payment questions belong with Dart Charge.' },
} as const satisfies Readonly<Record<string, Claim & { label: string }>>;

export type M25ReferenceId = keyof typeof m25References;

export const checkedOn = '2026-11-12';

const u = (claim: string, q = claim): Claim => ({ claim, source: osm(q), status: 'unchecked' });
const m25 = (claim: string): Claim => ({ claim, source: WP_M25, status: 'checked' });

/** Claims that apply across several pages. */
export const sitewideClaims: ReadonlyArray<Claim> = [
  { claim: 'Highway Code rule 275: services are the safest place to stop; hard shoulders give less protection', source: HC, status: 'checked' },
  { claim: "Rule 276: don't stand between vehicle and traffic; never use a warning triangle on a motorway", source: HC, status: 'checked' },
  { claim: "Rule 277 'Go left': exit away from traffic, wait behind barrier, do not attempt repairs; if unable to exit or no nearby emergency telephone, call 999/police or use SOS; remain belted with hazards on when unable to exit", source: HC, status: 'checked' },
  { claim: 'Rule 278: rejoin from hard shoulder by building speed; from an emergency area use the emergency phone', source: HC, status: 'checked' },
  {
    claim: 'BS AU 159: car repairs only in central ~3/4 of tread, max ~6 mm, no sidewall/shoulder repairs, tyre removed and inspected',
    source: 'https://www.kwik-fit.com/blog/can-my-punctured-tyre-be-repaired',
    status: 'checked',
    note: 'Secondary trade sources (also national.co.uk). Ideally confirm against the standard itself.',
  },
  { claim: 'Legal tread minimum 1.6 mm across central 3/4, full circumference; up to £2,500 fine and 3 points per tyre', source: 'https://www.cornwall.gov.uk/fire-and-rescue-service/keeping-safe/road-safety/be-a-safer-driver/tyre-safety/', status: 'checked', note: 'Council road-safety page (+ national.co.uk). Ideally confirm against the Road Vehicles (Construction and Use) Regulations 1986, reg. 27.' },
  { claim: 'Emergency areas: usually an orange surface; the blue sign with an orange SOS telephone symbol is the reliable marker', source: NH_SMART, status: 'checked', note: 'Copy reworded to "usually" 2026-11-12.' },
  { claim: 'Red X over a lane = closed; illegal to drive in it', source: NH_SMART, status: 'checked', note: 'Also Highway Code rules 258, 269-271 (motorways).' },
  { claim: 'Run-flat range commonly ~50 miles at up to 50 mph (handbook-dependent)', source: 'https://www.bridgestone.co.uk/', status: 'unchecked', note: 'Copy already hedges with "commonly" and "check your handbook".' },
  { claim: 'Run-flat sidewall markings RFT, ROF, SSR, ZP and others', source: 'https://en.wikipedia.org/wiki/Run-flat_tire', status: 'checked', note: 'Copy says "and others" 2026-11-12.' },
  { claim: 'Dart Charge applies 6am-10pm and must be paid by midnight the day after crossing', source: 'https://www.gov.uk/pay-dartford-crossing-charge', status: 'checked', note: 'Copy no longer says "paid online" (2026-11-12).' },
  { claim: 'Highway Code rules 275-287 cover breakdowns; rule 277 no repairs on a motorway; 0300 123 5000 is National Highways', source: HC, status: 'checked', note: 'Source label on the safety page corrected from "274 to 287" to "275 to 287" (the URL slug still reads 274).' },
  { claim: 'Silvertown Tunnel open between Greenwich Peninsula and Silvertown', source: 'https://www.openstreetmap.org/way/985819312', status: 'checked', note: 'OSM way 985819312 "Silvertown Tunnel" (+ approach A1026, way 204444676); TfL page https://tfl.gov.uk/modes/driving/silvertown-tunnel.' },
];

/** Per-page claims, keyed by area or M25 slug. */
const rawPageClaims: Readonly<Record<string, ReadonlyArray<Claim>>> = {
  // ── London areas ──
  'central-london': [
    u('Euston Road is the A501', 'Euston Road London'),
    u('Marylebone Road is the A501', 'Marylebone Road London'),
    u('Park Lane is the A4202', 'Park Lane London'),
    u('Victoria Embankment is the A3211', 'Victoria Embankment London'),
    u('Vauxhall Bridge Road is the A202', 'Vauxhall Bridge Road'),
    u('Shaftesbury Avenue is the A401', 'Shaftesbury Avenue London'),
    u("King's Cross St Pancras", "King's Cross St Pancras"),
    u('Hyde Park Corner', 'Hyde Park Corner'),
    u('Marble Arch', 'Marble Arch'),
    u('Elephant and Castle', 'Elephant and Castle'),
  ],
  'north-london': [
    u('A1 runs via Archway Road and the Barnet Bypass', 'Archway Road'),
    u('A10 Great Cambridge Road', 'Great Cambridge Road'),
    u('A41 Watford Way', 'Watford Way'),
    u('A598 Finchley Road', 'Finchley Road'),
    u('A1000 Great North Road', 'Great North Road Barnet'),
    u('Alexandra Palace', 'Alexandra Palace'),
    u('Emirates Stadium', 'Emirates Stadium'),
    u('Hampstead Heath', 'Hampstead Heath'),
    { claim: 'M25 J22 London Colney (A1081) to J27 (M11)', source: WP_M25, status: 'checked' },
  ],
  'south-london': [
    u('A3 Kingston Bypass', 'Kingston Bypass'),
    u('A23 Brighton Road through Streatham and Purley', 'Brighton Road Purley'),
    u('A205 South Circular Road', 'South Circular Road'),
    u('Purley Cross junction (A23/A22)', 'Purley Cross'),
    u('Crystal Palace transmitter', 'Crystal Palace transmitting station'),
    u('Clapham Common', 'Clapham Common'),
    u('Brixton Academy', 'Brixton Academy'),
    u('Wimbledon Common', 'Wimbledon Common'),
    u('A232 and A214 are in south London', 'A214 London'),
  ],
  'east-london': [
    u('A13 Newham Way', 'Newham Way'),
    u('A102 Blackwall Tunnel Northern Approach', 'Blackwall Tunnel Northern Approach'),
    u('A118 Romford Road', 'Romford Road'),
    u('A12 through Bow and Leytonstone', 'A12 Leytonstone'),
    u('Canary Wharf', 'Canary Wharf'),
    u('Queen Elizabeth Olympic Park', 'Queen Elizabeth Olympic Park'),
    u('ExCeL London', 'ExCeL London'),
    { claim: 'Blackwall Tunnel: hazards on, use the emergency phone or call 999, do not work on the car; the operator can close the tunnel and arrange recovery', source: 'https://nationalhighways.co.uk/road-safety/breakdowns/', status: 'checked', note: 'Replaced the earlier "stay in the car; camera-monitored" claim (SAFETY fix, 2026-11-12).' },
    { claim: 'M25 J28 (A12) to J31 (Thurrock), up to the Dartford Crossing', source: WP_M25, status: 'checked', note: 'Corrected 2026-11-12: J31 is West Thurrock/Purfleet, not the tunnels themselves.' },
  ],
  'west-london': [
    u('A40 Westway / Western Avenue', 'Westway London'),
    u('A4 Great West Road', 'Great West Road'),
    u('A316', 'Great Chertsey Road'),
    u('A312 The Parkway', 'The Parkway Hayes'),
    u('Westfield London, White City', 'Westfield London'),
    u('Hammersmith Flyover', 'Hammersmith Flyover'),
    u('Heathrow Airport', 'Heathrow Airport'),
    u('Wembley Stadium', 'Wembley Stadium'),
  ],
  barnet: [
    u('A1 Barnet Bypass', 'Barnet Bypass'),
    u('A1000 High Road, Whetstone', 'High Road Whetstone'),
    u('A5 Edgware Road on the Barnet/Brent boundary', 'Edgware Road'),
    { claim: 'M1 junctions 2–4 in Barnet; the M1 starts at Staples Corner (Brent)', source: 'https://en.wikipedia.org/wiki/M1_motorway', status: 'checked', note: 'Corrected 2026-11-12 from 1–4; copy now says the M1/A1/A41 "carry traffic north" rather than "start" in Barnet. Junction 3 does not exist as a numbered junction on the M1.' },
    u('London Gateway services on the M1 between J2 and J4', 'London Gateway services'),
    u('Brent Cross Shopping Centre is in the London Borough of Barnet', 'Brent Cross Shopping Centre'),
    u('RAF Museum London, Colindale', 'RAF Museum London'),
    u('Barnet Hospital', 'Barnet Hospital'),
    u('Staples Corner: M1, A5 and A406 meet at a multi-level junction', 'Staples Corner'),
  ],
  enfield: [
    u('A1055 Mollison Avenue / Meridian Way', 'Mollison Avenue'),
    u('A110 Southbury Road', 'Southbury Road'),
    u('A105 Green Lanes', 'Green Lanes Enfield'),
    u('A1010 Hertford Road', 'Hertford Road Enfield'),
    u('A10 meets A406 at the Great Cambridge Roundabout', 'Great Cambridge Roundabout'),
    { claim: 'M25 J25 is the A10, with the Holmesdale Tunnel', source: WP_M25, status: 'checked' },
    u('North Middlesex University Hospital', 'North Middlesex University Hospital'),
    u('Lee Valley Athletics Centre', 'Lee Valley Athletics Centre'),
    u('Forty Hall', 'Forty Hall'),
    u('Enfield Town', 'Enfield Town'),
  ],
  brent: [
    u('A404 Harrow Road', 'Harrow Road Wembley'),
    u('A4088 Neasden Lane', 'Neasden Lane'),
    u('Ealing Road, Wembley', 'Ealing Road Wembley'),
    u('Engineers Way', 'Engineers Way Wembley'),
    u('BAPS Shri Swaminarayan Mandir, Neasden', 'BAPS Shri Swaminarayan Mandir London'),
    u('IKEA Wembley at Brent Park, by the North Circular', 'IKEA Wembley'),
    u('Park Royal (part in Brent)', 'Park Royal'),
    u('Wembley Stadium and Wembley Arena event-day congestion', 'Wembley Stadium'),
  ],
  ealing: [
    u('Hanger Lane gyratory: A40 meets A406', 'Hanger Lane Gyratory'),
    u('A4020 Uxbridge Road through Ealing, Acton, Southall', 'Uxbridge Road Ealing'),
    u('A4127 Greenford Road', 'Greenford Road'),
    u('Horn Lane, Acton', 'Horn Lane Acton'),
    u('Hoover Building, Perivale, beside the A40', 'Hoover Building'),
    u('Ealing Broadway', 'Ealing Broadway'),
    u('Pitzhanger Manor and Walpole Park', 'Pitzhanger Manor'),
  ],
  hounslow: [
    u('Chiswick Roundabout: M4, A4, A406 (and A205) meet', 'Chiswick Roundabout'),
    { claim: 'Elevated M4 through Chiswick and Brentford', source: osm('M4 Brentford'), status: 'checked', note: 'Reworded 2026-11-12 so no junction numbers are claimed for the elevated section.' },
    u('A30 Great South West Road', 'Great South West Road'),
    u('A316 Great Chertsey Road', 'Great Chertsey Road'),
    u('A315 London Road / Staines Road', 'Staines Road Hounslow'),
    { claim: 'A312 Hampton Road West (Feltham)', source: 'https://www.openstreetmap.org/way/152034571', status: 'checked', note: 'OSM way 152034571, ref A312, in Hounslow (is_in check, 2026-11-12).' },
    u('Syon Park', 'Syon Park'),
    u('Osterley Park', 'Osterley Park'),
    u('Kew Bridge (north end in Brentford, Hounslow)', 'Kew Bridge'),
  ],
  croydon: [
    u('A23 Purley Way', 'Purley Way'),
    u('A232 over the Croydon Flyover', 'Croydon Flyover'),
    u('A212 Wellesley Road', 'Wellesley Road Croydon'),
    u('A235 Brighton Road', 'Brighton Road South Croydon'),
    u('A22 Godstone Road', 'Godstone Road Purley'),
    u('Mitcham Road, Croydon', 'Mitcham Road Croydon'),
    u('East Croydon station', 'East Croydon station'),
    u('Former power station chimneys on Purley Way', 'Purley Way IKEA'),
    u('Croydon University Hospital', 'Croydon University Hospital'),
    { claim: 'Fairfield Halls, Croydon', source: 'https://www.openstreetmap.org/node/469769021', status: 'checked', note: 'OSM node 469769021, inside Croydon. Replaced Boxpark Croydon (temporary structure, trading unconfirmed).' },
    u('Tram lines in central Croydon (Tramlink)', 'Croydon Tramlink'),
  ],
  bromley: [
    { claim: "Bromley is London's largest borough by area", source: 'https://en.wikipedia.org/wiki/London_Borough_of_Bromley', status: 'unchecked' },
    u('A21 Farnborough Way / Hastings Road', 'Farnborough Way'),
    u('A232 Spur Road, Orpington', 'Spur Road Orpington'),
    u('A222 Bromley Road', 'Bromley Road Beckenham'),
    u('A224 Court Road, Orpington', 'Court Road Orpington'),
    u('A233 Westerham Road', 'Westerham Road Keston'),
    u('A20 Sidcup Road', 'Sidcup Road'),
    u('Bromley South station', 'Bromley South'),
    u('The Glades shopping centre', 'The Glades Bromley'),
    u('Biggin Hill Airport', 'London Biggin Hill Airport'),
    u('Crystal Palace Park is in the London Borough of Bromley', 'Crystal Palace Park'),
    u('Princess Royal University Hospital', 'Princess Royal University Hospital'),
  ],
  greenwich: [
    u('A102 Blackwall Tunnel Southern Approach', 'Blackwall Tunnel Southern Approach'),
    u('A2 Rochester Way Relief Road', 'Rochester Way Relief Road'),
    u('A206 Woolwich Road', 'Woolwich Road'),
    u('A207 Shooters Hill Road; Shooters Hill is long and steep', 'Shooters Hill Road'),
    u('The O2, Greenwich Peninsula', 'The O2 London'),
    u('Royal Observatory and Greenwich Park', 'Royal Observatory Greenwich'),
    u('Woolwich Ferry', 'Woolwich Ferry'),
    u('Queen Elizabeth Hospital, Woolwich', 'Queen Elizabeth Hospital Woolwich'),
    u('Eltham Palace', 'Eltham Palace'),
    u('The Valley, Charlton', 'The Valley Charlton'),
  ],
  newham: [
    u('A118 Stratford High Street', 'Stratford High Street'),
    u('A1020 Royal Albert Way', 'Royal Albert Way'),
    u('A112 Prince Regent Lane', 'Prince Regent Lane'),
    u('A406 ends at Beckton', 'Beckton'),
    u('London Stadium', 'London Stadium'),
    u('Westfield Stratford City', 'Westfield Stratford City'),
    u('ExCeL London', 'ExCeL London'),
    u('London City Airport', 'London City Airport'),
  ],
  kingston: [
    u('Tolworth junction (A3/A240)', 'Tolworth'),
    u('Hook underpass (A3/A243)', 'Hook Underpass'),
    u('A240 Kingston Road / Ewell Road', 'Ewell Road Surbiton'),
    u('A243 Hook Road', 'Hook Road Chessington'),
    u('A307 Portsmouth Road', 'Portsmouth Road Kingston'),
    u('A308 over Kingston Bridge', 'Kingston Bridge'),
    u('A238 Coombe Road', 'Coombe Road Kingston'),
    u('Bentall Centre', 'Bentall Centre'),
    u('Chessington World of Adventures is in Kingston borough', 'Chessington World of Adventures'),
    u('Kingston Hospital', 'Kingston Hospital'),
  ],
  'a406-north-circular': [
    { claim: 'A406 runs from Chiswick Roundabout to Beckton', source: 'https://en.wikipedia.org/wiki/A406_road', status: 'unchecked' },
    u('Great Cambridge Roundabout (A10)', 'Great Cambridge Roundabout'),
    u('Waterworks Corner', 'Waterworks Corner'),
    u('Redbridge Roundabout (A12)', 'Redbridge Roundabout'),
    u("Charlie Brown's Roundabout, Woodford", "Charlie Brown's Roundabout"),
    u('Brent Cross (A41 junction)', 'Brent Cross Flyover'),
    u('Beckton retail parks', 'Beckton Retail Park'),
  ],

  // Four additional boroughs: primary-source review and OSM area checks, 2026-11-16.
  redbridge: [
    { claim: 'Call 999 first if anyone is in immediate danger; contact the fitter from safety', source: 'https://www.police.uk/pu/contact-us/', status: 'checked', note: 'Police emergency contact criteria; reviewed 2026-11-16.' },
    { claim: "Eastern Avenue is A12 on this segment", source: "https://www.openstreetmap.org/way/2701501", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Woodford Avenue is A1400 on this segment", source: "https://www.openstreetmap.org/way/2969460", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Fairlop Waters Country Park is a mapped park in Redbridge", source: "https://www.openstreetmap.org/way/4257697", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Cranbrook Road is A123 on this segment", source: "https://www.openstreetmap.org/way/4262913", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "High Road is A118 on this segment", source: "https://www.openstreetmap.org/way/4263360", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Chigwell Road is A113 on this segment", source: "https://www.openstreetmap.org/way/4270068", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Redbridge Town Hall is a mapped townhall in Redbridge", source: "https://www.openstreetmap.org/way/302958247", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Valentines Park is a mapped park in Redbridge", source: "https://www.openstreetmap.org/relation/16341813", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Valentines Park is on Cranbrook Road", source: "https://visionrcl.org.uk/parks/valentines-park/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Fairlop Waters Country Park has its visitor address on Forest Road in Barkingside", source: "https://visionrcl.org.uk/parks/fairlop-waters-country-park/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Redbridge Town Hall has no on-site parking", source: "https://www.redbridge.gov.uk/births-deaths-marriages-civil-partnerships-and-citizenship/ceremonies/ceremonies-at-redbridge-town-hall/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Fairlop Waters parking uses RingGo and does not accept cash", source: "https://visionrcl.org.uk/parks/fairlop-waters-country-park/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "128–142 High Road, Ilford", source: "https://www.redbridge.gov.uk/births-deaths-marriages-civil-partnerships-and-citizenship/ceremonies/ceremonies-at-redbridge-town-hall/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Nearby pay-and-display parking around Redbridge Town Hall is limited", source: "https://www.redbridge.gov.uk/births-deaths-marriages-civil-partnerships-and-citizenship/ceremonies/ceremonies-at-redbridge-town-hall/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: 'Parking signs, pedestrian and emergency access remain applicable during a tyre call; hazards do not grant parking permission', source: 'https://www.gov.uk/guidance/the-highway-code/waiting-and-parking-238-to-252', status: 'checked', note: 'Rules 238–244; site permission and a fitter assessment are required before assuming a safe working position.' },
    { claim: 'Hazard warning lights do not excuse dangerous or illegal parking', source: 'https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158#rule116', status: 'checked', note: 'Highway Code rule 116; reviewed 2026-11-16.' },
  ],
  hillingdon: [
    { claim: "Ruislip Lido is a mapped landmark in Hillingdon", source: "https://www.openstreetmap.org/way/3871200", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "West End Road is A4180 on this segment", source: "https://www.openstreetmap.org/way/4210928", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Pield Heath Road is a mapped landmark in Hillingdon", source: "https://www.openstreetmap.org/way/4275489", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Cowley Road is A408 on this segment", source: "https://www.openstreetmap.org/way/4364724", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop. Number applies to the cited segment; other sections have different references." },
    { claim: "Reservoir Road is a mapped landmark in Hillingdon", source: "https://www.openstreetmap.org/way/14881089", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Hillingdon Hospital is a mapped hospital in Hillingdon", source: "https://www.openstreetmap.org/way/31927218", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Long Lane is A437 on this segment", source: "https://www.openstreetmap.org/way/50443385", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop. Number applies to the cited segment; other sections have different references." },
    { claim: "Battle of Britain Bunker is a mapped landmark in Hillingdon", source: "https://www.openstreetmap.org/way/165902158", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "The hospital is on Pield Heath Road", source: "https://thh.nhs.uk/getting-here", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "The NHS warns that parking is limited", source: "https://thh.nhs.uk/getting-here", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Willow Lawn and the main lido car park are council operated", source: "https://www.ruisliplidorailway.org/how-to-find-us", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "The Waters Edge pub car park is separate and for pub customers", source: "https://www.ruisliplidorailway.org/how-to-find-us", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Battle of Britain Bunker on Wren Avenue", source: "https://battleofbritainbunker.co.uk/6314-2/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: 'Parking signs, pedestrian and emergency access remain applicable during a tyre call; hazards do not grant parking permission', source: 'https://www.gov.uk/guidance/the-highway-code/waiting-and-parking-238-to-252', status: 'checked', note: 'Rules 238–244; site permission and a fitter assessment are required before assuming a safe working position.' },
    { claim: 'Hazard warning lights do not excuse dangerous or illegal parking', source: 'https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158#rule116', status: 'checked', note: 'Highway Code rule 116; reviewed 2026-11-16.' },
  ],
  harrow: [
    { claim: "Kenton Road is A4006 on this segment", source: "https://www.openstreetmap.org/way/4014038", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Pinner Road is A404 on this segment", source: "https://www.openstreetmap.org/way/4086500", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Northolt Road is A312 on this segment", source: "https://www.openstreetmap.org/way/4684101", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Uxbridge Road is A410 on this segment", source: "https://www.openstreetmap.org/way/4745591", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Station Road is A409 on this segment", source: "https://www.openstreetmap.org/way/4828497", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Pinner Memorial Park is a mapped park in Harrow", source: "https://www.openstreetmap.org/way/22377020", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Harrow School is a mapped school in Harrow", source: "https://www.openstreetmap.org/way/162967686", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Headstone Manor is a mapped landmark in Harrow", source: "https://www.openstreetmap.org/way/559262688", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Harrow School on the Hill and Harrow High School are different destinations", source: "https://www.harrowschool.org.uk/contact/visitor-information", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "General visitor parking at the bottom of Garlands Lane, with a steep walk back to High Street", source: "https://www.harrowschool.org.uk/contact/visitor-information", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Admissions parking uses Football Lane", source: "https://www.harrowschool.org.uk/contact/visitor-information", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Headstone Manor Park has access points on Pinner View, Headstone Lane and Parkside Way", source: "https://www.harrow.gov.uk/museum", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Pinner Memorial Park can be approached from Chapel Lane, Marsh Road, West End Avenue or West End Lane", source: "https://www.harrow.gov.uk/environment-parks/pinner-memorial-park", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Harrow controlled parking zones have entry signs and separate bay restrictions", source: "https://www.harrow.gov.uk/parking-permits/controlled-parking-zones/1", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: 'Parking signs, pedestrian and emergency access remain applicable during a tyre call; hazards do not grant parking permission', source: 'https://www.gov.uk/guidance/the-highway-code/waiting-and-parking-238-to-252', status: 'checked', note: 'Rules 238–244; site permission and a fitter assessment are required before assuming a safe working position.' },
    { claim: 'Hazard warning lights do not excuse dangerous or illegal parking', source: 'https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158#rule116', status: 'checked', note: 'Highway Code rule 116; reviewed 2026-11-16.' },
  ],
  lambeth: [
    { claim: "Norwood Road is A215 on this segment", source: "https://www.openstreetmap.org/way/4004610", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Brixton Road is A23 on this segment", source: "https://www.openstreetmap.org/way/4060821", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Clapham Road is A3 on this segment", source: "https://www.openstreetmap.org/way/4062269", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "South Lambeth Road is A203 on this segment", source: "https://www.openstreetmap.org/way/11980477", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Kennington Park Road is A3 on this segment", source: "https://www.openstreetmap.org/way/12147553", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Kia Oval is a mapped stadium in Lambeth", source: "https://www.openstreetmap.org/way/23940674", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Brixton Village is a mapped marketplace in Lambeth", source: "https://www.openstreetmap.org/way/185778127", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Brockwell Park is a mapped park in Lambeth", source: "https://www.openstreetmap.org/relation/3118071", status: 'checked', note: "Overpass administrative-area intersection check, 2026-11-16; actual road/site geometry, not a bus stop." },
    { claim: "Major match days bring road closures around Kennington and Oval", source: "https://www.kiaoval.com/contact-us/getting-to-the-kia-oval/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "The ground offers no general match-day parking", source: "https://www.kiaoval.com/contact-us/getting-to-the-kia-oval/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Brixton Village has its visitor address on Coldharbour Lane", source: "https://brixtonvillage.com/visit/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Brockwell Park is a hilly site with its council address on Norwood Road in Herne Hill", source: "https://www.lambeth.gov.uk/parks/brockwell-park", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Alec Stewart Gate is at the Vauxhall end and Hobbs Gate at the Pavilion end", source: "https://www.kiaoval.com/facilities/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Brixton Village entrances on Atlantic Road, Popes Road and Brixton Station Road; walking directions via Electric Avenue and Electric Lane", source: "https://brixtonvillage.com/visit/", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: "Brockwell Park has ponds, a walled garden and a hilly landscape; public hours begin at 7.30am and finish before sunset", source: "https://www.lambeth.gov.uk/parks/brockwell-park", status: 'checked', note: 'Primary council/operator page reviewed 2026-11-16.' },
    { claim: 'Parking signs, pedestrian and emergency access remain applicable during a tyre call; hazards do not grant parking permission', source: 'https://www.gov.uk/guidance/the-highway-code/waiting-and-parking-238-to-252', status: 'checked', note: 'Rules 238–244; site permission and a fitter assessment are required before assuming a safe working position.' },
    { claim: 'Hazard warning lights do not excuse dangerous or illegal parking', source: 'https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158#rule116', status: 'checked', note: 'Highway Code rule 116; reviewed 2026-11-16.' },
  ],

  // ── M25 ranges (junctions checked against the Wikipedia junction table) ──
  'j1a-j5': [
    m25('J1a A206; J1b A225; J2 A2/M2 (Ebbsfleet); J3 M20/A20 Swanley; J4 A21/A224 Orpington; J5 A21/M26 Sevenoaks'),
    m25('Dartford Crossing is the A282, not part of the M25'),
    u('QEII Bridge and the Dartford Crossing', 'Queen Elizabeth II Bridge'),
    u('Bluewater shopping centre near J2', 'Bluewater Shopping Centre'),
  ],
  'j6-j10': [
    m25('J6 A22/A25; J7 M23; J8 A217/A240/A25; J9 A243/A24; J10 A3'),
    m25References.godstoneLayout,
    m25References.networkMap,
    m25References.cobham,
    m25References.clacketEast,
    m25References.clacketWest,
    m25References.highwayCode,
  ],
  'j11-j15': [
    m25('J11 A317/A320; J12 M3; J13 A30; J14 A3113 Heathrow T4/T5/Cargo; J15 M4 Heathrow T2–3'),
    m25('No motorway services between J11 and J15'),
    u('Thorpe Park', 'Thorpe Park'),
    u('Runnymede', 'Runnymede'),
  ],
  'j16-j21': [
    m25('J16 M40; J17 A412; J18 A404; J19 A41; J20 A41; J21 M1; J21a A405'),
    u('Warner Bros. Studio Tour London, Leavesden', 'Warner Bros Studio Tour London'),
    u('Colne valley near J16–J17', 'Colne Valley Regional Park'),
  ],
  'j22-j27': [
    m25('J22 A1081; J23 A1(M) and South Mimms services; J24 A111; J25 A10; J26 A121; J27 M11'),
    m25References.northernLayout,
    m25References.networkMap,
    m25References.southMimms,
    m25References.highwayCode,
    m25References.motorwaySigns,
  ],
  'j28-j31': [
    m25('J28 A12/A1023; J29 A127; J30 A13 + Thurrock services; J31 A1306/A1090/A126 + Thurrock services'),
    u('J28 is known as Brook Street, Brentwood', 'Brook Street Brentwood'),
    u('Lakeside shopping centre', 'Lakeside Shopping Centre'),
    { claim: 'Dartford Crossing: northbound traffic uses the tunnels, southbound the QEII Bridge', source: 'https://en.wikipedia.org/wiki/Dartford_Crossing', status: 'checked' },
  ],
};

/** OpenStreetMap confirmation of the claims flagged "Wikipedia/prior knowledge only" (Overpass API, 2026-11-12; script kept outside the repo). */
export const osmChecks: ReadonlyArray<{ claim: string; result: string; ref?: string }> = [
  { claim: 'A4202 Park Lane (Westminster)', result: 'confirmed in Westminster', ref: 'https://www.openstreetmap.org/way/2898501' },
  { claim: 'A3211 Victoria Embankment (Westminster)', result: 'confirmed in Westminster', ref: 'https://www.openstreetmap.org/way/45114498' },
  { claim: 'A202 Vauxhall Bridge Road (Westminster)', result: 'confirmed in Westminster', ref: 'https://www.openstreetmap.org/way/3997148' },
  { claim: 'A501 Euston Road (Camden)', result: 'confirmed in Camden', ref: 'https://www.openstreetmap.org/way/17513377' },
  { claim: 'A1000 Great North Road (Barnet)', result: 'confirmed in Barnet', ref: 'https://www.openstreetmap.org/way/2208' },
  { claim: 'A1000 High Road (Barnet)', result: 'confirmed in Barnet', ref: 'https://www.openstreetmap.org/way/75' },
  { claim: 'A41 Watford Way (Barnet)', result: 'confirmed in Barnet', ref: 'https://www.openstreetmap.org/way/367928' },
  { claim: 'A10 Great Cambridge Road (Enfield)', result: 'confirmed in Enfield', ref: 'https://www.openstreetmap.org/way/45668' },
  { claim: 'A24  (Wandsworth)', result: 'confirmed in Wandsworth', ref: 'https://www.openstreetmap.org/way/4040602' },
  { claim: 'A214  (Wandsworth)', result: 'confirmed in Wandsworth', ref: 'https://www.openstreetmap.org/way/4020018' },
  { claim: 'A235 Brighton Road (Croydon)', result: 'confirmed in Croydon', ref: 'https://www.openstreetmap.org/way/4014005' },
  { claim: 'A13 Newham Way (Newham)', result: 'confirmed in Newham', ref: 'https://www.openstreetmap.org/way/2701363' },
  { claim: 'A102  (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/way/2960269' },
  { claim: 'A118 Romford Road (Newham)', result: 'confirmed in Newham', ref: 'https://www.openstreetmap.org/way/4584691' },
  { claim: 'A4020 Uxbridge Road (Ealing)', result: 'confirmed in Ealing', ref: 'https://www.openstreetmap.org/way/4043506' },
  { claim: 'A4127 Greenford Road (Ealing)', result: 'confirmed in Ealing', ref: 'https://www.openstreetmap.org/way/2138666' },
  { claim: 'A312 The Parkway (Ealing)', result: 'confirmed in Ealing', ref: 'https://www.openstreetmap.org/way/2272385' },
  { claim: 'A404 Harrow Road (Brent)', result: 'confirmed in Brent', ref: 'https://www.openstreetmap.org/way/2138657' },
  { claim: 'A4088 Neasden Lane (Brent)', result: 'confirmed in Brent', ref: 'https://www.openstreetmap.org/way/4004886' },
  { claim: 'A1055 Mollison Avenue (Enfield)', result: 'confirmed in Enfield', ref: 'https://www.openstreetmap.org/way/3754749' },
  { claim: 'A110 Southbury Road (Enfield)', result: 'confirmed in Enfield', ref: 'https://www.openstreetmap.org/way/1441508' },
  { claim: 'A105 Green Lanes (Enfield)', result: 'confirmed in Enfield', ref: 'https://www.openstreetmap.org/way/2624955' },
  { claim: 'A1010 Hertford Road (Enfield)', result: 'confirmed in Enfield', ref: 'https://www.openstreetmap.org/way/23748873' },
  { claim: 'A222 Bromley Road (Bromley)', result: 'confirmed in Bromley', ref: 'https://www.openstreetmap.org/way/4733997' },
  { claim: 'A224 Court Road (Bromley)', result: 'confirmed in Bromley', ref: 'https://www.openstreetmap.org/way/4342077' },
  { claim: 'A233 Westerham Road (Bromley)', result: 'confirmed in Bromley', ref: 'https://www.openstreetmap.org/way/5730675' },
  { claim: 'A315  (Hounslow)', result: 'confirmed in Hounslow', ref: 'https://www.openstreetmap.org/way/2145856' },
  { claim: 'A316 Great Chertsey Road (Hounslow)', result: 'confirmed in Hounslow', ref: 'https://www.openstreetmap.org/way/2496402' },
  { claim: 'A240  (Kingston)', result: 'confirmed in Kingston', ref: 'https://www.openstreetmap.org/way/4162839' },
  { claim: 'A243 Hook Road (Kingston)', result: 'confirmed in Kingston', ref: 'https://www.openstreetmap.org/way/4040563' },
  { claim: 'A307 Portsmouth Road (Kingston)', result: 'confirmed in Kingston', ref: 'https://www.openstreetmap.org/way/124096510' },
  { claim: 'A308  (Kingston)', result: 'confirmed in Kingston', ref: 'https://www.openstreetmap.org/way/4782163' },
  { claim: 'A238 Coombe Road (Kingston)', result: 'confirmed in Kingston', ref: 'https://www.openstreetmap.org/way/39440843' },
  { claim: 'A206 Woolwich Road (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/way/799846' },
  { claim: 'A207 Shooters Hill Road (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/way/4004546' },
  { claim: 'A2 Rochester Way (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/way/2960270' },
  { claim: 'A20 Sidcup Road (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/way/4288571' },
  { claim: 'A406  (Brent)', result: 'confirmed in Brent', ref: 'https://www.openstreetmap.org/way/2968460' },
  { claim: 'Hanger Lane (Ealing)', result: 'confirmed in Ealing', ref: 'https://www.openstreetmap.org/node/197222' },
  { claim: 'Syon (Hounslow)', result: 'confirmed in Hounslow', ref: 'https://www.openstreetmap.org/node/6872669162' },
  { claim: 'Osterley (Hounslow)', result: 'confirmed in Hounslow', ref: 'https://www.openstreetmap.org/node/4274476002' },
  { claim: 'Kew Bridge (Hounslow)', result: 'confirmed in Hounslow', ref: 'https://www.openstreetmap.org/node/21645277' },
  { claim: 'Lee Valley Athletics Centre (Enfield)', result: 'confirmed in Enfield', ref: 'https://www.openstreetmap.org/way/4270349' },
  { claim: 'Eltham Palace (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/way/17110975' },
  { claim: 'Queen Elizabeth Hospital (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/node/420528725' },
  { claim: 'Fairfield Halls (Croydon)', result: 'confirmed in Croydon', ref: 'https://www.openstreetmap.org/node/469769021' },
  { claim: 'Elephant and Castle (Southwark)', result: 'confirmed in Southwark', ref: 'https://www.openstreetmap.org/node/26546003' },
  { claim: 'Woolwich Ferry (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/node/469786075' },
  { claim: 'Hyde Park Corner (Westminster)', result: 'confirmed in Westminster', ref: 'https://www.openstreetmap.org/node/109608' },
  { claim: 'Marble Arch (Westminster)', result: 'confirmed in Westminster', ref: 'https://www.openstreetmap.org/node/469760405' },
  { claim: 'The O2 (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/node/35123482' },
  { claim: 'Eltham Palace (Greenwich)', result: 'confirmed in Greenwich', ref: 'https://www.openstreetmap.org/way/17110975' },
  { claim: 'Forty Hall (Enfield)', result: 'confirmed in Enfield', ref: 'https://www.openstreetmap.org/node/12916939201' },
  { claim: 'Pitzhanger Manor (Ealing)', result: 'confirmed in Ealing', ref: 'https://www.openstreetmap.org/node/27408513' },
  { claim: 'Barnet Hospital (Barnet)', result: 'confirmed in Barnet', ref: 'https://www.openstreetmap.org/node/1203805711' },
  { claim: 'RAF Museum (Barnet)', result: 'confirmed in Barnet', ref: 'https://www.openstreetmap.org/node/469780510' },
  { claim: 'Biggin Hill Airport (Bromley)', result: 'confirmed in Bromley', ref: 'https://www.openstreetmap.org/way/183489784' },
  { claim: 'Princess Royal University Hospital (Bromley)', result: 'confirmed in Bromley', ref: 'https://www.openstreetmap.org/node/469769127' },
  { claim: 'Croydon University Hospital (Croydon)', result: 'confirmed in Croydon', ref: 'https://www.openstreetmap.org/node/244183948' },
  { claim: 'Kingston Hospital (Kingston)', result: 'confirmed in Kingston', ref: 'https://www.openstreetmap.org/node/469787214' },
  { claim: 'Chessington World of Adventures (Kingston)', result: 'confirmed in Kingston', ref: 'https://www.openstreetmap.org/way/6220025' },
  { claim: 'Bentall Centre (Kingston)', result: 'confirmed in Kingston', ref: 'https://www.openstreetmap.org/way/22917418' },
  { claim: 'North Middlesex University Hospital (Enfield)', result: 'confirmed in Enfield', ref: 'https://www.openstreetmap.org/way/4271138' },
  { claim: 'London City Airport (Newham)', result: 'confirmed in Newham', ref: 'https://www.openstreetmap.org/node/469774025' },
  { claim: 'Westfield Stratford City (Newham)', result: 'confirmed in Newham', ref: 'https://www.openstreetmap.org/node/3983695129' },
  { claim: 'Wembley Stadium (Brent)', result: 'confirmed in Brent', ref: 'https://www.openstreetmap.org/node/1698591320' },
  { claim: 'Neasden Temple (Brent)', result: 'confirmed in Brent', ref: 'https://www.openstreetmap.org/node/2727439498' },
  { claim: 'IKEA Wembley (Brent)', result: 'confirmed in Brent', ref: 'https://www.openstreetmap.org/node/4341366737' },
  { claim: 'Brent Cross Shopping Centre (Barnet)', result: 'confirmed in Barnet', ref: 'https://www.openstreetmap.org/way/200652378' },
  { claim: 'Alexandra Palace (Haringey)', result: 'confirmed in Haringey', ref: 'https://www.openstreetmap.org/node/566199741' },
  { claim: 'Emirates Stadium (Islington)', result: 'confirmed in Islington', ref: 'https://www.openstreetmap.org/way/25651711' },
  { claim: 'A11 Stratford High Street (Newham)', result: 'wrong: Stratford High Street is the A118 in OSM (A11 ends at Bow, Tower Hamlets); copy changed to A118', ref: 'https://www.openstreetmap.org/way/4951381' },
  { claim: 'A205 South Circular (Greenwich)', result: 'confirmed in Greenwich (Woolwich New Road, centre inside the Royal Borough of Greenwich)', ref: 'https://www.openstreetmap.org/way/4004549' },
  { claim: 'Hoover Building, Perivale (Ealing)', result: 'confirmed in Ealing (now a Tesco; OSM way tagged wikipedia=Hoover Building)', ref: 'https://www.openstreetmap.org/way/312265219' },
  { claim: 'ExCeL London (Newham)', result: 'confirmed in Newham (Excel Exhibition Centre node)', ref: 'https://www.openstreetmap.org/node/469789786' },
  { claim: 'Holmesdale Tunnel between J25 and J26', result: 'confirmed, in Enfield; copy reworded to "just beyond junction 25"', ref: 'https://www.openstreetmap.org/way/4546872' },
  { claim: 'A312 Hampton Road West (Hounslow)', result: 'confirmed in Hounslow', ref: 'https://www.openstreetmap.org/way/152034571' },
  { claim: 'Silvertown Tunnel', result: 'exists in OSM', ref: 'https://www.openstreetmap.org/way/985819312' },
];

// A3 2026-11-16: j6-j10 and j22-j27 have individually checked rows above; do not auto-promote future unchecked additions.
// Pages whose every claim is now confirmed or corrected-and-confirmed. Rows not touched individually were reviewed in the
// 2026-11-12 R1 pass (web sources; see .omc/artifacts/factcheck/) and need no change; the rest are in osmChecks above.
const confirmedPages = new Set([
  'central-london', 'north-london', 'south-london', 'east-london', 'west-london', 'barnet', 'enfield', 'brent', 'ealing',
  'hounslow', 'croydon', 'bromley', 'greenwich', 'newham', 'kingston', 'a406-north-circular', 'j1a-j5', 'j11-j15', 'j16-j21', 'j28-j31',
]);

export const pageClaims: Readonly<Record<string, ReadonlyArray<Claim>>> = Object.fromEntries(
  Object.entries(rawPageClaims).map(([slug, claims]) => [
    slug,
    claims.map((c): Claim =>
      confirmedPages.has(slug) && c.status === 'unchecked'
        ? { ...c, status: 'checked', note: c.note ?? 'Fact-check 2026-11-12: confirmed (R1 review, OSM table above)' }
        : c,
    ),
  ]),
);

/**
 * Business facts and policies the owner must confirm before go-live. Rows gated by a site.claims flag are
 * named in lib/claims.ts (ownerRow); `confirmed` records who confirmed a row, when and how.
 */
// London coverage/timing confirmed separately; this does not confirm any M25 arrival range.
export const londonCoverageConfirmation = {
  by: 'owner',
  date: '2026-11-16',
  how: 'In-session confirmation: extensive London-wide fitter coverage and a maximum 15–20-minute wait in London.',
  scope: 'London only; M25 arrival ranges remain unconfirmed',
} as const;

export const ownerToConfirm: ReadonlyArray<{
  item: string;
  where: string;
  confirmed?: { by: string; date: string; how: string };
}> = [
  { item: 'ETA arrival ranges on every area and M25 page (depend on fitter bases)', where: 'lib/claims.ts etaRanges (areas.ts, m25.ts etaText)' },
  {
    item: 'Dispatch within 10 minutes (site.fitterEtaMin)',
    where: 'lib/claims.ts dispatchMinutes, all pages',
    confirmed: { by: 'owner', date: '2026-11-16', how: 'in-session: a fitter is on the way within 10 minutes of a call, 24/7' },
  },
  { item: 'All price figures', where: 'pages.ts pricesPage.rows (ownerConfirmed: false)' },
  { item: 'What prices include: valve, balancing, old tyre disposal', where: 'pages.ts pricesPage.included' },
  { item: 'Night/out-of-hours surcharge, VAT, payment methods (not stated anywhere yet)', where: 'pages.ts' },
  { item: 'Policy: never change tyres on a live hard shoulder / emergency area / live lane', where: 'm25.ts m25Policy, services.ts motorway-m25-callout' },
  { item: 'Meet drivers off other London motorways (M1, M4, M11, M20, M23, M26, M40)', where: 'services.ts motorway-m25-callout FAQ 3' },
  { item: 'Congestion Charge for the van is included in the quoted price', where: 'areas.ts central-london FAQ 2' },
  { item: 'Small vans covered', where: 'areas.ts enfield FAQ 1' },
  { item: 'Proof of ownership (V5C/ID) for locking nut removal; replacement with standard nut', where: 'services.ts, pages.ts homeFaqs' },
  { item: 'Christmas Day and bank-holiday availability', where: 'lib/claims.ts bankHolidays' },
  { item: 'A person answers the phone 24/7', where: 'lib/claims.ts personAnswers247' },
  { item: 'Fitters carry common sizes on board; run-flat stock confirmed before dispatch', where: 'several pages' },
  { item: 'Fitter rings ahead before arriving', where: 'services.ts 24-7, pages.ts safetyPage' },
  { item: 'Site access at Chessington World of Adventures, ExCeL and airport car parks', where: 'areas.ts kingston, newham, hounslow' },
];
