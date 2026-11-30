import axios from "axios";

// Extracts a human-readable message from an API error response.
// Server errors are either a plain string (e.g. "A record with that email already exists")
// or an array of zod validation issues (e.g. [{ message: "...", path: [...] }, ...]).
export function getErrorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: unknown } | undefined;
    const apiError = data?.error;
    if (typeof apiError === "string") return apiError;
    if (Array.isArray(apiError)) {
      const messages = apiError
        .map((issue) => (typeof issue === "object" && issue && "message" in issue ? String(issue.message) : null))
        .filter((m): m is string => Boolean(m));
      if (messages.length) return messages.join(", ");
    }
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
