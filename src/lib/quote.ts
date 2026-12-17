/**
 * Shared types for the landing page enquiry. Kept out of actions.ts
 * because a "use server" module may only export async functions.
 */
export type QuoteField =
  | "name"
  | "business"
  | "email"
  | "phone"
  | "suburb"
  | "need"
  | "budget"
  | "promote";

export type QuoteState = {
  status: "idle" | "success" | "error";
  message: string;
  errors: Partial<Record<QuoteField, string>>;
  values: Partial<Record<QuoteField, string>>;
};

export const initialQuoteState: QuoteState = {
  status: "idle",
  message: "",
  errors: {},
  values: {},
};
