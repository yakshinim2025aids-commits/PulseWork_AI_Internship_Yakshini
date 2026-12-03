import { useState } from "react";

export default function AuthPage({ error, onAuthenticate, onClearError }) {
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = {
      email: form.get("email"),
      password: form.get("password"),
    };
    if (mode === "register") credentials.name = form.get("name");

    setBusy(true);
    try {
      await onAuthenticate(mode, credentials);
    } finally {
      setBusy(false);
    }
  };

  const toggleMode = () => {
    onClearError();
    setMode((current) => current === "login" ? "register" : "login");
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="brand auth-brand">
          <span className="brand-mark">P</span>
          <div className="brand-copy">
            <span>PulseWorks AI</span>
            <small>Team workspace</small>
          </div>
        </div>
        <h1 id="auth-title">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="auth-intro">
          {mode === "login"
            ? "Sign in to continue to your team workspace."
            : "Create a member account to join your team workspace."}
        </p>
        {error && <div className="api-error-banner" role="alert">{error}</div>}
        <form className="form" onSubmit={submit}>
          {mode === "register" && (
            <label className="field">
              <span>Name</span>
              <input name="name" autoComplete="name" required minLength={2} maxLength={100} />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="email" required maxLength={254} />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              name="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={mode === "register" ? 8 : 1}
              maxLength={128}
            />
          </label>
          <button className="btn btn-primary auth-submit" type="submit" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className="auth-toggle">
          {mode === "login" ? "New to PulseWorks?" : "Already have an account?"}{" "}
          <button type="button" onClick={toggleMode} disabled={busy}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </section>
    </main>
  );
}
