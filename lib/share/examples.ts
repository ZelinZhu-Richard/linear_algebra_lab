export interface SharedExample<T> {
  version: 1;
  module: string;
  input: T;
}

export const MAX_EXAMPLE_PAYLOAD_LENGTH = 8_192;

export function encodeExample<T>(module: string, input: T): string {
  const json = JSON.stringify({
    version: 1,
    module,
    input,
  } satisfies SharedExample<T>);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const encoded = btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
  if (encoded.length > MAX_EXAMPLE_PAYLOAD_LENGTH) {
    throw new RangeError(
      "This example is too large for a shareable URL. Shorten its entries or use a smaller matrix.",
    );
  }
  return encoded;
}

export function decodeExample<T>(value: string, module: string): T | null {
  if (!value || value.length > MAX_EXAMPLE_PAYLOAD_LENGTH) return null;
  try {
    const padded = value
      .replaceAll("-", "+")
      .replaceAll("_", "/")
      .padEnd(Math.ceil(value.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0),
    );
    const parsed = JSON.parse(
      new TextDecoder().decode(bytes),
    ) as SharedExample<T>;
    return parsed.version === 1 &&
      parsed.module === module &&
      typeof parsed.input === "object"
      ? parsed.input
      : null;
  } catch {
    return null;
  }
}
