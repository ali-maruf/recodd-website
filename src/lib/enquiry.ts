/**
 * Shared enquiry types and constants.
 * These live outside actions.ts because a "use server" module may only
 * export async functions — anything else is stripped on the client.
 */
export type FieldName =
  | "name"
  | "email"
  | "phone"
  | "business"
  | "web"
  | "suburb"
  | "state"
  | "industry"
  | "budget"
  | "need"
  | "promote";

export type EnquiryState = {
  status: "idle" | "success" | "error";
  message: string;
  errors: Partial<Record<FieldName, string>>;
  values: Partial<Record<FieldName, string>>;
};

export const initialState: EnquiryState = {
  status: "idle",
  message: "",
  errors: {},
  values: {},
};
