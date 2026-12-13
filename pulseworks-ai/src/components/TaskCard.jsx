import { STATUSES } from "../schemas/task.js";

const LABEL = { todo: "To do", "in-progress": "In progress", done: "Done" };

function daysLeft(date) {
  const diff = Math.ceil(
    (new Date(date) - new Date(new Date().toDateString())) / 86400000
  );

  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  return diff < 0 ? `${-diff}d overdue` : `Due in ${diff}d`;
}

export default function TaskCard({
  task,
  onStatus,
  onDelete,
  onEdit,
  onSummarize,
  aiSummary,
  isSummarizing,
  onUploadAttachment,
  isUploadingAttachment,
  documentQuestion,
  onDocumentQuestion,
  onAskDocument,
  isAskingDocument,
  documentAnswer,
}) {
  return (
    <article
      className={`card pri-${task.priority} ${
        task.status === "done" ? "is-done" : ""
      }`}
    >
      <div className="card-top">
        <span className={`pill pill-${task.priority}`}>
          {task.priority}
        </span>

        <div className="card-actions">
          <button
            className="icon-btn"
            onClick={() => onEdit(task)}
            aria-label={`Edit ${task.title}`}
          >
            ✎
          </button>

          {onDelete && (
            <button
              className="icon-btn"
              onClick={() => onDelete(task.id)}
              aria-label={`Delete ${task.title}`}
            >
              ×
            </button>
          )}
        </div>
      </div>

      <h3>{task.title}</h3>

      {task.description && (
        <p className="card-desc">{task.description}</p>
      )}

      <div className="card-meta">
        <span>{task.assignee}</span>
        <span>{daysLeft(task.dueDate)}</span>
      </div>

      <select
        value={task.status}
        onChange={(e) => onStatus(task.id, e.target.value)}
        aria-label="Change status"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {LABEL[s]}
          </option>
        ))}
      </select>

      {/* AI Task Summarizer */}
      <button
        type="button"
        className="ai-summary-btn"
        onClick={() => onSummarize(task)}
        disabled={isSummarizing}
      >
        {isSummarizing ? "✨ Summarizing..." : "✨ AI Summarize"}
      </button>

      {/* AI Summary Result */}
      {aiSummary && (
        <div className="ai-summary">
          <strong>AI Summary</strong>
          <p>{aiSummary}</p>
        </div>
      )}

      <div className="document-qa">
        <label className="document-upload">
          <input
            type="file"
            accept=".pdf,.txt,.doc,.docx,image/*"
            onChange={(event) => {
              onUploadAttachment(task.id, event.target.files?.[0]);
              event.target.value = "";
            }}
            disabled={isUploadingAttachment}
          />
          <span>
            {isUploadingAttachment
              ? "Indexing attachment..."
              : task.attachmentName
                ? `Replace: ${task.attachmentName}`
                : "Upload document"}
          </span>
        </label>

        {task.attachmentName && (
          <div className="document-question">
            <input
              type="text"
              value={documentQuestion}
              onChange={(event) => onDocumentQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") onAskDocument();
              }}
              placeholder="Ask about this attachment..."
              aria-label={`Ask about ${task.attachmentName}`}
              maxLength={2000}
            />
            <button
              type="button"
              onClick={onAskDocument}
              disabled={!documentQuestion.trim() || isAskingDocument}
            >
              {isAskingDocument ? "..." : "Ask"}
            </button>
          </div>
        )}

        {documentAnswer && (
          <div className="document-answer">
            <strong>Document answer</strong>
            <p>{documentAnswer}</p>
          </div>
        )}
      </div>
    </article>
  );
}