"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatMoney, parseMoneyInput, toMoneyInput } from "@/domain/money/money";
import { useRouter } from "@/i18n/navigation";
import { setCartAction } from "./actions";
import { useCheckoutErrorText } from "./use-checkout-error";

type Option = { supporter: boolean; id: string; name: string; priceAmount: number; max: number };

/** Quantity pickers for the ticket types that are on sale, and the way into checkout. */
export function TicketSelector({
  eventId,
  currency,
  maxPerOrder,
  options,
}: {
  eventId: string;
  currency: string;
  maxPerOrder: number;
  options: Option[];
}) {
  const t = useTranslations("checkout.selector");
  const errorText = useCheckoutErrorText();
  const locale = useLocale();
  const router = useRouter();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  function amount(option: Option) {
    if (!option.supporter || amounts[option.id] === undefined) return option.priceAmount;
    return parseMoneyInput(amounts[option.id]!, currency);
  }
  const invalid = options.some(
    (o) => (quantities[o.id] ?? 0) > 0 && o.supporter && (amount(o) ?? -1) < o.priceAmount,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const count = options.reduce((sum, option) => sum + (quantities[option.id] ?? 0), 0);
  const total = options.reduce(
    (sum, option) => sum + (quantities[option.id] ?? 0) * (amount(option) ?? 0),
    0,
  );

  async function submit() {
    if (invalid) return;
    if (count === 0) return setError(t("none"));
    if (count > maxPerOrder) return setError(t("max", { max: maxPerOrder }));
    setPending(true);
    setError(undefined);
    const result = await setCartAction({
      eventId,
      lines: options.map((option) => ({
        ticketTypeId: option.id,
        quantity: quantities[option.id] ?? 0,
        supporterAmount: option.supporter && quantities[option.id] ? amount(option) : undefined,
      })),
    });
    if (!result.ok) {
      setPending(false);
      setError(errorText(result));
      router.refresh();
      return;
    }
    router.push(`/checkout/${eventId}`);
  }

  // Stays mounted with nothing on sale, so a buyer who just lost the last ticket still
  // sees why their request failed.
  if (options.length === 0) {
    return error ? (
      <Alert tone="danger" className="mt-3">
        {error}
      </Alert>
    ) : null;
  }

  return (
    <form
      className="border-line mt-2 space-y-3 border-t pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {options.map((option) => (
        <div key={option.id}>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={`qty-${option.id}`} className="text-ink text-sm font-medium">
              {option.name}
              <span className="sr-only"> ({t("quantity", { name: option.name })})</span>
            </label>
            <Select
              id={`qty-${option.id}`}
              className="w-20 py-1.5"
              value={quantities[option.id] ?? 0}
              onChange={(event) =>
                setQuantities({ ...quantities, [option.id]: Number(event.target.value) })
              }
            >
              {Array.from({ length: option.max + 1 }, (_, quantity) => (
                <option key={quantity} value={quantity}>
                  {quantity}
                </option>
              ))}
            </Select>
          </div>
          {option.supporter && (
            <div className="bg-surface-muted mt-2 rounded-xl p-3 text-sm">
              <label className="grid gap-2 font-medium">
                {t("support", { amount: formatMoney(option.priceAmount, currency, locale) })}
                <Input
                  inputMode="decimal"
                  maxLength={12}
                  value={amounts[option.id] ?? toMoneyInput(option.priceAmount, currency)}
                  onChange={(e) => {
                    setError(undefined);
                    setAmounts({ ...amounts, [option.id]: e.target.value });
                  }}
                />
              </label>
              <p className="text-muted mt-1">{t("supportHint")}</p>
            </div>
          )}
        </div>
      ))}
      {invalid && <Alert tone="danger">{t("below")}</Alert>}
      <p className="text-ink flex justify-between font-semibold" aria-live="polite">
        <span>{t("total")}</span>
        <span>{invalid ? "—" : formatMoney(total, currency, locale)}</span>
      </p>
      <Button type="submit" disabled={pending || invalid} className="w-full">
        {t("continue")}
      </Button>
    </form>
  );
}
