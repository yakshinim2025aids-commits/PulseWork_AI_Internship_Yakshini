import { useMemo, useState } from "react";
import SystemBanner from "./components/SystemBanner.jsx";
import Navbar from "./components/Navbar.jsx";
import Sidebar from "./components/Sidebar.jsx";
import TaskCard from "./components/TaskCard.jsx";
import TaskForm from "./components/TaskForm.jsx";
import AnalyticsPage from "./components/AnalyticsPage.jsx";
import SettingsPage from "./components/SettingsPage.jsx";

const iso = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

const SEED = [
  { id: 1, title: "Set up CI pipeline", description: "Lint and build on every pull request.", assignee: "Priya Nair", priority: "high", status: "in-progress", dueDate: iso(2) },
  { id: 2, title: "Write onboarding notes", description: "", assignee: "Arun Kumar", priority: "low", status: "todo", dueDate: iso(6) },
  { id: 3, title: "Review environment variables", description: "Confirm nothing secret is prefixed with VITE_.", assignee: "Meena Raj", priority: "medium", status: "done", dueDate: iso(0) },
];

export default function App() {
  const [tasks, setTasks] = useState(SEED);
  const [page, setPage] = useState("tasks");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [settings, setSettings] = useState({
    workspaceName: "PulseWorks Team",
    email: "team@pulseworks.example",
    weeklySummary: true,
  });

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
      (t.title + t.description + t.assignee).toLowerCase().includes(search.toLowerCase())
  );

  const addTask = (data) => {
    setTasks((prev) => [{ ...data, id: Date.now() }, ...prev]);
    setFormOpen(false);
  };

  return (
    <div className="app">
      <SystemBanner />
      <Navbar page={page} workspaceName={settings.workspaceName} onMenu={() => setMenu(true)} onNewTask={() => setFormOpen(true)} search={search} onSearch={setSearch} />
      <div className="body">
        <Sidebar
          open={menu}
          page={page}
          filter={filter}
          counts={counts}
          workspaceName={settings.workspaceName}
          onSelectPage={setPage}
          onSelectFilter={setFilter}
          onClose={() => setMenu(false)}
        />
        <main className="main" key={page}>
          {page === "tasks" && (
            <>
              <section className="page-heading">
                <div>
                  <p className="eyebrow">Product workspace</p>
                  <h1>{filter === "all" ? "Team overview" : `${filter === "in-progress" ? "In progress" : filter === "todo" ? "To do" : "Completed"} tasks`}</h1>
                  <p className="page-subtitle">Plan, track, and ship great work together.</p>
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
              <div className="task-section-heading">
                <div><h2>{filter === "all" ? "All tasks" : filter === "todo" ? "To do" : filter === "in-progress" ? "In progress" : "Completed"}</h2><span>{visible.length} {visible.length === 1 ? "item" : "items"}</span></div>
                <button className="text-button" onClick={() => setFormOpen(true)}>＋ Create task</button>
              </div>
              {visible.length === 0 ? (
                <p className="empty">No tasks match this view. Create a task to get started.</p>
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
            </>
          )}
          {page === "analytics" && <AnalyticsPage tasks={tasks} />}
          {page === "settings" && <SettingsPage settings={settings} onSave={setSettings} />}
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
