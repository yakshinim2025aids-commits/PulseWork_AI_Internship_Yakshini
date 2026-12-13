export async function generateDocumentAnswer({
  question,
  context,
  fileName,
}) {
  if (!question?.trim()) {
    throw new Error("Question is required.");
  }

  if (!context?.trim()) {
    throw new Error("Document context is required.");
  }

  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "openrouter/free",

        messages: [
          {
            role: "system",
            content:
              "You are a helpful document question-answering assistant. Answer the user's question using only the provided document context. If the answer cannot be found in the context, clearly say that the information is not available in the document. Do not invent facts.",
          },
          {
            role: "user",
            content: `Document: ${fileName || "Uploaded document"}

Document context:
${context}

Question:
${question}

Give a clear and concise answer based only on the document context.`,
          },
        ],
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.error?.message ||
        `OpenRouter request failed with status ${response.status}.`
    );
  }

  const answer = data?.choices?.[0]?.message?.content;

  if (!answer) {
    throw new Error("OpenRouter returned an empty answer.");
  }

  return answer.trim();
}