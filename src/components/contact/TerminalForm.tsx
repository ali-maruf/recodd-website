"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { useContent } from "@/components/ContentProvider";
import { submitEnquiry } from "@/app/(site)/contact/actions";
import { initialState, type EnquiryState } from "@/lib/enquiry";
import MagneticButton from "@/components/MagneticButton";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { publicEmail } from "@/lib/contact-details";
import { play } from "@/lib/sfx";

function Field({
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
    <p className="terminal-field">
      <label htmlFor={id} className="t-label block text-voltage-yellow">
        <span aria-hidden="true">&gt;</span> {label}
        {!required && <span className="text-paper/55"> (OPTIONAL)</span>}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : undefined}
        className="terminal-input"
      />
      {error && (
        <span id={`${id}-err`} className="t-label mt-2 block text-signal-red" role="alert">
          ! {error}
        </span>
      )}
    </p>
  );
}

function Select({
  label,
  name,
  options,
  error,
  defaultValue,
  placeholder,
}: {
  label: string;
  name: string;
  options: string[];
  error?: string;
  defaultValue?: string;
  placeholder: string;
}) {
  const id = useId();
  return (
    <p className="terminal-field">
      <label htmlFor={id} className="t-label block text-voltage-yellow">
        <span aria-hidden="true">&gt;</span> {label}
      </label>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue ?? ""}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : undefined}
        className="terminal-input terminal-select"
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {error && (
        <span id={`${id}-err`} className="t-label mt-2 block text-signal-red" role="alert">
          ! {error}
        </span>
      )}
    </p>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <MagneticButton type="submit" variant="red" disabled={pending}>
      {pending ? "SENDING…" : "SEND ENQUIRY"}
    </MagneticButton>
  );
}

/** Which fields look complete, by the same rules the server checks. */
export type FieldProgress = Record<string, boolean>;
function progressOf(form: HTMLFormElement): FieldProgress {
  const v = (k: string) => String(new FormData(form).get(k) ?? "").trim();
  return {
    name: v("name").length >= 2,
    business: v("business").length >= 2,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email")),
    phone: /^[+()\d\s-]{8,20}$/.test(v("phone")),
    web: v("web").length > 2,
    suburb: v("suburb").length >= 2,
    state: Boolean(v("state")),
    industry: Boolean(v("industry")),
    need: Boolean(v("need")),
    budget: Boolean(v("budget")),
    promote: v("promote").length >= 10,
  };
}

export default function TerminalForm({ onProgress }: { onProgress?: (p: FieldProgress) => void } = {}) {
  const content = useContent();
  const [state, formAction] = useActionState<EnquiryState, FormData>(
    submitEnquiry,
    initialState
  );
  const [flash, setFlash] = useState(false);
  const [presetNeed, setPresetNeed] = useState("");
  const reduced = useReducedMotion();

  // A link such as /contact?need=video arrives with that need already chosen.
  // Read after mount: the page itself is static.
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("need");
    if (want !== "video") return;
    const match = content.contact.needs.find((n) => /video/i.test(n) && !/website/i.test(n));
    if (match) setPresetNeed(match);
  }, [content.contact.needs]);
  const email = publicEmail(content.site);

  // The success sound plays only once the server has accepted the enquiry.
  useEffect(() => {
    if (state.status === "success") play("success");
  }, [state.status]);

  // Red REC flash on a successful transmission.
  useEffect(() => {
    if (state.status !== "success" || reduced) return;
    setFlash(true);
    const t = window.setTimeout(() => setFlash(false), 480);
    return () => window.clearTimeout(t);
  }, [state.status, reduced]);

  if (state.status === "success") {
    return (
      <div className="relative">
        {flash && (
          <span
            className="pointer-events-none fixed inset-0 z-[95] bg-signal-red"
            style={{ animation: "rec-flash 0.48s steps(3) forwards" }}
            aria-hidden="true"
          />
        )}
        <div
          className="border-[3px] border-voltage-yellow p-8 md:p-12"
          role="status"
          aria-live="polite"
        >
          <p className="t-label flex items-center gap-3 text-signal-red">
            <span className="rec-dot block h-3 w-3 bg-signal-red" />
            ENQUIRY SENT
          </p>
          <p
            className="t-display mt-6 text-voltage-yellow"
            style={{ fontSize: "clamp(1.4rem, 3.4vw, 3rem)" }}
          >
            {state.message}
          </p>
          <p className="t-body mt-6 max-w-md text-paper/70">
            We reply to the email address you gave us, so check your inbox, including spam.
            {email && (
              <>
                {" "}
                If it is urgent, email{" "}
                <a href={`mailto:${email}`} className="text-voltage-yellow underline" data-cursor="link">
                  {email}
                </a>
                .
              </>
            )}
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      noValidate
      className="terminal relative"
      onInput={(e) => onProgress?.(progressOf(e.currentTarget))}
      onChange={(e) => onProgress?.(progressOf(e.currentTarget))}
    >
      <div className="mb-10 flex items-center gap-3 border-b-[3px] border-paper/20 pb-5">
        <span className="rec-dot block h-3 w-3 bg-signal-red" />
        <span className="t-label text-paper/50">REC-ODD / ENQUIRY / v1.0</span>
        <span
          className="block-cursor ml-1 inline-block h-4 w-2.5 bg-voltage-yellow"
          aria-hidden="true"
        />
      </div>

      <div aria-live="polite">
        {state.status === "error" && (
          <p
            className="t-label mb-8 border-[3px] border-signal-red p-4 text-signal-red"
            role="alert"
          >
            {state.message}
          </p>
        )}
      </div>

      {/* Honeypot: hidden from people, irresistible to bots. */}
      <input
        type="text"
        name="company_website_url"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-px w-px opacity-0"
      />

      <div className="grid gap-8 md:grid-cols-2">
        <Field
          label="YOUR NAME"
          name="name"
          autoComplete="name"
          placeholder="Your name"
          error={state.errors.name}
          defaultValue={state.values.name}
        />
        <Field
          label="BUSINESS NAME"
          name="business"
          autoComplete="organization"
          placeholder="Your business"
          error={state.errors.business}
          defaultValue={state.values.business}
        />
        <Field
          label="EMAIL"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@business.com.au"
          error={state.errors.email}
          defaultValue={state.values.email}
        />
        <Field
          label="PHONE"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="04xx xxx xxx"
          required={false}
          error={state.errors.phone}
          defaultValue={state.values.phone}
        />
        <Field
          label="WEBSITE OR INSTAGRAM"
          name="web"
          required={false}
          placeholder="@yourhandle or yoursite.com.au"
          error={state.errors.web}
          defaultValue={state.values.web}
        />
        <Field
          label="SUBURB"
          name="suburb"
          autoComplete="address-level2"
          placeholder="Your suburb"
          error={state.errors.suburb}
          defaultValue={state.values.suburb}
        />
        <Select
          label="STATE"
          name="state"
          options={content.contact.states}
          placeholder="SELECT STATE"
          error={state.errors.state}
          defaultValue={state.values.state}
        />
        <Select
          label="INDUSTRY"
          name="industry"
          options={content.contact.industries}
          placeholder="SELECT INDUSTRY"
          error={state.errors.industry}
          defaultValue={state.values.industry}
        />
        <Select
          label="WHAT DO YOU NEED?"
          name="need"
          options={content.contact.needs}
          placeholder="SELECT ONE"
          error={state.errors.need}
          key={presetNeed}
          defaultValue={state.values.need || presetNeed}
        />
        <Select
          label={content.contact.budgetLabel}
          name="budget"
          options={content.contact.budgets}
          placeholder="SELECT BUDGET BAND"
          error={state.errors.budget}
          defaultValue={state.values.budget}
        />
      </div>

      <p className="terminal-field mt-8">
        <label htmlFor="promote" className="t-label block text-voltage-yellow">
          <span aria-hidden="true">&gt;</span> {content.contact.messageLabel}
        </label>
        <textarea
          id="promote"
          name="promote"
          rows={4}
          required
          defaultValue={state.values.promote}
          placeholder="What the business does, and what you want the site or content to do."
          aria-invalid={Boolean(state.errors.promote)}
          aria-describedby={state.errors.promote ? "promote-err" : undefined}
          className="terminal-input resize-y"
        />
        {state.errors.promote && (
          <span id="promote-err" className="t-label mt-2 block text-signal-red" role="alert">
            ! {state.errors.promote}
          </span>
        )}
      </p>

      <div className="mt-12 flex flex-wrap items-center gap-6">
        <SubmitButton />
        <span className="t-label text-paper/55">
          WE REPLY WITHIN ONE AUSTRALIAN BUSINESS DAY
        </span>
      </div>

      <style>{`
        .terminal-input {
          width: 100%;
          background: transparent;
          border: 0;
          border-bottom: 3px solid rgba(250, 250, 250, 0.45);
          color: var(--color-paper);
          font-family: var(--font-mono);
          font-size: 1rem;
          letter-spacing: 0.02em;
          padding: 12px 2px;
          margin-top: 10px;
          transition: border-color 0.15s linear, background-color 0.2s linear;
        }
        .terminal-input::placeholder { color: rgba(250, 250, 250, 0.4); }
        .terminal-input:focus {
          outline: 3px solid var(--color-voltage-yellow);
          outline-offset: 2px;
          border-bottom-color: var(--color-voltage-yellow);
          /* The underline fills yellow on focus. */
          background: linear-gradient(to top, rgba(255, 232, 0, 0.14), transparent 55%);
        }
        .terminal-input[aria-invalid="true"] { border-bottom-color: var(--color-signal-red); }
        .terminal-select {
          appearance: none;
          text-transform: uppercase;
          /* 16px: anything smaller makes iOS zoom the page on focus. */
          font-size: 1rem;
          letter-spacing: 0.06em;
        }
        .terminal-select option { background: var(--color-void); color: var(--color-paper); }
      `}</style>
    </form>
  );
}
