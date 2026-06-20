import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { loginUser, clearAuthError } from "../redux/slices/authSlice";

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { status, error } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ email: "", password: "" });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (error) dispatch(clearAuthError());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await dispatch(loginUser(form));
    if (result.meta.requestStatus === "fulfilled") {
      navigate("/");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Loopline</h1>
        <p style={styles.subtitle}>Log in to keep scrolling.</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label} htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={handleChange}
            style={styles.input}
            placeholder="you@example.com"
          />

          <label style={styles.label} htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={handleChange}
            style={styles.input}
            placeholder="••••••••"
          />

          {error && <p style={styles.error}>{error}</p>}

          <button type="submit" style={styles.button} disabled={status === "loading"}>
            {status === "loading" ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p style={styles.footerText}>
          New here?{" "}
          <Link to="/register" style={styles.link}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "var(--color-stage)",
    padding: "var(--space-5)",
  },
  card: {
    width: "100%",
    maxWidth: 380,
    background: "var(--color-surface)",
    borderRadius: "var(--radius-lg)",
    padding: "var(--space-6)",
    boxShadow: "var(--shadow-soft)",
    border: "1px solid var(--color-line)",
  },
  title: {
    fontFamily: "var(--font-display)",
    fontSize: 32,
    margin: 0,
    color: "var(--color-ink)",
  },
  subtitle: {
    color: "var(--color-ink-muted)",
    marginTop: "var(--space-2)",
    marginBottom: "var(--space-6)",
    fontSize: 14,
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-2)",
  },
  label: {
    fontSize: 13,
    color: "var(--color-ink-muted)",
    marginTop: "var(--space-3)",
  },
  input: {
    background: "var(--color-surface-raised)",
    border: "1px solid var(--color-line)",
    borderRadius: "var(--radius-sm)",
    padding: "12px 14px",
    color: "var(--color-ink)",
    fontSize: 15,
  },
  error: {
    color: "var(--color-danger)",
    fontSize: 13,
    margin: "var(--space-2) 0 0",
  },
  button: {
    marginTop: "var(--space-5)",
    background: "var(--color-ember)",
    color: "#fff",
    border: "none",
    borderRadius: "var(--radius-pill)",
    padding: "14px",
    fontSize: 15,
    fontWeight: 600,
  },
  footerText: {
    marginTop: "var(--space-5)",
    fontSize: 14,
    color: "var(--color-ink-muted)",
    textAlign: "center",
  },
  link: {
    color: "var(--color-ember)",
    fontWeight: 600,
  },
};
