import "dotenv/config";

const apiKey = process.env.OPENROUTER_API_KEY;
const model = process.env.OPENROUTER_MODEL || "openrouter/free";

console.log("API key loaded:", Boolean(apiKey));
console.log("API key length:", apiKey?.length || 0);
console.log("Model:", model);

const response = await fetch(
  "https://openrouter.ai/api/v1/chat/completions",
  {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: "Reply with exactly: OpenRouter test successful",
        },
      ],
    }),
  }
);

const data = await response.json();

console.log("\nStatus:", response.status);
console.log(JSON.stringify(data, null, 2));