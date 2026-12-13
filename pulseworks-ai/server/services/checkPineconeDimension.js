import "dotenv/config";
import { pinecone } from "./pinecone.js";

try {
  const indexName = process.env.PINECONE_INDEX_NAME;

  console.log("⏳ Checking Pinecone index...");

  const indexInfo = await pinecone.describeIndex(indexName);

  console.log("✅ Pinecone index found!");
  console.log("\nIndex information:");
  console.log(JSON.stringify(indexInfo, null, 2));

  console.log("\nIndex dimension:", indexInfo.dimension);
  console.log("Index metric:", indexInfo.metric);
  console.log("Index status:", indexInfo.status);
} catch (error) {
  console.error("❌ Failed to check Pinecone index:");
  console.error(error.message);
}