import "dotenv/config";
import { index } from "./pinecone.js";

try {
  const stats = await index.describeIndexStats();

  console.log("✅ Pinecone connected successfully!");
  console.log("Index statistics:", stats);
} catch (error) {
  console.error("❌ Pinecone connection failed:");
  console.error(error.message);
}