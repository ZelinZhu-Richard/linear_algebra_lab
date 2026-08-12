import type { HomeOverviewStep } from "./types";

export const HOME_OVERVIEW = [
  {
    id: "vector-appears",
    label: "A vector",
    caption: "A vector begins as a direction and amount of movement.",
    equation: "v=\\begin{bmatrix}2\\\\1\\end{bmatrix}",
    visualCue: "home.draw-first-vector",
    transitionMs: 700,
    reducedMotion: "Show the first vector at its final endpoint.",
  },
  {
    id: "second-vector",
    label: "Another direction",
    caption: "A second vector gives us another movement to combine.",
    equation: "v_1,\\;v_2",
    visualCue: "home.draw-second-vector",
    transitionMs: 650,
    reducedMotion: "Reveal the second vector beside the first.",
  },
  {
    id: "linear-combination",
    label: "Linear combination",
    caption:
      "Scalar weights stretch the vectors, and addition builds a destination.",
    equation: "c_1v_1+c_2v_2=b",
    visualCue: "home.form-linear-combination",
    transitionMs: 950,
    reducedMotion: "Show the two scaled vectors and their completed sum.",
  },
  {
    id: "matrix-columns",
    label: "Vectors become columns",
    caption:
      "Place the available directions in matrix columns and the weights in x.",
    equation: "A=[v_1\\;v_2],\\quad Ax=b",
    visualCue: "home.form-matrix-columns",
    transitionMs: 800,
    reducedMotion:
      "Crossfade from vector labels to the completed matrix equation.",
  },
  {
    id: "transform-grid",
    label: "Matrix transforms a grid",
    caption:
      "The same column rule moves every grid point and preserves linear combinations.",
    equation: "x\\mapsto Ax",
    visualCue: "home.transform-grid",
    transitionMs: 1000,
    reducedMotion:
      "Crossfade from the original grid to the transformed grid with both basis images labeled.",
  },
  {
    id: "system",
    label: "Ask for an input",
    caption: "The system Ax = b asks which input x reaches a chosen target b.",
    equation: "Ax=b",
    visualCue: "home.target-becomes-system",
    transitionMs: 700,
    reducedMotion: "Show the target and the completed equation Ax = b.",
  },
  {
    id: "augmented-matrix",
    label: "Augment the matrix",
    caption: "The coefficient matrix and target sit together as [A | b].",
    equation: "[A\\mid b]",
    visualCue: "home.form-augmented-matrix",
    transitionMs: 750,
    reducedMotion:
      "Crossfade from Ax = b to the corresponding augmented matrix.",
  },
  {
    id: "pivots",
    label: "Pivots emerge",
    caption:
      "Row reduction reveals which variable and column directions are essential.",
    equation: "\\operatorname{rref}([A\\mid b])",
    visualCue: "home.reveal-pivots",
    transitionMs: 900,
    reducedMotion:
      "Show the reduced matrix and mark its pivot positions one at a time.",
  },
  {
    id: "rank",
    label: "Pivot count becomes rank",
    caption:
      "Rank counts the independent directions that survive the transformation.",
    equation: "\\operatorname{rank}(A)=\\#\\{\\text{pivots}\\}",
    visualCue: "home.count-pivots-as-rank",
    transitionMs: 650,
    reducedMotion:
      "Display the pivot count and rank equation beside the reduced matrix.",
  },
  {
    id: "basis",
    label: "Essential vectors form a basis",
    caption:
      "Original pivot columns keep the full span without redundant directions.",
    equation: "\\mathcal B=\\{a_{p_1},\\ldots,a_{p_r}\\}",
    visualCue: "home.select-basis",
    transitionMs: 850,
    reducedMotion:
      "Emphasize original pivot columns and fade the redundant vectors.",
  },
] as const satisfies readonly HomeOverviewStep[];

export const CONCEPT_PATHWAY = [
  "Vectors",
  "Linear combinations",
  "Matrix-vector multiplication",
  "Matrices as transformations",
  "Systems of equations",
  "Row reduction",
  "Pivots and free variables",
  "Rank and nullity",
  "Span and column space",
  "Linear independence",
  "Basis and dimension",
] as const;

export const RECOMMENDED_STUDY_ROUTINE = [
  "Predict what will happen before changing a control.",
  "Play the guided explanation once.",
  "Pause at each checkpoint and restate the idea.",
  "Manipulate the same example in Explore mode.",
  "Read the matching algebra.",
  "Explain the result in words.",
  "Complete the quick check.",
  "Reproduce the calculation by hand.",
] as const;

export const GLOBAL_CONVENTIONS = [
  "Vectors are written as columns.",
  "Transformations use y = Ax.",
  "Matrix columns show where standard basis vectors move.",
  "Exact fractions are preserved whenever possible.",
  "Outputs that depend on approximate expressions are labeled Approximate.",
] as const;
