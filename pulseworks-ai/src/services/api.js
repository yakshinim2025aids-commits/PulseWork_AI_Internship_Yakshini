import { env } from "../config/env.js";

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      ...options,
      credentials: "include",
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
    const error = new Error(
      payload.error?.message || payload.msg || `The API returned HTTP ${response.status}.`
    );
    error.status = response.status;

    if (
      response.status === 401 &&
      !path.startsWith("/auth/")
    ) {
      window.dispatchEvent(new Event("pulseworks:unauthorized"));
    }

    throw error;
  }
  return payload.data ?? payload;
}

export const register = (credentials) =>
  request("/auth/register", { method: "POST", body: JSON.stringify(credentials) });
export const login = (credentials) =>
  request("/auth/login", { method: "POST", body: JSON.stringify(credentials) });
export const logout = () => request("/auth/logout", { method: "POST" });
export const getCurrentUser = async () => (await request("/auth/me")).user;

export const getChatContacts = () => request("/chat/contacts");
export const getDirectMessages = (userId) =>
  request(`/chat/${encodeURIComponent(userId)}/messages`);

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

export const uploadTaskAttachment = async (id, file) => {
  const form = new FormData();
  form.append("attachment", file);
  const response = await fetch(`${env.apiBaseUrl}/tasks/${encodeURIComponent(id)}/attachment`, {
    method: "POST",
    credentials: "include",
    body: form,
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error?.message || "Unable to upload the attachment.");
  }
  return payload.data;
};

export const askTaskAttachment = (id, question) =>
  request(`/ai/tasks/${encodeURIComponent(id)}/ask`, {
    method: "POST",
    body: JSON.stringify({ question }),
  });
