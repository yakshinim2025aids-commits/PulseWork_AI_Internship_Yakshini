const PAGES = [
  { key: "tasks", label: "Tasks", icon: "▤" },
  { key: "messages", label: "Messages", icon: "✉" },
  { key: "analytics", label: "Analytics", icon: "▥" },
  { key: "settings", label: "Settings", icon: "⚙" },
];

const FILTERS = [
  { key: "all", label: "All tasks" },
  { key: "todo", label: "To do" },
  { key: "in-progress", label: "In progress" },
  { key: "done", label: "Completed" },
];

export default function Sidebar({ open, page, filter, counts, workspaceName, onSelectPage, onSelectFilter, onClose }) {
  return (
    <>
      <div className={`scrim ${open ? "show" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${open ? "open" : ""}`} aria-label="Workspace navigation">
        <p className="side-title">Workspace</p>
        <nav className="page-nav" aria-label="Workspace pages">
          {PAGES.map((it) => (
            <button
              key={it.key}
              className={`side-item page-item ${page === it.key ? "active" : ""}`}
              aria-current={page === it.key ? "page" : undefined}
              onClick={() => {
                onSelectPage(it.key);
                onClose();
              }}
            >
              <span className="nav-icon" aria-hidden="true">{it.icon}</span>
              <span>{it.label}</span>
            </button>
          ))}
        </nav>
        {page === "tasks" && (
          <>
            <p className="side-title filter-title">Task views</p>
            <nav aria-label="Task filters">
              {FILTERS.map((item) => (
                <button
                  key={item.key}
                  className={`side-item filter-item ${filter === item.key ? "active" : ""}`}
                  aria-current={filter === item.key ? "page" : undefined}
                  onClick={() => {
                    onSelectFilter(item.key);
                    onClose();
                  }}
                >
                  <span>{item.label}</span>
                  <span className="count">{counts[item.key]}</span>
                </button>
              ))}
            </nav>
          </>
        )}
        <div className="sidebar-footer">
          <span className="footer-mark">P</span>
          <div><strong>{workspaceName}</strong><small>Productivity, in sync.</small></div>
        </div>
      </aside>
    </>
  );
}
