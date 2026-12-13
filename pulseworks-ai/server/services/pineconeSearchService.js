import { index } from "./pinecone.js";

export async function searchDocument({
  question,
  documentId,
  topK = 5,
}) {
  if (!question || !question.trim()) {
    throw new Error("Question is required.");
  }

  if (!documentId) {
    throw new Error("documentId is required.");
  }

  const result = await index.documents.search({
    scoreBy: [
      {
        type: "embed",
        field: "chunk_text",
        query: question,
      },
    ],
    topK,
    filter: {
      document_id: {
        $eq: String(documentId),
      },
    },
    includeFields: [
      "chunk_text",
      "title",
      "document_id",
      "user_id",
      "chunk_index",
    ],
  });

  return result;
}