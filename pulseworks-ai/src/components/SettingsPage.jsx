import { useState } from "react";
import { fetchSampleUsers, SAMPLE_USERS_URL } from "../services/externalApi.js";

export default function SettingsPage({ settings, onSave }) {
  const [draft, setDraft] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [apiState, setApiState] = useState({ status: "idle", users: [], error: "" });

  const update = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const testApi = async () => {
    setApiState({ status: "loading", users: [], error: "" });
    try {
      const users = await fetchSampleUsers();
      setApiState({ status: "success", users, error: "" });
    } catch (error) {
      setApiState({ status: "error", users: [], error: error.message || "Unable to connect to the sample API." });
    }
  };

  const save = (event) => {
    event.preventDefault();
    onSave({ ...draft, workspaceName: draft.workspaceName.trim(), email: draft.email.trim() });
    setSaved(true);
  };

  return (
    <>
      <section className="page-heading">
        <div><p className="eyebrow">Make it yours</p><h1>Settings</h1><p className="page-subtitle">Manage your workspace preferences and integrations.</p></div>
      </section>

      <form className="settings-layout" onSubmit={save}>
        <section className="settings-card">
          <div className="settings-card-heading"><span className="settings-symbol">⌂</span><div><h2>Workspace profile</h2><p>Update how your workspace appears to the team.</p></div></div>
          <label className="setting-field"><span>Workspace name</span><input value={draft.workspaceName} onChange={(event) => update("workspaceName", event.target.value)} maxLength={60} required /></label>
          <label className="setting-field"><span>Workspace email</span><input type="email" value={draft.email} onChange={(event) => update("email", event.target.value)} maxLength={254} required /></label>
          <label className="toggle-row"><span><strong>Weekly activity summary</strong><small>Get a summary of task progress each Monday.</small></span><input type="checkbox" checked={draft.weeklySummary} onChange={(event) => update("weeklySummary", event.target.checked)} /></label>
          <div className="settings-actions">
            {saved && <span className="save-confirmation" role="status">✓ Preferences saved for this session</span>}
            <button type="submit" className="btn btn-primary">Save preferences</button>
          </div>
        </section>

        <section className="settings-card integration-card">
          <div className="settings-card-heading"><span className="settings-symbol integration-symbol">↗</span><div><h2>External API connection</h2><p>Try a public sample endpoint. No account or API key required.</p></div></div>
          <div className="api-endpoint"><span className="connection-indicator" /><div><small>GET endpoint</small><code>{SAMPLE_USERS_URL}</code></div></div>
          <div className="api-safety"><strong>Safe by default</strong><span>HTTPS · read-only · credentials omitted · 8 second timeout · response schema and size validated</span></div>
          <button type="button" className="btn api-button" onClick={testApi} disabled={apiState.status === "loading"}>
            {apiState.status === "loading" ? <><span className="button-spinner" /> Connecting…</> : apiState.status === "success" ? "Refresh sample data" : "Test connection"}
          </button>
          {apiState.status === "error" && <p className="api-error" role="alert">{apiState.error}</p>}
          {apiState.status === "success" && <div className="api-result" role="status">
            <div className="api-result-heading"><strong>Connected successfully</strong><span>{apiState.users.length} sample profiles</span></div>
            <ul>{apiState.users.map((user) => <li key={user.id}><span className="owner-avatar">{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><span><strong>{user.name}</strong><small>{user.email}</small></span><em>{user.company?.name || "Sample user"}</em></li>)}</ul>
          </div>}
          <p className="api-note">Sample data is shown for connection testing only and is not stored or used as workspace task data.</p>
        </section>
      </form>
    </>
  );
}
