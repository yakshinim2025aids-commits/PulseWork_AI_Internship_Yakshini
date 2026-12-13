import "dotenv/config";
import { extractTextFromFile } from "./documentProcessor.js";
import { splitTextIntoChunks } from "./chunkService.js";
import { storeDocumentChunks } from "./pineconeDocumentService.js";

const filePath = process.argv[2];

if (!filePath) {
  console.error("❌ Please provide a document path.");
  console.log(
    'Example: node server/services/testPineconeDocumentService.js "C:\\path\\to\\file.pdf"'
  );
  process.exit(1);
}

try {
  console.log("⏳ Extracting document text...");

  const text = await extractTextFromFile(filePath);

  console.log("✅ Text extracted!");
  console.log("Characters:", text.length);

  console.log("\n⏳ Splitting document into chunks...");

  const chunks = splitTextIntoChunks(text);

  console.log("✅ Document chunked!");
  console.log("Total chunks:", chunks.length);

  const documentId = `test-document-${Date.now()}`;

  console.log("\n⏳ Uploading chunks to Pinecone...");

  const result = await storeDocumentChunks({
    documentId,
    userId: "test-user",
    fileName: filePath.split("\\").pop(),
    chunks,
  });

  console.log("\n✅ Document chunks stored in Pinecone!");
  console.log("Document ID:", documentId);
  console.log("Pinecone result:", result);
} catch (error) {
  console.error("\n❌ Document storage failed:");
  console.error(error);
}