import type {
  QuickCheckBank,
  QuickCheckOption,
  QuickCheckSpecification,
} from "./types";

function options(
  entries: readonly (readonly [id: string, label: string])[],
): readonly QuickCheckOption[] {
  return entries.map(([id, label]) => ({ id, label }));
}

function feedback(
  explanation: string,
  hint: string,
  correct = "Correct—your answer matches the algebra and geometry.",
) {
  return { correct, hint, explanation } as const;
}

export const VECTOR_QUICK_CHECKS = [
  {
    id: "vectors-scalar-multiple",
    moduleId: "vectors",
    concept: "scalar multiplication",
    prompt: "Compute −3v for v = [2, −1]ᵀ.",
    givens: ["v = [2, −1]ᵀ", "scalar = −3"],
    answer: { kind: "exact-vector", expected: ["-6", "3"] },
    feedback: feedback(
      "Multiply every component by −3: [−3·2, −3·(−1)]ᵀ = [−6, 3]ᵀ.",
      "Apply the same scalar to both components; watch both signs.",
    ),
  },
  {
    id: "vectors-sum",
    moduleId: "vectors",
    concept: "vector addition",
    prompt: "Compute [1, 3]ᵀ + [−2, 4]ᵀ.",
    answer: { kind: "exact-vector", expected: ["-1", "7"] },
    feedback: feedback(
      "Add matching components: 1 + (−2) = −1 and 3 + 4 = 7.",
      "Pair the first entries, then pair the second entries.",
    ),
  },
  {
    id: "vectors-target-coefficients",
    moduleId: "vectors",
    concept: "linear-combination coefficients",
    prompt: "Find c₁ and c₂ so c₁[1,1]ᵀ + c₂[1,−1]ᵀ = [4,2]ᵀ.",
    answer: { kind: "exact-coefficients", expected: ["3", "1"] },
    feedback: feedback(
      "The component equations c₁ + c₂ = 4 and c₁ − c₂ = 2 give c₁ = 3 and c₂ = 1.",
      "Write one equation for each component, then add the equations.",
    ),
  },
  {
    id: "vectors-same-direction",
    moduleId: "vectors",
    concept: "vector direction",
    prompt: "How are v = [2, −1]ᵀ and w = [−6, 3]ᵀ related?",
    answer: {
      kind: "choice",
      options: options([
        ["same", "Same direction"],
        ["opposite", "Opposite directions"],
        ["neither", "Neither collinear nor opposite"],
      ]),
      correctOptionIds: ["opposite"],
    },
    feedback: feedback(
      "w = −3v. A negative multiple is collinear with v but points in the opposite direction.",
      "Check whether one vector is a scalar multiple of the other, then inspect the scalar's sign.",
    ),
  },
  {
    id: "vectors-identify-component",
    moduleId: "vectors",
    concept: "components",
    prompt: "What is the second component of v = [−2, 5, 1]ᵀ?",
    answer: { kind: "exact-scalar", expected: "5" },
    feedback: feedback(
      "Column-vector entries are ordered by coordinate direction, so the second component is 5.",
      "Read the middle entry of the three-entry column.",
    ),
  },
  {
    id: "vectors-negative-scalar",
    moduleId: "vectors",
    concept: "negative scalar",
    prompt: "For nonzero v, what does multiplying by −1/2 do?",
    answer: {
      kind: "choice",
      options: options([
        ["reverse-half", "Reverses direction and halves the magnitude"],
        ["same-double", "Keeps direction and doubles the magnitude"],
        ["rotate", "Rotates the vector by 90°"],
      ]),
      correctOptionIds: ["reverse-half"],
    },
    feedback: feedback(
      "The negative sign reverses direction, and |−1/2| = 1/2 scales the magnitude.",
      "Treat the scalar's sign and absolute value as two separate clues.",
    ),
  },
] as const satisfies readonly QuickCheckSpecification[];

export const TRANSFORMATION_QUICK_CHECKS = [
  {
    id: "transform-area-change",
    moduleId: "transformations",
    concept: "determinant area scale",
    prompt: "By what factor does A = diag(3, −2) scale physical area?",
    answer: { kind: "exact-scalar", expected: "6" },
    feedback: feedback(
      "det(A) = 3(−2) = −6, so physical area scales by |−6| = 6.",
      "Use the absolute value of the determinant for physical area.",
    ),
  },
  {
    id: "transform-orientation",
    moduleId: "transformations",
    concept: "orientation",
    prompt: "Does A = diag(3, −2) preserve or reverse orientation?",
    answer: {
      kind: "choice",
      options: options([
        ["preserve", "Preserves orientation"],
        ["reverse", "Reverses orientation"],
        ["collapse", "Collapses dimension"],
      ]),
      correctOptionIds: ["reverse"],
    },
    feedback: feedback(
      "The determinant is −6. A negative determinant reverses orientation.",
      "The sign—not the magnitude—of det(A) answers this question.",
    ),
  },
  {
    id: "transform-invertibility",
    moduleId: "transformations",
    concept: "singular versus invertible",
    prompt: "Is [[1, 2], [2, 4]] invertible?",
    answer: {
      kind: "choice",
      options: options([
        ["yes", "Yes"],
        ["no", "No"],
      ]),
      correctOptionIds: ["no"],
    },
    feedback: feedback(
      "The second column is twice the first, so det(A) = 0 and the plane collapses to a line.",
      "Check whether the columns are independent or compute the determinant.",
    ),
  },
  {
    id: "transform-first-basis-image",
    moduleId: "transformations",
    concept: "first basis image",
    prompt: "For A = [[2, 3], [−1, 4]], what is Ae₁?",
    answer: { kind: "exact-vector", expected: ["2", "-1"] },
    feedback: feedback(
      "Ae₁ is the first column of A, [2, −1]ᵀ.",
      "Multiplying by e₁ selects the first matrix column.",
    ),
  },
  {
    id: "transform-second-basis-image",
    moduleId: "transformations",
    concept: "second basis image",
    prompt: "For A = [[2, 3], [−1, 4]], what is Ae₂?",
    answer: { kind: "exact-vector", expected: ["3", "4"] },
    feedback: feedback(
      "Ae₂ is the second column of A, [3, 4]ᵀ.",
      "Multiplying by e₂ selects the second matrix column.",
    ),
  },
  {
    id: "transform-dimension-collapse",
    moduleId: "transformations",
    concept: "dimension collapse",
    prompt:
      "The 3×3 matrix diag(1, 1, 0) sends all of R³ into what kind of set?",
    answer: {
      kind: "choice",
      options: options([
        ["space", "All of R³"],
        ["plane", "A plane through the origin"],
        ["line", "A line through the origin"],
        ["point", "Only the origin"],
      ]),
      correctOptionIds: ["plane"],
    },
    feedback: feedback(
      "The first two independent directions survive and the third collapses, so rank 2 produces the xy-plane.",
      "Count the nonzero independent output directions.",
    ),
  },
  {
    id: "transform-vector-product",
    moduleId: "transformations",
    concept: "matrix-vector multiplication",
    prompt: "Compute [[2, 1], [0, −1]][3, −2]ᵀ.",
    answer: { kind: "exact-vector", expected: ["4", "2"] },
    feedback: feedback(
      "The output is 3[2,0]ᵀ − 2[1,−1]ᵀ = [4,2]ᵀ.",
      "Use the input entries as weights on the matrix columns.",
    ),
  },
  {
    id: "transform-match-matrix",
    moduleId: "transformations",
    concept: "recognize transformation",
    prompt: "Which matrix sends (x, y) to (x + y, y)?",
    answer: {
      kind: "choice",
      options: options([
        ["horizontal", "[[1, 1], [0, 1]]"],
        ["vertical", "[[1, 0], [1, 1]]"],
        ["reflection", "[[1, 0], [0, −1]]"],
      ]),
      correctOptionIds: ["horizontal"],
    },
    feedback: feedback(
      "[[1,1],[0,1]][x,y]ᵀ = [x+y,y]ᵀ, a horizontal shear.",
      "Multiply each candidate by [x,y]ᵀ and compare coordinates.",
    ),
  },
] as const satisfies readonly QuickCheckSpecification[];

export const ELIMINATION_QUICK_CHECKS = [
  {
    id: "elimination-choose-operation",
    moduleId: "elimination",
    concept: "row replacement",
    prompt:
      "Which operation clears the 3 below the leading 1 in [[1,2|3],[3,5|4]]?",
    answer: {
      kind: "row-operation",
      expected: "R_2 <- R_2 - 3R_1",
      acceptedAliases: ["R2<-R2-3R1", "R₂ ← R₂ − 3R₁"],
    },
    feedback: feedback(
      "The first entry becomes 3 − 3·1 = 0, and the operation applies to the entire augmented row.",
      "Choose a multiple of row 1 that cancels the target 3.",
    ),
  },
  {
    id: "elimination-next-pivot",
    moduleId: "elimination",
    concept: "pivot position",
    prompt: "In [[1,2,0],[0,3,1],[0,0,0]], where is the second pivot position?",
    answer: {
      kind: "choice",
      options: options([
        ["r2c2", "Row 2, column 2"],
        ["r2c3", "Row 2, column 3"],
        ["r3c3", "Row 3, column 3"],
      ]),
      correctOptionIds: ["r2c2"],
    },
    feedback: feedback(
      "The leading nonzero entry of row 2 is 3 in column 2.",
      "Scan the second nonzero row from left to right.",
    ),
  },
  {
    id: "elimination-free-variables",
    moduleId: "elimination",
    concept: "free variables",
    prompt:
      "If RREF has pivots in columns 1 and 2 of a four-variable system, which variables are free?",
    answer: {
      kind: "choice",
      options: options([
        ["x1x2", "x₁ and x₂"],
        ["x3x4", "x₃ and x₄"],
        ["x2x4", "x₂ and x₄"],
      ]),
      correctOptionIds: ["x3x4"],
    },
    feedback: feedback(
      "Nonpivot variable columns 3 and 4 correspond to free variables x₃ and x₄.",
      "Match pivot columns to pivot variables; every remaining variable is free.",
    ),
  },
  {
    id: "elimination-classify-system",
    moduleId: "elimination",
    concept: "system classification",
    prompt: "How is a system classified when its RREF contains [0, 0 | 1]?",
    answer: {
      kind: "choice",
      options: options([
        ["unique", "Unique solution"],
        ["infinite", "Infinitely many solutions"],
        ["none", "No solution"],
      ]),
      correctOptionIds: ["none"],
    },
    feedback: feedback(
      "The row means 0 = 1, a contradiction, so no vector satisfies the system.",
      "Translate the augmented row back into an equation.",
    ),
  },
  {
    id: "elimination-contradictory-row",
    moduleId: "elimination",
    concept: "contradictory row",
    prompt: "What does the augmented row [0, 0, 0 | −5] say?",
    answer: {
      kind: "choice",
      options: options([
        ["identity", "0 = −5, so the system is inconsistent"],
        ["free", "x₃ is free"],
        ["zero-row", "The row adds no restriction"],
      ]),
      correctOptionIds: ["identity"],
    },
    feedback: feedback(
      "All variable terms vanish, leaving the false statement 0 = −5.",
      "Read the left side and right side separately.",
    ),
  },
  {
    id: "elimination-parametric-form",
    moduleId: "elimination",
    concept: "parametric vector form",
    prompt:
      "Write the solution of x + 2z = 4 and y − z = 2 in parametric vector form.",
    answer: {
      kind: "parametric-vector-form",
      particular: ["4", "2", "0"],
      directions: [["-2", "1", "1"]],
    },
    feedback: feedback(
      "Let z = t. Then x = 4 − 2t and y = 2 + t, so [x,y,z]ᵀ = [4,2,0]ᵀ + t[−2,1,1]ᵀ.",
      "Choose the free variable z as a parameter and separate constants from its coefficients.",
    ),
  },
  {
    id: "elimination-check-solution",
    moduleId: "elimination",
    concept: "solution verification",
    prompt: "Does [2,3]ᵀ solve x + y = 5 and 2x − y = 1?",
    answer: {
      kind: "choice",
      options: options([
        ["yes", "Yes, it satisfies both equations"],
        ["first-only", "It satisfies only the first"],
        ["neither", "It satisfies neither"],
      ]),
      correctOptionIds: ["yes"],
    },
    feedback: feedback(
      "2 + 3 = 5 and 2·2 − 3 = 1, so the residual Ax − b is zero.",
      "Substitute the proposed coordinates into every original equation.",
    ),
  },
] as const satisfies readonly QuickCheckSpecification[];

export const RANK_QUICK_CHECKS = [
  {
    id: "rank-count-pivots",
    moduleId: "rank-and-pivots",
    concept: "pivot count",
    prompt: "An RREF has leading 1s in columns 1, 3, and 4. What is its rank?",
    answer: { kind: "exact-scalar", expected: "3" },
    feedback: feedback(
      "Rank is the number of pivots, so three leading 1s give rank 3.",
      "Count pivot positions, not matrix rows or columns in general.",
    ),
  },
  {
    id: "rank-free-variables",
    moduleId: "rank-and-pivots",
    concept: "free-variable count",
    prompt:
      "A matrix has 5 columns and pivots in columns 1, 2, and 5. How many free variables are there?",
    answer: { kind: "exact-scalar", expected: "2" },
    feedback: feedback(
      "Columns 3 and 4 are nonpivot columns, so they give two free variables.",
      "Subtract the pivot count from the number of variable columns.",
    ),
  },
  {
    id: "rank-infer-nullity",
    moduleId: "rank-and-pivots",
    concept: "nullity",
    prompt: "If A has 5 columns and rank(A) = 3, what is nullity(A)?",
    answer: { kind: "exact-scalar", expected: "2" },
    feedback: feedback(
      "Rank–nullity gives nullity(A) = 5 − 3 = 2.",
      "Use the number of columns as n.",
    ),
  },
  {
    id: "rank-invertibility",
    moduleId: "rank-and-pivots",
    concept: "invertibility",
    prompt: "Can a 3×3 matrix of rank 2 be invertible?",
    answer: {
      kind: "choice",
      options: options([
        ["yes", "Yes"],
        ["no", "No"],
      ]),
      correctOptionIds: ["no"],
    },
    feedback: feedback(
      "An invertible 3×3 matrix needs three pivots. Rank 2 means at least one direction is lost.",
      "A square matrix is invertible exactly when its rank equals its size.",
    ),
  },
  {
    id: "rank-original-pivot-columns",
    moduleId: "rank-and-pivots",
    concept: "column-space basis",
    prompt:
      "RREF shows pivots in columns 1 and 3. Which columns form the standard column-space basis?",
    answer: {
      kind: "choice",
      options: options([
        ["original-13", "Columns 1 and 3 of the original matrix"],
        ["rref-13", "Columns 1 and 3 of the RREF"],
        ["original-12", "Columns 1 and 2 of the original matrix"],
      ]),
      correctOptionIds: ["original-13"],
    },
    feedback: feedback(
      "Pivot indices come from RREF, but the basis vectors are the corresponding original columns.",
      "Use RREF for addresses and the original matrix for vectors.",
    ),
  },
  {
    id: "rank-one-to-one",
    moduleId: "rank-and-pivots",
    concept: "one-to-one",
    prompt: "A: R³ → R⁴ has rank 3. Is the transformation one-to-one?",
    answer: {
      kind: "choice",
      options: options([
        ["yes", "Yes"],
        ["no", "No"],
      ]),
      correctOptionIds: ["yes"],
    },
    feedback: feedback(
      "There are n = 3 input columns and rank(A) = 3, so nullity is zero and A is one-to-one.",
      "Compare rank with the input dimension n.",
    ),
  },
  {
    id: "rank-onto",
    moduleId: "rank-and-pivots",
    concept: "onto",
    prompt: "A: R⁴ → R³ has rank 2. Is the transformation onto R³?",
    answer: {
      kind: "choice",
      options: options([
        ["yes", "Yes"],
        ["no", "No"],
      ]),
      correctOptionIds: ["no"],
    },
    feedback: feedback(
      "Onto R³ requires rank equal to m = 3. Rank 2 reaches only a plane-like subspace.",
      "Compare rank with the output dimension m.",
    ),
  },
  {
    id: "rank-nullity-theorem",
    moduleId: "rank-and-pivots",
    concept: "rank-nullity theorem",
    prompt: "A matrix has 6 columns and nullity 2. What is its rank?",
    answer: { kind: "exact-scalar", expected: "4" },
    feedback: feedback(
      "rank(A) + nullity(A) = 6, so rank(A) = 4.",
      "Solve rank + 2 = 6.",
    ),
  },
  {
    id: "rank-dimensional-collapse",
    moduleId: "rank-and-pivots",
    concept: "geometric rank",
    prompt: "A linear map from R³ has rank 1. What shape is its image?",
    answer: {
      kind: "choice",
      options: options([
        ["space", "All of R³"],
        ["plane", "A plane through the origin"],
        ["line", "A line through the origin"],
        ["point", "Only the origin"],
      ]),
      correctOptionIds: ["line"],
    },
    feedback: feedback(
      "Rank is the image dimension. A one-dimensional linear subspace is a line through the origin.",
      "Translate the rank number into the dimension of the output span.",
    ),
  },
] as const satisfies readonly QuickCheckSpecification[];

export const SPAN_QUICK_CHECKS = [
  {
    id: "span-determine-dependence",
    moduleId: "span-basis-independence",
    concept: "linear dependence",
    prompt: "Are [1,2]ᵀ and [2,4]ᵀ linearly independent?",
    answer: {
      kind: "choice",
      options: options([
        ["independent", "Independent"],
        ["dependent", "Dependent"],
      ]),
      correctOptionIds: ["dependent"],
    },
    feedback: feedback(
      "The second vector is 2 times the first, so the relation 2v₁ − v₂ = 0 is nontrivial.",
      "Check whether one vector is a scalar multiple of the other.",
    ),
  },
  {
    id: "span-identify-redundancy",
    moduleId: "span-basis-independence",
    concept: "redundancy",
    prompt:
      "If v₃ = v₁ + v₂, which vector is explicitly rebuilt from the others?",
    answer: {
      kind: "choice",
      options: options([
        ["v1", "v₁"],
        ["v2", "v₂"],
        ["v3", "v₃"],
      ]),
      correctOptionIds: ["v3"],
    },
    feedback: feedback(
      "The equation already writes v₃ as a combination of v₁ and v₂, so v₃ is redundant in that presentation.",
      "Look for the vector isolated on one side of the relation.",
    ),
  },
  {
    id: "span-select-basis",
    moduleId: "span-basis-independence",
    concept: "basis selection",
    prompt:
      "For v₁ = [1,0]ᵀ, v₂ = [2,0]ᵀ, and v₃ = [0,1]ᵀ, which listed pair is a basis of R²?",
    answer: {
      kind: "choice",
      options: options([
        ["v1v2", "{v₁, v₂}"],
        ["v1v3", "{v₁, v₃}"],
        ["v2only", "{v₂}"],
      ]),
      correctOptionIds: ["v1v3"],
    },
    feedback: feedback(
      "v₁ and v₃ point in independent coordinate directions and span R²; v₁ and v₂ are collinear.",
      "A basis of R² needs two noncollinear vectors.",
    ),
  },
  {
    id: "span-membership",
    moduleId: "span-basis-independence",
    concept: "target membership",
    prompt: "Find coefficients for [3,1]ᵀ using v₁ = [1,1]ᵀ and v₂ = [1,−1]ᵀ.",
    answer: { kind: "exact-coefficients", expected: ["2", "1"] },
    feedback: feedback(
      "2v₁ + v₂ = 2[1,1]ᵀ + [1,−1]ᵀ = [3,1]ᵀ, so the target belongs to the span.",
      "Solve c₁ + c₂ = 3 and c₁ − c₂ = 1.",
    ),
  },
  {
    id: "span-dimension",
    moduleId: "span-basis-independence",
    concept: "span dimension",
    prompt: "Two noncollinear vectors in R³ span a subspace of what dimension?",
    answer: { kind: "exact-scalar", expected: "2" },
    feedback: feedback(
      "Two independent directions have rank 2, so they span a plane through the origin.",
      "Noncollinear means the second vector adds one new direction.",
    ),
  },
  {
    id: "span-is-basis",
    moduleId: "span-basis-independence",
    concept: "basis of ambient space",
    prompt: "Do e₁ and e₂ alone form a basis of R³?",
    answer: {
      kind: "choice",
      options: options([
        ["yes", "Yes"],
        ["no-independent", "No; they are dependent"],
        ["no-span", "No; they are independent but do not span R³"],
      ]),
      correctOptionIds: ["no-span"],
    },
    feedback: feedback(
      "e₁ and e₂ are independent, but their combinations stay in the xy-plane and cannot reach vectors with nonzero z-coordinate.",
      "A basis must be both independent and spanning.",
    ),
  },
  {
    id: "span-dependence-relation",
    moduleId: "span-basis-independence",
    concept: "dependence relation",
    prompt:
      "If v₃ = v₁ + v₂, which coefficient vector gives a nontrivial relation c₁v₁ + c₂v₂ + c₃v₃ = 0?",
    answer: { kind: "exact-coefficients", expected: ["1", "1", "-1"] },
    feedback: feedback(
      "Move v₃ to the left: v₁ + v₂ − v₃ = 0, giving coefficients [1,1,−1]ᵀ.",
      "Rewrite the given equation with zero on one side.",
    ),
  },
] as const satisfies readonly QuickCheckSpecification[];

export const QUICK_CHECK_BANKS = [
  {
    moduleId: "vectors",
    version: 1,
    selectionSalt: "lavl:vectors:v1",
    questions: VECTOR_QUICK_CHECKS,
  },
  {
    moduleId: "transformations",
    version: 1,
    selectionSalt: "lavl:transformations:v1",
    questions: TRANSFORMATION_QUICK_CHECKS,
  },
  {
    moduleId: "elimination",
    version: 1,
    selectionSalt: "lavl:elimination:v1",
    questions: ELIMINATION_QUICK_CHECKS,
  },
  {
    moduleId: "rank-and-pivots",
    version: 1,
    selectionSalt: "lavl:rank-and-pivots:v1",
    questions: RANK_QUICK_CHECKS,
  },
  {
    moduleId: "span-basis-independence",
    version: 1,
    selectionSalt: "lavl:span-basis-independence:v1",
    questions: SPAN_QUICK_CHECKS,
  },
] as const satisfies readonly QuickCheckBank[];

export const QUICK_CHECKS = [
  ...VECTOR_QUICK_CHECKS,
  ...TRANSFORMATION_QUICK_CHECKS,
  ...ELIMINATION_QUICK_CHECKS,
  ...RANK_QUICK_CHECKS,
  ...SPAN_QUICK_CHECKS,
] as const;

export type QuickCheckId = (typeof QUICK_CHECKS)[number]["id"];

export const QUICK_CHECK_BY_ID = Object.fromEntries(
  QUICK_CHECKS.map((question) => [question.id, question]),
) as Record<(typeof QUICK_CHECKS)[number]["id"], (typeof QUICK_CHECKS)[number]>;
