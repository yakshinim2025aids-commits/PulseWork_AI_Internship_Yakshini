import { env } from "../config/env.js";

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      ...options,
      credentials: "omit",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("PulseWorks API is unreachable. Start the app with `npm run dev`.");
    }
    throw error;
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The PulseWorks API returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(payload.error?.message || `The API returned HTTP ${response.status}.`);
  }
  return payload.data;
}

export const getTasks = () => request("/tasks");
export const createTask = (task) =>
  request("/tasks", { method: "POST", body: JSON.stringify(task) });
export const updateTask = (id, changes) =>
  request(`/tasks/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
export const deleteTask = (id) =>
  request(`/tasks/${encodeURIComponent(id)}`, { method: "DELETE" });
