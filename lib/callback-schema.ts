import { z } from 'zod';
import { validateUkMobile } from './phone';
import { CONTROL_OR_FORMAT, LINK } from './text-guards';
import { tyreSizeField, tyreSizeRawField } from './tyre-size';

export { BARE_DOMAIN, CONTROL_OR_FORMAT, LINK } from './text-guards';

export const PROBLEMS = ['blowout', 'puncture', 'damaged_wheel', 'not_sure'] as const;
export type Problem = (typeof PROBLEMS)[number];

const phoneField = z
  .string()
  .max(32)
  .superRefine((v, ctx) => {
    const r = validateUkMobile(v);
    if (!r.ok) ctx.addIssue({ code: 'custom', message: r.error });
  })
  .transform((v) => {
    const r = validateUkMobile(v);
    return r.ok ? r.e164 : v;
  });

const locationField = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('geo'),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      accuracy: z.number().min(0).max(100000).optional(),
      /** The customer moved the pin on the map (PR-C). */
      adjusted: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('text'),
      text: z
        .string()
        .trim()
        .min(3)
        .max(200)
        // No control / format (incl. bidi override) characters, and no links: this text is
        // forwarded to the dispatcher's WhatsApp and email.
        .refine((v) => !CONTROL_OR_FORMAT.test(v), 'Location contains unsupported characters')
        .refine((v) => !LINK.test(v), 'Location must not contain a link'),
    })
    .strict(),
]);

export const callbackSchema = z
  .object({
    phone: phoneField,
    safe: z.boolean(),
    location: locationField,
    problem: z.enum(PROBLEMS),
    // Page the request came from, e.g. "/mobile-tyre-fitting/barnet"
    source: z
      .string()
      .max(200)
      .regex(/^\/[A-Za-z0-9\-_/]*$/, 'source must be a site path'),
    idempotencyKey: z.string().uuid(),
    // Optional tyre size (lib/tyre-size.ts). A value that fails its rule is dropped, never rejected:
    // the size is a nice-to-have and must not cost a call-back.
    tyreSize: z.string().max(40).transform(tyreSizeField).optional().catch(undefined),
    tyreSizeRaw: z.string().max(40).transform(tyreSizeRawField).optional().catch(undefined),
    // Honeypot: real users never fill this in. Handled by the route, not rejected here.
    website: z.string().max(200).optional(),
  })
  .strict();

export type CallbackInput = z.input<typeof callbackSchema>;
export type CallbackPayload = z.output<typeof callbackSchema>;
