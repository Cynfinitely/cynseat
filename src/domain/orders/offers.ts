import { z } from "zod";
import { contentLocales } from "../events/types";

export const passKinds = ["sponsored", "guest", "volunteer", "worker"] as const;
export const passSchema = z.object({
  requestId: z.uuid(),
  ticketTypeId: z.uuid(),
  seatId: z.uuid().optional(),
  kind: z.enum(passKinds),
  name: z.string().trim().min(2).max(80),
  email: z.email().max(254),
  locale: z.enum(contentLocales),
});
export const codeName = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{3,32}$/);
export const discountSchema = z.object({
  code: codeName,
  percent: z.number().int().min(1).max(100),
});
export function discountedUnit(amount: number, percent: number) {
  return Math.round((amount * (100 - percent)) / 100);
}
