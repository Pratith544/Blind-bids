/** Raise this when the messages or the rules change, so that old and new versions of the game do not try to talk. */
export const WIRE = 1;

/** Every message is a small piece of JSON. */
export const pack = (message: object): Uint8Array<ArrayBuffer> => new TextEncoder().encode(JSON.stringify(message));
export function unpack(bytes: Uint8Array): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch { return null; }
}
