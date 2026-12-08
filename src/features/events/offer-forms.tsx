"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/field";
import { useRouter } from "@/i18n/navigation";
import { passKinds } from "@/domain/orders/offers";
import { issuePassAction, saveCodeAction } from "./actions";

type Props = {
  orgSlug: string;
  eventId: string;
  open: boolean;
  options: { id: string; name: string; seated: boolean; sectionIds: string[] }[];
  seats: { id: string; sectionId: string; label: string }[];
  codes: { code: string; percent: number; active: boolean }[];
};
export function OfferForms({ orgSlug, eventId, open, options, seats, codes }: Props) {
  const t = useTranslations("events.offers");
  const locale = useLocale();
  const router = useRouter();
  const [typeId, setType] = useState(options[0]?.id ?? "");
  const type = options.find((o) => o.id === typeId);
  const [message, setMessage] = useState("");
  const [codeMessage, setCodeMessage] = useState("");
  const [pending, start] = useTransition();
  const requestId = useRef("");
  const inputStyle = "grid gap-1 text-sm font-medium";
  return (
    <>
      <section className="bg-surface border-line rounded-xl border p-5">
        <h3 className="text-lg font-semibold">{t("invite")}</h3>
        <p className="text-muted my-2 text-sm">{t("inviteHint")}</p>
        {!open || !type ? (
          <p>{t("publishFirst")}</p>
        ) : (
          <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const f = new FormData(form);
              requestId.current ||= crypto.randomUUID();
              start(async () => {
                const result = await issuePassAction(orgSlug, eventId, {
                  requestId: requestId.current,
                  locale,
                  name: f.get("name"),
                  email: f.get("email"),
                  ticketTypeId: typeId,
                  kind: f.get("kind"),
                  seatId: f.get("seat") ?? undefined,
                });
                setMessage(
                  result.ok ? t("sent") : result.reason === "sold_out" ? t("gone") : t("failed"),
                );
                if (result.ok) {
                  requestId.current = "";
                  form.reset();
                  setType(options[0]?.id ?? "");
                }
                router.refresh();
              });
            }}
          >
            <label className={inputStyle}>
              {t("role")}
              <Select name="kind">
                {passKinds.map((k) => (
                  <option key={k} value={k}>
                    {t(k)}
                  </option>
                ))}
              </Select>
            </label>
            <label className={inputStyle}>
              {t("allocation")}
              <Select value={typeId} onChange={(e) => setType(e.target.value)}>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
            </label>
            {type.seated && (
              <label className={inputStyle}>
                {t("chooseSeat")}
                <Select required key={typeId} name="seat" defaultValue="">
                  <option value="">{t("chooseSeat")}</option>
                  {seats
                    .filter((s) => type.sectionIds.includes(s.sectionId))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                </Select>
              </label>
            )}
            <label className={inputStyle}>
              {t("name")}
              <Input name="name" required minLength={2} maxLength={80} />
            </label>
            <label className={inputStyle}>
              {t("email")}
              <Input type="email" name="email" required maxLength={254} />
            </label>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={pending}>
                {t("send")}
              </Button>
            </div>
          </form>
        )}
        <p role="status">{message}</p>
      </section>
      <section className="bg-surface border-line rounded-xl border p-5">
        <h3 className="text-lg font-semibold">{t("codes")}</h3>
        <p className="text-muted my-2 text-sm">{t("codesHint")}</p>
        <form
          className="my-4 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            start(async () => {
              const result = await saveCodeAction(orgSlug, eventId, {
                operation: "create",
                code: f.get("code"),
                percent: Number(f.get("percent")),
              });
              setCodeMessage(
                result.ok
                  ? t("saved")
                  : result.reason === "duplicate_code"
                    ? t("duplicate")
                    : t("failed"),
              );
              if (result.ok) form.reset();
              router.refresh();
            });
          }}
        >
          <label className={inputStyle}>
            {t("code")}
            <Input
              name="code"
              placeholder="COMMUNITY20"
              pattern="[A-Za-z0-9_\-]{3,32}"
              minLength={3}
              maxLength={32}
              required
            />
          </label>
          <label className={inputStyle}>
            {t("percent")}
            <Input name="percent" type="number" min={1} max={100} required />
          </label>
          <Button type="submit" disabled={pending}>
            {t("create")}
          </Button>
        </form>
        <ul className="divide-line divide-y">
          {codes.map((c) => (
            <li key={c.code} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <strong>{c.code}</strong> · {c.percent}%
              </span>
              {c.active ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await saveCodeAction(orgSlug, eventId, {
                        operation: "disable",
                        code: c.code,
                      });
                      setCodeMessage(r.ok ? t("disabled") : t("failed"));
                      router.refresh();
                    })
                  }
                >
                  {t("disable")}
                </Button>
              ) : (
                t("disabled")
              )}
            </li>
          ))}
        </ul>
        <p role="status">{codeMessage}</p>
      </section>
    </>
  );
}
