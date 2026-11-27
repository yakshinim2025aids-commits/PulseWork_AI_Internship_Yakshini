const ITEMS = [
  { key: "all", label: "All tasks" },
  { key: "todo", label: "To do" },
  { key: "in-progress", label: "In progress" },
  { key: "done", label: "Done" },
];

export default function Sidebar({ open, active, counts, onSelect, onClose }) {
  return (
    <>
      <div className={`scrim ${open ? "show" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${open ? "open" : ""}`} aria-label="Workspace navigation">
        <p className="side-title">Workspace</p>
        <nav>
          {ITEMS.map((it) => (
            <button
              key={it.key}
              className={`side-item ${active === it.key ? "active" : ""}`}
              onClick={() => {
                onSelect(it.key);
                onClose();
              }}
            >
              <span>{it.label}</span>
              <span className="count">{counts[it.key]}</span>
            </button>
          ))}
        </nav>
        <p className="side-title soon">Coming in later days</p>
        <ul className="soon-list">
          <li>Cloud attachments</li>
          <li>Roles and sign-in</li>
          <li>Live collaboration</li>
          <li>Document AI</li>
        </ul>
      </aside>
    </>
  );
}
