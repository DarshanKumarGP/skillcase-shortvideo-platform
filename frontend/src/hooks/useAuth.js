import { useSelector, useDispatch } from "react-redux";
import { useEffect } from "react";
import { fetchCurrentUser, logout as logoutAction } from "../redux/slices/authSlice";

/**
 * Convenience hook exposing auth state plus a logout helper.
 * Also restores the session on first mount if a token is stored.
 */
export function useAuth() {
  const dispatch = useDispatch();
  const { user, token, status, error } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token && !user && status !== "loading") {
      dispatch(fetchCurrentUser());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user]);

  const logout = () => dispatch(logoutAction());

  return {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    status,
    error,
    logout,
  };
}
