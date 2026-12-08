"use client";

import { Armchair, Ticket } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";

export function EventSetupGuide({ base, manage = true }: { base?: string; manage?: boolean }) {
  const t = useTranslations("events.guide");
  const offers = useTranslations("events.offers");
  const [seated, setSeated] = useState(true);
  const [seat, setSeat] = useState("");
  const [quantity, setQuantity] = useState("1");
  const steps = [
    { title: t("details"), body: t("detailsHint"), path: "" },
    { title: t("venue"), body: t("venueHint"), path: "/venue" },
    { title: t("fares"), body: t("faresHint"), path: seated ? "/seating" : "/tickets" },
    { title: t("publish"), body: t("publishHint"), path: "#publication" },
    ...(manage ? [{ title: offers("title"), body: offers("guide"), path: "/offers" }] : []),
  ];
  return (
    <details className="border-line bg-surface my-4 rounded-xl border p-4">
      <summary className="text-ink cursor-pointer font-semibold">{t("title")}</summary>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <ol className="list-decimal space-y-3 pl-6 marker:font-semibold">
          {steps.map((step) => (
            <li key={step.title} className="pl-1">
              {base ? (
                <Link className="font-medium underline" href={base + step.path}>
                  {step.title}
                </Link>
              ) : (
                <strong>{step.title}</strong>
              )}
              <p className="text-muted text-sm">{step.body}</p>
            </li>
          ))}
        </ol>
        <fieldset className="bg-surface-muted min-w-0 rounded-xl p-4">
          <legend className="text-ink px-1 font-semibold">{t("demo")}</legend>
          <div className="flex flex-wrap gap-2">
            {[true, false].map((mode) => {
              const Icon = mode ? Armchair : Ticket;
              return (
                <button
                  type="button"
                  key={String(mode)}
                  aria-pressed={mode === seated}
                  onClick={() => setSeated(mode)}
                  className="border-line aria-pressed:bg-ink inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm aria-pressed:text-white"
                >
                  <Icon aria-hidden size={16} />
                  {t(mode ? "reserved" : "quantity")}
                </button>
              );
            })}
          </div>
          <p className="my-3 text-sm">{t(seated ? "seatHint" : "quantityHint")}</p>
          {seated ? (
            <div className="flex flex-wrap gap-2">
              {["A1", "A2", "A3", "A4"].map((id) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={seat === id}
                  onClick={() => setSeat(seat === id ? "" : id)}
                  className="border-brand-500 bg-surface aria-pressed:bg-brand-700 inline-flex min-h-11 items-center gap-1 rounded-t-xl rounded-b-md border px-2 aria-pressed:text-white"
                >
                  <Armchair aria-hidden size={16} />
                  {id}
                </button>
              ))}
            </div>
          ) : (
            <label className="flex items-center gap-3 text-sm">
              {t("quantityLabel")}
              <select
                className="border-line bg-surface rounded border p-2"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )}
          <p aria-live="polite" className="text-muted mt-3 text-sm">
            {seated
              ? seat
                ? t("selected", { seat })
                : t("pick")
              : t("count", { count: Number(quantity) })}
          </p>
        </fieldset>
      </div>
    </details>
  );
}
