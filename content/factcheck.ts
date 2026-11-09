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

export const checkedOn = '2026-11-09';

const u = (claim: string, q = claim): Claim => ({ claim, source: osm(q), status: 'unchecked' });
const m25 = (claim: string): Claim => ({ claim, source: WP_M25, status: 'checked' });

/** Claims that apply across several pages. */
export const sitewideClaims: ReadonlyArray<Claim> = [
  { claim: 'Highway Code rule 275: services are the safest place to stop; hard shoulders give less protection', source: HC, status: 'checked' },
  { claim: "Rule 276: don't stand between vehicle and traffic; never use a warning triangle on a motorway", source: HC, status: 'checked' },
  { claim: "Rule 277 'Go left': exit away from traffic, wait behind barrier, do not attempt repairs; if you can't get safe stay belted in, hazards on, call 999", source: HC, status: 'checked' },
  { claim: 'Rule 278: rejoin from hard shoulder by building speed; from an emergency area use the emergency phone', source: HC, status: 'checked' },
  {
    claim: 'BS AU 159: car repairs only in central ~3/4 of tread, max ~6 mm, no sidewall/shoulder repairs, tyre removed and inspected',
    source: 'https://www.kwik-fit.com/blog/can-my-punctured-tyre-be-repaired',
    status: 'checked',
    note: 'Secondary trade sources (also national.co.uk). Ideally confirm against the standard itself.',
  },
  { claim: 'Legal tread minimum 1.6 mm across central 3/4, full circumference; up to £2,500 fine and 3 points per tyre', source: 'https://www.cornwall.gov.uk/fire-and-rescue-service/keeping-safe/road-safety/be-a-safer-driver/tyre-safety/', status: 'checked', note: 'Council road-safety page (+ national.co.uk). Ideally confirm against the Road Vehicles (Construction and Use) Regulations 1986, reg. 27.' },
  { claim: 'Emergency areas: orange surface, blue sign with orange SOS telephone symbol', source: NH_SMART, status: 'unchecked' },
  { claim: 'Red X over a lane = closed; illegal to drive in it', source: NH_SMART, status: 'unchecked' },
  { claim: 'Run-flat range commonly ~50 miles at up to 50 mph (handbook-dependent)', source: 'https://www.bridgestone.co.uk/', status: 'unchecked', note: 'Copy already hedges with "commonly" and "check your handbook".' },
  { claim: 'Run-flat sidewall markings RFT, ROF, SSR, ZP', source: 'https://en.wikipedia.org/wiki/Run-flat_tire', status: 'unchecked' },
  { claim: 'Dart Charge applies when crossing, paid online', source: 'https://www.gov.uk/pay-dartford-crossing-charge', status: 'unchecked' },
  { claim: 'Silvertown Tunnel open between Greenwich Peninsula and Silvertown', source: 'https://tfl.gov.uk/modes/driving/silvertown-tunnel', status: 'uncertain', note: 'Opened 2025 to my knowledge; confirm. Used on greenwich + newham pages.' },
];

/** Per-page claims, keyed by area or M25 slug. */
export const pageClaims: Readonly<Record<string, ReadonlyArray<Claim>>> = {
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
    u('Blackwall Tunnel is camera-monitored with staff who respond', 'Blackwall Tunnel'),
    { claim: 'M25 J28 (A12) to J31 (Dartford tunnels)', source: WP_M25, status: 'checked' },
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
    { claim: 'M1 junctions 1–4 in Barnet (there is no junction 3)', source: osm('M1 junction 2 London'), status: 'uncertain', note: 'Confirm M1 J3 does not exist and J1–J4 are within/near Barnet.' },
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
    { claim: 'M4 elevated section between J1 and J3 near Brentford', source: osm('M4 Brentford'), status: 'uncertain', note: 'Elevated section is roughly J1–J2 (Chiswick–Brentford); J3 is Hayes. Reword to "J1–J2" if confirmed.' },
    u('A30 Great South West Road', 'Great South West Road'),
    u('A316 Great Chertsey Road', 'Great Chertsey Road'),
    u('A315 London Road / Staines Road', 'Staines Road Hounslow'),
    { claim: 'A312 Hampton Road West (Feltham)', source: osm('Hampton Road West'), status: 'uncertain', note: 'Confirm the road number.' },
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
    u('Boxpark Croydon', 'Boxpark Croydon'),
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
    u('A11 Stratford High Street', 'Stratford High Street'),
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

  // ── M25 ranges (junctions checked against the Wikipedia junction table) ──
  'j1a-j5': [
    m25('J1a A206; J1b A225; J2 A2/M2 (Ebbsfleet); J3 M20/A20 Swanley; J4 A21/A224 Orpington; J5 A21/M26 Sevenoaks'),
    m25('Dartford Crossing is the A282, not part of the M25'),
    u('QEII Bridge and Dartford tunnels', 'Queen Elizabeth II Bridge'),
    u('Bluewater shopping centre near J2', 'Bluewater Shopping Centre'),
  ],
  'j6-j10': [
    m25('J6 A22/A25; J7 M23; J8 A217/A240/A25; J9 A243/A24; J10 A3'),
    m25('Clacket Lane services between J5 and J6; Cobham services between J9 and J10'),
    { claim: 'J5–J7 is a smart motorway with hard shoulder running', source: WP_M25, status: 'uncertain', note: 'Per Wikipedia (opened 2014). Confirm current layout on National Highways.' },
    u('RHS Garden Wisley near J10', 'RHS Garden Wisley'),
    u('Reigate Hill at J8 is steep', 'Reigate Hill'),
  ],
  'j11-j15': [
    m25('J11 A317/A320; J12 M3; J13 A30; J14 A3113 Heathrow T4/T5/Cargo; J15 M4 Heathrow T1–3'),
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
    m25('J22 A1081; J23 A1(M) and South Mimms services; J24 A111; J25 A10 (Holmesdale Tunnel); J26 A121; J27 M11'),
    { claim: 'J23–J27 is a smart motorway with hard shoulder running', source: WP_M25, status: 'uncertain', note: 'Per Wikipedia (opened 2014). Confirm current layout on National Highways.' },
    u('Bell Common Tunnel between J26 and J27', 'Bell Common Tunnel'),
    u('Waltham Abbey', 'Waltham Abbey'),
  ],
  'j28-j31': [
    m25('J28 A12/A1023; J29 A127; J30 A13 + Thurrock services; J31 A1306/A1090/A126 + Thurrock services'),
    u('J28 is known as Brook Street, Brentwood', 'Brook Street Brentwood'),
    u('Lakeside shopping centre', 'Lakeside Shopping Centre'),
    u('Northbound traffic uses the Dartford tunnels', 'Dartford Tunnel'),
  ],
};

/** Business facts and policies the owner must confirm before go-live. */
export const ownerToConfirm: ReadonlyArray<{ item: string; where: string }> = [
  { item: 'ETA arrival ranges on every area and M25 page (depend on fitter bases)', where: 'areas.ts, m25.ts etaText' },
  { item: 'Dispatch within 10 minutes (site.fitterEtaMin)', where: 'lib/config.ts, all pages' },
  { item: 'All price figures', where: 'pages.ts pricesPage.rows (ownerConfirmed: false)' },
  { item: 'What prices include: valve, balancing, old tyre disposal', where: 'pages.ts pricesPage.included' },
  { item: 'Night/out-of-hours surcharge, VAT, payment methods (not stated anywhere yet)', where: 'pages.ts' },
  { item: 'Policy: never change tyres on a live hard shoulder / emergency area / live lane', where: 'm25.ts m25Policy, services.ts motorway-m25-callout' },
  { item: 'Meet drivers off other London motorways (M1, M4, M11, M20, M23, M26, M40)', where: 'services.ts motorway-m25-callout FAQ 3' },
  { item: 'Congestion Charge for the van is included in the quoted price', where: 'areas.ts central-london FAQ 2' },
  { item: 'Small vans covered', where: 'areas.ts enfield FAQ 1' },
  { item: 'Proof of ownership (V5C/ID) for locking nut removal; replacement with standard nut', where: 'services.ts, pages.ts homeFaqs' },
  { item: 'Open every day incl. Christmas Day and bank holidays; a person answers 24/7', where: 'services.ts 24-7, pages.ts faqPage' },
  { item: 'Fitters carry common sizes on board; run-flat stock confirmed before dispatch', where: 'several pages' },
  { item: 'Fitter rings ahead before arriving', where: 'services.ts 24-7, pages.ts safetyPage' },
  { item: 'Site access at Chessington World of Adventures, ExCeL and airport car parks', where: 'areas.ts kingston, newham, hounslow' },
];
