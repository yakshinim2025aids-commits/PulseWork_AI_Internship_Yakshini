import { index } from "./pinecone.js";

export async function storeDocumentChunks({
  documentId,
  userId,
  fileName,
  chunks,
}) {
  if (!documentId) {
    throw new Error("documentId is required.");
  }

  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new Error("No document chunks were provided.");
  }

  const documents = chunks.map((chunk, chunkIndex) => ({
    _id: `${documentId}-chunk-${chunkIndex}`,
    chunk_text: chunk,
    title: fileName || "Untitled Document",
    document_id: String(documentId),
    user_id: String(userId),
    chunk_index: chunkIndex,
  }));

  const result = await index.documents.upsert({
    documents,
  });

  return result;
}