import { z } from "zod";

export const PRIORITIES = ["low", "medium", "high"];
export const STATUSES = ["todo", "in-progress", "done"];

const today = () => new Date().toISOString().slice(0, 10);
const validDate = (value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};

const taskFields = {
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(80, "Title must be 80 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer"),
  assignee: z
    .string()
    .trim()
    .min(2, "Enter the assignee's name")
    .max(50, "Name must be 50 characters or fewer")
    .regex(/^[A-Za-z][A-Za-z .'-]*$/, "Use letters only"),
  priority: z.enum(PRIORITIES, { error: "Pick a priority" }),
  status: z.enum(STATUSES, { error: "Pick a status" }),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a due date").refine(validDate, "Choose a valid date"),
};

const taskInputSchema = z.object(taskFields).strict();

export const taskSchema = taskInputSchema.extend({
  description: taskFields.description.default(""),
  dueDate: taskFields.dueDate.refine((date) => date >= today(), "Due date cannot be in the past"),
});
export const taskUpdateSchema = taskInputSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one task field to update."
);
const editableTaskSchema = taskInputSchema;

export const emptyTask = {
  title: "",
  description: "",
  assignee: "",
  priority: "medium",
  status: "todo",
  dueDate: "",
};

/** Returns { data } on success or { errors: {field: message} } on failure. */
export function validateTask(values, allowPastDueDate = false) {
  const result = (allowPastDueDate ? editableTaskSchema : taskSchema).safeParse(values);
  if (result.success) return { data: result.data };
  const errors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (!errors[key]) errors[key] = issue.message;
  }
  return { errors };
}
