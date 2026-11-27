import { useMemo, useState } from "react";
import SystemBanner from "./components/SystemBanner.jsx";
import Navbar from "./components/Navbar.jsx";
import Sidebar from "./components/Sidebar.jsx";
import TaskCard from "./components/TaskCard.jsx";
import TaskForm from "./components/TaskForm.jsx";

const iso = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

const SEED = [
  { id: 1, title: "Set up CI pipeline", description: "Lint and build on every pull request.", assignee: "Priya Nair", priority: "high", status: "in-progress", dueDate: iso(2) },
  { id: 2, title: "Write onboarding notes", description: "", assignee: "Arun Kumar", priority: "low", status: "todo", dueDate: iso(6) },
  { id: 3, title: "Review environment variables", description: "Confirm nothing secret is prefixed with VITE_.", assignee: "Meena Raj", priority: "medium", status: "done", dueDate: iso(0) },
];

export default function App() {
  const [tasks, setTasks] = useState(SEED);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      todo: tasks.filter((t) => t.status === "todo").length,
      "in-progress": tasks.filter((t) => t.status === "in-progress").length,
      done: tasks.filter((t) => t.status === "done").length,
    }),
    [tasks]
  );

  const visible = tasks.filter(
    (t) =>
      (filter === "all" || t.status === filter) &&
      (t.title + t.assignee).toLowerCase().includes(search.toLowerCase())
  );

  const addTask = (data) => {
    setTasks((prev) => [{ ...data, id: Date.now() }, ...prev]);
    setFormOpen(false);
  };

  return (
    <div className="app">
      <SystemBanner />
      <Navbar onMenu={() => setMenu(true)} onNewTask={() => setFormOpen(true)} search={search} onSearch={setSearch} />
      <div className="body">
        <Sidebar open={menu} active={filter} counts={counts} onSelect={setFilter} onClose={() => setMenu(false)} />
        <main className="main">
          <section className="page-heading">
            <div>
              <p className="eyebrow">Product workspace</p>
              <h1>{filter === "all" ? "Team overview" : `${filter === "in-progress" ? "In progress" : filter === "todo" ? "To do" : "Completed"} tasks`}</h1>
            </div>
            <button className="heading-action" onClick={() => setFormOpen(true)}>
              <span aria-hidden="true">＋</span> Add task
            </button>
          </section>
          <section className="stats">
            <article className="stat-card">
              <div className="stat-icon stat-icon-total">⌁</div>
              <div><span>All tasks</span><strong>{counts.all}</strong></div>
            </article>
            <article className="stat-card">
              <div className="stat-icon stat-icon-progress">◷</div>
              <div><span>In progress</span><strong>{counts["in-progress"]}</strong></div>
            </article>
            <article className="stat-card">
              <div className="stat-icon stat-icon-done">✓</div>
              <div><span>Completed</span><strong>{counts.done}</strong></div>
            </article>
          </section>
          {visible.length === 0 ? (
            <p className="empty">No tasks here yet. Select New task to add one.</p>
          ) : (
            <section className="grid">
              {visible.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  onStatus={(id, status) => setTasks((p) => p.map((x) => (x.id === id ? { ...x, status } : x)))}
                  onDelete={(id) => setTasks((p) => p.filter((x) => x.id !== id))}
                />
              ))}
            </section>
          )}
        </main>
      </div>
      {formOpen && (
        <div className="modal" onClick={() => setFormOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <TaskForm onSubmit={addTask} onCancel={() => setFormOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
