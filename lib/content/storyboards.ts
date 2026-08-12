import type { StoryboardCheckpoint, StoryboardDefinition } from "./types";

type CheckpointDraft = Omit<
  StoryboardCheckpoint,
  "transitionMs" | "pauseAfter" | "reducedMotion"
> &
  Partial<
    Pick<StoryboardCheckpoint, "transitionMs" | "pauseAfter" | "reducedMotion">
  >;

function checkpoint(draft: CheckpointDraft): StoryboardCheckpoint {
  return {
    transitionMs: 900,
    pauseAfter: true,
    reducedMotion: `Show the completed state without sweeping motion: ${draft.caption}`,
    ...draft,
  };
}

export const VECTOR_STORYBOARDS = [
  {
    id: "vector-what-is-a-vector",
    moduleId: "vectors",
    sceneLabel: "Scene A",
    title: "What Is a Vector?",
    learningObjective:
      "Connect an arrow, its components, its magnitude, and its direction without tying the vector to one location.",
    initialCamera:
      "Locked front view with equal x/y scaling and the origin centered.",
    checkpoints: [
      checkpoint({
        id: "axes",
        label: "Coordinate frame",
        caption: "The axes give us agreed directions for measuring movement.",
        visualCue: "vector.show-axes",
      }),
      checkpoint({
        id: "arrow",
        label: "Arrow from origin",
        caption:
          "This arrow represents one movement from the origin to (3, 2).",
        equation: "v=\\begin{bmatrix}3\\\\2\\end{bmatrix}",
        highlightTokens: ["v"],
        visualCue: "vector.draw-primary-arrow",
      }),
      checkpoint({
        id: "components",
        label: "Component guides",
        caption:
          "Three units right and two units up are the vector's components.",
        equation: "v=3e_1+2e_2",
        highlightTokens: ["3e_1", "2e_2"],
        visualCue: "vector.reveal-component-guides",
      }),
      checkpoint({
        id: "coordinate-highlight",
        label: "Coordinates",
        caption: "Each guide matches the entry in the coordinate column.",
        equation: "v=\\begin{bmatrix}3\\\\2\\end{bmatrix}",
        highlightTokens: ["3", "2"],
        visualCue: "vector.sync-components-to-equation",
      }),
      checkpoint({
        id: "translation",
        label: "Same vector, new tail",
        caption:
          "A translated copy has the same length and direction, so it is the same abstract vector.",
        visualCue: "vector.translate-ghost-copy",
      }),
      checkpoint({
        id: "magnitude",
        label: "Magnitude",
        caption: "The Pythagorean theorem gives the arrow length √13.",
        equation: "\\lVert v\\rVert=\\sqrt{3^2+2^2}=\\sqrt{13}",
        highlightTokens: ["\\sqrt{13}"],
        visualCue: "vector.reveal-magnitude",
      }),
      checkpoint({
        id: "direction",
        label: "Direction",
        caption:
          "Direction records where the nonzero arrow points, separately from its length.",
        equation: "\\hat v=\\frac{v}{\\lVert v\\rVert}",
        highlightTokens: ["\\hat v"],
        visualCue: "vector.reveal-direction-ray",
      }),
      checkpoint({
        id: "zero-vector",
        label: "Zero vector",
        caption: "The zero vector has magnitude zero but no unique direction.",
        equation:
          "0=\\begin{bmatrix}0\\\\0\\end{bmatrix},\\quad\\lVert0\\rVert=0",
        highlightTokens: ["0"],
        visualCue: "vector.contrast-zero-vector",
      }),
    ],
  },
  {
    id: "vector-scalar-multiplication",
    moduleId: "vectors",
    sceneLabel: "Scene B",
    title: "Scalar Multiplication",
    learningObjective:
      "See how a scalar changes vector length and orientation while preserving its line of action.",
    initialCamera:
      "Locked front view centered on the vector and its full scalar range.",
    checkpoints: [
      checkpoint({
        id: "original",
        label: "Start with v",
        caption: "Use v as the reference length and direction.",
        equation: "v=\\begin{bmatrix}2\\\\1\\end{bmatrix}",
        highlightTokens: ["v"],
        visualCue: "scalar.show-original",
      }),
      checkpoint({
        id: "double",
        label: "Double",
        caption:
          "Multiplying by 2 doubles every component and the arrow length.",
        equation: "2v=\\begin{bmatrix}4\\\\2\\end{bmatrix}",
        highlightTokens: ["2"],
        visualCue: "scalar.scale-to-double",
      }),
      checkpoint({
        id: "half",
        label: "Halve",
        caption:
          "Multiplying by 1/2 halves the length without changing direction.",
        equation: "\\frac12v=\\begin{bmatrix}1\\\\1/2\\end{bmatrix}",
        highlightTokens: ["\\frac12"],
        visualCue: "scalar.scale-to-half",
      }),
      checkpoint({
        id: "negative",
        label: "Reverse",
        caption:
          "A negative scalar reverses direction; −v keeps the same length.",
        equation: "-v=\\begin{bmatrix}-2\\\\-1\\end{bmatrix}",
        highlightTokens: ["-1"],
        visualCue: "scalar.reverse-direction",
      }),
      checkpoint({
        id: "coefficient-sync",
        label: "Follow the coefficient",
        caption:
          "The highlighted coefficient controls the matching arrow continuously.",
        equation: "cv=\\begin{bmatrix}2c\\\\c\\end{bmatrix}",
        highlightTokens: ["c"],
        visualCue: "scalar.scrub-coefficient",
      }),
      checkpoint({
        id: "zero-scalar",
        label: "Multiply by zero",
        caption:
          "At c = 0, every component becomes zero and the arrow collapses to the origin.",
        equation: "0v=0",
        highlightTokens: ["0"],
        visualCue: "scalar.collapse-to-zero",
      }),
    ],
  },
  {
    id: "vector-addition",
    moduleId: "vectors",
    sceneLabel: "Scene C",
    title: "Vector Addition",
    learningObjective:
      "Connect component-wise addition, head-to-tail motion, and the parallelogram diagonal.",
    initialCamera:
      "Locked front view containing u, v, and u + v with equal axis scaling.",
    checkpoints: [
      checkpoint({
        id: "show-addends",
        label: "Two addends",
        caption:
          "Both vectors begin at the origin so their directions are easy to compare.",
        equation:
          "u=\\begin{bmatrix}3\\\\1\\end{bmatrix},\\quad v=\\begin{bmatrix}1\\\\2\\end{bmatrix}",
        highlightTokens: ["u", "v"],
        visualCue: "addition.show-addends",
      }),
      checkpoint({
        id: "ghost-copy",
        label: "Head to tail",
        caption:
          "Translate a ghost copy of v to the head of u without changing v.",
        visualCue: "addition.translate-ghost-v",
      }),
      checkpoint({
        id: "result",
        label: "Draw the sum",
        caption: "The arrow from the origin to the new endpoint is u + v.",
        equation: "u+v=\\begin{bmatrix}4\\\\3\\end{bmatrix}",
        highlightTokens: ["u+v"],
        visualCue: "addition.draw-result",
      }),
      checkpoint({
        id: "parallelogram",
        label: "Reveal parallelogram",
        caption:
          "Translated copies close a parallelogram whose diagonal is the same sum.",
        visualCue: "addition.reveal-parallelogram",
      }),
      checkpoint({
        id: "components",
        label: "Add components",
        caption:
          "Horizontal parts add together, and vertical parts add together.",
        equation:
          "\\begin{bmatrix}3\\\\1\\end{bmatrix}+\\begin{bmatrix}1\\\\2\\end{bmatrix}=\\begin{bmatrix}3+1\\\\1+2\\end{bmatrix}",
        highlightTokens: ["3+1", "1+2"],
        visualCue: "addition.sync-component-sums",
      }),
      checkpoint({
        id: "agreement",
        label: "One result",
        caption:
          "Head-to-tail geometry and component arithmetic agree because both combine the same coordinate movements.",
        equation: "u+v=\\begin{bmatrix}4\\\\3\\end{bmatrix}",
        visualCue: "addition.confirm-agreement",
      }),
    ],
  },
  {
    id: "vector-linear-combination",
    moduleId: "vectors",
    sceneLabel: "Scene D",
    title: "Linear Combination",
    learningObjective:
      "Use scalar weights and vector addition to build a target and preview matrix-vector multiplication.",
    initialCamera:
      "Locked front view showing v₁, v₂, the scaled copies, and the result.",
    checkpoints: [
      checkpoint({
        id: "basis-vectors",
        label: "Available vectors",
        caption:
          "v₁ and v₂ are the directions available for building a result.",
        equation: "c_1v_1+c_2v_2",
        highlightTokens: ["v_1", "v_2"],
        visualCue: "combination.show-input-vectors",
      }),
      checkpoint({
        id: "scale-first",
        label: "Scale v₁",
        caption: "The first coefficient stretches v₁ to form c₁v₁.",
        equation: "c_1v_1+c_2v_2",
        highlightTokens: ["c_1", "v_1"],
        visualCue: "combination.scale-first-vector",
      }),
      checkpoint({
        id: "scale-second",
        label: "Scale v₂",
        caption: "The second coefficient independently scales or reverses v₂.",
        equation: "c_1v_1+c_2v_2",
        highlightTokens: ["c_2", "v_2"],
        visualCue: "combination.scale-second-vector",
      }),
      checkpoint({
        id: "add",
        label: "Add head to tail",
        caption:
          "Place the scaled vectors head to tail to combine their movements.",
        visualCue: "combination.add-scaled-vectors",
      }),
      checkpoint({
        id: "reveal-result",
        label: "Reveal result",
        caption:
          "The origin-to-endpoint arrow is the completed linear combination.",
        equation: "c_1v_1+c_2v_2=b",
        highlightTokens: ["b"],
        visualCue: "combination.reveal-result",
      }),
      checkpoint({
        id: "coefficient-scrub",
        label: "Vary the weights",
        caption:
          "As the coefficients change, the equation and endpoint update from the same values.",
        equation: "b(c_1,c_2)=c_1v_1+c_2v_2",
        highlightTokens: ["c_1", "c_2"],
        visualCue: "combination.scrub-coefficients",
      }),
      checkpoint({
        id: "matrix-preview",
        label: "Preview Ax",
        caption:
          "Put v₁ and v₂ into matrix columns: matrix-vector multiplication performs this same combination.",
        equation:
          "\\begin{bmatrix}|&|\\\\v_1&v_2\\\\|&|\\end{bmatrix}\\begin{bmatrix}c_1\\\\c_2\\end{bmatrix}=c_1v_1+c_2v_2",
        highlightTokens: ["v_1", "v_2", "c_1", "c_2"],
        visualCue: "combination.form-matrix-columns",
      }),
    ],
  },
] as const satisfies readonly StoryboardDefinition[];

export const TRANSFORMATION_STORYBOARDS = [
  {
    id: "transform-columns-tell-the-story",
    moduleId: "transformations",
    sceneLabel: "Scene A",
    title: "Columns Tell the Story",
    learningObjective:
      "Read transformed basis vectors from matrix columns and use them to transform any vector.",
    initialCamera:
      "Controlled 2D view centered on the unit basis and both destination vectors.",
    checkpoints: [
      checkpoint({
        id: "show-basis",
        label: "Standard basis",
        caption:
          "e₁ and e₂ are the coordinate directions from which every plane vector is built.",
        equation:
          "e_1=\\begin{bmatrix}1\\\\0\\end{bmatrix},\\quad e_2=\\begin{bmatrix}0\\\\1\\end{bmatrix}",
        visualCue: "columns.show-standard-basis",
      }),
      checkpoint({
        id: "first-column",
        label: "First column",
        caption:
          "The first matrix column is highlighted as the destination of e₁.",
        equation:
          "A=\\begin{bmatrix}a_{11}&a_{12}\\\\a_{21}&a_{22}\\end{bmatrix}",
        highlightTokens: ["a_{11}", "a_{21}"],
        visualCue: "columns.highlight-first-column",
      }),
      checkpoint({
        id: "move-first-basis",
        label: "Move e₁",
        caption: "Apply A to e₁; its arrow lands exactly on the first column.",
        equation: "Ae_1=a_1",
        highlightTokens: ["Ae_1", "a_1"],
        visualCue: "columns.transform-first-basis",
      }),
      checkpoint({
        id: "second-column",
        label: "Second column",
        caption: "The second matrix column is the destination of e₂.",
        equation:
          "A=\\begin{bmatrix}a_{11}&a_{12}\\\\a_{21}&a_{22}\\end{bmatrix}",
        highlightTokens: ["a_{12}", "a_{22}"],
        visualCue: "columns.highlight-second-column",
      }),
      checkpoint({
        id: "move-second-basis",
        label: "Move e₂",
        caption: "Apply A to e₂; its arrow lands on the second column.",
        equation: "Ae_2=a_2",
        highlightTokens: ["Ae_2", "a_2"],
        visualCue: "columns.transform-second-basis",
      }),
      checkpoint({
        id: "columns-revealed",
        label: "Read both columns",
        caption:
          "The full matrix records both transformed standard basis vectors side by side.",
        equation: "A=\\begin{bmatrix}|&|\\\\Ae_1&Ae_2\\\\|&|\\end{bmatrix}",
        highlightTokens: ["Ae_1", "Ae_2"],
        visualCue: "columns.link-basis-to-matrix",
      }),
      checkpoint({
        id: "custom-vector",
        label: "Transform a custom vector",
        caption:
          "A preserves the basis decomposition, so Ax is the same weighted combination of the moved basis vectors.",
        equation: "Ax=x_1Ae_1+x_2Ae_2=x_1a_1+x_2a_2",
        highlightTokens: ["x_1a_1", "x_2a_2"],
        visualCue: "columns.transform-custom-vector",
      }),
    ],
  },
  {
    id: "transform-transforming-the-grid",
    moduleId: "transformations",
    sceneLabel: "Scene B",
    title: "Transforming the Grid",
    learningObjective:
      "See that basis arrows, grid lines, and objects all follow the same matrix multiplication rule.",
    initialCamera:
      "Controlled front view containing original and transformed grid bounds.",
    checkpoints: [
      checkpoint({
        id: "original-grid",
        label: "Original grid",
        caption: "The original grid marks all combinations of e₁ and e₂.",
        visualCue: "grid.show-original",
      }),
      checkpoint({
        id: "basis-first",
        label: "Move basis first",
        caption:
          "The basis vectors move before the rest of the grid, revealing the transformation's two key directions.",
        equation: "e_i\\mapsto Ae_i",
        highlightTokens: ["Ae_i"],
        visualCue: "grid.move-basis-first",
      }),
      checkpoint({
        id: "warp-lines",
        label: "Transform grid lines",
        caption:
          "Every grid vertex is multiplied by A; straight parallel lines remain straight and parallel unless they collapse together.",
        equation: "p\\mapsto Ap",
        highlightTokens: ["Ap"],
        visualCue: "grid.transform-lines",
      }),
      checkpoint({
        id: "square",
        label: "Transform square",
        caption:
          "The unit square becomes the parallelogram spanned by Ae₁ and Ae₂.",
        visualCue: "grid.transform-unit-square",
      }),
      checkpoint({
        id: "circle",
        label: "Transform circle",
        caption:
          "Every sampled point of the unit circle follows the same rule, producing the transformed curve.",
        visualCue: "grid.transform-unit-circle",
      }),
      checkpoint({
        id: "references",
        label: "Compare with original",
        caption:
          "Low-opacity originals make displacement and deformation visible without changing the authoritative output.",
        visualCue: "grid.show-reference-objects",
      }),
      checkpoint({
        id: "output",
        label: "Read coordinates",
        caption: "The selected input x and output Ax are shown together.",
        equation: "x\\mapsto Ax",
        highlightTokens: ["x", "Ax"],
        visualCue: "grid.reveal-output-coordinates",
      }),
    ],
  },
  {
    id: "transform-determinant-as-area",
    moduleId: "transformations",
    sceneLabel: "Scene C",
    title: "Determinant as Area",
    learningObjective:
      "Connect signed determinant to orientation and absolute determinant to area scaling.",
    initialCamera:
      "Controlled front view containing the unit square and transformed parallelogram.",
    checkpoints: [
      checkpoint({
        id: "unit-square",
        label: "Unit square",
        caption: "The square spanned by e₁ and e₂ starts with area 1.",
        equation: "\\text{area}=1",
        visualCue: "det-area.show-unit-square",
      }),
      checkpoint({
        id: "basis-images",
        label: "Transform basis",
        caption: "The matrix sends the square's sides to Ae₁ and Ae₂.",
        equation: "e_1\\mapsto Ae_1,\\quad e_2\\mapsto Ae_2",
        highlightTokens: ["Ae_1", "Ae_2"],
        visualCue: "det-area.transform-basis",
      }),
      checkpoint({
        id: "parallelogram",
        label: "Form parallelogram",
        caption:
          "The transformed basis vectors form the sides of the output parallelogram.",
        visualCue: "det-area.form-parallelogram",
      }),
      checkpoint({
        id: "fill-area",
        label: "Fill transformed area",
        caption:
          "The filled region shows the physical area after transformation.",
        visualCue: "det-area.fill-parallelogram",
      }),
      checkpoint({
        id: "absolute-det",
        label: "Reveal area scale",
        caption: "Its nonnegative area is |det(A)| times the original area.",
        equation: "\\text{area scale}=|\\det(A)|",
        highlightTokens: ["|\\det(A)|"],
        visualCue: "det-area.reveal-absolute-determinant",
      }),
      checkpoint({
        id: "orientation",
        label: "Ordered basis",
        caption:
          "Ordered basis markers show whether the transformation preserves or reverses orientation.",
        equation: "\\operatorname{sign}(\\det A)",
        highlightTokens: ["\\det A"],
        visualCue: "det-area.show-orientation",
      }),
      checkpoint({
        id: "negative",
        label: "Negative determinant",
        caption:
          "A negative determinant reverses orientation; it does not create negative physical area.",
        equation: "\\det(A)<0,\\quad\\text{area}=|\\det(A)|",
        highlightTokens: ["<0", "|\\det(A)|"],
        visualCue: "det-area.reverse-orientation",
      }),
      checkpoint({
        id: "collapse",
        label: "Collapse to zero",
        caption:
          "When det(A) = 0, the two output directions become dependent and the area collapses to zero.",
        equation: "\\det(A)=0",
        highlightTokens: ["0"],
        visualCue: "det-area.collapse-dimension",
      }),
    ],
  },
  {
    id: "transform-determinant-as-volume",
    moduleId: "transformations",
    sceneLabel: "Scene D",
    title: "Determinant as Volume",
    learningObjective:
      "Extend the determinant picture from a unit square to a unit cube in three dimensions.",
    initialCamera: "Controlled three-quarter 3D view with no automatic orbit.",
    checkpoints: [
      checkpoint({
        id: "unit-cube",
        label: "Unit cube",
        caption: "The cube spanned by e₁, e₂, and e₃ starts with volume 1.",
        equation: "\\text{volume}=1",
        visualCue: "det-volume.show-unit-cube",
      }),
      checkpoint({
        id: "three-basis-images",
        label: "Transform three basis vectors",
        caption: "The three matrix columns become the output edge directions.",
        equation: "A=[Ae_1\\;Ae_2\\;Ae_3]",
        highlightTokens: ["Ae_1", "Ae_2", "Ae_3"],
        visualCue: "det-volume.transform-basis",
      }),
      checkpoint({
        id: "parallelepiped",
        label: "Form parallelepiped",
        caption:
          "Actual sums of the three transformed basis vectors locate all eight vertices.",
        visualCue: "det-volume.form-parallelepiped",
      }),
      checkpoint({
        id: "volume",
        label: "Reveal volume",
        caption: "The geometric volume is the nonnegative value |det(A)|.",
        equation: "\\text{volume scale}=|\\det(A)|",
        highlightTokens: ["|\\det(A)|"],
        visualCue: "det-volume.reveal-volume",
      }),
      checkpoint({
        id: "signed-det",
        label: "Separate the sign",
        caption:
          "The signed determinant records orientation separately from physical volume.",
        equation: "\\det(A)=\\operatorname{orientation}\\cdot|\\det(A)|",
        highlightTokens: ["\\det(A)", "|\\det(A)|"],
        visualCue: "det-volume.show-signed-determinant",
      }),
      checkpoint({
        id: "singular",
        label: "Collapse dimension",
        caption:
          "A singular map flattens the cube to a plane, line, or point, so its volume is zero.",
        equation: "\\det(A)=0\\Rightarrow\\operatorname{rank}(A)<3",
        highlightTokens: ["0", "\\operatorname{rank}(A)<3"],
        visualCue: "det-volume.collapse-dimension",
      }),
    ],
  },
  {
    id: "transform-inverse-transformation",
    moduleId: "transformations",
    sceneLabel: "Scene E",
    title: "Inverse Transformation",
    learningObjective:
      "Understand an inverse as a unique undoing operation and see why dimension collapse prevents one.",
    initialCamera:
      "Controlled view containing the input, output, and inverse path.",
    checkpoints: [
      checkpoint({
        id: "apply-a",
        label: "Apply A",
        caption: "A sends the input vector x to an output y.",
        equation: "y=Ax",
        highlightTokens: ["A", "x", "y"],
        visualCue: "inverse.apply-forward",
      }),
      checkpoint({
        id: "show-output",
        label: "Inspect output",
        caption:
          "The output keeps enough information to identify x only when A is invertible.",
        equation: "y=Ax",
        highlightTokens: ["y"],
        visualCue: "inverse.hold-output",
      }),
      checkpoint({
        id: "apply-inverse",
        label: "Apply A⁻¹",
        caption:
          "The inverse sends y back through the unique reverse transformation.",
        equation: "A^{-1}y=A^{-1}Ax",
        highlightTokens: ["A^{-1}"],
        visualCue: "inverse.apply-reverse",
      }),
      checkpoint({
        id: "return",
        label: "Return to x",
        caption: "Because A⁻¹A = I, the original vector is recovered exactly.",
        equation: "A^{-1}Ax=Ix=x",
        highlightTokens: ["x"],
        visualCue: "inverse.return-to-input",
      }),
      checkpoint({
        id: "singular-no-inverse",
        label: "Why singular maps fail",
        caption:
          "If different inputs share one output, no single reverse rule can know which input to choose.",
        equation: "Ax_1=Ax_2\\text{ with }x_1\\ne x_2",
        highlightTokens: ["x_1\\ne x_2"],
        visualCue: "inverse.show-information-loss",
      }),
    ],
  },
] as const satisfies readonly StoryboardDefinition[];

export const ELIMINATION_STORYBOARDS = [
  {
    id: "elimination-equations-become-a-matrix",
    moduleId: "elimination",
    sceneLabel: "Scene A",
    title: "Equations Become a Matrix",
    learningObjective:
      "Translate a system into coefficient, right-hand-side, and augmented matrix forms without losing information.",
    initialCamera:
      "Locked split view with equations on the left and matrix slots on the right.",
    checkpoints: [
      checkpoint({
        id: "show-system",
        label: "Start with equations",
        caption:
          "Each equation describes a constraint on the same ordered variables.",
        equation: "x+2y=5,\\quad3x-y=4",
        visualCue: "equations.show-system",
      }),
      checkpoint({
        id: "highlight-coefficients",
        label: "Group by variable",
        caption:
          "Match x-coefficients with x and y-coefficients with y, including implied 1s and zeros.",
        equation: "1x+2y=5",
        highlightTokens: ["1", "2"],
        visualCue: "equations.highlight-coefficients",
      }),
      checkpoint({
        id: "fill-a",
        label: "Build A",
        caption:
          "Place each equation's coefficients in one row, using a fixed variable order.",
        equation: "A=\\begin{bmatrix}1&2\\\\3&-1\\end{bmatrix}",
        highlightTokens: ["A"],
        visualCue: "equations.move-coefficients-to-matrix",
      }),
      checkpoint({
        id: "fill-b",
        label: "Build b",
        caption:
          "Move the constants to the right-hand-side vector in the same row order.",
        equation: "b=\\begin{bmatrix}5\\\\4\\end{bmatrix}",
        highlightTokens: ["b"],
        visualCue: "equations.move-constants-to-vector",
      }),
      checkpoint({
        id: "augment",
        label: "Form [A | b]",
        caption:
          "The divider separates coefficients from constants; the augmented matrix preserves the complete system.",
        equation:
          "[A|b]=\\left[\\begin{array}{cc|c}1&2&5\\\\3&-1&4\\end{array}\\right]",
        highlightTokens: ["A", "b"],
        visualCue: "equations.form-augmented-matrix",
      }),
    ],
  },
  {
    id: "elimination-row-swap",
    moduleId: "elimination",
    sceneLabel: "Scene B",
    title: "Row Swap",
    learningObjective:
      "Recognize a row exchange as a reordering of equations that preserves every solution.",
    initialCamera:
      "Locked matrix-and-equations view with the first pivot column visible.",
    checkpoints: [
      checkpoint({
        id: "identify-pivot-problem",
        label: "Inspect pivot",
        caption:
          "The first row has zero in the pivot column, while a lower row has a usable entry.",
        equation:
          "\\left[\\begin{array}{cc|c}0&2&4\\\\1&-1&1\\end{array}\\right]",
        highlightTokens: ["0", "1"],
        visualCue: "row-swap.identify-pivot-problem",
      }),
      checkpoint({
        id: "select-row",
        label: "Choose row to move",
        caption:
          "Select the lower row so its leading 1 can become the first pivot.",
        equation: "R_1\\leftrightarrow R_2",
        highlightTokens: ["R_1", "R_2"],
        visualCue: "row-swap.select-source-row",
      }),
      checkpoint({
        id: "exchange-matrix",
        label: "Exchange matrix rows",
        caption: "The two complete augmented rows trade positions together.",
        equation: "R_1\\leftrightarrow R_2",
        visualCue: "row-swap.exchange-matrix-rows",
      }),
      checkpoint({
        id: "exchange-equations",
        label: "Exchange equations",
        caption:
          "The equation display follows the same reordering, with no coefficients changed.",
        visualCue: "row-swap.exchange-equations",
      }),
      checkpoint({
        id: "same-solutions",
        label: "Preserve solutions",
        caption:
          "Changing the order of two constraints cannot change which points satisfy both.",
        equation: "\\mathcal S_{before}=\\mathcal S_{after}",
        highlightTokens: ["\\mathcal S"],
        visualCue: "row-swap.confirm-solution-set",
      }),
    ],
  },
  {
    id: "elimination-row-replacement",
    moduleId: "elimination",
    sceneLabel: "Scene C",
    title: "Row Replacement",
    learningObjective:
      "Use a scaled source row to eliminate one target entry while preserving an equivalent system.",
    initialCamera:
      "Locked augmented-matrix view with source row, target row, and equation view visible.",
    checkpoints: [
      checkpoint({
        id: "pivot",
        label: "Choose pivot",
        caption:
          "The pivot is the stable nonzero entry used to clear its column.",
        equation:
          "\\left[\\begin{array}{cc|c}1&1&5\\\\2&-1&1\\end{array}\\right]",
        highlightTokens: ["1"],
        visualCue: "row-replace.highlight-pivot",
      }),
      checkpoint({
        id: "target",
        label: "Choose target",
        caption: "The entry 2 below the pivot is the value to eliminate.",
        equation:
          "\\left[\\begin{array}{cc|c}1&1&5\\\\2&-1&1\\end{array}\\right]",
        highlightTokens: ["2"],
        visualCue: "row-replace.highlight-target",
      }),
      checkpoint({
        id: "multiplier",
        label: "Find multiplier",
        caption:
          "Adding −2 times the pivot row will make the target entry zero.",
        equation: "R_2\\leftarrow R_2-2R_1",
        highlightTokens: ["-2"],
        visualCue: "row-replace.show-multiplier",
      }),
      checkpoint({
        id: "ghost-row",
        label: "Scale a ghost row",
        caption:
          "A ghost copy shows −2R₁ without replacing the authoritative source row.",
        equation: "-2R_1=\\begin{bmatrix}-2&-2&|&-10\\end{bmatrix}",
        highlightTokens: ["-2R_1"],
        visualCue: "row-replace.scale-ghost-source",
      }),
      checkpoint({
        id: "combine",
        label: "Combine rows",
        caption:
          "Add corresponding entries of the target row and the scaled ghost row.",
        equation: "R_2+(-2R_1)",
        highlightTokens: ["R_2", "-2R_1"],
        visualCue: "row-replace.combine-with-target",
      }),
      checkpoint({
        id: "zero-target",
        label: "Create zero",
        caption:
          "The target entry becomes zero, revealing the next simpler equation.",
        equation: "R_2\\leftarrow\\begin{bmatrix}0&-3&|&-9\\end{bmatrix}",
        highlightTokens: ["0"],
        visualCue: "row-replace.commit-new-row",
      }),
      checkpoint({
        id: "equation-sync",
        label: "Update equation",
        caption:
          "The equation view updates to −3y = −9, which has the same shared solutions as before.",
        equation: "-3y=-9",
        highlightTokens: ["-3y", "-9"],
        visualCue: "row-replace.sync-equation",
      }),
    ],
  },
  {
    id: "elimination-reaching-rref",
    moduleId: "elimination",
    sceneLabel: "Scene D",
    title: "Reaching RREF",
    learningObjective:
      "Build pivots systematically, distinguish REF from RREF, and read pivot and free variables.",
    initialCamera:
      "Locked full-matrix view sized to keep every row and column readable.",
    checkpoints: [
      checkpoint({
        id: "left-to-right",
        label: "Move left to right",
        caption:
          "Choose the leftmost column that still contains a usable nonzero entry and make its pivot.",
        visualCue: "rref.build-pivots-left-to-right",
      }),
      checkpoint({
        id: "below",
        label: "Eliminate below",
        caption: "Clear entries below each pivot to reach row echelon form.",
        equation: "\\text{entries below pivots}=0",
        highlightTokens: ["0"],
        visualCue: "rref.eliminate-below",
      }),
      checkpoint({
        id: "normalize",
        label: "Normalize pivots",
        caption: "Scale each nonzero pivot row so its leading entry becomes 1.",
        equation: "R_i\\leftarrow\\frac{1}{p_i}R_i",
        highlightTokens: ["1"],
        visualCue: "rref.normalize-pivots",
      }),
      checkpoint({
        id: "above",
        label: "Eliminate above",
        caption:
          "Clear entries above each pivot to finish reduced row echelon form.",
        equation: "\\text{pivot columns contain one }1",
        highlightTokens: ["1"],
        visualCue: "rref.eliminate-above",
      }),
      checkpoint({
        id: "variables",
        label: "Pivot and free variables",
        caption:
          "Pivot columns determine pivot variables; nonpivot columns determine free variables.",
        visualCue: "rref.label-variable-columns",
      }),
      checkpoint({
        id: "solution-set",
        label: "Read the solution",
        caption:
          "Use free variables as parameters and express every pivot variable in terms of them.",
        equation: "x=x_p+t_1v_1+\\cdots+t_kv_k",
        highlightTokens: ["x_p", "t_i", "v_i"],
        visualCue: "rref.reveal-solution-set",
      }),
    ],
  },
  {
    id: "elimination-three-solution-types",
    moduleId: "elimination",
    sceneLabel: "Scene E",
    title: "Three Types of Solution",
    learningObjective:
      "Match matrix structure to unique, inconsistent, and infinitely many geometric intersections.",
    initialCamera:
      "Controlled 2D line view paired with a compact augmented matrix.",
    checkpoints: [
      checkpoint({
        id: "unique",
        label: "One intersection",
        caption:
          "Two independent lines meet once; every variable column has a pivot and the system is consistent.",
        equation: "\\operatorname{rank}(A)=\\operatorname{rank}([A|b])=n",
        highlightTokens: ["=n"],
        visualCue: "solution-types.show-unique",
      }),
      checkpoint({
        id: "none",
        label: "Parallel and inconsistent",
        caption:
          "Parallel distinct lines create a contradictory row, so no point satisfies both equations.",
        equation: "[0\\;0\\mid c],\\quad c\\ne0",
        highlightTokens: ["c\\ne0"],
        visualCue: "solution-types.show-inconsistent",
      }),
      checkpoint({
        id: "infinite",
        label: "Coincident or underdetermined",
        caption:
          "A missing pivot leaves at least one free parameter, producing infinitely many solutions.",
        equation: "\\operatorname{rank}(A)=\\operatorname{rank}([A|b])<n",
        highlightTokens: ["<n"],
        visualCue: "solution-types.show-infinite",
      }),
    ],
  },
] as const satisfies readonly StoryboardDefinition[];

export const RANK_STORYBOARDS = [
  {
    id: "rank-pivots-as-independent-directions",
    moduleId: "rank-and-pivots",
    sceneLabel: "Scene A",
    title: "Pivots as Independent Directions",
    learningObjective:
      "Interpret each pivot column as the first column to contribute a genuinely new output direction.",
    initialCamera:
      "Controlled view of matrix columns as vectors with the origin visible.",
    checkpoints: [
      checkpoint({
        id: "show-columns",
        label: "Columns as vectors",
        caption: "Treat each matrix column as a candidate output direction.",
        equation: "A=[a_1\\;a_2\\;\\cdots\\;a_n]",
        highlightTokens: ["a_i"],
        visualCue: "pivot-directions.show-columns",
      }),
      checkpoint({
        id: "first-direction",
        label: "First direction",
        caption:
          "The first nonzero column contributes an independent direction and earns a pivot.",
        visualCue: "pivot-directions.accept-first",
      }),
      checkpoint({
        id: "test-next",
        label: "Test next column",
        caption:
          "Compare the next column with the span of directions already accepted.",
        equation: "a_j\\stackrel{?}{\\in}\\operatorname{span}(a_{p_1},\\ldots)",
        highlightTokens: ["a_j"],
        visualCue: "pivot-directions.test-next",
      }),
      checkpoint({
        id: "adds-direction",
        label: "Add a pivot",
        caption:
          "If the column reaches outside the current span, it increases rank by one.",
        equation: "\\operatorname{rank}\\leftarrow\\operatorname{rank}+1",
        highlightTokens: ["+1"],
        visualCue: "pivot-directions.accept-independent",
      }),
      checkpoint({
        id: "redundant",
        label: "Mark redundancy",
        caption:
          "A column already in the span adds no new direction and receives no pivot.",
        visualCue: "pivot-directions.mark-redundant",
      }),
      checkpoint({
        id: "count",
        label: "Count directions",
        caption: "The number of accepted independent directions is the rank.",
        equation: "\\operatorname{rank}(A)=\\#\\{\\text{pivots}\\}",
        highlightTokens: ["\\operatorname{rank}(A)"],
        visualCue: "pivot-directions.reveal-rank",
      }),
    ],
  },
  {
    id: "rank-original-matrix-to-rref",
    moduleId: "rank-and-pivots",
    sceneLabel: "Scene B",
    title: "Original Matrix to RREF",
    learningObjective:
      "Use RREF to locate pivot indices while choosing column-space basis vectors from the original matrix.",
    initialCamera: "Locked side-by-side original/RREF matrix view.",
    checkpoints: [
      checkpoint({
        id: "original",
        label: "Original matrix",
        caption:
          "Keep the original columns visible because they are the actual vectors whose span we want.",
        visualCue: "pivot-trace.show-original",
      }),
      checkpoint({
        id: "operations",
        label: "Reduce rows",
        caption:
          "Valid row operations simplify the matrix without changing pivot-column indices.",
        visualCue: "pivot-trace.animate-row-operations",
      }),
      checkpoint({
        id: "rref-pivots",
        label: "Find RREF pivots",
        caption: "Leading 1s in RREF reveal the pivot positions.",
        equation: "\\operatorname{rref}(A)",
        highlightTokens: ["1"],
        visualCue: "pivot-trace.highlight-rref-pivots",
      }),
      checkpoint({
        id: "trace-back",
        label: "Trace indices back",
        caption:
          "Follow each pivot column index back to the same column in the original matrix.",
        visualCue: "pivot-trace.connect-to-original",
      }),
      checkpoint({
        id: "column-basis",
        label: "Choose original columns",
        caption:
          "Those original pivot columns form a basis for Col(A); RREF columns do not replace them.",
        equation:
          "\\operatorname{Col}(A)=\\operatorname{span}\\{a_{p_1},\\ldots,a_{p_r}\\}",
        highlightTokens: ["a_{p_i}"],
        visualCue: "pivot-trace.select-column-basis",
      }),
    ],
  },
  {
    id: "rank-dimension-collapse",
    moduleId: "rank-and-pivots",
    sceneLabel: "Scene C",
    title: "Rank and Dimension Collapse",
    learningObjective:
      "Connect the rank of a transformation to the dimension of its geometric output.",
    initialCamera:
      "Controlled 2D or three-quarter 3D view selected from matrix shape.",
    checkpoints: [
      checkpoint({
        id: "input-object",
        label: "Full-dimensional input",
        caption: "Begin with a unit square in R² or a unit cube in R³.",
        visualCue: "rank-collapse.show-input-object",
      }),
      checkpoint({
        id: "apply-matrix",
        label: "Apply matrix",
        caption: "Every vertex is transformed using the displayed matrix.",
        equation: "x\\mapsto Ax",
        highlightTokens: ["A"],
        visualCue: "rank-collapse.apply-matrix",
      }),
      checkpoint({
        id: "full-output",
        label: "Full-rank output",
        caption:
          "With full output rank, the transformed object keeps the ambient output dimension.",
        visualCue: "rank-collapse.show-full-rank",
      }),
      checkpoint({
        id: "approach-deficiency",
        label: "Lose a direction",
        caption:
          "As one column becomes dependent, one independent output direction disappears.",
        visualCue: "rank-collapse.approach-deficiency",
      }),
      checkpoint({
        id: "collapse",
        label: "Plane, line, or point",
        caption:
          "Rank 2 gives a plane, rank 1 a line, and rank 0 only the origin.",
        equation: "\\dim(\\operatorname{Col}(A))=\\operatorname{rank}(A)",
        highlightTokens: ["\\operatorname{rank}(A)"],
        visualCue: "rank-collapse.show-rank-dimensions",
      }),
      checkpoint({
        id: "connect",
        label: "Name the output dimension",
        caption:
          "The visual dimension is exactly the column-space dimension and therefore the pivot count.",
        equation: "\\#\\text{ pivots}=\\dim\\operatorname{Col}(A)",
        visualCue: "rank-collapse.connect-pivots",
      }),
    ],
  },
  {
    id: "rank-rank-nullity",
    moduleId: "rank-and-pivots",
    sceneLabel: "Scene D",
    title: "Rank–Nullity",
    learningObjective:
      "Partition n input directions into directions visible in the output and directions collapsed to zero.",
    initialCamera:
      "Controlled input/output split view with n labeled input directions.",
    checkpoints: [
      checkpoint({
        id: "input-directions",
        label: "Count input directions",
        caption:
          "A matrix with n columns accepts vectors from Rⁿ, so start with n independent coordinate directions.",
        equation: "A:\\mathbb R^n\\to\\mathbb R^m",
        highlightTokens: ["n"],
        visualCue: "rank-nullity.show-input-directions",
      }),
      checkpoint({
        id: "surviving",
        label: "Directions that survive",
        caption:
          "Rank counts independent directions that remain visible in the output.",
        equation: "\\operatorname{rank}(A)=r",
        highlightTokens: ["r"],
        visualCue: "rank-nullity.show-surviving-directions",
      }),
      checkpoint({
        id: "collapsed",
        label: "Directions that vanish",
        caption:
          "Nullity counts independent input directions mapped to the zero vector.",
        equation: "Av=0,\\quad v\\in\\operatorname{Null}(A)",
        highlightTokens: ["Av=0"],
        visualCue: "rank-nullity.show-collapsed-directions",
      }),
      checkpoint({
        id: "partition",
        label: "Account for every direction",
        caption:
          "Surviving and collapsed direction counts together account for all n input dimensions.",
        visualCue: "rank-nullity.partition-input",
      }),
      checkpoint({
        id: "theorem",
        label: "Reveal rank–nullity",
        caption:
          "Rank plus nullity equals the number of columns, not the number of rows.",
        equation: "\\operatorname{rank}(A)+\\operatorname{nullity}(A)=n",
        highlightTokens: ["n"],
        visualCue: "rank-nullity.reveal-equation",
      }),
    ],
  },
] as const satisfies readonly StoryboardDefinition[];

export const SPAN_STORYBOARDS = [
  {
    id: "span-span-of-one-vector",
    moduleId: "span-basis-independence",
    sceneLabel: "Scene A",
    title: "Span of One Vector",
    learningObjective:
      "See why all scalar multiples of one nonzero vector form an entire line through the origin.",
    initialCamera:
      "Controlled view containing both directions of the span line and the target.",
    checkpoints: [
      checkpoint({
        id: "show-vector",
        label: "Start with v",
        caption: "One nonzero vector supplies one direction.",
        equation: "v\\ne0",
        highlightTokens: ["v"],
        visualCue: "span-one.show-vector",
      }),
      checkpoint({
        id: "positive-multiples",
        label: "Positive multiples",
        caption: "Positive coefficients reach points along the same ray as v.",
        equation: "cv,\\quad c>0",
        highlightTokens: ["c>0"],
        visualCue: "span-one.sweep-positive",
      }),
      checkpoint({
        id: "negative-multiples",
        label: "Negative multiples",
        caption: "Negative coefficients reach the opposite ray.",
        equation: "cv,\\quad c<0",
        highlightTokens: ["c<0"],
        visualCue: "span-one.sweep-negative",
      }),
      checkpoint({
        id: "whole-line",
        label: "Reveal the line",
        caption: "Letting c range over every real number sweeps the full line.",
        equation: "\\operatorname{span}\\{v\\}=\\{cv:c\\in\\mathbb R\\}",
        highlightTokens: ["c\\in\\mathbb R"],
        visualCue: "span-one.reveal-line",
      }),
      checkpoint({
        id: "origin",
        label: "Include the origin",
        caption:
          "Choosing c = 0 reaches the origin, so every linear span passes through it.",
        equation: "0v=0",
        highlightTokens: ["0"],
        visualCue: "span-one.mark-origin",
      }),
      checkpoint({
        id: "outside-target",
        label: "Test an off-line target",
        caption:
          "A target away from the line cannot equal cv for any scalar c.",
        equation: "b\\notin\\operatorname{span}\\{v\\}",
        highlightTokens: ["\\notin"],
        visualCue: "span-one.reject-offline-target",
      }),
    ],
  },
  {
    id: "span-two-vectors-in-2d",
    moduleId: "span-basis-independence",
    sceneLabel: "Scene B",
    title: "Span of Two Vectors in 2D",
    learningObjective:
      "See a second noncollinear vector expand a one-dimensional span into the entire plane.",
    initialCamera:
      "Locked front view with equal axis scaling and the origin centered.",
    checkpoints: [
      checkpoint({
        id: "first-vector",
        label: "First vector",
        caption: "v₁ alone supplies one direction.",
        equation: "\\operatorname{span}\\{v_1\\}",
        highlightTokens: ["v_1"],
        visualCue: "span-two-2d.show-first",
      }),
      checkpoint({
        id: "first-line",
        label: "Multiples of v₁",
        caption: "Changing c₁ sweeps a line through the origin.",
        equation: "c_1v_1",
        highlightTokens: ["c_1"],
        visualCue: "span-two-2d.sweep-first-line",
      }),
      checkpoint({
        id: "second-vector",
        label: "Add v₂",
        caption:
          "A noncollinear v₂ supplies a direction outside the first line.",
        equation: "v_2\\notin\\operatorname{span}\\{v_1\\}",
        highlightTokens: ["v_2"],
        visualCue: "span-two-2d.add-second",
      }),
      checkpoint({
        id: "combinations",
        label: "Vary both coefficients",
        caption:
          "For each multiple of v₂, multiples of v₁ sweep a parallel line.",
        equation: "c_1v_1+c_2v_2",
        highlightTokens: ["c_1", "c_2"],
        visualCue: "span-two-2d.sweep-combinations",
      }),
      checkpoint({
        id: "plane",
        label: "Reach the plane",
        caption:
          "Together the two noncollinear vectors reach every point in R².",
        equation: "\\operatorname{span}\\{v_1,v_2\\}=\\mathbb R^2",
        highlightTokens: ["\\mathbb R^2"],
        visualCue: "span-two-2d.reveal-plane",
      }),
      checkpoint({
        id: "rank-two",
        label: "Connect to rank",
        caption:
          "Two independent column directions produce two pivots and rank 2.",
        equation: "\\operatorname{rank}[v_1\\;v_2]=2",
        highlightTokens: ["2"],
        visualCue: "span-two-2d.connect-rank",
      }),
    ],
  },
  {
    id: "span-two-vectors-in-3d",
    moduleId: "span-basis-independence",
    sceneLabel: "Scene C",
    title: "Span of Two Vectors in 3D",
    learningObjective:
      "Interpret two noncollinear spatial vectors as an infinite plane through the origin.",
    initialCamera:
      "Controlled three-quarter view chosen so the two basis directions are visibly distinct.",
    checkpoints: [
      checkpoint({
        id: "two-vectors",
        label: "Two spatial directions",
        caption:
          "Two noncollinear vectors provide two independent directions in R³.",
        equation: "v_2\\notin\\operatorname{span}\\{v_1\\}",
        visualCue: "span-two-3d.show-vectors",
      }),
      checkpoint({
        id: "vary-coefficients",
        label: "Vary coefficients",
        caption:
          "Changing c₁ and c₂ moves the endpoint in two independent directions.",
        equation: "c_1v_1+c_2v_2",
        highlightTokens: ["c_1", "c_2"],
        visualCue: "span-two-3d.animate-combinations",
      }),
      checkpoint({
        id: "plane-patch",
        label: "Sweep a plane patch",
        caption:
          "A finite patch makes the two-dimensional span visible without pretending it has edges.",
        visualCue: "span-two-3d.reveal-plane-patch",
      }),
      checkpoint({
        id: "through-origin",
        label: "Pass through origin",
        caption:
          "The actual span is an infinite plane through the origin because zero coefficients produce zero.",
        equation: "0v_1+0v_2=0",
        highlightTokens: ["0"],
        visualCue: "span-two-3d.mark-origin-and-extension",
      }),
      checkpoint({
        id: "targets",
        label: "Compare targets",
        caption:
          "A target in the plane has exact coefficients; a target off the plane does not.",
        equation:
          "b\\in\\operatorname{span}\\{v_1,v_2\\}\\;\\text{or}\\;b\\notin\\operatorname{span}\\{v_1,v_2\\}",
        highlightTokens: ["\\in", "\\notin"],
        visualCue: "span-two-3d.compare-targets",
      }),
    ],
  },
  {
    id: "span-redundancy-and-basis",
    moduleId: "span-basis-independence",
    sceneLabel: "Scene D",
    title: "Redundancy and Basis",
    learningObjective:
      "Remove a dependent vector while preserving the span, leaving an independent spanning basis.",
    initialCamera:
      "Controlled view showing all input vectors and the full current span.",
    checkpoints: [
      checkpoint({
        id: "spanning-set",
        label: "Start with a spanning set",
        caption:
          "Three vectors reach the plane, but reaching it does not prove all three are necessary.",
        visualCue: "redundancy.show-spanning-set",
      }),
      checkpoint({
        id: "relation",
        label: "Reveal dependence",
        caption: "The third vector is already a combination of the first two.",
        equation: "v_1+v_2-v_3=0",
        highlightTokens: ["-v_3"],
        visualCue: "redundancy.reveal-relation",
      }),
      checkpoint({
        id: "remove",
        label: "Remove redundant vector",
        caption:
          "Fade v₃ while keeping v₁, v₂, and the reachable region visible.",
        visualCue: "redundancy.remove-third-vector",
      }),
      checkpoint({
        id: "same-span",
        label: "Preserve span",
        caption:
          "Every old destination remains reachable because every use of v₃ can be replaced by v₁ + v₂.",
        equation:
          "\\operatorname{span}\\{v_1,v_2,v_3\\}=\\operatorname{span}\\{v_1,v_2\\}",
        highlightTokens: ["="],
        visualCue: "redundancy.confirm-same-span",
      }),
      checkpoint({
        id: "basis",
        label: "Name the basis",
        caption:
          "The remaining vectors are independent and still span the plane, so they form a basis.",
        equation: "\\{v_1,v_2\\}\\text{ is a basis}",
        highlightTokens: ["\\{v_1,v_2\\}"],
        visualCue: "redundancy.mark-basis",
      }),
    ],
  },
  {
    id: "span-independence",
    moduleId: "span-basis-independence",
    sceneLabel: "Scene E",
    title: "Independence",
    learningObjective:
      "Distinguish the trivial zero combination from a nontrivial dependence relation.",
    initialCamera:
      "Controlled comparison view with independent and dependent sets separated.",
    checkpoints: [
      checkpoint({
        id: "independent-set",
        label: "Independent set",
        caption:
          "Begin with vectors that each contribute a direction missing from the others.",
        visualCue: "independence.show-independent-set",
      }),
      checkpoint({
        id: "try-zero",
        label: "Try to build zero",
        caption:
          "Vary the coefficients while requiring the combination to end at the origin.",
        equation: "c_1v_1+\\cdots+c_kv_k=0",
        highlightTokens: ["0"],
        visualCue: "independence.search-zero-combination",
      }),
      checkpoint({
        id: "only-trivial",
        label: "Only trivial coefficients",
        caption:
          "For an independent set, the only way to reach zero is to set every coefficient to zero.",
        equation: "c_1=\\cdots=c_k=0",
        highlightTokens: ["0"],
        visualCue: "independence.confirm-trivial-only",
      }),
      checkpoint({
        id: "compare-dependent",
        label: "Compare dependent set",
        caption:
          "A dependent set contains at least one direction that can be rebuilt from the others.",
        visualCue: "independence.show-dependent-set",
      }),
      checkpoint({
        id: "nontrivial",
        label: "Reveal nontrivial relation",
        caption: "Now nonzero coefficients reach zero, proving dependence.",
        equation: "c\\ne0,\\quad Ac=0",
        highlightTokens: ["c\\ne0", "Ac=0"],
        visualCue: "independence.reveal-nontrivial-relation",
      }),
    ],
  },
] as const satisfies readonly StoryboardDefinition[];

export const STORYBOARDS = [
  ...VECTOR_STORYBOARDS,
  ...TRANSFORMATION_STORYBOARDS,
  ...ELIMINATION_STORYBOARDS,
  ...RANK_STORYBOARDS,
  ...SPAN_STORYBOARDS,
] as const;

export type StoryboardId = (typeof STORYBOARDS)[number]["id"];

export const STORYBOARD_BY_ID = Object.fromEntries(
  STORYBOARDS.map((storyboard) => [storyboard.id, storyboard]),
) as Record<(typeof STORYBOARDS)[number]["id"], (typeof STORYBOARDS)[number]>;

export const STORYBOARDS_BY_MODULE = {
  vectors: VECTOR_STORYBOARDS,
  transformations: TRANSFORMATION_STORYBOARDS,
  elimination: ELIMINATION_STORYBOARDS,
  "rank-and-pivots": RANK_STORYBOARDS,
  "span-basis-independence": SPAN_STORYBOARDS,
} as const;
