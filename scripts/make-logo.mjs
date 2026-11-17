// Renders app/icon.png (the 24/7 clock-tyre on a white tile) to public/logo.png (512x512, white
// background): the schema.org `logo` in lib/jsonld.ts. Run by hand after changing the icon:
// node scripts/make-logo.mjs
import sharp from 'sharp';

await sharp('app/icon.png')
  .resize(512, 512)
  .flatten({ background: '#ffffff' })
  .png({ compressionLevel: 9 })
  .toFile('public/logo.png');
