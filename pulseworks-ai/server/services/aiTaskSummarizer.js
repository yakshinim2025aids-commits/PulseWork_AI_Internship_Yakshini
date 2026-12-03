import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const mockSummarizeTask = ({ title, description }) => {
  const cleanTitle = title.trim();
  const cleanDescription = (description || "").trim();

  if (!cleanDescription) {
    return `${cleanTitle} is a task that needs to be completed. The expected outcome is successful completion of the task.`;
  }

  const sentences = cleanDescription
    .split(/[.!?]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const importantPart = sentences.slice(0, 2).join(". ");

  return `${cleanTitle} focuses on ${importantPart}. The expected outcome is successful completion of the task.`;
};

export const summarizeTask = async ({ title, description }) => {
  // Development mode: no OpenAI credits required
  if (process.env.AI_USE_MOCK === "true") {
    return mockSummarizeTask({
      title,
      description,
    });
  }

  // Production mode: use OpenAI
  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL,
    instructions:
      "You are a task-management assistant. Summarize the supplied task clearly and briefly. Return 2-3 sentences. Focus only on the task objective, important details, and expected outcome.",
    input: `Task title: ${title}

Task description: ${description || "No description provided."}`,
  });

  return response.output_text.trim();
};