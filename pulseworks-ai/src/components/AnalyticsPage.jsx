const STATUS_ROWS = [
  { key: "todo", label: "To do", color: "todo" },
  { key: "in-progress", label: "In progress", color: "progress" },
  { key: "done", label: "Completed", color: "done" },
];

const PRIORITIES = [
  { key: "high", label: "High", color: "high" },
  { key: "medium", label: "Medium", color: "medium" },
  { key: "low", label: "Low", color: "low" },
];

export default function AnalyticsPage({ tasks }) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.status === "done").length;
  const completionRate = total ? Math.round((completed / total) * 100) : 0;
  const owners = tasks.reduce((result, task) => {
    result[task.assignee] = (result[task.assignee] || 0) + 1;
    return result;
  }, {});
  const ownerRows = Object.entries(owners).sort((a, b) => b[1] - a[1]);
  const highPriority = tasks.filter((task) => task.priority === "high" && task.status !== "done").length;

  return (
    <>
      <section className="page-heading">
        <div>
          <p className="eyebrow">Workspace insights</p>
          <h1>Analytics</h1>
          <p className="page-subtitle">A live snapshot of your team’s task activity.</p>
        </div>
        <span className="live-tag"><span /> Live task data</span>
      </section>

      <section className="analytics-summary">
        <article className="analytics-highlight">
          <div className="highlight-copy">
            <p className="eyebrow">Completion rate</p>
            <strong>{completionRate}<small>%</small></strong>
            <span>{completed} of {total} tasks completed</span>
          </div>
          <div className="completion-ring" style={{ "--completion": `${completionRate}%` }}>
            <div><strong>{completionRate}%</strong><span>complete</span></div>
          </div>
        </article>
        <article className="insight-card">
          <span className="insight-icon">✦</span>
          <div><strong>{highPriority ? `${highPriority} high-priority ${highPriority === 1 ? "task needs" : "tasks need"} attention` : "You’re all caught up"}</strong>
            <p>{highPriority ? "Prioritize these open items to keep the team on track." : "No unfinished high-priority tasks right now."}</p>
          </div>
        </article>
      </section>

      <section className="analytics-grid">
        <article className="report-card">
          <div className="report-heading"><div><h2>Task status</h2><p>Distribution across your workspace</p></div><span className="report-total">{total} total</span></div>
          <div className="bar-list">
            {STATUS_ROWS.map((row) => {
              const value = tasks.filter((task) => task.status === row.key).length;
              const width = total ? (value / total) * 100 : 0;
              return <div className="bar-row" key={row.key}>
                <div className="bar-label"><span>{row.label}</span><strong>{value}</strong></div>
                <div className="bar-track"><span className={`bar-fill fill-${row.color}`} style={{ width: `${width}%` }} /></div>
              </div>;
            })}
          </div>
        </article>

        <article className="report-card">
          <div className="report-heading"><div><h2>Priority mix</h2><p>Open and completed work</p></div></div>
          <div className="priority-list">
            {PRIORITIES.map((item) => {
              const value = tasks.filter((task) => task.priority === item.key).length;
              return <div className="priority-row" key={item.key}>
                <span className={`priority-dot dot-${item.color}`} />
                <span>{item.label}</span>
                <div className="priority-track"><span className={`bar-fill fill-${item.color}`} style={{ width: `${total ? (value / total) * 100 : 0}%` }} /></div>
                <strong>{value}</strong>
              </div>;
            })}
          </div>
        </article>
      </section>

      <article className="report-card owners-card">
        <div className="report-heading"><div><h2>Tasks by owner</h2><p>Current workload at a glance</p></div><span className="report-total">{ownerRows.length} teammates</span></div>
        {ownerRows.length ? <div className="owner-list">
          {ownerRows.map(([name, count]) => <div className="owner-row" key={name}>
            <span className="owner-avatar">{name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
            <strong>{name}</strong>
            <div className="owner-track"><span style={{ width: `${(count / Math.max(...ownerRows.map(([, taskCount]) => taskCount))) * 100}%` }} /></div>
            <span className="owner-count">{count} {count === 1 ? "task" : "tasks"}</span>
          </div>)}
        </div> : <p className="analytics-empty">Create a task to see workload insights.</p>}
      </article>
    </>
  );
}
