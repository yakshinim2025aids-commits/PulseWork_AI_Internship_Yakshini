import { pipeline } from "@huggingface/transformers";

let extractor = null;

async function getExtractor() {
  if (!extractor) {
    console.log("⏳ Loading local embedding model...");

    extractor = await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    );

    console.log("✅ Local embedding model loaded!");
  }

  return extractor;
}

export async function createLocalEmbedding(text) {
  if (!text || !text.trim()) {
    throw new Error("Cannot create an embedding from empty text.");
  }

  const model = await getExtractor();

  const output = await model(text, {
    pooling: "mean",
    normalize: true,
  });

  return Array.from(output.data);
}

export async function createLocalEmbeddings(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const embeddings = [];

  for (const text of texts) {
    const embedding = await createLocalEmbedding(text);
    embeddings.push(embedding);
  }

  return embeddings;
}