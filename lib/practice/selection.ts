import type { QuickCheckSpecification } from "@/lib/content";

function hashText(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Return one deterministic permutation without mutating the source bank. */
export function seededQuestionOrder<T extends QuickCheckSpecification>(
  questions: readonly T[],
  selectionSalt: string,
  seed: string | number,
  cycle = 0,
): T[] {
  const order = [...questions];
  const identity = questions.map((question) => question.id).join("|");
  const random = mulberry32(
    hashText(`${selectionSalt}:${String(seed)}:${cycle}:${identity}`),
  );
  for (let index = order.length - 1; index > 0; index -= 1) {
    const selected = Math.floor(random() * (index + 1));
    [order[index], order[selected]] = [order[selected], order[index]];
  }
  return order;
}

export interface SeededQuestionSelection<
  T extends QuickCheckSpecification = QuickCheckSpecification,
> {
  readonly question: T;
  readonly draw: number;
  readonly cycle: number;
  readonly position: number;
}

/**
 * Select a deterministic question. Each cycle visits every bank item once,
 * and adjacent cycles avoid repeating the same question at their boundary.
 */
export function selectSeededQuestion<T extends QuickCheckSpecification>(
  questions: readonly T[],
  selectionSalt: string,
  seed: string | number,
  draw: number,
): SeededQuestionSelection<T> | null {
  if (questions.length === 0) return null;
  const normalizedDraw = Number.isSafeInteger(draw) && draw >= 0 ? draw : 0;
  const cycle = Math.floor(normalizedDraw / questions.length);
  const position = normalizedDraw % questions.length;
  // A two-item bank keeps one stable order; alternating two permutations would
  // necessarily repeat an item at every cycle boundary.
  const order = seededQuestionOrder(
    questions,
    selectionSalt,
    seed,
    questions.length === 2 ? 0 : cycle,
  );

  if (cycle > 0 && questions.length > 2) {
    const previous = seededQuestionOrder(
      questions,
      selectionSalt,
      seed,
      cycle - 1,
    );
    if (order[0].id === previous.at(-1)?.id) {
      [order[0], order[1]] = [order[1], order[0]];
    }
  }

  return {
    question: order[position],
    draw: normalizedDraw,
    cycle,
    position,
  };
}
