import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

import { splitTextIntoChunks } from "./chunkService.js";
import { storeDocumentChunks } from "./pineconeDocumentService.js";
import { index } from "./pinecone.js";
import { generateDocumentAnswer } from "./openRouterService.js";

async function extractTextFromBuffer(fileBuffer, mimeType) {
  if (mimeType === "text/plain") {
    return fileBuffer.toString("utf8");
  }

  if (mimeType === "application/pdf") {
    const parser = new PDFParse({
      data: fileBuffer,
    });

    try {
      const result = await parser.getText();
      return result.text || "";
    } finally {
      await parser.destroy();
    }
  }

  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({
      buffer: fileBuffer,
    });

    return result.value || "";
  }

  throw new Error(
    "This document format cannot be indexed. Use PDF, TXT, or DOCX."
  );
}

/**
 * Extracts, chunks, and stores an attachment in Pinecone.
 */
export async function indexAttachment({
  task,
  fileBuffer,
  fileName,
  mimeType,
}) {
  if (!task?._id) {
    throw new Error("Task is required.");
  }

  if (!fileBuffer) {
    throw new Error("Attachment file is required.");
  }

  // 1. Extract text
  const text = await extractTextFromBuffer(fileBuffer, mimeType);

  if (!text.trim()) {
    throw new Error("No readable text was found in the document.");
  }

  // 2. Split text into chunks
  const chunks = splitTextIntoChunks(text);

  if (!chunks.length) {
    throw new Error("No readable text chunks were created.");
  }

  // 3. Use the Task ID as the Pinecone document ID
  const documentId = task._id.toString();

  // 4. Store chunks in Pinecone.
  // Pinecone automatically creates embeddings using
  // the integrated llama-text-embed-v2 model.
  await storeDocumentChunks({
    documentId,
    userId: task.createdBy?.toString() || "unknown",
    fileName,
    chunks,
  });

  // 5. Return lightweight chunk data for MongoDB.
  return {
    text,
    chunks: chunks.map((chunk, position) => ({
      text: chunk,
      position,
    })),
  };
}

/**
 * Ask a question about a task attachment.
 */
export async function askAttachmentQuestion(task, question) {
  if (!task?.attachmentUrl) {
    throw new Error("Upload a document attachment first.");
  }

  if (!question || !question.trim()) {
    throw new Error("Question is required.");
  }

  const documentId = task._id.toString();

  // 1. Search Pinecone for relevant document chunks
  const result = await index.documents.search({
    scoreBy: [
      {
        type: "embed",
        field: "chunk_text",
        query: question,
      },
    ],

    topK: 4,

    filter: {
      document_id: {
        $eq: documentId,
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

  const matches = result?.matches || [];

  // 2. Get the relevant text from Pinecone
  const context = matches
    .map((match) => match.chunk_text || "")
    .filter(Boolean)
    .join("\n\n");

  if (!context) {
    throw new Error("No relevant document text was found.");
  }

  // 3. Send the retrieved context + question to OpenRouter
  const answer = await generateDocumentAnswer({
    question,
    context,
    fileName: task.attachmentName,
  });

  // 4. Return the AI-generated answer
  return answer;
}