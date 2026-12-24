/** مخططات التحقق المشتركة: نفس القواعد في الواجهة والخادم. */
import { z } from 'zod';

export const credentials = z.strictObject({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(10).max(128) });
export const registration = credentials.extend({ name: z.string().trim().min(2).max(60) });
export const reservation = z.strictObject({
  date: z.string().date(),
  hour: z.number().int().min(10).max(22),
  guests: z.number().int().min(1).max(10),
});
export const newOrder = z.strictObject({
  key: z.string().uuid(),
  phone: z.string().regex(/^01[0125]\d{8}$/),
  address: z.string().trim().min(10).max(300),
  items: z.array(z.strictObject({
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(20),
    optionIds: z.array(z.number().int().positive()).max(10).default([]),
  })).min(1).max(30)
    .refine((list) => new Set(list.map((i) => `${i.productId}:${[...i.optionIds].sort().join()}`)).size === list.length),
});
