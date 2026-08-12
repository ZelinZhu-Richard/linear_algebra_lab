import { describe, expect, it } from "vitest";
import { resolveMetadataProtocol } from "@/lib/metadata";

describe("metadata protocol resolution", () => {
  it.each([
    ["localhost", "http"],
    ["localhost:3000", "http"],
    ["127.0.0.1", "http"],
    ["127.0.0.1:3100", "http"],
    ["[::1]", "http"],
    ["[::1]:3100", "http"],
    ["linear-algebra.example", "https"],
    ["localhost.example", "https"],
    [null, "https"],
  ] as const)(
    "uses %s -> %s without a forwarded protocol",
    (host, expected) => {
      expect(resolveMetadataProtocol(host, null)).toBe(expected);
    },
  );

  it("honors a valid forwarded protocol before applying the host fallback", () => {
    expect(resolveMetadataProtocol("localhost:3000", "https")).toBe("https");
    expect(resolveMetadataProtocol("linear-algebra.example", "http")).toBe(
      "http",
    );
    expect(
      resolveMetadataProtocol("linear-algebra.example", " HTTPS, http "),
    ).toBe("https");
  });

  it("ignores unsupported forwarded protocols", () => {
    expect(resolveMetadataProtocol("localhost:3000", "javascript")).toBe(
      "http",
    );
    expect(
      resolveMetadataProtocol("linear-algebra.example", "javascript"),
    ).toBe("https");
  });
});
