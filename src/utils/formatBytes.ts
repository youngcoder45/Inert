/** Exact UTF-8 byte length of a compiled string. */
export function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Human readable size: 812 B, 1.1 KB, 2.05 MB. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Exact, grouped byte readout for tooltips and the badge sub-label. */
export function exactBytes(bytes: number): string {
  return `${bytes.toLocaleString('en-US')} B`;
}
