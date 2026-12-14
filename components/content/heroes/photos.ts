/** The owner's own photos (public/images), described once so every hero uses the same alt text. No stock, no AI. */
export type Photo = { src: string; width: number; height: number; alt: string };

const roadside = (file: string, alt: string): Photo => ({ src: `/images/blowouts/${file}.webp`, width: 480, height: 640, alt });

export const PHOTOS = {
  punctureTread: roadside('tyre-puncture-tread', 'Close-up of a tyre tread with a screw puncture'),
  shreddedBlowout: roadside('shredded-tyre-blowout-alloy', 'Tyre shredded off an alloy wheel after a blowout'),
  kerbedAlloy: roadside('kerbed-alloy-flat-tyre', 'Flat low-profile tyre on a gold alloy wheel'),
  roadsideCallout: roadside('flat-tyre-roadside-callout', 'Flat tyre on an alloy wheel at the roadside'),
  wheelNuts: roadside('puncture-flat-tyre-alloy', 'Alloy wheel and its wheel nuts on a car with a flat tyre'),
  sidewallNight: roadside('tyre-sidewall-damage-night', 'Torn tyre sidewall on a call-out at night'),
  vanBlowout: roadside('van-tyre-blowout-roadside', 'Van tyre blown out at the roadside'),
  damagedSidewall: roadside('damaged-tyre-sidewall', 'Damaged tyre sidewall on a car'),
  van: { src: '/images/mobile-tyre-fitting-van.webp', width: 1200, height: 900, alt: '247 Emergency Tyres London mobile tyre fitting van' },
  dispatchOffice: { src: '/images/dispatch-office.webp', width: 900, height: 675, alt: 'Desk and chairs in the 247 Emergency Tyres London dispatch office' },
  tyreChanger: { src: '/images/tyre-changer-workshop.webp', width: 800, height: 1422, alt: 'Tyre changing machine with a steel wheel in the workshop' },
  wheelBalancer: { src: '/images/wheel-balancer-workshop.webp', width: 800, height: 1422, alt: 'Red wheel balancing machine in the workshop' },
  // Photo 14, cropped to the car so the shop sign behind it (which could place the yard) is out of frame.
  nightJobWorkshop: {
    src: '/images/night-job-wheel-off.webp',
    width: 940,
    height: 1070,
    alt: 'White car raised on a trolley jack with a rear wheel off, lit by a floodlight',
  },
} as const satisfies Record<string, Photo>;

/** Each service page shows the job it is about. */
export const SERVICE_PHOTO: Record<string, Photo> = {
  'puncture-repair': PHOTOS.punctureTread,
  'tyre-blowout': PHOTOS.shreddedBlowout,
  'run-flat-tyres': PHOTOS.kerbedAlloy,
  'motorway-m25-callout': PHOTOS.roadsideCallout,
  'locking-wheel-nut-removal': PHOTOS.wheelNuts,
  '24-7-emergency-tyre-fitting': PHOTOS.sidewallNight,
  'van-tyres': PHOTOS.vanBlowout,
  'booked-mobile-tyre-fitting': PHOTOS.van,
  // Neutral workshop shot: never captioned or described as HGV work.
  'truck-hgv-tyres': PHOTOS.tyreChanger,
};

/** The tyre-size guide's photo: a sidewall, where the size markings are printed. */
export const GUIDE_PHOTO: Photo = PHOTOS.damagedSidewall;

export const servicePhoto = (slug: string): Photo => SERVICE_PHOTO[slug] ?? PHOTOS.roadsideCallout;
