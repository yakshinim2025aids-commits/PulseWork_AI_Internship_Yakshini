import { createLocalEmbedding } from "./localEmbeddingService.js";

try {
  const text =
    "PulseWorks is a project management application for managing tasks and documents.";

  console.log("⏳ Creating local embedding...");

  const embedding = await createLocalEmbedding(text);

  console.log("✅ Local embedding created successfully!");
  console.log("Vector dimensions:", embedding.length);
  console.log("First 5 values:", embedding.slice(0, 5));
} catch (error) {
  console.error("❌ Local embedding creation failed:");
  console.error(error);
}