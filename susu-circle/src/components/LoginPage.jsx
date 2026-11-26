import { useState } from "react";
import { useAuth } from "../hooks/useAuth.js";

export default function LoginPage({ onSuccess, onBrowsePublic }) {
  const { login, register, clearError } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    clearError();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      if (mode === "register") {
        await register({ name, email, password });
      } else {
        await login({ email, password });
      }
      setPassword("");
      onSuccess?.();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-layout" aria-label="Account sign in">
      <div className="card auth-card">
        <p className="eyebrow">ACCOUNT ACCESS</p>
        <h1>{mode === "login" ? "Sign in to Susu Circle" : "Create your account"}</h1>
        <p className="muted">
          {mode === "login"
            ? "Log in to create groups, manage members, and update or delete circles you own."
            : "Register with your email and password. Passwords are stored securely as hashes."}
        </p>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("login")}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={mode === "register" ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        <form className="stacked-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <label>
              Full name
              <input
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ama Mensah"
                required
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ama@susu.test"
              required
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={6}
              placeholder="At least 6 characters"
              required
            />
          </label>

          {error && (
            <p className="notice error-notice" role="alert">
              {error}
            </p>
          )}

          <div className="auth-actions">
            <button type="submit" disabled={submitting}>
              {submitting
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                  ? "Log in"
                  : "Create account"}
            </button>
            <button
              type="button"
              className="button-secondary"
              onClick={onBrowsePublic}
            >
              Browse public circles
            </button>
          </div>
        </form>

        <div className="demo-accounts">
          <strong>Saved in MongoDB</strong>
          <p className="muted">
            First time here? Switch to <strong>Register</strong> to create your
            account. Your users, circles, members, and contributions stay saved
            across server restarts.
          </p>
        </div>
      </div>
    </section>
  );
}
