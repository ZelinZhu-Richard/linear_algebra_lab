import {
  ELIMINATION_PRESETS,
  RANK_PRESETS,
  SPAN_PRESETS,
  TRANSFORMATION_PRESETS,
  VECTOR_PRESETS,
} from "./presets";
import type { QuickCheckId } from "./quick-checks";
import type { StoryboardId } from "./storyboards";
import type { LearningModuleMetadata } from "./types";

export const LEARNING_MODULES = [
  {
    id: "vectors",
    sequence: 1,
    route: "/learn/vectors",
    shortTitle: "Vectors",
    title: "Vector Explorer",
    eyebrow: "Directions, components, and combinations",
    description:
      "Build vectors from components, scale and add them, and see how coefficients choose a destination.",
    concepts: [
      "scalars",
      "vectors in R² and R³",
      "components",
      "magnitude and direction",
      "addition and subtraction",
      "scalar multiplication",
      "linear combinations",
      "standard basis vectors",
      "unit normalization",
    ],
    copy: {
      conceptSentence:
        "A vector records a direction and amount of movement, and a linear combination blends several such movements.",
      algebraSummary:
        "Add vectors component by component; multiplying by a scalar stretches, shrinks, or reverses every component together.",
      formalDefinition:
        "For vectors v₁,…,vₖ and scalars c₁,…,cₖ, the vector c₁v₁ + ··· + cₖvₖ is a linear combination.",
      notice: {
        title: "Coordinates and arrows say the same thing",
        body: "The entries tell how far the arrow moves along each coordinate direction. Moving a copy of the arrow without rotating or resizing it does not change the vector.",
      },
      commonMistake: {
        title: "A zero vector has no unique direction",
        body: "Its magnitude is zero, so normalizing it would require division by zero. Keep it as zero instead of producing a direction or NaN.",
      },
      workedExample: {
        title: "Combine two vectors exactly",
        setup: "Let v₁ = [1, 3]ᵀ and v₂ = [4, 1]ᵀ. Find 2v₁ − v₂.",
        steps: [
          "Scale v₁: 2v₁ = [2, 6]ᵀ.",
          "Reverse v₂: −v₂ = [−4, −1]ᵀ.",
          "Add components: [2 − 4, 6 − 1]ᵀ = [−2, 5]ᵀ.",
        ],
        conclusion:
          "The geometric head-to-tail sum and the component calculation both end at [−2, 5]ᵀ.",
      },
    },
    presets: VECTOR_PRESETS,
    storyboardIds: [
      "vector-what-is-a-vector",
      "vector-scalar-multiplication",
      "vector-addition",
      "vector-linear-combination",
    ] as const satisfies readonly StoryboardId[],
    quickCheckIds: [
      "vectors-scalar-multiple",
      "vectors-sum",
      "vectors-target-coefficients",
      "vectors-same-direction",
      "vectors-identify-component",
      "vectors-negative-scalar",
    ] as const satisfies readonly QuickCheckId[],
  },
  {
    id: "transformations",
    sequence: 2,
    route: "/learn/transformations",
    shortTitle: "Transformations",
    title: "Matrix Transformation and Determinant Lab",
    eyebrow: "Matrices move basis directions—and everything built from them",
    description:
      "Watch matrix columns move the coordinate basis, then connect grid deformation to determinant, rank, and invertibility.",
    concepts: [
      "matrix-vector multiplication",
      "matrices as transformations",
      "transformed standard basis",
      "determinant as signed area scaling",
      "determinant as signed volume scaling",
      "orientation",
      "rank and dimension collapse",
      "singular and invertible transformations",
      "inverse transformations",
    ],
    copy: {
      conceptSentence:
        "A matrix transforms every vector by first moving the standard basis vectors and then preserving linear combinations.",
      algebraSummary:
        "If A has columns a₁,…,aₙ, then Ax = x₁a₁ + ··· + xₙaₙ; the same rule moves every point of the grid.",
      formalDefinition:
        "The map T(x) = Ax is linear: T(u + v) = T(u) + T(v) and T(cu) = cT(u). For square A, |det(A)| is the area or volume scale.",
      notice: {
        title: "The columns are destination vectors",
        body: "Column i is Aeᵢ, the destination of the i-th standard basis vector. This is why columns—not rows—control the visible basis arrows.",
      },
      commonMistake: {
        title: "Negative determinant does not mean negative area",
        body: "Area and volume remain nonnegative and scale by |det(A)|. The sign records whether orientation is preserved or reversed.",
      },
      workedExample: {
        title: "Read a product from the columns",
        setup:
          "Let A have columns a₁ = [2, 0]ᵀ and a₂ = [1, 1]ᵀ, and let x = [3, −1]ᵀ.",
        steps: [
          "Use the coordinates of x as weights: Ax = 3a₁ − a₂.",
          "Scale the columns: 3a₁ = [6, 0]ᵀ and −a₂ = [−1, −1]ᵀ.",
          "Add them to obtain Ax = [5, −1]ᵀ.",
        ],
        conclusion:
          "The grid point at x moves to [5, −1]ᵀ under the same rule that moves the basis vectors.",
      },
    },
    presets: TRANSFORMATION_PRESETS,
    storyboardIds: [
      "transform-columns-tell-the-story",
      "transform-transforming-the-grid",
      "transform-determinant-as-area",
      "transform-determinant-as-volume",
      "transform-inverse-transformation",
    ] as const satisfies readonly StoryboardId[],
    quickCheckIds: [
      "transform-area-change",
      "transform-orientation",
      "transform-invertibility",
      "transform-first-basis-image",
      "transform-second-basis-image",
      "transform-dimension-collapse",
      "transform-vector-product",
      "transform-match-matrix",
    ] as const satisfies readonly QuickCheckId[],
  },
  {
    id: "elimination",
    sequence: 3,
    route: "/learn/elimination",
    shortTitle: "Elimination",
    title: "Gaussian Elimination Stepper",
    eyebrow: "Change the equations without changing their shared solutions",
    description:
      "Turn equations into an augmented matrix, follow every row operation, and read unique, infinite, or impossible solution sets.",
    concepts: [
      "systems of linear equations",
      "coefficient and augmented matrices",
      "elementary row operations",
      "Gaussian elimination",
      "REF and RREF",
      "pivot and free variables",
      "unique, infinite, and inconsistent systems",
      "parametric vector form",
      "solution verification",
    ],
    copy: {
      conceptSentence:
        "Row reduction replaces a system with simpler equations that have exactly the same solution set.",
      algebraSummary:
        "Swap equations, multiply one equation by a nonzero scalar, or add a multiple of one equation to another; record each operation explicitly.",
      formalDefinition:
        "REF has pivots stepping rightward with zeros below; RREF also makes every pivot one and the only nonzero entry in its column.",
      notice: {
        title: "A row operation acts on a whole equation",
        body: "Every entry in the selected augmented row—including the right-hand side—must take part, so the transformed row remains an equivalent equation.",
      },
      commonMistake: {
        title: "A zero row is not automatically a contradiction",
        body: "The row [0 ··· 0 | 0] adds no restriction. Only [0 ··· 0 | c] with c ≠ 0 makes the system inconsistent.",
      },
      workedExample: {
        title: "Eliminate one variable",
        setup: "Solve x + y = 5 and 2x − y = 1.",
        steps: [
          "Use R₂ ← R₂ − 2R₁ to obtain −3y = −9.",
          "Scale R₂ by −1/3 to get y = 3.",
          "Use R₁ ← R₁ − R₂ to get x = 2.",
        ],
        conclusion:
          "Substitution verifies [x, y]ᵀ = [2, 3]ᵀ in both original equations.",
      },
    },
    presets: ELIMINATION_PRESETS,
    storyboardIds: [
      "elimination-equations-become-a-matrix",
      "elimination-row-swap",
      "elimination-row-replacement",
      "elimination-reaching-rref",
      "elimination-three-solution-types",
    ] as const satisfies readonly StoryboardId[],
    quickCheckIds: [
      "elimination-choose-operation",
      "elimination-next-pivot",
      "elimination-free-variables",
      "elimination-classify-system",
      "elimination-contradictory-row",
      "elimination-parametric-form",
      "elimination-check-solution",
    ] as const satisfies readonly QuickCheckId[],
  },
  {
    id: "rank-and-pivots",
    sequence: 4,
    route: "/learn/rank-and-pivots",
    shortTitle: "Rank & pivots",
    title: "Rank and Pivot Explorer",
    eyebrow:
      "Count independent output directions and invisible input directions",
    description:
      "Trace pivots back to original columns, build bases for the fundamental spaces, and see rank-nullity geometrically.",
    concepts: [
      "pivot positions and columns",
      "rank and nullity",
      "column, row, and null spaces",
      "bases and dimensions",
      "pivot and free variables",
      "invertibility",
      "one-to-one transformations",
      "onto transformations",
      "rank-nullity",
    ],
    copy: {
      conceptSentence:
        "Rank counts independent output directions, while nullity counts independent input directions that collapse to zero.",
      algebraSummary:
        "RREF reveals pivot positions; use those indices to select column-space basis vectors from the original matrix.",
      formalDefinition:
        "For A: Rⁿ → Rᵐ, rank(A) is the pivot count and dim Null(A) = n − rank(A). The map is one-to-one iff rank = n and onto iff rank = m.",
      notice: {
        title: "Pivots are addresses, not replacement columns",
        body: "RREF tells which column indices are pivotal. The actual column-space basis uses columns at those indices from the original matrix.",
      },
      commonMistake: {
        title: "Rank does not always equal the number of rows or columns",
        body: "It cannot exceed either count, but dependence may make it smaller. Rectangular matrices must use separate one-to-one and onto tests.",
      },
      workedExample: {
        title: "Find a basis and a null direction",
        setup:
          "Let A have columns a₁ = [1,0,1]ᵀ, a₂ = [2,1,3]ᵀ, and a₃ = [3,1,4]ᵀ.",
        steps: [
          "Observe that a₃ = a₁ + a₂, so the third column is redundant.",
          "The first two columns are independent, giving rank(A) = 2.",
          "With three input columns, nullity(A) = 3 − 2 = 1; [1,1,−1]ᵀ is a null-space basis vector.",
        ],
        conclusion:
          "The column-space basis is {a₁, a₂} from the original matrix, and A[1,1,−1]ᵀ = 0 verifies the lost direction.",
      },
    },
    presets: RANK_PRESETS,
    storyboardIds: [
      "rank-pivots-as-independent-directions",
      "rank-original-matrix-to-rref",
      "rank-dimension-collapse",
      "rank-rank-nullity",
    ] as const satisfies readonly StoryboardId[],
    quickCheckIds: [
      "rank-count-pivots",
      "rank-free-variables",
      "rank-infer-nullity",
      "rank-invertibility",
      "rank-original-pivot-columns",
      "rank-one-to-one",
      "rank-onto",
      "rank-nullity-theorem",
      "rank-dimensional-collapse",
    ] as const satisfies readonly QuickCheckId[],
  },
  {
    id: "span-basis-independence",
    sequence: 5,
    route: "/learn/span-basis-independence",
    shortTitle: "Span & basis",
    title: "Span, Basis, and Independence Explorer",
    eyebrow:
      "Which destinations are reachable—and which vectors are essential?",
    description:
      "Vary vector coefficients to reveal lines, planes, and all of space, then remove redundancy without changing what is reachable.",
    concepts: [
      "span",
      "linear independence and dependence",
      "basis and dimension",
      "redundant vectors",
      "dependence relations",
      "target membership",
      "column space",
      "exact reconstruction coefficients",
    ],
    copy: {
      conceptSentence:
        "Span is the set of destinations reachable by linear combinations; a basis reaches the same set without redundant directions.",
      algebraSummary:
        "Place the vectors in the columns of A: rank(A) is the span dimension, Ac = b tests target membership, and Ac = 0 exposes dependence.",
      formalDefinition:
        "A set is independent when c₁v₁ + ··· + cₖvₖ = 0 forces every cᵢ = 0. A basis is both independent and spanning.",
      notice: {
        title: "A span always passes through the origin",
        body: "Choosing every coefficient to be zero produces the zero vector, so a spanned line or plane cannot be shifted away from the origin.",
      },
      commonMistake: {
        title: "Spanning and independent are different jobs",
        body: "A spanning set may contain redundancy, and an independent set may be too small to fill the ambient space. A basis must do both jobs.",
      },
      workedExample: {
        title: "Reconstruct a target",
        setup: "Let v₁ = [1,1]ᵀ, v₂ = [1,−1]ᵀ, and b = [3,1]ᵀ.",
        steps: [
          "Solve c₁v₁ + c₂v₂ = b componentwise.",
          "The equations c₁ + c₂ = 3 and c₁ − c₂ = 1 give c₁ = 2 and c₂ = 1.",
          "Verify 2[1,1]ᵀ + [1,−1]ᵀ = [3,1]ᵀ.",
        ],
        conclusion:
          "The target belongs to the span, and the two independent vectors form a basis of R².",
      },
    },
    presets: SPAN_PRESETS,
    storyboardIds: [
      "span-span-of-one-vector",
      "span-two-vectors-in-2d",
      "span-two-vectors-in-3d",
      "span-redundancy-and-basis",
      "span-independence",
    ] as const satisfies readonly StoryboardId[],
    quickCheckIds: [
      "span-determine-dependence",
      "span-identify-redundancy",
      "span-select-basis",
      "span-membership",
      "span-dimension",
      "span-is-basis",
      "span-dependence-relation",
    ] as const satisfies readonly QuickCheckId[],
  },
] as const satisfies readonly LearningModuleMetadata[];

export const MODULE_BY_ID = Object.fromEntries(
  LEARNING_MODULES.map((module) => [module.id, module]),
) as {
  [K in (typeof LEARNING_MODULES)[number]["id"]]: Extract<
    (typeof LEARNING_MODULES)[number],
    { id: K }
  >;
};

export const RECOMMENDED_LEARNING_SEQUENCE = LEARNING_MODULES.map(
  ({ id, route, shortTitle, copy }) => ({
    id,
    route,
    title: shortTitle,
    conceptSentence: copy.conceptSentence,
  }),
);
