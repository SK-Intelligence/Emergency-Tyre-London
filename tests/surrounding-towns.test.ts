import { describe, expect, it } from 'vitest';
import { areas, farTowns } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { services } from '@/content/services';
import { pageClaims } from '@/content/factcheck';
import { claim } from '@/lib/claims';
import { site } from '@/lib/config';
import { grams, jaccard, localPageText, uniqueShare } from '@/lib/content-uniqueness';

// SEO round 3, surrounding towns batches S1, S2 and S3 (.omc/research/surrounding-towns-2026-12-13.md). Same evidence standard as
// borough-round3.test.ts: five reviewed primary-source facts per page from at least 3 sources, each phrase in the page
// copy, on no other area page, and in a 'checked' worksheet claim for the same source. Later S batches extend this table.
const evidence: Record<string, { updatedOn: string; facts: ReadonlyArray<{ phrase: string; source: string }> }> = {
  'reigate-and-banstead': {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'park in the visitors/public car park which is located along Canada Avenue', source: 'https://www.surreyandsussex.nhs.uk/find-contact-us/travelling-our-sites/parking-our-sites' },
      { phrase: 'due to the layout of Three Arch Road', source: 'https://www.surreyandsussex.nhs.uk/latest-news/new-road-opening-improves-access-east-surrey-hospital' },
      { phrase: '357 spaces', source: 'https://www.reigate-banstead.gov.uk/info/20343/council_car_parks/475/reigate_car_parks' },
      { phrase: 'the Town Hall and London Road car parks are weekends only', source: 'https://www.reigate-banstead.gov.uk/info/20343/council_car_parks/475/reigate_car_parks' },
      { phrase: 'minutes from J8 of M25, taking the A217 north towards Sutton', source: 'https://surreycc.gov.uk/culture-and-leisure/countryside/what-can-you-do/walking/long-walks/north-downs-way/colley-hill' },
    ],
  },
  'windsor-and-maidenhead': {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'multi-storey car park with 206 spaces', source: 'https://www.rbwm.gov.uk/transport-and-streets/parking/car-parks-and-park-and-ride/car-park/victoria-street' },
      { phrase: 'entered from St Cloud Way (A4) only', source: 'https://www.rbwm.gov.uk/transport-and-streets/parking/car-parks-and-park-and-ride/car-park/hines-meadow' },
      { phrase: '503 spaces over 10 levels', source: 'https://www.rbwm.gov.uk/transport-and-streets/parking/car-parks-and-park-and-ride/car-park/vicus-way' },
      { phrase: 'some sat nav systems may incorrectly direct you into a residential street', source: 'https://www.legoland.co.uk/planning-your-visit/getting-here/' },
      { phrase: 'at weekends and during events, these car parks may be closed', source: 'https://www.windsorgreatpark.co.uk/explore/home-park-public/the-park/' },
    ],
  },
  gravesham: {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'Parrock Street ANPR car park has 569 spaces', source: 'https://www.gravesham.gov.uk/directory-record/68/parrock-street-car-park' },
      { phrase: 'just off the A2 at the Gravesend (A227) junction', source: 'https://cyclopark.com/plan-your-visit/' },
      { phrase: 'pay on exit, ANPR, barrierless system', source: 'https://cyclopark.com/plan-your-visit/' },
      { phrase: 'height restriction for Shorne Woods Country Park is 2m', source: 'https://www.kent.gov.uk/leisure-and-community/kent-country-parks/find-a-kent-country-park/shorne-woods-country-park/location-and-opening-times-for-shorne-woods-country-park/parking-at-shorne-woods-country-park' },
      { phrase: 'locks the car park daily at dusk', source: 'https://www.kent.gov.uk/leisure-and-community/kent-country-parks/find-a-kent-country-park/shorne-woods-country-park/location-and-opening-times-for-shorne-woods-country-park/parking-at-shorne-woods-country-park' },
    ],
  },
  tandridge: {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'no vehicles over two metres in height (including any load)', source: 'https://www.tandridge.gov.uk/Parking-streets-and-transport/Parking/Car-parks' },
      { phrase: 'an automatic number plate recognition barrier car park', source: 'https://www.tandridge.gov.uk/Parking-streets-and-transport/Parking/Car-parks' },
      { phrase: 'is at the junction of the A22 and A25', source: 'https://surreycc.gov.uk/culture-and-leisure/countryside/what-can-you-do/walking/self-guided/east-surrey/godstone' },
      { phrase: 'by the pond at Godstone Green, opposite the White Hart pub', source: 'https://surreycc.gov.uk/culture-and-leisure/countryside/what-can-you-do/walking/self-guided/east-surrey/godstone' },
      { phrase: 'use the postcode RH7 6PQ', source: 'https://www.lingfieldpark.co.uk/contact-us/how-to-find-us/' },
    ],
  },
  'beaconsfield-gerrards-cross': {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'four miles north of the M25', source: 'https://extraservices.co.uk/locations/beaconsfield-services-m40-j2-m25/' },
      { phrase: 'free for the first 3 hours', source: 'https://extraservices.co.uk/locations/beaconsfield-services-m40-j2-m25/' },
      { phrase: 'Station Road car park has 114 standard parking spaces', source: 'https://www.buckinghamshire.gov.uk/parking-roads-and-transport/parking/find-a-council-car-park/station-road-car-park/' },
      { phrase: 'Penncroft car park on Burkes Road has 98 standard parking spaces', source: 'https://www.buckinghamshire.gov.uk/parking-roads-and-transport/parking/find-a-council-car-park/penncroft-car-park' },
      { phrase: 'multi-storey on Penn Road has a maximum entrance height of 2.10m', source: 'https://www.apcoa.co.uk/find-parking/locations/beaconsfield/beaconsfield-station-beaconsfield' },
    ],
  },
  guildford: {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'York Road multi-storey, on Denmark Road, has 595 spaces', source: 'https://www.guildford.gov.uk/article/25265/York-Road-MSCP' },
      { phrase: 'Castle multi-storey on Sydenham Road has 342 spaces', source: 'https://www.guildford.gov.uk/article/25261/Castle-MSCP' },
      { phrase: 'onto the new bridge and over the A3 to the existing RHS Wisley entrance', source: 'https://www.rhs.org.uk/gardens/wisley/plan-your-visit/how-to-get-to-wisley' },
      { phrase: 'on-site parking is very limited', source: 'https://www.royalsurrey.nhs.uk/getting-here/' },
      { phrase: 'the post code will take you to the rear of the hospital on sat navs', source: 'https://www.royalsurrey.nhs.uk/getting-here/' },
    ],
  },
  dacorum: {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'outside the level 3 and level 1 Verulam wing entrance', source: 'https://www.westhertshospitals.nhs.uk/our-hospitals/hemel-hempstead-hospital' },
      { phrase: 'located on level 3, Verulam Wing, to the side of the entrance', source: 'https://www.westhertshospitals.nhs.uk/our-hospitals/hemel-hempstead-hospital' },
      { phrase: 'Water Gardens (North) upper deck only', source: 'https://www.dacorum.gov.uk/home/community-living/parking-and-travel' },
      { phrase: '15 disabled bays', source: 'https://www.dacorum.gov.uk/home/community-living/parking-and-travel/parking-for-people-with-disabilities/disabled-parking-bays' },
      { phrase: 'safer and more accessible journeys for those walking, wheeling and cycling', source: 'https://www.hertfordshire.gov.uk/about-the-council/news/news-archive/boundary-way-roundabout-officially-named-dutch-roundabout-during-opening-event' },
    ],
  },
  dartford: {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'there are 13,000 car parking spaces, all of which are extra wide', source: 'https://www.bluewater.co.uk/en/plan-my-visit/parking' },
      { phrase: 'car parking spaces at Darent Valley Hospital are limited', source: 'https://www.dgt.nhs.uk/visiting' },
      { phrase: 'the bays by the main entrance are for picking up or dropping off passengers only', source: 'https://www.dgt.nhs.uk/visiting' },
      { phrase: 'free of charge all day, everyday', source: 'https://www.bluewater.co.uk/en/plan-my-visit/parking' },
      { phrase: 'Crossways Boulevard in Greenhithe takes the A206', source: 'https://www.openstreetmap.org/way/4244318' },
    ],
  },
  'st-albans': {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'barrier-controlled car parks in St Albans City Centre', source: 'https://www.stalbans.gov.uk/car-park-permit-season-ticket' },
      { phrase: 'operate daily between 8:00am and 6:00pm', source: 'https://www.stalbans.gov.uk/car-parks-and-street-pay-and-display' },
      { phrase: 'Verulamium is a short stay car park on St Michaels Street with 150 spaces', source: 'https://www.stalbans.gov.uk/car-parks-and-street-pay-and-display' },
      { phrase: 'drop off area located outside the main Gloucester building entrance', source: 'https://www.westhertshospitals.nhs.uk/our-hospitals/st-albans-city-hospital' },
      { phrase: 'visitor parking is not available at St Albans Cathedral', source: 'https://www.stalbanscathedral.org/Pages/FAQs/Category/plan-your-visit' },
    ],
  },
  runnymede: {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'Chertsey Meads A car park on Mead Lane', source: 'https://www.runnymede.gov.uk/directory-record/8/chertsey-meads-a-car-park' },
      { phrase: '75 marked bays', source: 'https://www.runnymede.gov.uk/directory-record/12/hummer-road-car-park-egham' },
      { phrase: 'NHS concessions do not apply in this car park', source: 'https://www.runnymede.gov.uk/directory-record/42/woodland-car-park-st-peter-s-hospital-chertsey' },
      { phrase: 'all patient car parks are now ANPR', source: 'https://www.ashfordstpeters.nhs.uk/car-parking' },
      { phrase: 'some Sat Navs aren’t so savvy and may lead you to Norlands Lane', source: 'https://www.thorpepark.com/plan-your-visit/before-you-visit/directions/' },
    ],
  },
  'welwyn-hatfield': {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'Campus West car park in Welwyn Garden City has 433 spaces with a height restriction of 2.3m', source: 'https://www.welhat.gov.uk/directory-record/6/campus-west-car-park' },
      { phrase: 'The Common multi-storey in Hatfield has 420 spaces', source: 'https://www.welhat.gov.uk/directory-record/13/the-common-multi-storey-car-park' },
      { phrase: '20-minute drop-off zone outside the Urgent Care Centre and Howlands Clinic entrances', source: 'https://www.enherts-tr.nhs.uk/hospitals/new-qeii-hospital/car-parking/' },
      { phrase: 'main public car park is accessed from Howlands', source: 'https://www.enherts-tr.nhs.uk/hospitals/new-qeii-hospital/directions/' },
      { phrase: 'if your Sat Nav tries to take you through Old Hatfield', source: 'https://hatfield-house.co.uk/your-visit/how-to-find-us/' },
    ],
  },
  elmbridge: {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'enter ‘Portsmouth Road’ rather than the Sandown Park postcode', source: 'https://www.thejockeyclub.co.uk/sandown/visitor-info/transport-options/' },
      { phrase: 'the course will be shut for approximately 10 minutes before and after each race', source: 'https://www.thejockeyclub.co.uk/sandown/visitor-info/transport-options/' },
      { phrase: 'on the east side of the A307 Portsmouth Road', source: 'https://www.nationaltrust.org.uk/visit/surrey/claremont-landscape-garden' },
      { phrase: 'car parks are locked at closing time', source: 'https://www.nationaltrust.org.uk/visit/surrey/claremont-landscape-garden' },
      { phrase: 'the entrance to the car park has a barrier preventing access to high vehicles', source: 'https://www.painshill.co.uk/visit-us/getting-to-painshill/' },
    ],
  },
  hertsmere: {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'Max. 2.00m', source: 'https://www.apcoa.co.uk/parking-in/elstree/elstree-station' },
      { phrase: 'accessible 24-hours a day apart from Furzehill Road car park, Borehamwood, which is locked overnight', source: 'https://www.hertsmere.gov.uk/transport-streets-and-parking/parking-in-hertsmere/about-our-car-parks' },
      { phrase: 'Civic Offices car park on Elstree Way has 391 spaces', source: 'https://hertsmere.gov.uk/transport-streets-and-parking/parking-in-hertsmere/car-parks/civic-offices' },
      { phrase: '122 spaces and 4x DC Fast charging points', source: 'https://www.hertsmere.gov.uk/transport-streets-and-parking/parking-in-hertsmere/car-parks/manor-road' },
      { phrase: 'some Sat Navs may lead you to other roads', source: 'https://aldenhamcountrypark.co.uk/plan-your-visit/directions' },
    ],
  },
  thurrock: {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'off-street car parks are all pay-and-display and open 24 hours a day', source: 'https://www.thurrock.gov.uk/car-parks' },
      { phrase: 'machines no longer accept or contain cash', source: 'https://www.thurrock.gov.uk/car-parks' },
      { phrase: 'opposite Grays rail station main entrance', source: 'https://www.thurrock.gov.uk/car-parks' },
      { phrase: 'further parking available adjacent to World’s End Pub', source: 'https://www.english-heritage.org.uk/visit/places/tilbury-fort/directions' },
      { phrase: 'location number 809101', source: 'https://www.rspb.org.uk/days-out/reserves/rainham-marshes/facilities' },
    ],
  },
  'epsom-and-ewell': {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'Hook Road car park is closed and locked at 11pm Monday-Friday, 8pm on a Saturday and 5pm on a Sunday', source: 'https://www.epsom-ewell.gov.uk/node/56' },
      { phrase: 'Ashley Centre or Depot Road car park located at each end of town', source: 'https://www.epsom-ewell.gov.uk/node/56' },
      { phrase: 'two car parks located close to the centre of Ewell', source: 'https://www.epsom-ewell.gov.uk/node/56' },
      { phrase: 'parking on site is very limited for visitors', source: 'https://epsom-sthelier.nhs.uk/patient-and-visitor-parking' },
      { phrase: 'two Polar fast charge points in operation in the main car park', source: 'https://www.thejockeyclub.co.uk/epsom/visitor-info/transport-options/' },
    ],
  },
  // Batch F3 (2026-12-29): the two that border the M25
  watford: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'accessed via Thomas Sawyer Way, not via the Vicarage Road entrance', source: 'https://www.westhertshospitals.nhs.uk/our-hospitals/watford-general-hospital' },
      { phrase: 'four car parks with 2,773 spaces', source: 'https://harlequinwatford.com/plan-my-visit/' },
      { phrase: 'Each has a height limit of 1.93m', source: 'https://harlequinwatford.com/plan-my-visit/' },
      { phrase: 'height restriction of 2.1 metres at Cassiobury Park car park', source: 'https://www.watford.gov.uk/directory-record/25/cassiobury-park-car-park' },
      { phrase: 'anti-clockwise, it is junction 20', source: 'https://www.wbstudiotour.co.uk/plan-your-visit/getting-here/' },
    ],
  },
  woking: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'car parks go by colour: Red, Green, Yellow and Blue', source: 'https://vpwoking.co.uk/visit/' },
      { phrase: 'then the signs to the blue car park', source: 'https://vpwoking.co.uk/visit/' },
      { phrase: 'sat nav postcode is GU21 6GH', source: 'https://vpwoking.co.uk/visit/' },
      { phrase: 'enter this car park from Victoria Way', source: 'https://www.wokingshopmobility.co.uk/woking-shopmobility-location' },
      { phrase: 'Woking station is on Station Approach, GU22 7AE', source: 'https://www.nationalrail.co.uk/stations/woking/' },
    ],
  },
};

// Far towns (types.ts FarTownEntry), batch F1 (2026-12-29): same evidence standard, but no London hub, and an M25 range only where that stretch is the way in.
const farEvidence: typeof evidence = {
  'milton-keynes': {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Midsummer Place multi-storey has a 2.1m height restriction', source: 'https://midsummerplace.co.uk/centre-info/getting-here/car-parking' },
      { phrase: '2.6m on the ground floor and 2.2m on all other floors', source: 'https://www.centremk.com/visit/parking' },
      { phrase: 'Elder Gate multi-storey has a 2.1 metre height barrier and is closed at weekends', source: 'https://www.milton-keynes.gov.uk/parking/where-park' },
      { phrase: 'multi-storey Car Park D is opposite the main entrance', source: 'https://www.mkuh.nhs.uk/patients-and-visitors/maps-and-car-parking' },
      { phrase: 'take junction 14 and follow the signs to Central Shopping', source: 'https://www.centremk.com/visit/getting-here' },
    ],
  },
  bedford: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'River Street car park has a 1.98m height restriction', source: 'https://www.bedford.gov.uk/parking-roads-and-travel/parking-bedford-borough/river-street-car-park' },
      { phrase: 'Lurke Street car park is limited to 1.9 metres', source: 'https://www.bedford.gov.uk/parking-roads-and-travel/parking-bedford-borough/lurke-street-car-park' },
      { phrase: 'St Mary’s Gardens car park is limited to 2.1m', source: 'https://www.bedford.gov.uk/parking-roads-and-travel/parking-bedford-borough/st-marys-gardens-car-park' },
      { phrase: 'Ashburnham Road car park lists a 2.00m entrance height', source: 'https://www.apcoa.co.uk/find-parking/locations/bedford/bedford-station-bedford' },
      { phrase: 'on the A6 just north of the A421 junction', source: 'https://www.bedford.gov.uk/parking-roads-and-travel/public-transport/park-and-ride' },
    ],
  },
  aylesbury: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Waterside car park has a 2.3 metre height restriction', source: 'https://www.buckinghamshire.gov.uk/parking-roads-and-transport/parking/find-a-council-car-park/waterside-car-park' },
      { phrase: 'Upper Hundreds car park is limited to 2.13 metres', source: 'https://www.buckinghamshire.gov.uk/parking-roads-and-transport/parking/find-a-council-car-park/upper-hundreds-car-park' },
      { phrase: 'Friarscroft car park has a 2.1 metre height limit', source: 'https://www.buckinghamshire.gov.uk/parking-roads-and-transport/parking/find-a-council-car-park/friarscroft-car-park' },
      { phrase: 'Stoke Mandeville Hospital has five car parks marked A, B, C, D and E', source: 'https://www.buckshealthcare.nhs.uk/visiting-your-hospitals/visiting/stoke-mandeville-hospital/' },
      { phrase: 'Waddesdon Manor is just off the A41 between Bicester and Aylesbury', source: 'https://waddesdon.org.uk/plan-your-visit/getting-here/' },
    ],
  },
  oxford: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Westgate underground car park takes vehicles up to two metres, with no roof boxes', source: 'https://www.westgateoxford.co.uk/en/plan-my-visit/parking' },
      { phrase: 'Pear Tree has a 2.3 metre height restriction', source: 'https://www.oxfordshire.gov.uk/transport-and-travel/public-transport/park-and-ride/pear-tree-park-and-ride' },
      { phrase: 'Seacourt park and ride on the Botley Road has a 2.2 metre limit', source: 'https://www.oxfordshire.gov.uk/transport-and-travel/public-transport/park-and-ride/seacourt-park-and-ride' },
      { phrase: 'Use OX3 9DU to reach the correct John Radcliffe entrance', source: 'https://www.ouh.nhs.uk/hospitals/jr/find-us/car/' },
      { phrase: 'Redbridge’s main entrance is limited to 2.1 metres', source: 'https://www.oxfordshire.gov.uk/transport-and-travel/public-transport/park-and-ride/redbridge-park-and-ride' },
    ],
  },
  cambridge: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Grand Arcade car park has a 1.98 metre height limit', source: 'https://www.cambridge.gov.uk/grand-arcade-car-park' },
      { phrase: 'Queen Anne Terrace car park allows 2.1 metres', source: 'https://cambridge.gov.uk/queen-anne-terrace-car-park' },
      { phrase: 'King’s Parade security barrier closes from 9.30am to 7pm', source: 'https://www.cambridgeshire.gov.uk/residents/travel-roads-and-parking/parking-services/parking-in-cambridge-city-centre/parking-in-cambridge-historic-city-centre' },
      { phrase: 'Addenbrooke’s Car Parks 1 and 2 have a 2.1 metre height restriction', source: 'https://www.cuh.nhs.uk/visiting-our-hospitals/travel-and-parking/parking/' },
      { phrase: 'Fitzwilliam Museum on Trumpington Street has no visitor parking', source: 'https://fitzmuseum.cam.ac.uk/plan-your-visit' },
    ],
  },
  northampton: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Grosvenor multi-storey has a 1.9 metre height restriction', source: 'https://www.westnorthants.gov.uk/car-parks-west-northamptonshire/council-car-parks-northampton-town' },
      { phrase: 'Commercial Street car park is limited to 2.3 metres', source: 'https://www.westnorthants.gov.uk/car-parks-west-northamptonshire/council-car-parks-northampton-town' },
      { phrase: 'Albion Place is the closest car park to Royal & Derngate’s main entrance', source: 'https://royalandderngate.co.uk/your-visit/getting-here/' },
      { phrase: 'Northampton General uses number plate recognition in all its car parks', source: 'https://www.northamptongeneral.nhs.uk/About/Directions-and-Parking/Parking.aspx' },
      { phrase: 'using the main stadium postcode may direct you to the wrong entrance', source: 'https://www.northamptonsaints.co.uk/club/about-us/how-find-us' },
    ],
  },
  coventry: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'West Orchards car park is limited to 2.0 m', source: 'https://www.coventry.gov.uk/parking-2/car-park-height-restrictions' },
      { phrase: 'Salt Lane multi-storey has a 2.1 m height restriction', source: 'https://www.coventry.gov.uk/parking-2/car-park-height-restrictions' },
      { phrase: 'The Arena is 800 yards from junction 3 of the M6', source: 'https://www.coventrybuildingsocietyarena.co.uk/directions' },
      { phrase: 'Coventry Cathedral is 300m from the Salt Lane car park', source: 'https://www.coventrycathedral.org.uk/' },
      { phrase: 'Belgrade Plaza car park is reached from junction 9 of the Coventry Ring Road', source: 'https://www.transport-museum.com/visiting/getting-here-parking.aspx' },
    ],
  },
  birmingham: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Queen Elizabeth visitor parking includes Car Park A and Car Park D', source: 'https://www.uhb.nhs.uk/getting-here/queen-elizabeth-hospital-birmingham/by-car/' },
      { phrase: 'Good Hope Hospital is on Rectory Road in Sutton Coldfield', source: 'https://www.uhb.nhs.uk/getting-here/good-hope-hospital/by-car/' },
      { phrase: 'Utilita Arena and its car parks are inside the Clean Air Zone', source: 'https://www.utilitaarenabham.co.uk/plan-your-visit/getting-here/' },
      { phrase: 'multi-storey next to Millennium Point has a 2.1m height restriction', source: 'https://www.millenniumpoint.org.uk/getting-here/' },
      { phrase: 'Birmingham’s Clean Air Zone minimum is Euro 6 diesel or Euro 4 petrol', source: 'https://www.gov.uk/guidance/driving-in-a-clean-air-zone' },
    ],
  },
  leicester: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Highcross’s two multi-storey car parks have a 1.98m height restriction', source: 'https://highcrossleicester.com/about/getting-here' },
      { phrase: 'Royal Infirmary’s main multi-storey is accessed via Havelock Street', source: 'https://www.uhleicester.nhs.uk/hospitals/leicester-royal-infirmary/parking/' },
      { phrase: 'one-way system means most vehicles leave via Aylestone Road', source: 'https://www.uhleicester.nhs.uk/hospitals/leicester-royal-infirmary/parking/' },
      { phrase: 'National Space Centre is just off the A6, two miles north of the city centre', source: 'https://www.spacecentre.co.uk/plan-explore/how-to-find-us/' },
      { phrase: 'Match-day parking includes the club’s Filbert Street car park', source: 'https://www.lcfc.com/king-power-stadium-parking-travel' },
    ],
  },
  // Batch F2 (2026-12-29)
  stevenage: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'multi-storey has a maximum vehicle height of 2.1 metres', source: 'https://www.enherts-tr.nhs.uk/hospitals/lister/car-parking/' },
      { phrase: 'is on Coreys Mill Lane, SG1 4AB', source: 'https://www.enherts-tr.nhs.uk/hospitals/lister/directions/' },
      { phrase: 'No ticket or token will be provided upon entry', source: 'https://www.enherts-tr.nhs.uk/hospitals/lister/car-parking/' },
      { phrase: 'St George’s Way multi-storey has 996 spaces', source: 'https://www.stevenage.gov.uk/find-a-car-park/st-georges-way-multi-storey' },
      { phrase: 'Southgate car park is open 24 hours a day', source: 'https://www.stevenage.gov.uk/find-a-car-park/southgate' },
    ],
  },
  harlow: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: '731 space car park is open 24 hours a day', source: 'https://theharveycentre.com/car-parking/' },
      { phrase: 'Water Gardens has 1200 parking spaces', source: 'https://thewatergardensharlow.com/visit-us/parking/' },
      { phrase: 'blue parking areas P2, P3, P4, P7 and P8', source: 'https://www.pah.nhs.uk/hospitals/princess-alexandra-hospital/parking/' },
      { phrase: 'hospital is on Hamstel Road', source: 'https://www.pah.nhs.uk/hospitals/princess-alexandra-hospital/directions/' },
      { phrase: 'Harlow Town station is on Station Approach, off Edinburgh Way', source: 'https://www.nationalrail.co.uk/stations/harlow-town/' },
    ],
  },
  chelmsford: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Townfield Street has a height restriction of 1.9 metres', source: 'https://www.chelmsford.gov.uk/parking-and-travel/car-parks/townfield-street-car-park/' },
      { phrase: 'High Chelmer, which you enter from Bellmead', source: 'https://www.chelmsford.gov.uk/parking-and-travel/car-parks/high-chelmer-car-park/' },
      { phrase: 'Sandon Park and Ride has a height restriction of 2.1 m', source: 'https://www.travelessex.co.uk/park-and-ride/sandon-park-and-ride' },
      { phrase: 'reached from Pratts Farm Roundabout', source: 'https://www.firstbus.co.uk/essex/routes-and-maps/chelmsford-park-ride/chelmer-valley-park-ride' },
      { phrase: 'racecourse car park is at the main entrance off the A131 bypass', source: 'https://www.chelmsford-racecourse.co.uk/raceday-experience/get-here' },
    ],
  },
  basildon: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'park’s main entrance is in Pitsea Hall Lane', source: 'https://www.wattylercountrypark.org.uk/map' },
      { phrase: 'take the exit for the superstore', source: 'https://www.wattylercountrypark.org.uk/map' },
      { phrase: 'Gravel Hill and Hall Wood car parks open 24 hours', source: 'https://www.thurrock.gov.uk/langdon-hills-country-park/westley-heights' },
      { phrase: 'Basildon station has no parking spaces', source: 'https://www.nationalrail.co.uk/stations/basildon/' },
      { phrase: 'Laindon station lists 243 parking spaces', source: 'https://www.nationalrail.co.uk/stations/laindon/' },
    ],
  },
  maidstone: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Maidstone is signposted from junctions 5, 6, 7 and 8', source: 'https://themallmaidstone.co.uk/visiting/getting-here/' },
      { phrase: 'Mall’s multi-storey height clearance is 1.95m', source: 'https://themallmaidstone.co.uk/visiting/getting-here/' },
      { phrase: 'main entrances are via Romney Place, with King Street for the rooftop', source: 'https://themallmaidstone.co.uk/visiting/getting-here/' },
      { phrase: 'address for sat navs is 62 Earl Street', source: 'https://www.fremlinwalk.co.uk/visit/' },
      { phrase: 'your navigation system may incorrectly direct you', source: 'https://www.leeds-castle.com/visit/opening-times-and-directions/' },
    ],
  },
  bracknell: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Weather Way, a small surface car park next to it, has no height barrier', source: 'https://www.bracknell-forest.gov.uk/roads-parking-and-transport/parking/car-park-directory/avenue-multi-storey-car-park' },
      { phrase: '1.98 metres at Princess Square and 1.9 metres at Albert Road', source: 'https://www.thelexiconbracknell.com/get-here/parking' },
      { phrase: 'RG12 7QW does not work in all sat navs', source: 'https://www.bracknell-forest.gov.uk/leisure-and-events/look-out-discovery-centre/visiting-us' },
      { phrase: 'just off the A322 Bagshot Road near the Hilton Bracknell Hotel', source: 'https://www.southhillpark.org.uk/visit/find-us/' },
      { phrase: 'lifts are closed from 9pm until 8am', source: 'https://www.bracknell-forest.gov.uk/roads-parking-and-transport/parking/car-park-directory/braccan-walk-car-park' },
    ],
  },
  basingstoke: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'one car park with two entrances', source: 'https://www.festivalplace.co.uk/visitor-information/car-parking' },
      { phrase: 'Castons car park is suitable for large transit-type vans', source: 'https://www.basingstoke.gov.uk/carparks' },
      { phrase: 'Churchill Way car park takes oversized vehicles', source: 'https://www.basingstoke.gov.uk/carparks' },
      { phrase: 'follow the Hospital signs from the Ring Road', source: 'https://www.hampshirehospitals.nhs.uk/patients-visitors/contact-us/basingstoke-and-north-hampshire-hospital-bnhh' },
      { phrase: 'Basing House car park is off Barton’s Lane near the Millstone public house', source: 'https://www.hampshireculture.org.uk/basing-house' },
    ],
  },
  // Batch F3 (2026-12-29)
  luton: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'on approach to the roundabout before the tunnel', source: 'https://www.london-luton.co.uk/to-and-from-lla/dropping-off' },
      { phrase: 'Lewsey Road multi-storey, opposite the Emergency Department', source: 'https://www.bedfordshirehospitals.nhs.uk/patients-visitors/visitors-at-our-hospitals/information-for-patients-visitors-luton-and-dunstable-university-hospital/maps-directions-and-car-parking/' },
      { phrase: 'St Mary’s car park is only accessible from Dunstable Road', source: 'https://www.bedfordshirehospitals.nhs.uk/patients-visitors/visitors-at-our-hospitals/information-for-patients-visitors-luton-and-dunstable-university-hospital/maps-directions-and-car-parking/' },
      { phrase: 'you can only turn left in to the car park from Lewsey Road', source: 'https://www.bedfordshirehospitals.nhs.uk/patients-visitors/visitors-at-our-hospitals/information-for-patients-visitors-luton-and-dunstable-university-hospital/maps-directions-and-car-parking/' },
      { phrase: 'Vicarage Street car park has a height restriction of 2.05 metres', source: 'https://www.luton.gov.uk/parking-streets-transport/parking/car-parks/find-car-park/vicarage-street-car-park' },
    ],
  },
  'high-wycombe': {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Handy Cross park and ride is outdoors at ground level', source: 'https://www.buckinghamshire.gov.uk/roads/parking/find-a-council-car-park/handy-cross-car-park/' },
      { phrase: 'car park has a height barrier of 2m', source: 'https://www.edenshopping.co.uk/parking/' },
      { phrase: 'Swan car park, by the theatre on St Mary Street', source: 'https://www.buckinghamshire.gov.uk/roads/parking/find-a-council-car-park/swan-car-park/' },
      { phrase: 'postcode for Hughenden does not work for all sat navs', source: 'https://www.nationaltrust.org.uk/visit/oxfordshire-buckinghamshire-berkshire/hughenden' },
      { phrase: 'on the west side of Valley Road', source: 'https://www.nationaltrust.org.uk/visit/oxfordshire-buckinghamshire-berkshire/hughenden' },
    ],
  },
  reading: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'Broad Street Mall car park has a height restriction of 1.83m', source: 'https://www.reading.gov.uk/vehicles-roads-and-transport/parking/car-parks/broad-street-mall-car-park/' },
      { phrase: 'Hills Meadow to 2.05m', source: 'https://www.reading.gov.uk/vehicles-roads-and-transport/parking/car-parks/hills-meadow-car-park/' },
      { phrase: 'Queens Road a separate satnav postcode, RG1 4AR', source: 'https://www.reading.gov.uk/vehicles-roads-and-transport/parking/car-parks/queens-road-car-park/' },
      { phrase: 'multi-storey is on Craven Road, RG1 5LF', source: 'https://www.royalberkshire.nhs.uk/our-locations/royal-berkshire-hospital' },
      { phrase: 'two separate car parks: The Riverside and Holy Brook', source: 'https://www.theoracle.com/getting-here' },
    ],
  },
  crawley: {
    updatedOn: '2026-12-29',
    facts: [
      { phrase: 'RH6 0NY', source: 'https://www.gatwickairport.com/parking/parking-long-stay.html' },
      { phrase: 'Town Hall multi-storey on Exchange Road', source: 'https://crawley.gov.uk/transport-and-streets/parking/car-parks/town-hall-multi-storey-car-park' },
      { phrase: 'no accurate post code for the North Terminal Long Stay car park', source: 'https://www.gatwickairport.com/parking/parking-long-stay.html' },
      { phrase: 'on the lower level between the Sofitel and the multi-storey car park', source: 'https://www.gatwickairport.com/transport-options/drop-off.html' },
      { phrase: 'Kingsgate multi-storey on Queensway has a 2.1m height restriction', source: 'https://crawley.gov.uk/transport-and-streets/parking/car-parks/kingsgate-multi-storey-car-park' },
    ],
  },
};
const allEvidence = { ...evidence, ...farEvidence };

/** Minimum share of a page's 5-word shingles found on no other area or M25 page. */
const MIN_UNIQUE_SHARE = 0.58;
/** Maximum 5-shingle Jaccard between a page and any other area or M25 page (report text). */
const MAX_PAIR_SH5 = 0.2;
/** Maximum word-trigram Jaccard between a page's FAQs and any other area or M25 page's FAQs. */
const MAX_FAQ_TRI = 0.25;
/** Surrounding towns with a page that are not on the Google Business Profile list: no serviceAreas row, plain areaServed. */
const NOT_GBP = new Set(['st-albans', 'elmbridge', 'epsom-and-ewell', 'watford', 'woking']);

const normalise = (text: string) => text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const copy = (area: (typeof areas)[number]) => normalise([area.intro, ...area.faqs.flatMap((faq) => [faq.q, faq.a]), area.safetyTip].join(' '));
const faqText = (p: { faqs: ReadonlyArray<{ q: string; a: string }> }) => p.faqs.flatMap((f) => [f.q, f.a]).join(' ');

// Re-evaluated against the full current set, so a later batch cannot silently push an earlier page under the bar.
const reportPages = [
  ...areas.map((a) => ({ id: a.slug, text: localPageText(a), faq: faqText(a) })),
  ...m25Ranges.map((r) => ({ id: `m25:${r.slug}`, text: localPageText(r), faq: faqText(r) })),
];

describe('surrounding-town pages (S1, S2, S3) and far towns (F1)', () => {
  it.each(Object.entries(allEvidence))('%s retains five verified facts absent from other area pages', (slug, { updatedOn, facts }) => {
    const area = areas.find((entry) => entry.slug === slug)!;
    expect(area?.kind).toBe('district');
    expect(area.outsideLondon).toBe(true);
    expect(area.updatedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(area.updatedOn! >= updatedOn).toBe(true);
    expect(area.factChecked?.date).toBe(updatedOn);
    expect(facts).toHaveLength(5);
    expect(new Set(facts.map((fact) => fact.source)).size).toBeGreaterThanOrEqual(3);
    for (const fact of facts) {
      const phrase = normalise(fact.phrase);
      expect(copy(area), `${slug}: missing ${fact.phrase}`).toContain(phrase);
      expect(areas.filter((peer) => peer.slug !== slug && copy(peer).includes(phrase)).map((peer) => peer.slug), fact.phrase).toEqual([]);
      expect(pageClaims[slug].some((c) => c.status === 'checked' && c.source === fact.source && normalise(c.claim).includes(phrase)), fact.phrase).toBe(true);
    }
    const objects = pageClaims[slug].filter((c) => /^https:\/\/www\.openstreetmap\.org\/(way|relation|node)\/\d+$/.test(c.source));
    expect(new Set(objects.map((c) => c.source)).size).toBeGreaterThanOrEqual(8);
    expect(objects.every((c) => c.status === 'checked')).toBe(true);
    expect(area.serviceSlugs.length).toBeGreaterThanOrEqual(2);
    if (slug in farEvidence) {
      expect(area.county).toBeTruthy();
      expect(area.hubSlug).toBeUndefined();
      // Oxford and Birmingham have one neighbour page until more towns are added.
      expect(area.neighbourSlugs.length).toBeGreaterThanOrEqual(1);
    } else {
      expect(area.county).toBeUndefined();
      expect(area.hubSlug).toBeTruthy();
      expect(area.neighbourSlugs.length).toBeGreaterThanOrEqual(2);
      expect(area.m25RangeSlugs!.length).toBeGreaterThanOrEqual(1);
      expect(areas.find((entry) => entry.slug === area.hubSlug)?.neighbourSlugs).toContain(slug);
    }
    for (const neighbour of area.neighbourSlugs) {
      expect(areas.find((entry) => entry.slug === neighbour)?.neighbourSlugs, `${neighbour} links back to ${slug}`).toContain(slug);
    }
    for (const range of area.m25RangeSlugs ?? []) {
      expect(m25Ranges.find((entry) => entry.slug === range)?.nearbyAreaSlugs, `${range} links back to ${slug}`).toContain(slug);
    }
    for (const service of area.serviceSlugs) {
      expect(services.find((entry) => entry.slug === service)?.relatedAreaSlugs, `${service} links back to ${slug}`).toContain(slug);
    }
  });

  it.each(Object.keys(allEvidence))('%s: the town arrival time, never the London one, and the GBP area (if any) now links to the page', (slug) => {
    const area = areas.find((entry) => entry.slug === slug)!;
    expect(area.etaText).toBe(claim('townArrival', 'area'));
    expect(area.etaText).not.toContain(claim('londonArrival', 'area'));
    if (NOT_GBP.has(slug) || slug in farEvidence) expect(site.serviceAreas.filter((a) => a.slug === slug || a.name === area.name)).toEqual([]);
    else expect(site.serviceAreas.filter((a) => a.slug === slug && a.gbp && a.kind === 'district')).toHaveLength(1);
  });

  it.each(Object.keys(allEvidence))('%s: title is at most 60 characters once & is encoded', (slug) => {
    expect(areas.find((entry) => entry.slug === slug)!.title.replace(/&/g, '&amp;').length).toBeLessThanOrEqual(60);
  });

  it.each(Object.keys(allEvidence))(`%s: unique 5-shingle share ≥ ${MIN_UNIQUE_SHARE} against every area and M25 page`, (slug) => {
    expect(uniqueShare(reportPages).get(slug)!.unique).toBeGreaterThanOrEqual(MIN_UNIQUE_SHARE);
  });

  it.each(Object.keys(allEvidence))(`%s: 5-shingle Jaccard ≤ ${MAX_PAIR_SH5} with every other area and M25 page`, (slug) => {
    const mine = grams(reportPages.find((p) => p.id === slug)!.text, 5);
    const over = reportPages
      .filter((p) => p.id !== slug)
      .map((p) => ({ id: p.id, score: jaccard(mine, grams(p.text, 5)) }))
      .filter((p) => p.score > MAX_PAIR_SH5)
      .map((p) => `${p.id}: ${p.score.toFixed(3)}`);
    expect(over).toEqual([]);
  });

  it.each(Object.keys(allEvidence))(`%s: FAQ trigram Jaccard ≤ ${MAX_FAQ_TRI} with every other area and M25 page`, (slug) => {
    const mine = grams(reportPages.find((p) => p.id === slug)!.faq, 3);
    const over = reportPages
      .filter((p) => p.id !== slug)
      .map((p) => ({ id: p.id, score: jaccard(mine, grams(p.faq, 3)) }))
      .filter((p) => p.score > MAX_FAQ_TRI)
      .map((p) => `${p.id}: ${p.score.toFixed(3)}`);
    expect(over).toEqual([]);
  });

  it('the far towns are exactly the pages with this evidence, and only they lack a hub', () => {
    expect(farTowns.map((a) => a.slug)).toEqual(Object.keys(farEvidence));
    for (const a of areas.filter((x) => !x.county)) {
      expect(a.hubSlug, `${a.slug} hub`).not.toBeUndefined();
      expect(a.m25RangeSlugs, `${a.slug} M25 ranges`).toBeInstanceOf(Array);
    }
  });
});
