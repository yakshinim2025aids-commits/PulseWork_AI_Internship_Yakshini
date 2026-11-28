import { env } from "../config/env.js";

export default function Navbar({ onMenu, onNewTask, search, onSearch, page, workspaceName }) {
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
      <div className="avatar" title="Signed-in user">AK</div>
    </header>
  );
}
