import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Layout } from "./components/Layout";
import { LoginPage } from "./pages/LoginPage";
import { AdminHome } from "./pages/admin/AdminHome";
import { ProgrammeDetail } from "./pages/admin/ProgrammeDetail";
import { CohortDetail } from "./pages/admin/CohortDetail";
import { StudentPortal } from "./pages/student/StudentPortal";

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "ADMIN" ? "/admin" : "/portal"} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<Layout />}>
            <Route path="/" element={<HomeRedirect />} />

            <Route element={<ProtectedRoute allow={["ADMIN"]} />}>
              <Route path="/admin" element={<AdminHome />} />
              <Route path="/admin/programmes/:programmeId" element={<ProgrammeDetail />} />
              <Route path="/admin/cohorts/:cohortId" element={<CohortDetail />} />
            </Route>

            <Route element={<ProtectedRoute allow={["STUDENT"]} />}>
              <Route path="/portal" element={<StudentPortal />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
