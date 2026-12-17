"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { loginAction, type LoginState } from "../actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full border-2 border-voltage-yellow bg-voltage-yellow px-4 py-3 font-mono text-xs uppercase tracking-[0.15em] text-void transition-colors hover:bg-paper hover:border-paper disabled:opacity-50"
    >
      {pending ? "CHECKING…" : "SIGN IN"}
    </button>
  );
}

export default function LoginForm({ next, configured }: { next: string; configured: boolean }) {
  const [state, action] = useActionState<LoginState, FormData>(loginAction, { error: "" });

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">Password</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          autoFocus
          required
          disabled={!configured}
          className="w-full border-2 border-paper/20 bg-void px-3 py-3 text-paper outline-none focus:border-voltage-yellow"
        />
      </label>
      {(state.error || !configured) && (
        <p role="alert" className="border-2 border-signal-red p-3 text-xs text-signal-red">
          {state.error || "No admin password is set. Add ADMIN_PASSWORD to .env.local and restart the server."}
        </p>
      )}
      <Submit />
    </form>
  );
}
