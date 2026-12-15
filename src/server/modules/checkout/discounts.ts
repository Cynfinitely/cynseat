import { discountedUnit } from "../../../domain/orders/offers";
import { conflict } from "../../errors";
import { and, eq } from "drizzle-orm";
import type { DbOrTx } from "../notifications/service";
import { eventDiscounts } from "../../db/schema";

export async function activeDiscount(db: DbOrTx, eventId: string, code: string) {
  const [row] = await db
    .select()
    .from(eventDiscounts)
    .where(
      and(
        eq(eventDiscounts.eventId, eventId),
        eq(eventDiscounts.code, code),
        eq(eventDiscounts.active, true),
      ),
    )
    .for("share");
  return row;
}

export function cartUnitPrice(
  minimum: number,
  supporter: boolean,
  amount: number | null,
  percent: number,
) {
  if (
    amount !== null &&
    (!supporter || !Number.isSafeInteger(amount) || amount < minimum || amount > 99999999)
  )
    throw conflict("invalid_support");
  return supporter ? (amount ?? minimum) : discountedUnit(minimum, percent);
}
