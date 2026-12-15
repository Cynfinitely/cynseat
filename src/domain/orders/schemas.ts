import { z } from "zod";
import { contentLocales } from "../events/types";

export const cartSchema = z.object({
  eventId: z.uuid(),
  lines: z
    .array(
      z.object({
        ticketTypeId: z.uuid(),
        supporterAmount: z.number().int().positive().max(99999999).optional(),
        quantity: z.number().int().min(0).max(50),
      }),
    )
    .max(20),
  /** Reserved seats, each with the ticket type chosen for it. */
  seats: z
    .array(z.object({ seatId: z.uuid(), ticketTypeId: z.uuid() }))
    .max(50)
    .default([]),
});
export type CartInput = z.infer<typeof cartSchema>;

export const checkoutSchema = z.object({
  expectedCode: z.string().max(32).nullable().optional(),
  eventId: z.uuid(),
  email: z.email("invalid_email").max(254, "too_long"),
  name: z.string().trim().min(2, "too_short").max(80, "too_long"),
  locale: z.enum(contentLocales),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;
