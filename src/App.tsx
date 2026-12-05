import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./authContext";
import Navbar from "./components/Navbar";
import "./App.css";

// Each page loads only when it's first visited, so the sign-in screen doesn't download the board code.
const LoginPage = lazy(() => import("./pages/LoginPage"));
const BoardsPage = lazy(() => import("./pages/BoardsPage"));
const BoardPage = lazy(() => import("./pages/BoardPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));

const pageLoading = <p className="loading page-loading">Loading…</p>;

function RequireAuth() {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return pageLoading;
  if (!session)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function AppLayout() {
  return (
    <div className="app">
      <Navbar />
      <Outlet />
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={pageLoading}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/boards" element={<BoardsPage />} />
            <Route path="/boards/:boardId" element={<BoardPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/boards" replace />} />
      </Routes>
    </Suspense>
  );
}
