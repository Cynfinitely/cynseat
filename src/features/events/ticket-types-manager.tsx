"use client";

import { ticketLabel } from "@/domain/events/ticket-label";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { ActionFailure } from "@/app/_lib/action";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { controlProps, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ticketTypeSchema } from "@/domain/events/schemas";
import { Link, useRouter } from "@/i18n/navigation";
import { createTicketTypeAction, removeTicketTypeAction, updateTicketTypeAction } from "./actions";
import { useActionForm } from "./use-action-form";

export type TicketTypeValues = {
  name: string;
  ageGroup: string;
  description: string;
  supporter: boolean;
  price: string;
  capacity: string;
  salesStartAt: string;
  salesEndAt: string;
  maxPerOrder: string;
};

export type TicketTypeView = {
  id: string;
  /** Price already formatted for the reader. */
  priceLabel: string;
  seated: boolean;
  sold: number;
  values: TicketTypeValues;
};

type Props = {
  orgSlug: string;
  eventId: string;
  currency: string;
  ticketTypes: TicketTypeView[];
  disabled: boolean;
  canPreview: boolean;
};

const blank: TicketTypeValues = {
  name: "",
  ageGroup: "",
  description: "",
  supporter: false,
  price: "",
  capacity: "",
  salesStartAt: "",
  salesEndAt: "",
  maxPerOrder: "",
};

export function TicketTypesManager({
  orgSlug,
  eventId,
  currency,
  ticketTypes,
  disabled,
  canPreview,
}: Props) {
  const t = useTranslations("events.tickets");
  const router = useRouter();
  const locale = useLocale();
  const removal = useActionForm();
  const [editing, setEditing] = useState<string>();

  return (
    <div className="space-y-8">
      <div className="border-line bg-surface rounded-xl border p-4">
        <p>{t("intro")}</p>
        <Link
          className="text-brand-700 mt-2 inline-block font-medium underline"
          href={`/dashboard/${orgSlug}/events/${eventId}/seating`}
        >
          {t("manageSeating")}
        </Link>
      </div>
      {removal.formError ? <Alert tone="danger">{removal.formError}</Alert> : null}

      {ticketTypes.length === 0 ? (
        <p className="text-muted text-sm">{t("empty")}</p>
      ) : (
        <ul className="space-y-3">
          {ticketTypes.map((type) => (
            <li key={type.id}>
              <Card className="p-5">
                {editing === type.id ? (
                  <TicketTypeForm
                    title={t("editTitle", { name: type.values.name })}
                    currency={currency}
                    initial={type.values}
                    submitLabel={t("save")}
                    onCancel={() => setEditing(undefined)}
                    onSubmit={(values) => updateTicketTypeAction(orgSlug, eventId, type.id, values)}
                    onDone={() => {
                      setEditing(undefined);
                      router.refresh();
                    }}
                  />
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-ink font-semibold">
                        {ticketLabel(type.values.name, type.values.ageGroup)}
                      </p>
                      <p className="text-muted text-sm">
                        {type.values.supporter
                          ? t("minimum", { amount: type.priceLabel })
                          : type.priceLabel}
                        {" · "}
                        {type.seated
                          ? t("seatedSold", { sold: type.sold })
                          : t("sold", { sold: type.sold, capacity: type.values.capacity })}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {canPreview && (
                        <a
                          className={buttonVariants({ variant: "secondary", size: "sm" })}
                          href={`/api/dashboard/${orgSlug}/events/${eventId}/ticket-preview.pdf?type=${type.id}&locale=${locale}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t("preview")}
                          <span className="sr-only"> {type.values.name}</span>
                        </a>
                      )}
                      {type.seated ? (
                        <Link
                          className={buttonVariants({ variant: "secondary", size: "sm" })}
                          href={`/dashboard/${orgSlug}/events/${eventId}/seating#prices-title`}
                        >
                          {t("manageSeating")}
                        </Link>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={disabled}
                          onClick={() => setEditing(type.id)}
                        >
                          {t("edit")}
                          <span className="sr-only"> {type.values.name}</span>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={disabled}
                        onClick={async () => {
                          if (!window.confirm(t("removeConfirm", { name: type.values.name })))
                            return;
                          await removal.submit(() =>
                            removeTicketTypeAction(orgSlug, eventId, type.id),
                          );
                          router.refresh();
                        }}
                      >
                        {t("remove")}
                        <span className="sr-only"> {type.values.name}</span>
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {disabled ? null : (
        <TicketTypeForm
          // Remount after each add so the form starts empty again.
          key={ticketTypes.length}
          title={t("addTitle")}
          currency={currency}
          initial={blank}
          submitLabel={t("add")}
          onSubmit={(values) => createTicketTypeAction(orgSlug, eventId, values)}
          onDone={() => router.refresh()}
        />
      )}
    </div>
  );
}

function TicketTypeForm({
  title,
  currency,
  initial,
  submitLabel,
  onSubmit,
  onDone,
  onCancel,
}: {
  title: string;
  currency: string;
  initial: TicketTypeValues;
  submitLabel: string;
  onSubmit(values: TicketTypeValues): Promise<{ ok: true } | ActionFailure>;
  onDone(): void;
  onCancel?: () => void;
}) {
  const t = useTranslations("events.tickets");
  const tCommon = useTranslations("common");
  const form = useActionForm();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TicketTypeValues, unknown, TicketTypeValues>({
    resolver: zodResolver(ticketTypeSchema) as never,
    defaultValues: initial,
  });
  // Ids are prefixed so several of these forms can be on the page at once.
  const prefix = `tt-${initial.name ? initial.name.replace(/\W+/g, "-") : "new"}`;
  const error = (name: keyof TicketTypeValues) => form.fieldError(name, errors[name]?.message);
  const optional = tCommon("optional");

  const submit = handleSubmit(async (values) => {
    const done = await form.submit(async () => {
      const outcome = await onSubmit(values);
      return outcome.ok ? { ok: true as const, data: true } : outcome;
    });
    if (done) onDone();
  });

  return (
    <section aria-label={title} className="max-w-xl">
      <h2 className="text-ink text-lg font-semibold">{title}</h2>
      <form onSubmit={submit} noValidate className="mt-3 space-y-4">
        {form.formError ? <Alert tone="danger">{form.formError}</Alert> : null}
        <Field id={`${prefix}-name`} label={t("name")} hint={t("nameHint")} error={error("name")}>
          <Input
            {...controlProps(`${prefix}-name`, { error: error("name"), hint: t("nameHint") })}
            {...register("name")}
          />
        </Field>
        <Field
          id={`${prefix}-description`}
          label={t("description")}
          optional={optional}
          error={error("description")}
        >
          <Input
            {...controlProps(`${prefix}-description`, { error: error("description") })}
            {...register("description")}
          />
        </Field>
        <Field
          id={`${prefix}-ageGroup`}
          label={t("ageGroup")}
          hint={t("ageGroupHint")}
          optional={optional}
          error={error("ageGroup")}
        >
          <Input
            maxLength={40}
            {...controlProps(`${prefix}-ageGroup`, {
              hint: t("ageGroupHint"),
              error: error("ageGroup"),
            })}
            {...register("ageGroup")}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id={`${prefix}-price`}
            label={t("price", { currency: currency.toUpperCase() })}
            hint={t("priceHint")}
            error={error("price")}
          >
            <Input
              inputMode="decimal"
              {...controlProps(`${prefix}-price`, { error: error("price"), hint: t("priceHint") })}
              {...register("price")}
            />
          </Field>
          <Field id={`${prefix}-capacity`} label={t("capacity")} error={error("capacity")}>
            <Input
              type="number"
              min={1}
              inputMode="numeric"
              {...controlProps(`${prefix}-capacity`, { error: error("capacity") })}
              {...register("capacity")}
            />
          </Field>
          <label className="bg-surface-muted flex items-start gap-3 rounded-xl p-4 text-sm sm:col-span-2">
            <input type="checkbox" className="mt-1 size-4 shrink-0" {...register("supporter")} />
            <span>
              <strong>{t("supporter")}</strong>
              <span className="text-muted block">{t("supportHint")}</span>
            </span>
          </label>
          <Field
            id={`${prefix}-salesStartAt`}
            label={t("salesStartAt")}
            optional={optional}
            hint={t("salesHint")}
            error={error("salesStartAt")}
          >
            <Input
              type="datetime-local"
              {...controlProps(`${prefix}-salesStartAt`, {
                error: error("salesStartAt"),
                hint: t("salesHint"),
              })}
              {...register("salesStartAt")}
            />
          </Field>
          <Field
            id={`${prefix}-salesEndAt`}
            label={t("salesEndAt")}
            optional={optional}
            error={error("salesEndAt")}
          >
            <Input
              type="datetime-local"
              {...controlProps(`${prefix}-salesEndAt`, { error: error("salesEndAt") })}
              {...register("salesEndAt")}
            />
          </Field>
          <Field
            id={`${prefix}-maxPerOrder`}
            label={t("maxPerOrder")}
            optional={optional}
            error={error("maxPerOrder")}
          >
            <Input
              type="number"
              min={1}
              max={50}
              inputMode="numeric"
              {...controlProps(`${prefix}-maxPerOrder`, { error: error("maxPerOrder") })}
              {...register("maxPerOrder")}
            />
          </Field>
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={isSubmitting}>
            {submitLabel}
          </Button>
          {onCancel ? (
            <Button variant="ghost" onClick={onCancel}>
              {t("cancel")}
            </Button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
