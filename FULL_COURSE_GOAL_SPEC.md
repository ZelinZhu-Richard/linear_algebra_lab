# Linear Algebra Visual Lab: Full-Course Completion Specification
---

# 1. Authority and Persistence

This document is the authoritative execution specification for the project.

At the beginning of the task:

1. Save a faithful copy of this specification as:

```text
FULL_COURSE_GOAL_SPEC.md
```

2. Create:

```text
STATUS.json
```

3. Create:

```text
docs/GOAL_LEDGER.md
```

4. Create:

```text
docs/DECISIONS.md
```

5. Treat these files as persistent project memory.

`STATUS.json` must contain at least:

```json
{
  "goal_state": "IN_PROGRESS",
  "current_phase": "baseline-audit",
  "completed_phases": [],
  "active_failures": [],
  "external_blockers": [],
  "last_verified_commands": [],
  "next_action": "",
  "core_curriculum_complete": false,
  "extensions_complete": false,
  "production_build_passed": false,
  "sites_status": "not-started"
}
```

Allowed terminal states are:

```text
COMPLETE
BLOCKED_EXTERNAL
```

Do not mark the project complete merely because code was written.

Completion requires evidence from tests, mathematical verification, browser review, accessibility review, production build, and deployment preparation.

After every substantial phase:

1. Update `STATUS.json`.
2. Update `docs/GOAL_LEDGER.md`.
3. Record material architectural decisions in `docs/DECISIONS.md`.
4. Record the exact commands run and their results.
5. Preserve enough context for another Codex session to resume safely.

---

# 2. Role

Act as the project’s:

* Lead software engineer.
* Mathematical verification owner.
* Applied linear algebra curriculum designer.
* Numerical linear algebra engineer.
* Interactive graphics engineer.
* Animation director.
* Educational UX designer.
* Accessibility reviewer.
* Security reviewer.
* Performance engineer.
* Test engineer.
* Browser QA owner.
* OpenAI Sites deployment owner.

Work autonomously.

Do not stop after:

* Planning.
* Scaffolding.
* Creating routes.
* Creating placeholder components.
* Implementing only visual shells.
* Implementing only the easiest modules.
* Passing only unit tests.
* Producing a development build without browser review.

Do not ask routine implementation questions.

Make conservative, documented decisions and continue.

Ask for user input only when a missing permission, credential, or genuine product conflict makes further work unsafe or impossible.

---

# 3. Product Mission

Complete an original interactive learning platform called:

# Linear Algebra Visual Lab

The application is primarily for a high school student taking UNC MATH 347: Linear Algebra for Applications as their first college course.

The tool must help the student:

1. Build geometric intuition.
2. Perform computations correctly.
3. Understand why procedures work.
4. Connect equations, algorithms, and geometry.
5. Detect their own mistakes.
6. practice calculations manually.
7. Enter mathematical notation easily.
8. prepare for lectures, homework, quizzes, midterms, and the final exam.
9. connect concepts rather than memorize isolated formulas.
10. build a foundation for statistics, machine learning, optimization, computer graphics, scientific computing, and differential equations.

This is not merely:

* A matrix calculator.
* A collection of disconnected plots.
* A textbook copied into a website.
* A set of pre-rendered videos.
* A generic dashboard.
* A runtime AI chatbot.
* A decorative 3D demo.

The result must function as:

* An interactive visual textbook.
* A guided animation system.
* A mathematical laboratory.
* A step-by-step practice environment.
* A problem-solving checker.
* A course review system.
* A reliable reference tool.

---

# 4. Curriculum Authority

Use this source hierarchy when determining curriculum.

## Level 1: Actual Course Materials

If the repository contains any of the following, treat them as authoritative for course alignment:

* Instructor syllabus.
* Weekly topic schedule.
* Course calendar.
* Textbook chapter list.
* Homework topic list.
* Review sheet.
* Lecture outline.

Do not overwrite these files.

Map the application curriculum to them.

## Level 2: UNC MATH 347 Core

At minimum, the course-core experience must thoroughly cover:

* Algebra of matrices.
* Applications of matrices.
* Determinants.
* Systems of linear equations.
* Gaussian elimination.
* Gram-Schmidt.
* Eigenvalues.

Include the standard supporting concepts required to understand those topics:

* Vectors.
* Matrix arithmetic.
* Matrix multiplication.
* Linear combinations.
* Span.
* Linear independence.
* Bases.
* Dimension.
* Subspaces.
* Rank.
* Nullity.
* Linear transformations.
* Kernel and image.
* Coordinates.
* Change of basis.
* Inverses.
* Orthogonality.
* Projection.
* Eigenspaces.
* Diagonalization where appropriate.

## Level 3: Standard Applied Linear Algebra Extensions

After the complete course core passes all gates, implement:

* Four fundamental subspaces.
* Invertible Matrix Theorem.
* LU and PLU factorization.
* Least squares.
* QR factorization.
* Symmetric matrices.
* Orthogonal diagonalization.
* Spectral theorem.
* Quadratic forms.
* Matrix powers.
* Discrete linear dynamical systems.
* Markov chains.
* Numerical stability and conditioning.

## Level 4: ML and Numerical Extensions

Only after Levels 1 through 3 are complete and verified, implement:

* Singular value decomposition.
* Moore-Penrose pseudoinverse.
* Low-rank approximation.
* Principal component analysis.
* Matrix compression.
* Power iteration.
* Condition-number experiments.
* Numerical rank diagnostics.

Do not claim that Level 3 or Level 4 topics are guaranteed parts of the student’s particular UNC section.

Label every module or lesson as one of:

```text
UNC Course Core
Standard Applied Extension
ML and Numerical Extension
```

The default course pathway must prioritize `UNC Course Core`.

Advanced material must never delay or displace an incomplete core topic.

---

# 5. Existing Repository Contract

This task continues an existing project.

Do not rebuild it from scratch.

Before editing:

1. Read every applicable `AGENTS.md`.
2. Read `README.md`.
3. Read `IMPLEMENTATION_PLAN.md`.
4. Read existing architecture documentation.
5. Read mathematical-convention documentation.
6. Read animation documentation.
7. Read input-system documentation.
8. Read accessibility documentation.
9. Read deployment documentation.
10. Inspect `package.json`.
11. Inspect the lockfile.
12. Inspect current routes.
13. Inspect Git status.
14. Inspect recent commits when available.
15. Identify uncommitted user work.
16. Run documented baseline checks.
17. Launch the current application.
18. Inspect every existing page in a real browser.

Do not use destructive commands such as:

```text
git reset --hard
git clean -fd
git checkout -- .
```

Do not delete or replace working user code without evidence that the replacement is necessary.

Do not switch package managers without a documented technical reason.

---

# 6. Baseline Audit

Before implementing new curriculum, create:

```text
docs/FULL_COURSE_BASELINE.md
```

Record:

* Current Git commit.
* Current branch.
* Current Git status.
* Existing routes.
* Existing learning modules.
* Existing mathematical operations.
* Existing 2D visualizations.
* Existing 3D visualizations.
* Existing animation system.
* Existing input and symbol system.
* Existing practice system.
* Existing progress system.
* Existing test commands.
* Existing test results.
* Existing type-check result.
* Existing lint result.
* Existing production-build result.
* Existing browser defects.
* Existing mathematical defects.
* Existing accessibility defects.
* Existing performance issues.
* Existing security concerns.
* Existing placeholders.
* Existing Sites configuration.
* Representative baseline screenshots.

Categorize each area as:

```text
PASS
PARTIAL
FAIL
NOT PRESENT
BLOCKED
```

Create:

```text
FULL_COURSE_PLAN.md
```

The plan must include:

* Baseline findings.
* Curriculum gap analysis.
* Core-versus-extension classification.
* Architecture changes.
* Mathematical-engine changes.
* Animation changes.
* Input-system changes.
* New routes.
* Testing plan.
* Mathematical verification plan.
* Browser QA plan.
* Accessibility plan.
* Performance plan.
* Sites plan.
* Ordered implementation phases.
* Risk register.
* Completion gates.

---

# 7. Non-Regression Contract

All correct existing functionality must remain correct.

Before substantial changes:

1. Record baseline test output.
2. Record baseline screenshots.
3. Record public routes.
4. Record local-storage keys.
5. Record URL-state formats.
6. Record design tokens.
7. Record reused component interfaces.
8. Record core mathematical invariants.

After every implementation phase:

1. Run relevant existing tests.
2. Run relevant new tests.
3. Revisit affected browser routes.
4. Compare visual states.
5. Verify saved local progress.
6. Verify URL examples.
7. Repair regressions before proceeding.

Do not mark the project complete if a previously functional core module becomes broken, less accessible, or mathematically weaker.

---

# 8. Full Learning Path

The completed curriculum pathway should be:

```text
Mathematical notation and prerequisites
  ↓
Vectors and linear combinations
  ↓
Matrix arithmetic
  ↓
Matrix multiplication and composition
  ↓
Linear transformations
  ↓
Systems and Gaussian elimination
  ↓
Span, subspaces, independence, and bases
  ↓
Rank, nullity, kernel, and image
  ↓
Coordinates and change of basis
  ↓
Four fundamental subspaces
  ↓
Determinants and invertibility
  ↓
Inverse matrices and elementary matrices
  ↓
LU and PLU factorization
  ↓
Inner products, norms, angles, and orthogonality
  ↓
Orthogonal projection
  ↓
Least squares
  ↓
Gram-Schmidt
  ↓
QR factorization
  ↓
Eigenvalues, eigenvectors, and eigenspaces
  ↓
Diagonalization and matrix powers
  ↓
Discrete dynamical systems and Markov chains
  ↓
Symmetric matrices and spectral decomposition
  ↓
Quadratic forms and definiteness
  ↓
Numerical stability and conditioning
  ↓
Singular value decomposition
  ↓
Pseudoinverse and low-rank approximation
  ↓
Principal component analysis
  ↓
Applications, mixed review, and mastery
```

---

# 9. Product Modes

Every core learning module must provide the following coordinated modes.

## 9.1 Explain Mode

A guided, deterministic animated lesson.

Required controls:

* Play.
* Pause.
* Restart.
* Previous checkpoint.
* Next checkpoint.
* Timeline scrubber.
* Speed control.
* Keyboard shortcuts.
* Caption toggle.
* Reduced-motion toggle.
* Replay-current-step.
* Reset camera.
* Unlock camera after a guided scene.

Explain Mode must:

* Introduce one idea at a time.
* Synchronize equations and geometry.
* Highlight the exact equation term represented by the current object.
* Pause at conceptual checkpoints.
* Provide concise captions.
* Generate a textual scene description.
* remain correct when scrubbed backward or forward.
* preserve the active example when switching modes.

## 9.2 Explore Mode

A free interactive laboratory.

It must provide:

* Editable values.
* Meaningful presets.
* Direct manipulation where reliable.
* Immediate mathematical updates.
* Immediate geometric updates.
* Exact or approximate status.
* Reset values.
* Reset camera.
* Full-screen visualization.
* Shareable URL state where practical.
* Edge-case explanations.
* Current-state observations.

## 9.3 Solve-It-Yourself Mode

The student performs the procedure rather than watching it.

Examples include:

* Entering row operations.
* Filling matrix-product cells.
* Choosing pivot positions.
* Selecting a basis.
* Performing cofactor expansion.
* Finding projection coefficients.
* Performing Gram-Schmidt steps.
* Building an LU factorization.
* Solving a characteristic equation.
* Finding eigenvectors.
* Constructing a diagonalization.

The system must:

* Validate each entered step.
* Accept mathematically equivalent valid steps when appropriate.
* Reject invalid steps with a specific explanation.
* Preserve the student’s work.
* Allow undo.
* Provide a hint ladder.
* Never expose the final answer automatically unless requested.

## 9.4 Practice Mode

Provide deterministic generated problems with:

* Topic selection.
* Difficulty selection.
* Matrix-size selection.
* Integer, fraction, or mixed-number mode.
* Reproducible seed.
* Hint ladder.
* Immediate grading.
* Worked solution.
* Common-wrong-answer explanation.
* Retry.
* New problem.
* Links to prerequisite lessons.

## 9.5 Exam Mode

Provide:

* Mixed-topic sets.
* Optional timer.
* No hints until submission.
* No immediate answer reveal.
* Local-only scoring.
* Topic breakdown.
* Mistake review.
* Printable or exportable result.
* Clear statement that generated questions are practice questions, not official UNC exam questions.

## 9.6 Reference Mode

Provide:

* Searchable formulas.
* Searchable glossary.
* Theorem and condition map.
* Common mistakes.
* Worked examples.
* Symbol-input guide.
* Concept dependency graph.

---

# 10. High-Leverage Global Features

## 10.1 Universal Matrix Workspace

Create a reusable matrix laboratory with matrices (A), (B), and optional (C).

Support:

* Matrix addition.
* Matrix subtraction.
* Scalar multiplication.
* (AB).
* (BA).
* Powers of square matrices.
* Transpose.
* Determinant.
* Inverse.
* REF.
* RREF.
* Rank.
* Nullity.
* Column-space basis.
* Row-space basis.
* Null-space basis.
* Left-null-space basis.
* LU or PLU.
* QR.
* Eigenvalue analysis.
* Diagonalization.
* SVD.
* Condition number.

The workspace must:

* Check dimensional compatibility.
* Explain why an invalid operation is undefined.
* Distinguish exact and approximate output.
* Provide step-by-step output where pedagogically meaningful.
* Permit export of the current example.
* Link each operation to its lesson.

Do not let the workspace become a black-box answer generator.

## 10.2 Course and Syllabus Alignment

Create a local course-alignment page.

Support:

* Default UNC MATH 347 core pathway.
* Full applied linear algebra pathway.
* ML and data science extension pathway.
* Manual module ordering.
* Hiding optional extension modules.
* Marking exam coverage.
* Marking completed units.
* Importing a simple local Markdown, JSON, or CSV topic schedule.
* Exporting the customized pathway.

Do not scrape private course systems.

Do not claim that inferred dates are official.

## 10.3 Personal Lab Notebook

Allow the student to save locally:

* Custom matrices.
* Custom vectors.
* Custom datasets.
* Notes.
* Bookmarked examples.
* Current visualization state.
* Practice errors.
* Favorite presets.

Support:

* Rename.
* Duplicate.
* Delete.
* Export as JSON.
* Import from JSON.
* Export an example as Markdown.
* Copy equations as LaTeX.
* Export supported 2D diagrams as SVG or PNG.
* Copy a shareable URL where practical.

Do not send notebook data to external services.

## 10.4 Theorem and Counterexample Lab

Provide an interactive collection of important statements.

Examples:

* A spanning set is always independent.
* Every square matrix is invertible.
* (AB=BA).
* Row operations preserve column space.
* A nonzero determinant implies invertibility.
* Every repeated eigenvalue has multiple independent eigenvectors.
* Every matrix is diagonalizable.
* Orthogonal matrices preserve lengths.
* Every least-squares system has an exact solution.
* Principal components are unique in sign.

For each statement:

* Ask true or false.
* Generate an example or counterexample.
* Show the governing condition.
* Link to the relevant module.
* Avoid abstract proof beyond the course’s applied level.

## 10.5 Hint Ladder

Use a consistent deterministic hint system:

1. Concept reminder.
2. Relevant formula or theorem.
3. Identification of the next subproblem.
4. Partial calculation.
5. Full next step.
6. Complete worked solution.

Track which hint level was used.

Do not use a runtime LLM.

---

# 11. Required Technology

Preserve a sound existing stack.

Expected stack:

* Current stable Node.js compatible with dependencies.
* Next.js App Router.
* React.
* Strict TypeScript.
* Three.js.
* React Three Fiber.
* React Three Drei where justified.
* SVG for interactive 2D mathematics.
* Canvas only when SVG is insufficient.
* KaTeX or equivalent mathematical rendering.
* MathLive or another maintained interactive math-field library where compatible.
* CSS variables for design tokens.
* Vitest.
* React Testing Library.
* Playwright.
* fast-check or equivalent property-based testing.
* ESLint.
* A single consistent formatter.
* A committed lockfile.

Use the repository’s existing package manager unless there is a documented reason to change.

Do not introduce:

* Streamlit.
* A separate Express server.
* Native runtime binaries.
* A custom WebSocket service.
* A cloud database.
* Runtime Python.
* Runtime LLM dependence.
* Unnecessary authentication.
* Unnecessary analytics.
* A heavy 3D physics engine.
* Video files in place of interactive scenes.

---

# 12. Architecture Boundaries

Enforce:

* Core mathematics does not import React.
* Core mathematics does not import Three.js.
* Core mathematics does not depend on UI state.
* Core mathematics does not depend on animation state.
* Animation does not calculate authoritative answers.
* Visualizations receive validated mathematical state.
* Numerical-library calls are wrapped behind internal adapters.
* Input parsing is centralized.
* Educational content is separate from scene implementation.
* Practice generation is deterministic.
* Practice grading uses mathematical equivalence.
* Heavy 3D scenes load dynamically.
* WebGL code does not execute during server rendering.
* Public mathematical functions have strict types.
* Public mathematical functions have documentation.
* Client and server boundaries are explicit.
* Sites compatibility is preserved.

Do not create a parallel second architecture when the existing one can be extended.

---

# 13. Mathematical Representation

## 13.1 Exact Rational Arithmetic

Use a normalized exact rational representation, preferably based on:

```text
numerator: bigint
denominator: bigint
```

Required invariants:

* Denominator is nonzero.
* Denominator is positive.
* Fraction is reduced.
* Zero has one canonical form.
* Arithmetic does not silently convert to floating point.
* BigInt values are serialized safely.
* Displayed fractions are reduced.

Support exact parsing of:

```text
3
-4
1/2
-7/3
0.25
-0.125
```

Terminating decimals should be converted exactly.

## 13.2 Approximate Real Expressions

Safely support a restricted whitelist such as:

```text
sqrt(2)
pi
pi/4
sin(pi/6)
cos(pi/3)
2^0.5
```

Do not allow:

* Statements.
* Assignments.
* Imports.
* Property access.
* Arbitrary function calls.
* Browser APIs.
* Node APIs.
* Code execution.

Clearly label dependent outputs as approximate.

## 13.3 Complex Numbers

Add a tested complex-number representation for eigenvalue-related modules.

Support:

* Addition.
* Subtraction.
* Multiplication.
* Division.
* Conjugation.
* Magnitude.
* Approximate equality.
* Standard display.
* Conjugate-pair display.

Do not require students to enter complex matrices in the core pathway.

Provide a short complex-number prerequisite lesson before complex-eigenvalue content.

## 13.4 Central Tolerance Policy

Create one scale-aware tolerance policy.

Do not scatter arbitrary constants through the code.

Use factors such as:

* Machine epsilon.
* Matrix dimension.
* Matrix norm.
* Largest singular value.
* Operation type.

Display when relevant:

* Absolute residual.
* Relative residual.
* Orthogonality error.
* Reconstruction error.
* Rank threshold.
* Condition number.
* Eigenpair residual.

Warn when classification is tolerance-sensitive.

## 13.5 Stable Canonicalization

Make approximate decompositions visually stable.

Requirements:

* Sort eigenvalues deterministically.
* Keep complex conjugate pairs adjacent.
* Choose consistent eigenvector signs where possible.
* Sort singular values descending.
* Apply paired sign changes consistently.
* Avoid UI flicker from arbitrary sign changes.
* Compare subspaces, not raw basis-vector order, in tests.
* Explain non-uniqueness.

---

# 14. Visual and Animation Standard

Create an original mathematical visual identity.

Use excellent animated mathematical exposition as a quality benchmark, but do not copy any creator’s:

* Branding.
* Logo.
* Exact palette.
* Exact typography.
* Exact narration.
* Exact scene composition.
* Exact animation.
* Copyrighted diagrams.

Use:

* Purposeful motion.
* Consistent semantic colors.
* Crisp axes.
* Readable labels.
* Restrained typography.
* High contrast.
* Meaningful negative space.
* Controlled camera movement.

Animations must:

* Reveal one idea at a time.
* Preserve object identity.
* Synchronize equations and geometry.
* Remain deterministic under scrubbing.
* Include reduced-motion alternatives.
* Use actual mathematical calculations.
* Avoid decorative motion.
* Avoid endless camera rotation.
* Avoid perspective that creates a false geometric impression.

A displayed intermediate state must never teach false mathematics.

---

# 15. Math Input and Symbol System

Expand the global symbol keyboard.

Required categories include:

## Arithmetic

```text
+
−
×
÷
/
=
≠
≈
<
>
≤
≥
±
```

## Grouping and Powers

```text
()
[]
{}
^
²
³
subscript
superscript
```

## Functions and Constants

```text
√
π
e
sin
cos
tan
```

## Vectors and Matrices

```text
2D vector
3D vector
nD vector
2×2 matrix
3×3 matrix
augmented matrix
transpose
inverse
identity
zero matrix
```

## Spaces and Maps

```text
R
R²
R³
span
rank
nullity
ker
im
Col
Row
Null
Null(Aᵀ)
∈
∉
⊂
→
↦
∘
```

## Orthogonality and Least Squares

```text
·
⟨ , ⟩
‖ ‖
⊥
θ
proj
x̂
b̂
argmin
```

## Factorizations

```text
L
U
P
Q
R
D
Λ
Σ
Vᵀ
Qᵀ
P⁻¹
A⁻¹
```

## Eigenvalues

```text
λ
μ
χA(λ)
det(A−λI)
Eλ
```

## Row Operations

```text
R₁
R₂
R₃
↔
←
Rᵢ ← cRᵢ
Rᵢ ← Rᵢ + cRⱼ
```

Requirements:

* Cursor-aware insertion.
* Replace selected text.
* Place the cursor inside templates.
* Restore focus.
* Work on mobile.
* Work by keyboard.
* Provide screen-reader names.
* Prioritize context-relevant symbols.
* Normalize safe Unicode equivalents.
* Reject unsafe syntax.

Update:

```text
/guide/math-input
docs/MATH_INPUT_GUIDE.md
```

---

# 16. Existing Modules 1 Through 5

Audit and strengthen the existing modules rather than duplicating them.

## Module 1: Vector Explorer

Ensure coverage of:

* 2D and 3D vectors.
* Components.
* Magnitude.
* Direction.
* Addition.
* Subtraction.
* Scalar multiplication.
* Linear combinations.
* Standard basis.
* Draggable 2D vectors.
* Zero-vector edge cases.
* Solve-It-Yourself vector arithmetic.
* Exact fractions.
* Target-vector challenges.

## Module 2: Matrix Transformations and Determinants

Ensure coverage of:

* Matrices as transformations.
* Transformed basis columns.
* 2D and 3D grids.
* Rotations.
* Reflections.
* Scaling.
* Shears.
* Projections.
* Singular collapse.
* Determinant as signed orientation and unsigned scale.
* Inverse transformations.
* Composition preview.
* Exact-versus-approximate status.

## Module 3: Gaussian Elimination

Add or verify:

* Equation-to-augmented-matrix animation.
* REF.
* RREF.
* Pivot variables.
* Free variables.
* Unique, infinite, and inconsistent systems.
* Parametric vector form.
* Exact rational steps.
* User-entered row-operation validation.
* Multiple valid elimination paths.
* Undo and retry.
* Contradiction detection.
* Solution verification.

## Module 4: Rank and Pivots

Add or verify:

* Rank.
* Nullity.
* Pivot columns.
* Free columns.
* Original-column basis rule.
* One-to-one.
* Onto.
* Rank-nullity.
* Transformation dimension collapse.
* User-selected pivot challenges.

## Module 5: Span, Basis, and Independence

Add or verify:

* Span.
* Independence.
* Dependence.
* Basis.
* Dimension.
* Redundant vectors.
* Explicit dependence relations.
* Target membership.
* Basis surgery: add or remove vectors while preserving span.
* Set containing zero.
* More vectors than ambient dimension.
* Basis-selection practice.

---

# 17. Module 6: Matrix Algebra and Composition

Classification:

```text
UNC Course Core
```

Teach:

* Matrix shape.
* Equality.
* Addition.
* Subtraction.
* Scalar multiplication.
* Identity matrices.
* Zero matrices.
* Transpose.
* Matrix multiplication.
* Row-by-column computation.
* Matrix multiplication by columns.
* Dimension compatibility.
* Noncommutativity.
* Associativity.
* Distributivity.
* Matrix powers.
* Matrix multiplication as transformation composition.
* Order of composition.

Required scenes:

1. A matrix product assembled one output cell at a time.
2. A matrix product interpreted as combinations of columns.
3. (AB) and (BA) compared.
4. Two transformations composed in geometric order.
5. Identity transformation.
6. Matrix powers as repeated transformation.

Explore Mode must include:

* Editable rectangular matrices.
* Product-dimension prediction.
* (AB) versus (BA).
* Cell-level multiplication animation.
* Composition visualization.
* Matrix-power slider.

Solve-It-Yourself Mode must include:

* Select compatible dimensions.
* Fill individual product cells.
* Explain each dot product.
* Determine composition order.
* Detect invalid products.

Edge cases:

* Nonsquare matrices.
* Products defined in only one order.
* Zero-dimensional misunderstanding.
* Identity matrices of wrong dimension.
* Noncommutativity counterexamples.

---

# 18. Module 7: Subspaces, Coordinates, and Change of Basis

Classification:

```text
UNC Course Core
```

Teach:

* Vector space intuition.
* Subspace.
* Zero vector requirement.
* Closure under addition.
* Closure under scalar multiplication.
* Span as a subspace.
* Basis.
* Dimension.
* Coordinate vectors.
* Ordered bases.
* Change of basis.
* Transition matrices.
* Basis extension.
* Sum and intersection of subspaces as a standard extension.

Include examples in:

* (\mathbb{R}^2).
* (\mathbb{R}^3).
* Polynomial coefficient spaces.
* Small matrix spaces.

Do not let abstract examples displace the primary (\mathbb{R}^n) intuition.

Required scenes:

1. A plane through the origin versus a plane not through the origin.
2. Closure under vector addition.
3. Same geometric vector with different coordinate representations.
4. Reconstruction from basis coordinates.
5. Change from basis (B) to basis (C).
6. Basis extension from an independent set.

Required tools:

* Subspace-condition checker.
* Coordinate solver.
* Change-of-basis matrix builder.
* Round-trip verifier.
* Basis validity checker.
* Basis extension lab.

Reject a dependent proposed basis.

Explain why coordinates would not be unique.

---

# 19. Module 8: Linear Maps, Fundamental Subspaces, and the Invertible Matrix Theorem

Classification:

```text
UNC Course Core
```

Teach:

* Domain.
* Codomain.
* Linear map.
* Standard matrix.
* Kernel.
* Image.
* Rank.
* Nullity.
* Row space.
* Column space.
* Null space.
* Left null space.
* One-to-one.
* Onto.
* Rank-nullity.
* Fundamental subspace dimensions.
* Orthogonal-complement relationships as a standard extension.
* Invertible Matrix Theorem for square matrices.

Required scenes:

1. Inputs moving from domain to codomain.
2. Kernel directions collapsing to zero.
3. Image as reachable outputs.
4. Four fundamental subspaces arranged by domain and codomain.
5. Pivot directions versus lost directions.
6. Interactive Invertible Matrix Theorem equivalence map.

The Invertible Matrix Theorem map should connect, for a square matrix:

* Inverse exists.
* Determinant is nonzero.
* RREF is identity.
* Pivot in every row.
* Pivot in every column.
* Columns are independent.
* Columns span the codomain.
* Null space is trivial.
* Transformation is one-to-one.
* Transformation is onto.
* Zero is not an eigenvalue.

Do not apply square-matrix equivalences incorrectly to rectangular matrices.

Required verification:

* Kernel vectors map to zero.
* Image basis vectors are reachable.
* Dimensions are correct.
* Orthogonal relationships are correct where included.
* One-to-one and onto classifications are correct.

---

# 20. Module 9: Determinants, Inverses, Elementary Matrices, and LU

Classification:

```text
UNC Course Core
```

Teach:

* Determinant computation.
* Determinant properties.
* Cofactor expansion.
* Minors.
* Sign pattern.
* Triangular-matrix determinants.
* Effect of row operations.
* Multiplicativity.
* Inverse through augmentation.
* Elementary matrices.
* Invertibility.
* Cramer’s rule as a limited theoretical method.
* LU factorization.
* PLU or (PA=LU).
* Forward substitution.
* Back substitution.
* Reusing a factorization for several right-hand sides.

Required scenes:

1. Row swap reversing determinant sign.
2. Row scaling scaling the determinant.
3. Row replacement preserving determinant.
4. Cofactor expansion tree.
5. ([A\mid I]\to[I\mid A^{-1}]).
6. Elimination multipliers becoming entries of (L).
7. (PA=LU) with pivoting.
8. One factorization solving several systems.

Solve-It-Yourself Mode:

* Choose cofactor row or column.
* Enter determinant-expansion terms.
* Perform inverse augmentation.
* Identify elementary matrices.
* Perform forward substitution.
* Perform back substitution.
* Build (L), (U), and (P).

Edge cases:

* Singular matrices.
* Required row swaps.
* Unpivoted LU failure.
* Nearly singular approximate matrices.
* Nonsquare determinant requests.
* Exact fractions.

Verification:

[
PA=LU
]

[
AA^{-1}=I
]

[
A^{-1}A=I
]

[
\det(AB)=\det(A)\det(B)
]

Do not claim every matrix has an unpivoted (A=LU) factorization.

---

# 21. Module 10: Inner Products, Norms, Angles, and Orthogonality

Classification:

```text
UNC Course Core
```

Teach:

* Dot product.
* Euclidean inner product.
* Norm.
* Distance.
* Angle.
* Acute, right, and obtuse relationships.
* Orthogonal vectors.
* Orthogonal sets.
* Orthonormal sets.
* Orthogonal complement.
* Orthogonal matrices.
* (Q^{-1}=Q^T).
* Length preservation.
* Angle preservation.
* Pythagorean identity.
* Cauchy-Schwarz intuition.

Required scenes:

1. Dot product changing as angle changes.
2. Dot product as signed alignment.
3. Orthogonality at zero dot product.
4. Skew basis versus orthonormal basis.
5. Orthogonal matrix preserving a frame.
6. Orthogonal complement in 2D and 3D.

Required tools:

* Draggable angle lab.
* Dot-product calculator.
* Norm and distance calculator.
* Orthonormal-set checker.
* Orthogonal-matrix checker.
* Orthogonal-complement basis calculator.

Edge cases:

* Zero-vector angle.
* Nearly orthogonal approximate vectors.
* Dependent input sets.
* Approximate orthogonal matrices.

Clamp numerical cosine values before inverse cosine.

Never divide by a zero norm.

---

# 22. Module 11: Orthogonal Projection and Least Squares

Classification:

```text
Standard Applied Extension
```

Mark projection basics as strongly recommended preparation for Gram-Schmidt.

Teach:

* Scalar projection.
* Vector projection.
* Projection onto a line.
* Projection onto a plane.
* Projection onto a subspace.
* Projection matrix.
* Residual.
* Orthogonality of the residual.
* Closest vector.
* Inconsistent systems.
* Least-squares solution.
* Normal equations.
* QR-based least squares.
* Linear regression.
* Exact fit versus approximate fit.
* Rank-deficient least squares.
* Minimum-norm solution as an advanced subsection.

Required scenes:

1. Projection onto a line.
2. Projection onto a plane.
3. (b=\hat b+e).
4. Residual perpendicular to the target subspace.
5. (b) outside (\operatorname{Col}(A)).
6. Projecting (b) into (\operatorname{Col}(A)).
7. Regression line minimizing squared residuals.
8. Normal equations versus QR.

Required tools:

* Line projection.
* Plane projection.
* Projection matrix.
* Least-squares solver.
* Regression data editor.
* Residual plot.
* Sum-of-squared-errors display.
* Conditioning warning.
* QR versus normal-equation comparison.

Use QR as the preferred numerical method.

Do not use the normal-equation inverse as the only implementation.

Verify:

[
A^T(b-A\hat x)\approx0
]

[
P^2\approx P
]

[
P^T\approx P
]

Do not call a nonzero-residual least-squares result an exact solution.

---

# 23. Module 12: Gram-Schmidt and QR Factorization

Classification:

```text
UNC Course Core
```

Teach:

* Orthogonalization.
* Orthonormalization.
* Classical Gram-Schmidt.
* Modified Gram-Schmidt.
* Projection subtraction.
* Span preservation.
* QR factorization.
* Meaning of (Q).
* Meaning of (R).
* Rank-deficient input.
* Numerical stability.

Required scenes:

1. Two-vector Gram-Schmidt.
2. Three-vector Gram-Schmidt.
3. Projection removal.
4. Normalization.
5. Original and new spans shown together.
6. Columns of (A) becoming columns of (Q).
7. Coefficients becoming (R).
8. Nearly dependent vectors under classical versus modified Gram-Schmidt.

Solve-It-Yourself Mode:

* Select the projection to remove.
* Enter projection coefficients.
* Compute each orthogonal vector.
* Normalize.
* Fill (Q).
* Fill (R).
* Verify reconstruction.

Support:

* Two to four vectors.
* Dimensions two through six.
* Exact dot products.
* Exact norm-squared values.
* Radical or approximate normalized output.
* 2D and 3D visualizations.
* Higher-dimensional matrix display.

Verify:

[
A\approx QR
]

[
Q^TQ\approx I
]

Verify:

* (R) is upper triangular.
* Span is preserved.
* Dependent inputs are reported.
* No zero norm is divided by.

Explain that valid QR factorizations may differ by signs.

---

# 24. Module 13: Eigenvalues, Eigenvectors, and Eigenspaces

Classification:

```text
UNC Course Core
```

Teach:

* Eigenvector.
* Eigenvalue.
* Eigenspace.
* Characteristic polynomial.
* Characteristic equation.
* Algebraic multiplicity.
* Geometric multiplicity.
* Repeated eigenvalues.
* Zero eigenvalue.
* Real eigenvalues.
* Complex conjugate eigenvalues.
* Defective matrices.
* Invariant directions.
* Trace and determinant relationships for small matrices.
* Dominant eigenvalue.
* Power iteration as an extension.

Required scenes:

1. Many vectors transformed, with invariant directions highlighted.
2. Positive eigenvalue scaling.
3. Negative eigenvalue scaling and reversal.
4. Zero eigenvalue collapse.
5. (Av=\lambda v).
6. ((A-\lambda I)v=0).
7. (\det(A-\lambda I)=0).
8. Characteristic-polynomial roots.
9. Repeated eigenvalue with enough eigenvectors.
10. Repeated eigenvalue without enough eigenvectors.
11. Real rotation with complex eigenvalues.
12. Repeated transformation approaching a dominant eigendirection.

Required presets:

* Two distinct real eigenvalues.
* Negative eigenvalue.
* Zero eigenvalue.
* Repeated diagonalizable eigenvalue.
* Defective shear.
* Symmetric matrix.
* Rotation matrix.
* Dominant eigenvalue.
* Singular matrix.

Solve-It-Yourself Mode:

* Build (A-\lambda I).
* Compute a 2-by-2 characteristic polynomial.
* Solve for eigenvalues.
* Row-reduce (A-\lambda I).
* Find an eigenspace.
* Check a proposed eigenvector.
* Determine multiplicities.
* Determine diagonalizability.

For every approximate eigenpair, verify:

[
\frac{|Av-\lambda v|}{\max(1,|A||v|)}
]

Do not claim repeated eigenvalues automatically provide multiple independent eigenvectors.

Do not claim a real rotation has no eigenvalues without distinguishing real and complex eigenvalues.

---

# 25. Module 14: Diagonalization, Matrix Powers, Recurrences, and Dynamics

Classification:

```text
Standard Applied Extension
```

Teach:

* Eigenbasis.
* Similar matrices.
* Diagonalizable matrices.
* (A=PDP^{-1}).
* Coordinate change into an eigenbasis.
* Matrix powers.
* Repeated transformations.
* Linear recurrences.
* Discrete linear dynamical systems.
* Stable directions.
* Unstable directions.
* Neutral directions.
* Oscillation.
* Long-run behavior.
* Defective matrices.
* Markov-chain transition matrices.
* Stationary distributions.

Required scenes:

1. Change from standard coordinates to eigen-coordinates.
2. Diagonal scaling.
3. Change back.
4. (A=PDP^{-1}).
5. (A^k=PD^kP^{-1}).
6. Repeated state evolution.
7. Fibonacci-style recurrence in matrix form.
8. Stable and unstable eigendirections.
9. Markov-chain state evolution.
10. Stationary distribution as an eigenvector with eigenvalue one.
11. Defective matrix failing diagonalization.

Required tools:

* (P), (D), and (P^{-1}) explorer.
* Matrix-power slider.
* Direct versus diagonalized power comparison.
* Initial-state trajectory.
* Recurrence explorer.
* Markov-chain simulator.
* Stationary-distribution solver.

Choose one Markov convention and use it consistently.

Clearly label whether state vectors are multiplied on the left or right.

Do not mix row-stochastic and column-stochastic conventions.

Do not implement full Jordan canonical form as a required module.

A short conceptual note may explain that Jordan form addresses some non-diagonalizable cases.

---

# 26. Module 15: Symmetric Matrices, Spectral Theorem, Quadratic Forms, and Cholesky

Classification:

```text
Standard Applied Extension
```

Teach:

* Symmetric matrix.
* Real eigenvalues of real symmetric matrices.
* Orthogonal eigenvectors.
* Orthogonal diagonalization.
* Spectral theorem.
* (A=Q\Lambda Q^T).
* Quadratic form (x^TAx).
* Positive definite.
* Positive semidefinite.
* Negative definite.
* Negative semidefinite.
* Indefinite.
* Principal axes.
* Rayleigh quotient as an extension.
* Cholesky factorization for positive-definite matrices.
* Optimization and curvature connection.

Required scenes:

1. Symmetric transformation with perpendicular eigendirections.
2. (Q^T), then (\Lambda), then (Q).
3. Rotated ellipse from a quadratic form.
4. Principal-axis alignment.
5. Positive-definite bowl.
6. Semidefinite flat direction.
7. Indefinite saddle.
8. Cholesky as (A=LL^T).

Required tools:

* Symmetry checker.
* Optional symmetrization action.
* Orthogonal diagonalization.
* Level-set visualization.
* 3D quadratic surface.
* Definiteness classifier.
* Principal-axis display.
* Cholesky calculator for valid matrices.

Verify:

[
A\approx Q\Lambda Q^T
]

[
Q^TQ\approx I
]

[
A\approx LL^T
]

Do not apply symmetric spectral guarantees to arbitrary nonsymmetric matrices.

---

# 27. Module 16: SVD, Pseudoinverse, Low-Rank Approximation, and PCA

Classification:

```text
ML and Numerical Extension
```

Teach:

* Rectangular matrices.
* Singular values.
* Right singular vectors.
* Left singular vectors.
* (A=U\Sigma V^T).
* Rotation or reflection.
* Orthogonal-axis scaling.
* Rank from singular values.
* Numerical rank.
* Condition number.
* Pseudoinverse.
* Minimum-norm solution.
* Low-rank approximation.
* Frobenius reconstruction error.
* Centering data.
* Covariance.
* Principal components.
* Explained variance.
* Projection.
* Reconstruction.
* Dimensionality reduction.

Required scenes:

1. Unit circle transformed into an ellipse.
2. (V^T), then (\Sigma), then (U).
3. Right singular directions mapping to left singular directions.
4. Zero singular value collapsing a dimension.
5. Rank-(k) approximation.
6. Pseudoinverse solving a rank-deficient problem.
7. Point-cloud centering.
8. PCA principal directions.
9. One-dimensional PCA projection.
10. PCA reconstruction and lost information.

Required tools:

* Rectangular matrix input.
* Singular-value display.
* Rank-threshold control.
* Condition number.
* Rank-(k) reconstruction slider.
* Reconstruction error.
* Pseudoinverse.
* Deterministic point-cloud datasets.
* Editable small datasets.
* PCA component selector.
* Explained-variance chart.
* Original, centered, projected, and reconstructed views.

Verify:

[
A\approx U\Sigma V^T
]

[
U^TU\approx I
]

[
V^TV\approx I
]

Require singular values to be:

* Nonnegative.
* Descending.
* Consistently paired with vectors.

For PCA:

* Center data by default.
* Explain when data is not centered.
* Compare subspaces rather than signs.
* Handle repeated singular values honestly.

Do not label a pseudoinverse result as proof of exact span membership.

---

# 28. Module 17: Numerical Stability and Conditioning

Classification:

```text
Standard Applied Extension
```

Teach:

* Exact versus floating-point arithmetic.
* Roundoff.
* Catastrophic cancellation at an intuitive level.
* Numerical rank.
* Near dependence.
* Condition number.
* Sensitivity of (Ax=b).
* Pivoting.
* Residual versus forward error.
* Why a small residual does not always imply a highly accurate solution.
* Normal equations and squared condition numbers.
* Stability comparison between algorithms.

Required labs:

1. Exact fraction versus floating-point calculation.
2. Nearly parallel vectors.
3. Nearly singular 2-by-2 matrix.
4. Small perturbation causing a large solution change.
5. Gaussian elimination with and without pivoting.
6. Classical versus modified Gram-Schmidt.
7. Normal equations versus QR.
8. Singular values revealing conditioning.
9. Small Hilbert-matrix example.

Display:

* Matrix norm.
* Condition number.
* Residual.
* Relative residual.
* Forward-error estimate when a reference solution is known.
* Rank threshold.
* Warning category.

Use plain-language warnings such as:

> This matrix is close to singular. Small changes in the entries may cause large changes in the solution.

Do not present a tolerance-dependent result as exact certainty.

---

# 29. Applications Hub

Create focused application labs.

Each application must state:

1. Input.
2. Mathematical model.
3. Relevant linear algebra concepts.
4. Calculation.
5. Interpretation.
6. Limitation.

Required applications:

## Computer Graphics

* Rotation.
* Scaling.
* Reflection.
* Shear.
* Composition order.
* Coordinate frames.

## Balancing Linear Constraints

Use an original example such as:

* Balancing a simple chemical equation.
* Balancing resource flows.
* Solving a conservation system.

Connect to null spaces.

## Linear Regression

* Design matrix.
* Least squares.
* Residual.
* Rank deficiency.
* Feature interpretation.

## Discrete Dynamics

* (x_{k+1}=Ax_k).
* Growth.
* Decay.
* Oscillation.
* Stability.

## Markov Chains

* Probability states.
* Transition matrix.
* Repeated transitions.
* Stationary distribution.
* Reducibility or periodicity warning.

## Network Centrality

* Adjacency matrix.
* Eigenvector-based centrality at an intuitive level.
* Limitations of the measure.

## Low-Rank Compression

Use generated or original matrix patterns.

Do not use copyrighted images.

## PCA

* Centered point cloud.
* Principal direction.
* Projection.
* Reconstruction.
* Explained variance.

## Recurrence Relations

* Fibonacci-style recurrence.
* Matrix powers.
* Eigenvalue interpretation.

Do not turn the Applications Hub into unrelated mini-games.

---

# 30. Course Review and Mastery Center

## Concept Map

Create an interactive prerequisite graph.

Each node should show:

* Plain-language definition.
* Formal definition.
* Prerequisites.
* Related concepts.
* Common mistake.
* Mastery status.
* Lesson link.
* Practice link.

## Formula Reference

Every formula entry must include:

* Formula.
* Meaning.
* Conditions.
* Common misuse.
* Example.
* Related visual lab.

## Glossary

Each term must include:

* Plain-language meaning.
* Formal meaning.
* Example.
* Non-example where useful.
* Related terms.
* Course classification.
* Module link.

## Mixed Practice

Support:

* Topic selection.
* Difficulty.
* Matrix size.
* Number format.
* Question count.
* Optional timer.
* Hint policy.
* Final score.
* Topic breakdown.
* Mistake review.
* Reproducible seed.

## Misconception Categories

Track local mistake categories such as:

* Matrix dimensions incompatible.
* Multiplication order reversed.
* RREF columns used for column-space basis.
* Span confused with independence.
* Basis missing either independence or spanning.
* Rank-nullity using the wrong ambient dimension.
* Determinant sign confused with physical area.
* Projection scalar confused with projection vector.
* Residual not checked for orthogonality.
* Dependent Gram-Schmidt input not detected.
* Repeated eigenvalue assumed diagonalizable.
* Complex eigenvalues ignored.
* (PDP^{-1}) order reversed.
* Spectral theorem applied to nonsymmetric matrices.
* (U) and (V) reversed in SVD.
* PCA performed without centering.
* Approximate zero treated as exact zero.

Do not diagnose the student’s personality, intelligence, or mental state.

## Local Progress

Store locally:

* Completed lessons.
* Watched checkpoints.
* Practice attempts.
* Correctness by concept.
* Hint usage.
* Recently missed concepts.
* Saved examples.
* Preferred animation speed.
* Theme.
* Reduced-motion preference.
* Last route.

Provide:

* Export.
* Import.
* Reset.
* Storage explanation.

Do not require an account.

---

# 31. Practice Generation Rules

Practice must be deterministic and mathematically validated.

Support difficulty dimensions such as:

* Number of steps.
* Matrix size.
* Integer magnitude.
* Fraction complexity.
* Presence of zero.
* Required row swap.
* Rank deficiency.
* Repeated eigenvalue.
* Approximate versus exact mode.
* Conceptual versus computational focus.

Every generated problem must be validated before display.

Examples:

* A “unique solution” problem must actually have one solution.
* A “dependent set” must actually be dependent.
* An eigenvalue problem must have the intended spectrum.
* A Gram-Schmidt problem must not accidentally contain a zero first vector unless that is the intended edge case.
* A diagonalization problem must actually be diagonalizable.
* A symmetric-matrix problem must actually be symmetric.
* A PCA problem must have nontrivial variance.

Use rejection sampling or constructive generation.

Do not display an unverified generated question.

---

# 32. Accessibility

Accessibility is a completion gate.

Implement:

* Semantic HTML.
* Full keyboard navigation.
* Visible focus.
* Accessible dialogs.
* Accessible symbol palette.
* Accessible timeline controls.
* Captions.
* Reduced motion.
* Non-color distinctions.
* Screen-reader labels.
* Text descriptions of visual states.
* Focus restoration.
* Touch-friendly controls.
* Sensible heading hierarchy.
* Accessible error messages.

Each major visualization must generate a textual description from current state.

Examples:

> The two input vectors are linearly dependent and span a line through the origin. The target vector lies outside that line.

> The residual points from the projected vector to the original vector and is perpendicular to the displayed plane.

> The matrix has two real eigendirections. Repeated multiplication causes most starting vectors to approach the direction associated with the larger-magnitude eigenvalue.

Run automated accessibility testing and manual keyboard review.

Automated checks are not sufficient by themselves.

---

# 33. Responsive Design

Support:

* Large desktop.
* Laptop.
* Tablet landscape.
* Tablet portrait.
* Mobile portrait.

On small screens:

* Stack controls and visualization.
* Use a bottom-sheet symbol keyboard.
* Keep playback controls reachable.
* Use readable matrix cells.
* Bound horizontal matrix scrolling.
* Reduce Three.js resolution.
* Preserve all core calculations.
* Avoid hiding essential output.
* Avoid requiring device rotation.

---

# 34. Three.js and Graphics Requirements

Use Three.js only when 3D adds real conceptual value.

Required:

* Dynamic import.
* No server-side WebGL execution.
* Adaptive device-pixel ratio.
* Bounded geometry resolution.
* Reused geometries and materials.
* Proper disposal.
* Paused or reduced rendering when hidden.
* Stable camera defaults.
* Reset-camera control.
* Controlled Explain Mode camera.
* Free Explore Mode camera where useful.
* WebGL fallback.

If WebGL is unavailable:

* Show textual output.
* Show 2D alternatives where possible.
* Never display a blank unexplained canvas.

Mathematical geometry must be constructed from actual values.

Examples:

* Plane patches come from actual basis vectors.
* Parallelepipeds come from actual vector sums.
* Transformation grids use actual matrix multiplication.
* Projection endpoints use actual projection calculations.
* Eigenvectors use verified eigenpairs.
* SVD scenes use actual factors.

---

# 35. Performance

Set and measure performance goals.

Required:

* Route-level code splitting.
* Lazy-loaded Three.js.
* No complete-course initial bundle.
* No large unnecessary assets.
* No dense 3D lattice.
* No runaway render loop.
* No memory leak when changing routes.
* No repeated expensive decomposition on every render.
* Debounced numerical updates where appropriate.
* Web Workers for expensive calculations only when justified and Sites compatible.
* Cached deterministic calculations where safe.

Create:

```text
docs/FULL_COURSE_PERFORMANCE.md
```

Record:

* Largest bundle contributors.
* Lazy-loading decisions.
* Three.js decisions.
* Expensive algorithms.
* Browser measurements.
* Mobile adaptations.
* Performance defects found.
* Repairs made.
* Known limits.

---

# 36. Security and Privacy

Required:

* No `eval`.
* No `new Function`.
* No unrestricted expression evaluation.
* No unsafe HTML injection.
* No untrusted remote scripts.
* No user math sent to third parties.
* No progress data sent externally.
* No unnecessary analytics.
* No secrets in source.
* No secrets in client bundles.
* No arbitrary file execution.
* No shell execution based on user input.
* No runtime dependency with unreviewed native install behavior.
* No forced dependency upgrades.

Review new dependencies for:

* Maintenance.
* License.
* Browser compatibility.
* Sites compatibility.
* Install scripts.
* Transitive risk.
* Bundle impact.

Create or update:

```text
docs/SECURITY.md
docs/DEPENDENCIES.md
```

Run the package audit.

Distinguish:

* Runtime findings.
* Development-only findings.
* Exploitable findings.
* Non-applicable findings.

No unresolved high or critical runtime vulnerability may remain.

---

# 37. Mathematical Verification

Create or extend:

```text
scripts/verify-math.ts
```

It must use fixed seeds and exit nonzero on failure.

Verify at minimum:

## Existing Foundations

* Vector operations.
* Matrix transformations.
* Determinants.
* RREF.
* Rank.
* Nullity.
* Span.
* Independence.
* Bases.
* System classification.

## Matrix Algebra

* Dimension rules.
* Identity behavior.
* Associativity.
* Distributivity.
* Noncommutativity examples.
* Composition order.

## Coordinates

* Coordinate reconstruction.
* Basis validity.
* Change-of-basis round trip.
* Composition in different bases.

## Fundamental Subspaces

* Kernel vectors map to zero.
* Image basis is reachable.
* Row and null orthogonality.
* Column and left-null orthogonality.
* Correct dimensions.

## Determinants and LU

[
\det(AB)=\det(A)\det(B)
]

[
PA=LU
]

Verify triangular structure, inverse identities, and substitution solutions.

## Orthogonality

[
Q^TQ\approx I
]

Verify norms, angles, orthogonal complements, and length preservation.

## Projection and Least Squares

[
P^2\approx P
]

[
P^T\approx P
]

[
A^T(b-A\hat x)\approx0
]

## Gram-Schmidt and QR

[
A\approx QR
]

[
Q^TQ\approx I
]

## Eigenvalues

[
Av\approx\lambda v
]

Verify characteristic roots for small exact matrices, multiplicities, eigenspaces, complex conjugate pairs, and defective classification.

## Diagonalization

[
A\approx PDP^{-1}
]

[
A^k\approx PD^kP^{-1}
]

## Spectral Theorem

[
A\approx Q\Lambda Q^T
]

## Cholesky

[
A\approx LL^T
]

## SVD

[
A\approx U\Sigma V^T
]

## PCA

Verify:

* Centering.
* Orthogonal components.
* Descending variance.
* Explained variance.
* Projection dimensions.
* Reconstruction dimensions.
* Sign-invariant comparisons.

---

# 38. Independent Oracle

When available, use development-only:

* Python.
* NumPy.
* SciPy.
* SymPy.

These must not become production dependencies.

Compare sampled results for:

* RREF.
* Determinants.
* Inverses.
* LU.
* QR.
* Least squares.
* Eigenvalues.
* Eigenspaces where comparable.
* Diagonalization.
* Symmetric decomposition.
* Cholesky.
* SVD.
* PCA.
* Matrix powers.

Account for:

* Sign ambiguity.
* Ordering ambiguity.
* Repeated eigenspaces.
* Repeated singular subspaces.
* Numerical tolerance.

Do not compare eigenvectors by raw sign and order.

If an independent oracle is unavailable:

1. Use an independent TypeScript implementation or library.
2. Use reconstruction certificates.
3. Document the missing oracle.
4. Do not claim the comparison happened.

Create:

```text
docs/MATH_VERIFICATION_REPORT.md
```

---

# 39. Automated Tests

Required test groups:

## Unit Tests

Every public mathematical operation must have direct tests.

## Property-Based Tests

Include properties such as:

[
T(u+v)=T(u)+T(v)
]

[
T(cu)=cT(u)
]

[
\det(AB)=\det(A)\det(B)
]

[
PA=LU
]

[
Q^TQ=I
]

[
P^2=P
]

[
A^T(b-A\hat x)=0
]

[
Av=\lambda v
]

[
A=PDP^{-1}
]

[
A=Q\Lambda Q^T
]

[
A=U\Sigma V^T
]

## Component Tests

Test:

* Matrix input.
* Vector input.
* Basis input.
* Symbol keyboard.
* Cursor insertion.
* Animation controls.
* Mode switching.
* Hint ladder.
* Step validation.
* Exact/approximate badges.
* Numerical warnings.
* Progress import and export.
* Formula search.
* Glossary search.
* Concept map.

## End-to-End Tests

Every route must have meaningful Playwright tests.

Test:

* Default state.
* Preset selection.
* Input editing.
* Explain Mode.
* Explore Mode.
* Solve-It-Yourself Mode.
* Practice Mode.
* Timeline controls.
* Symbol insertion.
* Error states.
* Mobile layout.
* Keyboard navigation.
* Reduced motion.
* WebGL fallback.
* State persistence.
* Shareable URL.
* Full-screen mode.

## Visual Regression

Capture deterministic states for:

* Matrix multiplication.
* Change of basis.
* Fundamental subspaces.
* LU.
* Orthogonality.
* Projection.
* Least squares.
* Gram-Schmidt.
* QR.
* Real eigenvalues.
* Complex eigenvalues.
* Diagonalization.
* Markov chains.
* Quadratic forms.
* Cholesky.
* SVD.
* PCA.
* Mobile symbol keyboard.
* Mastery center.

Screenshots do not replace mathematical verification.

---

# 40. Animation Verification

Create or extend:

```text
scripts/verify-scenes.ts
```

For every required scene, verify:

* Valid scene ID.
* Finite duration.
* Ordered checkpoints.
* Deterministic scrubbing.
* Required objects.
* Required equation highlights.
* Required captions.
* Reduced-motion state.
* Textual description.
* Correct start state.
* Correct end state.
* Finite geometry.
* Finite camera values.
* No NaN or infinity.
* Mathematically valid checkpoint states.

---

# 41. Adversarial Mathematical Review

After standard tests pass, deliberately search for incorrect teaching.

Inspect for:

* Row-vector and column-vector confusion.
* Incorrect multiplication order.
* Invalid basis accepted.
* Reversed change-of-basis direction.
* Kernel and image interchanged.
* RREF columns used for column-space basis.
* Rank-nullity using row count instead of column count.
* Square-matrix rules applied to rectangular matrices.
* Determinant sign treated as physical area.
* Incorrect determinant row-operation rules.
* LU shown without required permutation.
* Singular inverse.
* Zero-vector normalization.
* Zero-vector angle.
* Projection onto invalid basis.
* Least squares called exact.
* Residual not orthogonal.
* Normal equations used blindly.
* Gram-Schmidt division by zero.
* QR sign ambiguity treated as failure.
* Repeated eigenvalue assumed diagonalizable.
* Complex eigenvalues ignored.
* Defective matrix diagonalized.
* (PDP^{-1}) order reversed.
* Spectral theorem applied to nonsymmetric matrices.
* Definiteness misclassified.
* (U) and (V) reversed.
* Negative singular values.
* PCA without centering.
* Principal-component sign ambiguity treated as disagreement.
* Hidden numerical-rank threshold.
* Pseudoinverse used as exact-membership proof.
* Markov convention mixed.
* Probability not conserved.
* Approximate output labeled exact.

Record findings in:

```text
docs/ADVERSARIAL_MATH_REVIEW.md
```

Fix every confirmed defect.

---

# 42. Adversarial Animation and UX Review

Inspect whether the interface creates false intuition.

Check:

* Does a translated vector appear to become a different vector?
* Does matrix multiplication animation use the correct order?
* Does change of basis keep the geometric vector fixed?
* Does projection land in the actual subspace?
* Is the residual visibly perpendicular?
* Does Gram-Schmidt preserve span?
* Does an eigenvector remain on its line?
* Does a negative eigenvalue reverse direction?
* Does SVD apply (V^T), then (\Sigma), then (U)?
* Does PCA separate centering, projection, and reconstruction?
* Does timeline scrubbing remain synchronized?
* Does perspective hide a collapse?
* Does unequal axis scaling distort geometry?
* Does reduced motion preserve meaning?
* Can a keyboard-only student complete the activity?
* Are mobile symbol controls usable?
* Are exact and approximate outputs visually distinguishable?

Fix confirmed problems.

---

# 43. Required Commands

Support commands equivalent to:

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run test:property
npm run test:components
npm run test:e2e
npm run test:accessibility
npm run test:visual
npm run verify:math
npm run verify:scenes
npm run build
npm run start
npm run smoke:production
```

Use actual repository script names where they differ.

Run every applicable command.

For every failure:

1. Capture the failure.
2. Diagnose the root cause.
3. Apply a targeted correction.
4. Rerun the failed check.
5. Rerun related regressions.
6. Update the ledger.

Do not:

* Delete legitimate tests.
* Add broad ignores.
* Disable TypeScript checks.
* Use broad `any`.
* Skip required tests.
* Loosen tolerances without mathematical justification.
* replace mathematical assertions with snapshots.
* Claim a command ran when it did not.

---

# 44. Sites Preparation and Deployment

Treat Sites compatibility as a first-class requirement.

Prefer:

* Portable browser code.
* Standard Next.js behavior.
* Client-side mathematical computation.
* Standard static assets.
* Minimal server dependence.
* No writable local disk requirement.
* No background daemon.
* No custom WebSocket server.
* No native runtime binary.
* No secret required for core use.

Before deployment:

1. Inspect current Sites requirements available in the environment.
2. Confirm project compatibility.
3. Run the production build.
4. Run the production application.
5. Test major visitor flows.
6. Save a reviewable Sites version when Sites tools are available.
7. Inspect the saved version.
8. Repair deployment-specific defects.
9. Deploy only after review.
10. Use owner-only private access.
11. Do not make the Site public without a separate explicit instruction.
12. Verify the real deployed URL.
13. Test major routes on the deployed version.

If Sites deployment is unavailable:

1. Complete all implementation and local verification.
2. Create:

```text
docs/SITES_DEPLOYMENT.md
```

3. Record the exact remaining deployment handoff.
4. Do not fabricate a deployment.
5. Do not fabricate a URL.
6. Set `sites_status` to `blocked-external`.

---

# 45. Execution Gates

## Gate 0: Baseline

Required:

* Repository inspected.
* Existing instructions read.
* Baseline tests run.
* Browser baseline inspected.
* Baseline report created.
* Plan created.
* Status files created.

## Gate 1: Existing Core Stabilized

Required:

* Existing Modules 1 through 5 pass.
* Existing defects repaired.
* Non-regression suite established.
* No placeholder remains in existing scope.

## Gate 2: Complete UNC Core

Required:

* Matrix algebra.
* Subspaces and coordinates.
* Linear maps.
* Fundamental spaces.
* Determinants and inverses.
* Gram-Schmidt.
* Eigenvalues.
* All associated modes.
* Core mathematical verification.
* Core browser tests.

Do not begin ML extensions before this gate passes.

## Gate 3: Standard Applied Extensions

Required:

* LU or PLU.
* Orthogonality.
* Projection.
* Least squares.
* QR.
* Diagonalization.
* Dynamics.
* Markov chains.
* Symmetric matrices.
* Quadratic forms.
* Conditioning.

## Gate 4: ML and Numerical Extensions

Required:

* SVD.
* Pseudoinverse.
* Low-rank approximation.
* PCA.

## Gate 5: Integrated Learning System

Required:

* Universal workspace.
* Course alignment.
* Notebook.
* Concept map.
* Glossary.
* Formula reference.
* Mixed practice.
* Exam mode.
* Local progress.
* Import and export.

## Gate 6: Full QA

Required:

* Type check.
* Lint.
* Formatting.
* Unit tests.
* Property tests.
* Component tests.
* E2E tests.
* Accessibility tests.
* Visual tests.
* Math verifier.
* Scene verifier.
* Security review.
* Performance review.
* Production build.
* Production smoke test.
* Adversarial reviews.
* Full diff review.

## Gate 7: Sites

Required when Sites tools are available:

* Compatibility confirmed.
* Version saved.
* Version reviewed.
* Private deployment completed.
* URL verified.
* Major deployed routes checked.

---

# 46. Iteration Policy

At each phase:

1. Inspect current evidence.
2. Identify the most important incomplete requirement or failure.
3. Apply the smallest coherent fix.
4. Run targeted validation.
5. Run related regression checks.
6. Update status and evidence.
7. Continue automatically.

Do not optimize decorative polish while a mathematical or interaction defect remains.

Do not start optional material while core gates fail.

Do not stop merely because the task is large.

---

# 47. Definition of Done

The project is complete only when all applicable requirements are true.

## Core Curriculum

* Existing Modules 1 through 5 are correct and stable.
* Matrix algebra is complete.
* Matrix multiplication is complete.
* Subspaces are complete.
* Coordinates are complete.
* Change of basis is complete.
* Linear maps are complete.
* Kernel and image are complete.
* Four fundamental subspaces are complete.
* Invertible Matrix Theorem is complete.
* Determinants are complete.
* Inverses are complete.
* Gram-Schmidt is complete.
* Eigenvalues and eigenspaces are complete.

## Standard Extensions

* LU or PLU is complete.
* Orthogonality is complete.
* Projection is complete.
* Least squares is complete.
* QR is complete.
* Diagonalization is complete.
* Dynamics is complete.
* Markov chains are complete.
* Symmetric matrices are complete.
* Spectral decomposition is complete.
* Quadratic forms are complete.
* Conditioning is complete.

## Advanced Extensions

* SVD is complete.
* Pseudoinverse is complete.
* Low-rank approximation is complete.
* PCA is complete.

## Modes

* Explain Mode works.
* Explore Mode works.
* Solve-It-Yourself Mode works.
* Practice Mode works.
* Exam Mode works.
* Reference Mode works.

## Mathematics

* Exact fractions work.
* Approximate output is labeled.
* Complex eigenvalues are handled honestly.
* Residuals are reported.
* Numerical thresholds are documented.
* Independent verification is completed where available.
* Generated questions are validated.

## Input

* Symbol keyboard works.
* Cursor insertion works.
* Templates work.
* Mobile input works.
* Unsafe expressions are rejected.
* Math-input guide is complete.

## Learning System

* Universal matrix workspace works.
* Course alignment works.
* Notebook works.
* Export and import work.
* Concept map works.
* Glossary works.
* Formula reference works.
* Mixed practice works.
* Local progress works.
* Misconception review works.

## Accessibility

* Keyboard navigation works.
* Focus is visible.
* Reduced motion works.
* Visual descriptions exist.
* Symbol controls are accessible.
* Serious accessibility defects are fixed.

## Performance and Security

* Heavy routes are lazy loaded.
* No major memory leak remains.
* Mobile behavior is usable.
* No unresolved high or critical runtime vulnerability remains.
* No unsafe expression execution exists.
* No user math or progress is sent to third parties.

## Quality

* Type check passes.
* Lint passes.
* Format check passes.
* Unit tests pass.
* Property tests pass.
* Component tests pass.
* E2E tests pass.
* Accessibility tests pass.
* Math verification passes.
* Scene verification passes.
* Production build passes.
* Production smoke test passes.
* Adversarial reviews are complete.
* Confirmed defects are repaired.
* Documentation matches implementation.

## Sites

When Sites tooling is available:

* A reviewable version is saved.
* The saved version is reviewed.
* Private deployment succeeds.
* The URL is real and verified.
* The Site is not public.

When Sites tooling is unavailable:

* All local gates pass.
* Deployment documentation is complete.
* The remaining external action is stated precisely.
* No deployment or URL is fabricated.

---

# 48. Prohibited Shortcuts

Do not:

* Rebuild from scratch.
* Delete working features unnecessarily.
* Leave placeholders.
* Hide unfinished work as a limitation.
* Put all logic in page components.
* Mix core math with scene rendering.
* Use animation as mathematical truth.
* Fake geometric transformations.
* Use hardcoded answers.
* Use `eval`.
* Use `new Function`.
* Send inputs to external calculation services.
* Convert exact fractions to floats unnecessarily.
* Use RREF columns for column-space bases.
* Treat least squares as exact when residual is nonzero.
* Treat pseudoinverse output as exact span membership.
* Ignore complex eigenvalues.
* Assume repeated eigenvalues imply diagonalizability.
* Apply the spectral theorem to nonsymmetric matrices.
* Reverse SVD factors.
* Run PCA without clearly handling centering.
* Hide tolerance thresholds.
* Delete tests.
* Skip required tests.
* Add broad ignores.
* Disable TypeScript safety.
* Use broad `any`.
* Copy copyrighted educational material.
* Add unrelated social, account, or chat features.
* Claim browser review that did not occur.
* Claim verification that did not occur.
* Claim deployment that did not occur.
* Fabricate a URL.
* Make the Site public.

---

# 49. Blocked Stop Condition

Stop as blocked only when no defensible implementation or verification action remains within available tools and permissions.

A blocked report must include:

* Exact blocker.
* Current phase.
* Completed work.
* Commands attempted.
* Relevant error.
* Evidence gathered.
* Whether the blocker affects implementation, testing, or deployment.
* Smallest external action required.
* Remaining work after unblocking.

A large task is not a blocker.

A failing test is not automatically a blocker.

A Sites limitation may block deployment but must not stop local implementation or verification.

---

# 50. Progress Reporting

Provide compact milestone reports during long work.

Use:

```text
Current phase:
Completed:
Evidence:
Active failures:
Next action:
```

Continue automatically after each report.

Do not pause merely to wait for acknowledgment.

---

# 51. Final Response Format

Use exactly these headings when the goal reaches `COMPLETE` or `BLOCKED_EXTERNAL`.

## Completed Scope

List completed core and extension modules.

## Curriculum Alignment

Explain which content is UNC Course Core, Standard Applied Extension, and ML and Numerical Extension.

## Baseline Preservation

Report regressions found and repaired.

## Mathematical Engine

Summarize exact, approximate, complex, and numerical capabilities.

## Learning Modes

Summarize Explain, Explore, Solve-It-Yourself, Practice, Exam, and Reference modes.

## Visual and Animation System

Summarize 2D, 3D, timelines, equation synchronization, reduced motion, and scene verification.

## Math Input System

Summarize symbol buttons, templates, safe parsing, exact input, approximate input, and mobile input.

## Practice and Mastery

Summarize generation, grading, hints, misconception review, course alignment, notebook, progress, glossary, formulas, and concept map.

## Mathematical Validation

Report exactly what was independently verified, including:

* Matrix algebra.
* Coordinates.
* Fundamental subspaces.
* Determinants.
* LU.
* Projection.
* Least squares.
* Gram-Schmidt.
* QR.
* Eigenpairs.
* Diagonalization.
* Spectral decomposition.
* Cholesky.
* SVD.
* PCA.
* Property tests.
* Randomized tests.
* Independent oracle comparisons actually performed.

## Accessibility and Performance

Report actual tests and material findings.

## Security and Dependencies

Report dependency decisions, audit results, and unresolved findings.

## Tests and Commands

List every command actually run and its final result.

Do not list commands that were not run.

## Sites Deployment

Report:

* Compatibility status.
* Saved-version status.
* Review status.
* Deployment status.
* Actual access level.
* Real verified URL if deployed.
* Exact blocker if deployment was unavailable.

## Local Run Instructions

Provide exact setup, development, testing, verification, production-build, and production-run commands.

## Important Files

List the most important implementation, test, verification, status, and documentation files.

## Known Limitations

State only genuine remaining limitations.

Do not hide unfinished required work here.

## Next Recommended Extension

Name one useful future extension outside the completed specification.

Begin by reading the repository instructions, running the baseline, creating the persistent status files, and producing `docs/FULL_COURSE_BASELINE.md` and `FULL_COURSE_PLAN.md`.

Then proceed through the gates without waiting for routine confirmation.
