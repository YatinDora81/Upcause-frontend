export type ClassValue = string | false | null | undefined;

/**
 * Joins truthy class names with a single space.
 *
 * Deliberately not `clsx`: every call site in this codebase passes flat strings and
 * conditionals, so the object/array/nested forms would only be dead weight (§8.1).
 */
export const cx = (...parts: readonly ClassValue[]): string =>
  parts.filter((part): part is string => typeof part === "string" && part !== "").join(" ");
