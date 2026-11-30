import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { LoginPage } from "./LoginPage";
import { useAuth } from "../context/AuthContext";
import type { AuthUser } from "../types";

vi.mock("../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

function renderLoginPage() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<div>Admin home</div>} />
        <Route path="/portal" element={<div>Student portal</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("LoginPage", () => {
  it("navigates to /admin after a successful admin login", async () => {
    const login = vi.fn<(email: string, password: string) => Promise<AuthUser>>().mockResolvedValue({
      id: "1",
      email: "admin@test.com",
      role: "ADMIN",
    });
    mockedUseAuth.mockReturnValue({ user: null, loading: false, login, logout: vi.fn() });

    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText("Email"), "admin@test.com");
    await user.type(screen.getByLabelText("Password"), "ChangeMe123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(login).toHaveBeenCalledWith("admin@test.com", "ChangeMe123!");
    await waitFor(() => expect(screen.getByText("Admin home")).toBeInTheDocument());
  });

  it("shows an error message when login fails", async () => {
    const login = vi.fn().mockRejectedValue(new Error("Invalid credentials"));
    mockedUseAuth.mockReturnValue({ user: null, loading: false, login, logout: vi.fn() });

    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText("Email"), "admin@test.com");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Invalid email or password")).toBeInTheDocument();
    // Should stay on the login page, not navigate away.
    expect(screen.queryByText("Admin home")).not.toBeInTheDocument();
  });
});
