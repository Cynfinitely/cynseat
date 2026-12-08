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
