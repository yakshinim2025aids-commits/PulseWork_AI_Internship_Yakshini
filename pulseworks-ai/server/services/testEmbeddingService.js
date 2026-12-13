import "dotenv/config";
import { createEmbedding } from "./embeddingService.js";

try {
  const text = "PulseWorks is a project management application.";

  const embedding = await createEmbedding(text);

  console.log("✅ Embedding created successfully!");
  console.log("Vector dimensions:", embedding.length);
  console.log("First 5 values:", embedding.slice(0, 5));
} catch (error) {
  console.error("❌ Embedding creation failed:");
  console.error(error.message);
}