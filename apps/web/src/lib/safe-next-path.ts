/** Allow only same-app relative paths (block open redirects). */
export function safeNextPath(value?: string | null): string | null {
  if (!value) return null;

  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }

  if (!decoded.startsWith("/") || decoded.startsWith("//")) {
    return null;
  }
  if (decoded.includes("://") || decoded.includes("\\")) {
    return null;
  }

  return decoded;
}
