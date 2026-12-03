import { env } from "../config/env.js";

export default function Navbar({ onMenu, onNewTask, onLogout, search, onSearch, page, user, workspaceName }) {
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <header className="navbar">
      <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Open menu">
        ☰
      </button>
      <div className="brand">
        <span className="brand-mark">P</span>
        <div className="brand-copy">
          <span>{env.appName}</span>
          <small>{workspaceName}</small>
        </div>
      </div>
      {page === "tasks" ? (
        <label className="search-wrap">
          <span aria-hidden="true">⌕</span>
          <input
            className="search"
            type="search"
            placeholder="Search tasks or teammates..."
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            aria-label="Search tasks"
          />
        </label>
      ) : <div className="navbar-spacer" />}
      {page === "tasks" && <button className="btn btn-primary" onClick={onNewTask}>New task</button>}
      <div className="account-meta">
        <span>{user.name}</span>
        <small>{user.role}</small>
      </div>
      <div className="avatar" title={user.name}>{initials}</div>
      <button className="btn logout-button" type="button" onClick={onLogout}>Sign out</button>
    </header>
  );
}
