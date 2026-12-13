import "dotenv/config";
import { index } from "./pinecone.js";

try {
  const testId = `test-${Date.now()}`;

  console.log("⏳ Uploading test document to Pinecone...");

  const result = await index.documents.upsert({
    documents: [
      {
        _id: testId,
        chunk_text:
          "PulseWorks is an AI-powered project management application.",
        title: "Test Document",
      },
    ],
  });

  console.log("✅ Test document uploaded successfully!");
  console.log("Upsert result:", result);
  console.log("Test record ID:", testId);

  console.log("\n⏳ Checking Pinecone statistics...");

  await new Promise((resolve) => setTimeout(resolve, 3000));

  const stats = await index.describeIndexStats();

  console.log("\n✅ Pinecone index statistics:");
  console.log(JSON.stringify(stats, null, 2));
} catch (error) {
  console.error("❌ Pinecone document insertion failed:");
  console.error(error);
}