import { extractTextFromFile } from "./documentProcessor.js";

const filePath = process.argv[2];

if (!filePath) {
  console.error("❌ Please provide a document path.");
  console.log(
    'Example: node server/services/testDocumentProcessor.js "C:\\path\\to\\file.pdf"'
  );
  process.exit(1);
}

try {
  const text = await extractTextFromFile(filePath);

  console.log("✅ Document extracted successfully!");
  console.log("Characters extracted:", text.length);

  console.log("\n--- First 500 characters ---\n");
  console.log(text.slice(0, 500));
} catch (error) {
  console.error("❌ Document extraction failed:");
  console.error(error.message);
}