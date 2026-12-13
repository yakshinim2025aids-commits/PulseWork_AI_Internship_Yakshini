import { extractTextFromFile } from "./documentProcessor.js";
import { splitTextIntoChunks } from "./chunkService.js";

const filePath = process.argv[2];

if (!filePath) {
  console.error("❌ Please provide a document path.");
  process.exit(1);
}

try {
  const text = await extractTextFromFile(filePath);
  const chunks = splitTextIntoChunks(text);

  console.log("✅ Document processed successfully!");
  console.log("Total characters:", text.length);
  console.log("Total chunks:", chunks.length);

  chunks.forEach((chunk, index) => {
    console.log(`\n--- Chunk ${index + 1} ---`);
    console.log(chunk.slice(0, 300));
  });
} catch (error) {
  console.error("❌ Chunking failed:");
  console.error(error.message);
}