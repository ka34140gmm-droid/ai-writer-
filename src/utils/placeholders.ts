export function extractPlaceholders(subject: string, body: string): string[] {
  const combined = `${subject}\n${body}`;
  const matches = combined.match(/\[[^\[\]\n]{2,40}\]/g);
  if (!matches) return [];
  const unique = Array.from(new Set(matches.map((m) => m.trim())));
  return unique;
}

export function replacePlaceholderInText(text: string, token: string, value: string): string {
  if (!value.trim()) return text;
  return text.split(token).join(value.trim());
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function formatShortDate(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}
