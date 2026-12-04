export function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Word limit stated in a question, e.g. "(500 words)" or "200-word". */
export function wordLimit(question: string): number | null {
  const m = /(\d{2,4})\s*-?\s*words?\b/i.exec(question);
  return m ? Number(m[1]) : null;
}
