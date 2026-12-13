import "dotenv/config";

import { searchDocument } from "./pineconeSearchService.js";
import { generateDocumentAnswer } from "./openRouterService.js";

const documentId = process.argv[2];
const question = process.argv.slice(3).join(" ");

if (!documentId || !question) {
  console.error(
    'Usage: node server/services/testPineconeSearch.js "DOCUMENT_ID" "QUESTION"'
  );
  process.exit(1);
}

try {
  console.log("⏳ Searching Pinecone...");

  const result = await searchDocument({
    question,
    documentId,
    topK: 4,
  });

  const matches = result?.matches || [];

  console.log("✅ Pinecone search completed!");
  console.log("Matches:", matches.length);

  const context = matches
    .map((match) => match.chunk_text || "")
    .filter(Boolean)
    .join("\n\n");

  if (!context) {
    throw new Error("No document context found.");
  }

  console.log("\n⏳ Sending context to OpenRouter...");

  const answer = await generateDocumentAnswer({
    question,
    context,
    fileName: "Test Document",
  });

  console.log("\n🤖 AI ANSWER:");
  console.log("------------------------------");
  console.log(answer);
  console.log("------------------------------");

  console.log("\n✅ Complete RAG test successful!");
} catch (error) {
  console.error("\n❌ RAG test failed:");
  console.error(error);
}