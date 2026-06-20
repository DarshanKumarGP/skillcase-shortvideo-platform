import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

/**
 * Redirects to /login if there's no valid session.
 * While the session restore request is in flight, render nothing
 * (avoids a flash redirect to /login before the token check resolves).
 */
export default function ProtectedRoute({ children }) {
  const { token, user, status } = useAuth();

  if (token && !user && status === "loading") {
    return null;
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
