import { useState } from "react";
import { emptyTask, validateTask, PRIORITIES, STATUSES } from "../schemas/task.js";

function Field({ name, label, error, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <em className="error" role="alert">{error}</em>}
    </label>
  );
}

export default function TaskForm({ onSubmit, onCancel }) {
  const [values, setValues] = useState(emptyTask);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const check = (next) => setErrors(validateTask(next).errors || {});

  const change = (e) => {
    const next = { ...values, [e.target.name]: e.target.value };
    setValues(next);
    if (touched[e.target.name]) check(next);
  };

  const blur = (e) => {
    setTouched((t) => ({ ...t, [e.target.name]: true }));
    check(values);
  };

  const submit = (e) => {
    e.preventDefault();
    const { data, errors: errs } = validateTask(values);
    if (errs) {
      setErrors(errs);
      setTouched(Object.fromEntries(Object.keys(emptyTask).map((k) => [k, true])));
      return;
    }
    onSubmit(data);
    setValues(emptyTask);
    setErrors({});
    setTouched({});
  };

  const err = (name) => (touched[name] ? errors[name] : undefined);
  const common = (name) => ({
    name,
    value: values[name],
    onChange: change,
    onBlur: blur,
    "aria-invalid": Boolean(err(name)),
  });

  return (
    <form className="form" onSubmit={submit} noValidate>
      <h2>Create task</h2>
      <Field name="title" label="Title" error={err("title")}>
        <input {...common("title")} placeholder="Draft Q3 security review" />
      </Field>
      <Field name="description" label={`Description (${values.description.length}/500)`} error={err("description")}>
        <textarea {...common("description")} rows={3} placeholder="Optional context" />
      </Field>
      <Field name="assignee" label="Assignee" error={err("assignee")}>
        <input {...common("assignee")} placeholder="Full name" />
      </Field>
      <div className="row">
        <Field name="priority" label="Priority" error={err("priority")}>
          <select {...common("priority")}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
        <Field name="status" label="Status" error={err("status")}>
          <select {...common("status")}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      </div>
      <Field name="dueDate" label="Due date" error={err("dueDate")}>
        <input type="date" {...common("dueDate")} />
      </Field>
      <div className="actions">
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary">Create task</button>
      </div>
    </form>
  );
}
