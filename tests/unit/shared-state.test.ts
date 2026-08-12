import { beforeEach, describe, expect, it } from "vitest";

import {
  decodeExample,
  encodeExample,
  MAX_EXAMPLE_PAYLOAD_LENGTH,
} from "@/lib/share/examples";
import { useLabStore } from "@/lib/state/lab-store";

describe("versioned local state and share payloads", () => {
  beforeEach(() => {
    localStorage.clear();
    useLabStore.getState().resetProgress();
  });

  it("round-trips inputs only and rejects malformed, oversized, or wrong-module payloads", () => {
    const payload = encodeExample("vectors", {
      dimension: 2,
      values: [["1", "2"]],
    });
    expect(decodeExample(payload, "vectors")).toEqual({
      dimension: 2,
      values: [["1", "2"]],
    });
    expect(decodeExample(payload, "rank")).toBeNull();
    expect(decodeExample("%%%", "vectors")).toBeNull();
    expect(
      decodeExample("a".repeat(MAX_EXAMPLE_PAYLOAD_LENGTH + 1), "vectors"),
    ).toBeNull();
  });

  it("round-trips every valid 6 by 7 bounded entry and rejects larger payloads symmetrically", () => {
    const maximumEntry = "1".repeat(96);
    const input = {
      values: Array.from({ length: 6 }, () =>
        Array.from({ length: 7 }, () => maximumEntry),
      ),
    };
    const payload = encodeExample("elimination", input);
    expect(payload.length).toBeLessThanOrEqual(MAX_EXAMPLE_PAYLOAD_LENGTH);
    expect(decodeExample(payload, "elimination")).toEqual(input);
    expect(() =>
      encodeExample("vectors", { value: "1".repeat(10_000) }),
    ).toThrow(/too large for a shareable URL/i);
  });

  it("records only bounded attempts, misses, and completions", () => {
    const store = useLabStore.getState();
    store.recordAttempt("vectors", "components", false);
    store.recordAttempt("vectors", "components", true);
    const progress = useLabStore.getState().progress.vectors;
    expect(progress).toMatchObject({ attempts: 2, correct: 1 });
    expect(progress.completedChecks).toEqual(["components"]);
    expect(progress.missedConcepts).toEqual([]);
  });

  it("recovers from corrupt persisted JSON", async () => {
    localStorage.setItem("lavl:v1:learning", "{not-json");
    await useLabStore.persist.rehydrate();
    expect(localStorage.getItem("lavl:v1:learning")).toBeNull();
    expect(useLabStore.getState().progress.vectors.attempts).toBe(0);
  });
});
