import { listOffers } from "@/server/modules/checkout/offers";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { requireOrgEvent } from "@/app/_lib/event";
import { OfferForms } from "@/features/events/offer-forms";
import { getApp } from "@/server";
import { can } from "@/server/authz/permissions";
import { getEventSeating } from "@/server/modules/seatmaps/service";
import { orderAccessToken } from "@/domain/tokens/tokens";
import { Link } from "@/i18n/navigation";
export default async function OffersPage({
  params,
}: {
  params: Promise<{ orgSlug: string; eventId: string; locale: string }>;
}) {
  const { orgSlug, eventId, locale } = await params;
  const { ctx, detail } = await requireOrgEvent(orgSlug, eventId);
  if (!can(ctx.role, "event.manage")) notFound();
  const app = getApp();
  const t = await getTranslations("events.offers");
  const [[codes, passes], map] = await Promise.all([
    listOffers(app, ctx, eventId),
    getEventSeating(app.db, ctx, eventId),
  ]);
  const options = detail.ticketTypes
    .filter((type) => type.isActive)
    .map((type) => ({
      id: type.id,
      name: type.name,
      seated: type.kind === "seated",
      sectionIds:
        map?.sections
          .filter((s) => s.ticketTypes.some((tt) => tt.id === type.id))
          .map((s) => s.id) ?? [],
    }));
  const sections = new Map(map?.sections.map((s) => [s.id, s.name]));
  const seats = (map?.seats ?? [])
    .filter((s) => s.status === "available")
    .map((s) => ({
      id: s.id,
      sectionId: s.sectionId,
      label: t("seat", {
        section: sections.get(s.sectionId) ?? "",
        row: s.rowLabel,
        seat: s.seatLabel,
      }),
    }));
  const open =
    ctx.profile.approvalStatus === "approved" &&
    detail.event.status === "published" &&
    (detail.event.endsAt ?? detail.event.startsAt) > app.clock.now();
  return (
    <section className="space-y-6">
      <h2 className="text-xl font-semibold">{t("title")}</h2>
      <OfferForms
        orgSlug={orgSlug}
        eventId={eventId}
        options={options}
        seats={seats}
        codes={codes}
        open={open}
      />
      <section className="border-line bg-surface rounded-xl border p-5">
        <h3 className="font-semibold">{t("issued")}</h3>
        {passes.length === 0 ? (
          <p className="text-muted mt-2 text-sm">{t("none")}</p>
        ) : (
          <ul className="divide-line divide-y">
            {passes.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>
                  <strong>{p.name}</strong> · {t(p.kind!)}
                </span>
                {p.status === "paid" ? (
                  <a
                    className="underline"
                    href={`/api/orders/${orderAccessToken(app.signingSecret, p.id)}/tickets.pdf?locale=${locale}`}
                  >
                    {t("print")}
                  </a>
                ) : (
                  <Link
                    className="underline"
                    href={`/dashboard/${orgSlug}/events/${eventId}/orders`}
                  >
                    {t("orders")}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
