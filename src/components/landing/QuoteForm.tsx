"use client";

import { useActionState, useEffect, useId } from "react";
import { play } from "@/lib/sfx";
import { useFormStatus } from "react-dom";
import { submitQuote } from "@/app/(landing)/book/actions";
import { useContent } from "@/components/ContentProvider";
import { initialQuoteState, type QuoteState } from "@/lib/quote";
import { publicEmail, publicPhone } from "@/lib/contact-details";

// Garden styling: see ".garden" in globals.css.
const field = "g-input";

function Error({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <span id={id} role="alert" className="mt-2 flex items-start gap-2 text-base font-semibold text-[#b3201a]">
      <span aria-hidden="true">!</span>
      {children}
    </span>
  );
}

function Text({
  label,
  name,
  error,
  defaultValue,
  type = "text",
  placeholder,
  autoComplete,
  required = true,
}: {
  label: string;
  name: string;
  error?: string;
  defaultValue?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  const id = useId();
  return (
    <p className="flex flex-col">
      <label htmlFor={id} className="g-pixel mb-2 text-lg">
        {label}
        {!required && <span className="ml-2 font-[family-name:var(--font-body)] text-base font-normal text-[var(--g-ink-soft)]">(optional)</span>}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        inputMode={type === "tel" ? "tel" : type === "email" ? "email" : undefined}
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : undefined}
        className={field}
      />
      {error && <Error id={`${id}-err`}>{error}</Error>}
    </p>
  );
}

function Choice({
  label,
  name,
  options,
  error,
  defaultValue,
  placeholder,
  required = true,
}: {
  label: string;
  name: string;
  options: string[];
  error?: string;
  defaultValue?: string;
  placeholder: string;
  required?: boolean;
}) {
  const id = useId();
  return (
    <p className="flex flex-col">
      <label htmlFor={id} className="g-pixel mb-2 text-lg">
        {label}
        {!required && <span className="ml-2 font-[family-name:var(--font-body)] text-base font-normal text-[var(--g-ink-soft)]">(optional)</span>}
      </label>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue ?? ""}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : undefined}
        className={field}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {error && <Error id={`${id}-err`}>{error}</Error>}
    </p>
  );
}

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="g-btn w-full"
    >
      {pending ? "Sending…" : label}
    </button>
  );
}

/** The one thing this page exists to do. Short, large, forgiving. */
export default function QuoteForm() {
  const { landing, site } = useContent();
  const [state, action] = useActionState<QuoteState, FormData>(submitQuote, initialQuoteState);

  // The success sound plays only once the server has accepted the enquiry.
  useEffect(() => {
    if (state.status === "success") play("success");
  }, [state.status]);

  const phone = publicPhone(site);
  const email = publicEmail(site);
  const urgent = [phone && `call ${phone.label}`, email && `email ${email}`].filter(Boolean).join(" or ");

  if (state.status === "success") {
    return (
      <div className="g-item g-item-best" role="status" aria-live="polite">
        <p className="g-small text-[var(--g-leaf)]" aria-hidden="true">
          ★ Quest accepted
        </p>
        <p className="g-pixel mt-3 text-2xl md:text-3xl">{state.message}</p>
        <p className="mt-4 text-lg text-[var(--g-ink-soft)]">
          We reply to the email address you gave us, so keep an eye on your inbox, including spam.
          {urgent && ` If it is urgent, ${urgent}.`}
        </p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="flex flex-col gap-6">
      {state.status === "error" && state.message && (
        <p role="alert" className="border-[3px] border-[#b3201a] bg-white p-4 text-lg font-semibold text-[#b3201a]">
          {state.message}
        </p>
      )}

      {/* Hidden from people; bots fill it in. */}
      <input
        type="text"
        name="company_website_url"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-px w-px opacity-0"
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <Text label="Your name" name="name" autoComplete="name" placeholder="Your name" error={state.errors.name} defaultValue={state.values.name} />
        <Text label="Business name" name="business" autoComplete="organization" placeholder="Your business" error={state.errors.business} defaultValue={state.values.business} />
        <Text label="Email" name="email" type="email" autoComplete="email" placeholder="you@business.com.au" error={state.errors.email} defaultValue={state.values.email} />
        <Text label="Phone" name="phone" type="tel" autoComplete="tel" placeholder="04xx xxx xxx" required={false} error={state.errors.phone} defaultValue={state.values.phone} />
        <Text label="Suburb" name="suburb" autoComplete="address-level2" placeholder="Your suburb" error={state.errors.suburb} defaultValue={state.values.suburb} />
        <Choice label="What do you need?" name="need" options={landing.form.needs} placeholder="Choose one" error={state.errors.need} defaultValue={state.values.need} />
        <div className="sm:col-span-2">
          <Choice
            label={landing.form.budgetLabel}
            name="budget"
            options={landing.form.budgets}
            placeholder="Choose a range"
            required={false}
            error={state.errors.budget}
            defaultValue={state.values.budget}
          />
        </div>
      </div>

      <p className="flex flex-col">
        <label htmlFor="quote-message" className="g-pixel mb-2 text-lg">
          {landing.form.messageLabel} <span className="ml-2 font-[family-name:var(--font-body)] text-base font-normal text-[var(--g-ink-soft)]">(optional)</span>
        </label>
        <textarea
          id="quote-message"
          name="promote"
          rows={3}
          defaultValue={state.values.promote}
          placeholder="What the business does, and what you want people to do on the site."
          className={`${field} resize-y`}
        />
      </p>

      <Submit label={landing.form.submit} />
      <p className="text-base text-[var(--g-ink-soft)]">{landing.cta.reassurance}</p>
    </form>
  );
}
