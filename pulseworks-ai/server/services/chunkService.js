const DEFAULT_CHUNK_SIZE = 1200;
const DEFAULT_OVERLAP = 200;

export function splitTextIntoChunks(
  text,
  chunkSize = DEFAULT_CHUNK_SIZE,
  overlap = DEFAULT_OVERLAP
) {
  if (!text || !text.trim()) {
    return [];
  }

  const cleanedText = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const chunks = [];

  let start = 0;

  while (start < cleanedText.length) {
    let end = Math.min(start + chunkSize, cleanedText.length);

    if (end < cleanedText.length) {
      const paragraphBreak = cleanedText.lastIndexOf("\n\n", end);

      if (paragraphBreak > start + chunkSize * 0.5) {
        end = paragraphBreak;
      } else {
        const sentenceBreak = Math.max(
          cleanedText.lastIndexOf(". ", end),
          cleanedText.lastIndexOf("? ", end),
          cleanedText.lastIndexOf("! ", end)
        );

        if (sentenceBreak > start + chunkSize * 0.5) {
          end = sentenceBreak + 1;
        }
      }
    }

    const chunk = cleanedText.slice(start, end).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= cleanedText.length) {
      break;
    }

    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}