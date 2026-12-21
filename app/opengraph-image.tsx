import { ImageResponse } from 'next/og';
import { PLACEHOLDER_PHONE, site } from '@/lib/config';
import { socialImage } from '@/lib/seo';

export const alt = socialImage.alt;
export const size = { width: socialImage.width, height: socialImage.height };
export const contentType = 'image/png';

// Never print the placeholder (fictional) number on a shared image.
const realPhone = site.phone.e164 !== PLACEHOLDER_PHONE.e164;

// Design 1: white page, red call bar, black type. Default font only (nothing fetched at build or runtime).
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#ffffff', color: '#111111' }}>
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', justifyContent: 'center', padding: '0 80px' }}>
          <div style={{ display: 'flex', fontSize: 34, letterSpacing: 4, color: '#A30F14' }}>{site.name.toUpperCase()}</div>
          <div style={{ display: 'flex', fontSize: 84, fontWeight: 800, lineHeight: 1.05, marginTop: 24 }}>
            Flat tyre? A fitter comes to you.
          </div>
          <div style={{ display: 'flex', fontSize: 38, color: '#5b6068', marginTop: 24 }}>
            {site.trust.tyresFromGbp ? `Tyres from £${site.trust.tyresFromGbp} · London, M25 and M4, 24/7` : 'London, M25 and M4 call-outs, 24/7'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#A30F14', color: '#ffffff', padding: '0 80px', height: 150 }}>
          {realPhone ? (
            <>
              <div style={{ display: 'flex', fontSize: 40 }}>Call now</div>
              <div style={{ display: 'flex', fontSize: 76, fontWeight: 800 }}>{site.phone.display}</div>
            </>
          ) : (
            <div style={{ display: 'flex', fontSize: 64, fontWeight: 800 }}>24/7 · London, M25 and M4</div>
          )}
        </div>
      </div>
    ),
    size,
  );
}
