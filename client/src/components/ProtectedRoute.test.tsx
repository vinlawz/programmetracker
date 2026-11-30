import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { useAuth } from "../context/AuthContext";
import type { AuthUser } from "../types";

vi.mock("../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

function renderWithRoute(allow: AuthUser["role"][]) {
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/portal" element={<div>Student portal</div>} />
        <Route element={<ProtectedRoute allow={allow} />}>
          <Route path="/admin" element={<div>Admin home</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedRoute", () => {
  it("renders nothing while auth state is loading", () => {
    mockedUseAuth.mockReturnValue({ user: null, loading: true, login: vi.fn(), logout: vi.fn() });
    const { container } = renderWithRoute(["ADMIN"]);
    expect(container).toBeEmptyDOMElement();
  });

  it("redirects to /login when there is no user", () => {
    mockedUseAuth.mockReturnValue({ user: null, loading: false, login: vi.fn(), logout: vi.fn() });
    renderWithRoute(["ADMIN"]);
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("redirects a student away from an admin-only route", () => {
    mockedUseAuth.mockReturnValue({
      user: { id: "1", email: "jane@test.com", role: "STUDENT" },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    renderWithRoute(["ADMIN"]);
    expect(screen.getByText("Student portal")).toBeInTheDocument();
  });

  it("renders the nested route when the user's role is allowed", () => {
    mockedUseAuth.mockReturnValue({
      user: { id: "1", email: "admin@test.com", role: "ADMIN" },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    renderWithRoute(["ADMIN"]);
    expect(screen.getByText("Admin home")).toBeInTheDocument();
  });
});
