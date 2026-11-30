import { describe, expect, it } from "vitest";
import axios from "axios";
import { getErrorMessage } from "./errors";

function axiosError(data: unknown, message = "Request failed with status code 409") {
  const error = new Error(message) as Error & { isAxiosError: true; response: unknown };
  error.isAxiosError = true;
  error.response = { data, status: 409 };
  return error;
}

describe("getErrorMessage", () => {
  it("returns a plain string error from the API", () => {
    const err = axiosError({ error: "A record with that email already exists" });
    expect(axios.isAxiosError(err)).toBe(true);
    expect(getErrorMessage(err)).toBe("A record with that email already exists");
  });

  it("joins zod validation issue messages into one string", () => {
    const err = axiosError({
      error: [
        { message: "Name is required", path: ["name"] },
        { message: "Invalid email", path: ["email"] },
      ],
    });
    expect(getErrorMessage(err)).toBe("Name is required, Invalid email");
  });

  it("falls back to the axios error message when the response has no error field", () => {
    const err = axiosError(undefined, "Network Error");
    expect(getErrorMessage(err)).toBe("Network Error");
  });

  it("uses the provided fallback for non-axios errors", () => {
    expect(getErrorMessage(new Error("boom"), "Could not save")).toBe("boom");
    expect(getErrorMessage("just a string", "Could not save")).toBe("Could not save");
  });
});
