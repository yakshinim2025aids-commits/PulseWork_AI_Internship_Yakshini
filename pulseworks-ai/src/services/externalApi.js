import { z } from "zod";

export const SAMPLE_USERS_URL = "https://jsonplaceholder.typicode.com/users?_limit=5";

const MAX_RESPONSE_BYTES = 64 * 1024;
const REQUEST_TIMEOUT_MS = 8000;

const userSchema = z.object({
  id: z.number(),
  name: z.string().min(1).max(100),
  email: z.string().email().max(254),
  company: z.object({ name: z.string().min(1).max(100) }).optional(),
});

const usersSchema = z.array(userSchema).max(5);

async function readLimitedBody(response) {
  const declaredLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_RESPONSE_BYTES) {
    throw new Error("The API response is larger than the 64 KB safety limit.");
  }
  if (!response.body) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > MAX_RESPONSE_BYTES) {
      throw new Error("The API response is larger than the 64 KB safety limit.");
    }
    return text;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("The API response is larger than the 64 KB safety limit.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export async function fetchSampleUsers() {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(SAMPLE_USERS_URL, {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`The sample API returned HTTP ${response.status}.`);
    }
    if (!response.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      throw new Error("The sample API did not return JSON.");
    }

    let payload;
    try {
      payload = JSON.parse(await readLimitedBody(response));
    } catch (error) {
      if (error instanceof SyntaxError) throw new Error("The sample API returned invalid JSON.");
      throw error;
    }

    const parsed = usersSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error("The sample API response did not match the expected user format.");
    }
    return parsed.data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("The sample API timed out. Please try again.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}
