import { and, desc, eq, isNotNull } from "drizzle-orm";
import type { App } from "../../app";
import { orders, eventDiscounts } from "../../db/schema";
import { authorizeOrg } from "../../authz/authorize";
import { conflict } from "../../errors";
import { getOrgEvent } from "../events/service";
import type { OrgContext } from "../orgs/service";

export async function listOffers(app: App, ctx: OrgContext, eventId: string) {
  authorizeOrg(ctx, "event.manage");
  await getOrgEvent(app, ctx, eventId);
  return Promise.all([
    app.db
      .select()
      .from(eventDiscounts)
      .where(eq(eventDiscounts.eventId, eventId))
      .orderBy(eventDiscounts.code),
    app.db
      .select({
        id: orders.id,
        name: orders.buyerName,
        kind: orders.passKind,
        status: orders.status,
      })
      .from(orders)
      .where(and(eq(orders.eventId, eventId), isNotNull(orders.passKind)))
      .orderBy(desc(orders.createdAt)),
  ]);
}
export async function manageDiscount(
  app: App,
  ctx: OrgContext,
  eventId: string,
  data:
    { operation: "create"; code: string; percent: number } | { operation: "disable"; code: string },
) {
  authorizeOrg(ctx, "event.manage");
  await getOrgEvent(app, ctx, eventId);
  if (data.operation === "disable") {
    await app.db
      .update(eventDiscounts)
      .set({ active: false })
      .where(and(eq(eventDiscounts.eventId, eventId), eq(eventDiscounts.code, data.code)));
  } else {
    const inserted = await app.db
      .insert(eventDiscounts)
      .values({ eventId, code: data.code, percent: data.percent })
      .onConflictDoNothing()
      .returning();
    if (!inserted.length) throw conflict("duplicate_code");
  }
}
