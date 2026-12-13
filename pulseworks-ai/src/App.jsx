import socket from "./socket/socket.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import SystemBanner from "./components/SystemBanner.jsx";
import Navbar from "./components/Navbar.jsx";
import Sidebar from "./components/Sidebar.jsx";
import TaskCard from "./components/TaskCard.jsx";
import TaskForm from "./components/TaskForm.jsx";
import AnalyticsPage from "./components/AnalyticsPage.jsx";
import SettingsPage from "./components/SettingsPage.jsx";
import AuthPage from "./components/AuthPage.jsx";
import ChatPage from "./components/ChatPage.jsx";
import {
  createTask,
  deleteTask,
  getCurrentUser,
  getTasks,
  login,
  logout,
  register,
  updateTask,
  uploadTaskAttachment,
  askTaskAttachment,
} from "./services/api.js";

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [error, setError] = useState("");
  const [aiSummaries, setAiSummaries] = useState({});
  const [summarizingTaskId, setSummarizingTaskId] = useState(null);
  const [uploadingTaskId, setUploadingTaskId] = useState(null);
  const [askingTaskId, setAskingTaskId] = useState(null);
  const [documentQuestions, setDocumentQuestions] = useState({});
  const [documentAnswers, setDocumentAnswers] = useState({});
  const [page, setPage] = useState("tasks");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [settings, setSettings] = useState({
    workspaceName: "PulseWorks Team",
    email: "team@pulseworks.example",
    weeklySummary: true,
  });

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setLoadError(false);

    try {
      setTasks(await getTasks());
      setError("");
    } catch (requestError) {
      setError(requestError.message);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
        }
      })
      .catch((requestError) => {
        if (!active) return;

        if (requestError.status !== 401) {
          setAuthError(requestError.message);
        }
      })
      .finally(() => {
        if (active) {
          setAuthLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      socket.disconnect();
      setUser(null);
      setTasks([]);
      setAuthError("");
      setError("");
      setLoadError(false);
    };

    window.addEventListener("pulseworks:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener(
        "pulseworks:unauthorized",
        handleUnauthorized
      );
    };
  }, []);

  useEffect(() => {
    if (!user) return undefined;

    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, [user]);

  useEffect(() => {
    if (user) {
      loadTasks();
    }
  }, [user, loadTasks]);

  // Listen for live task-created events from Socket.IO.
  useEffect(() => {
    const handleTaskCreated = (data) => {
      console.log("Live task created:", data);

      if (data?.task) {
        setTasks((currentTasks) => {
          const alreadyExists = currentTasks.some(
            (task) => task.id === data.task.id
          );

          if (alreadyExists) {
            return currentTasks;
          }

          return [data.task, ...currentTasks];
        });
      }
    };

    socket.on("task_created", handleTaskCreated);

    return () => {
      socket.off("task_created", handleTaskCreated);
    };
  }, []);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      todo: tasks.filter((t) => t.status === "todo").length,
      "in-progress": tasks.filter((t) => t.status === "in-progress").length,
      done: tasks.filter((t) => t.status === "done").length,
    }),
    [tasks]
  );

  const authenticate = async (mode, credentials) => {
    try {
      const result =
        mode === "register"
          ? await register(credentials)
          : await login(credentials);

      setUser(result.user);
      setAuthError("");
    } catch (requestError) {
      setAuthError(requestError.message);
    }
  };

  const signOut = async () => {
    try {
      await logout();

      // Disconnect the authenticated Socket.IO connection.
      socket.disconnect();

      setUser(null);
      setTasks([]);
      setAuthError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  if (authLoading) {
    return (
      <main className="auth-page">
        <p className="empty">Checking your session…</p>
      </main>
    );
  }

  if (!user) {
    return (
      <AuthPage
        error={authError}
        onAuthenticate={authenticate}
        onClearError={() => setAuthError("")}
      />
    );
  }

  const visible = tasks.filter(
    (t) =>
      (filter === "all" || t.status === filter) &&
      (t.title + t.description + t.assignee)
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  const saveTask = async (data) => {
    try {
      if (editingTask) {
        const saved = await updateTask(editingTask.id, data);

        setTasks((prev) =>
          prev.map((task) => (task.id === saved.id ? saved : task))
        );
      } else {
        const saved = await createTask(data);

        setTasks((prev) => [saved, ...prev]);
      }

      setError("");
      setFormOpen(false);
      setEditingTask(null);

      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    }
  };

  const changeStatus = async (id, status) => {
    try {
      const saved = await updateTask(id, { status });

      setTasks((prev) =>
        prev.map((task) => (task.id === saved.id ? saved : task))
      );

      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const removeTask = async (id) => {
    try {
      await deleteTask(id);

      setTasks((prev) => prev.filter((task) => task.id !== id));
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const uploadAttachment = async (taskId, file) => {
    if (!file) return;
    try {
      setUploadingTaskId(taskId);
      setError("");
      const saved = await uploadTaskAttachment(taskId, file);
      setTasks((current) =>
        current.map((task) => (task.id === taskId ? saved : task))
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUploadingTaskId(null);
    }
  };

  const askDocument = async (taskId) => {
    const question = documentQuestions[taskId]?.trim();
    if (!question) return;
    try {
      setAskingTaskId(taskId);
      setError("");
      const result = await askTaskAttachment(taskId, question);
      setDocumentAnswers((current) => ({
        ...current,
        [taskId]: result.answer,
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setAskingTaskId(null);
    }
  };

  const summarizeTask = async (task) => {
    try {
      setSummarizingTaskId(task.id);
      setError("");

      const response = await fetch("/api/ai/summarize-task", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          title: task.title,
          description: task.description || "",
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.error?.message || "Unable to summarize this task."
        );
      }

      setAiSummaries((prev) => ({
        ...prev,
        [task.id]: result.data.summary,
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSummarizingTaskId(null);
    }
  };

  const openNewTask = () => {
    setEditingTask(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingTask(null);
  };

  return (
    <div className="app">
      <SystemBanner />

      <Navbar
        page={page}
        workspaceName={settings.workspaceName}
        user={user}
        onLogout={signOut}
        onMenu={() => setMenu(true)}
        onNewTask={openNewTask}
        search={search}
        onSearch={setSearch}
      />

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
          {error && (
            <div className="api-error-banner" role="alert">
              <span>{error}</span>

              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
              >
                ×
              </button>
            </div>
          )}

          {page === "tasks" && (
            <>
              <section className="page-heading">
                <div>
                  <p className="eyebrow">Product workspace</p>

                  <h1>
                    {filter === "all"
                      ? "Team overview"
                      : `${
                          filter === "in-progress"
                            ? "In progress"
                            : filter === "todo"
                            ? "To do"
                            : "Completed"
                        } tasks`}
                  </h1>

                  <p className="page-subtitle">
                    Plan, track, and ship great work together.
                  </p>
                </div>

                <button className="heading-action" onClick={openNewTask}>
                  <span aria-hidden="true">＋</span> Add task
                </button>
              </section>

              <section className="stats">
                <article className="stat-card">
                  <div className="stat-icon stat-icon-total">⌁</div>

                  <div>
                    <span>All tasks</span>
                    <strong>{counts.all}</strong>
                  </div>
                </article>

                <article className="stat-card">
                  <div className="stat-icon stat-icon-progress">◷</div>

                  <div>
                    <span>In progress</span>
                    <strong>{counts["in-progress"]}</strong>
                  </div>
                </article>

                <article className="stat-card">
                  <div className="stat-icon stat-icon-done">✓</div>

                  <div>
                    <span>Completed</span>
                    <strong>{counts.done}</strong>
                  </div>
                </article>
              </section>

              <div className="task-section-heading">
                <div>
                  <h2>
                    {filter === "all"
                      ? "All tasks"
                      : filter === "todo"
                      ? "To do"
                      : filter === "in-progress"
                      ? "In progress"
                      : "Completed"}
                  </h2>

                  <span>
                    {visible.length}{" "}
                    {visible.length === 1 ? "item" : "items"}
                  </span>
                </div>

                <button className="text-button" onClick={openNewTask}>
                  ＋ Create task
                </button>
              </div>

              {loading ? (
                <p className="empty loading-state">
                  <span className="button-spinner" />
                  Loading tasks from your workspace…
                </p>
              ) : loadError ? (
                <div className="empty load-error">
                  <p>We couldn’t load your workspace tasks.</p>

                  <button
                    className="btn"
                    type="button"
                    onClick={loadTasks}
                  >
                    Try again
                  </button>
                </div>
              ) : visible.length === 0 ? (
                <p className="empty">
                  No tasks match this view. Create a task to get started.
                </p>
              ) : (
                <section className="grid">
                  {visible.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      onStatus={changeStatus}
                      onDelete={user.role === "admin" ? removeTask : null}
                      onEdit={(task) => {
                        setEditingTask(task);
                        setFormOpen(true);
                      }}
                      onSummarize={summarizeTask}
                      aiSummary={aiSummaries[t.id]}
                      isSummarizing={summarizingTaskId === t.id}
                      onUploadAttachment={uploadAttachment}
                      isUploadingAttachment={uploadingTaskId === t.id}
                      documentQuestion={documentQuestions[t.id] || ""}
                      onDocumentQuestion={(value) =>
                        setDocumentQuestions((current) => ({
                          ...current,
                          [t.id]: value,
                        }))
                      }
                      onAskDocument={() => askDocument(t.id)}
                      isAskingDocument={askingTaskId === t.id}
                      documentAnswer={documentAnswers[t.id]}
                    />
                  ))}
                </section>
              )}
            </>
          )}

          {page === "analytics" && <AnalyticsPage tasks={tasks} />}

          {page === "messages" && <ChatPage currentUser={user} />}

          {page === "settings" && (
            <SettingsPage
              settings={settings}
              onSave={setSettings}
            />
          )}
        </main>
      </div>

      {formOpen && (
        <div className="modal" onClick={closeForm}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <TaskForm
              task={editingTask}
              onSubmit={saveTask}
              onCancel={closeForm}
            />
          </div>
        </div>
      )}
    </div>
  );
}