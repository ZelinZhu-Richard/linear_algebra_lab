export type WebProtocol = "http" | "https";

const LOOPBACK_HOST_PATTERN = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/iu;

export function resolveMetadataProtocol(
  host: string | null,
  forwardedProtocol: string | null,
): WebProtocol {
  const forwarded = forwardedProtocol?.split(",", 1)[0]?.trim().toLowerCase();

  if (forwarded === "http" || forwarded === "https") {
    return forwarded;
  }

  return host && LOOPBACK_HOST_PATTERN.test(host.trim()) ? "http" : "https";
}
