# Mathematical conventions

## Scalars

Exact integers and fractions use a normalized `Rational` with `bigint` numerator and positive nonzero denominator. The greatest common divisor is removed, zero is represented as `0/1`, and serialized forms use strings so JSON never receives a `bigint`.

Expressions involving `pi`, `e`, trigonometric functions, non-perfect square roots, or other non-rational results are approximate. Approximation provenance propagates to derived values and is displayed rather than rounded away. Non-finite values are invalid.

## Vectors and matrices

Vectors are columns. Matrix multiplication follows `y = Ax`; the columns of `A` are the transformed standard basis vectors. Matrix and vector dimensions are explicit and bounded at six rows and six columns for matrix tools.

The 2D and 3D visualizers use equal units on each visible axis. Geometry is derived from current numerical values rather than hand-authored outcomes.

## Elimination and systems

Exact elimination uses deterministic leftmost pivot selection and records one atomic row operation at a time. REF and RREF report pivot positions and preserve verifiable endpoints. A system is:

- inconsistent when `rank(A) < rank([A|b])`;
- uniquely solvable when the system is consistent and `rank(A)` equals the number of variables;
- infinitely solvable when it is consistent and at least one variable is free.

Parametric solutions contain a particular solution plus one direction vector per free variable, with reconstruction verified against the original system.

## Approximate tolerance

Approximate reduction uses partial pivoting and

`tau(A) = 10^-10 * max(1, ||A||_infinity)`,

where `||A||_infinity` is the maximum absolute row sum. Values near the threshold are marked tolerance-sensitive. Exact rational input remains the default for discrete classifications.

## Spaces, rank, and basis

- `rank(A)` is the number of pivots.
- `nullity(A) = n - rank(A)`, where `n` is the number of columns.
- a column-space basis uses the pivot columns of the **original** matrix.
- a row-space basis uses the nonzero rows of RREF.
- each reported null-space basis vector is verified with `Av = 0`.
- `A: R^n -> R^m` is one-to-one exactly when `rank(A) = n`.
- it is onto exactly when `rank(A) = m`.

Span membership is solved exactly where possible and returns reconstruction coefficients. Dependence analysis returns a nontrivial relation, not only a Boolean. A basis selected from supplied vectors uses original vectors and exposes redundant inputs.

## Scope boundary

The transformation `diag(1, 0)` demonstrates a singular map and dimension collapse onto the x-axis. The app does not teach dot-product projection formulas or general orthogonal projection theory. Eigen topics, orthogonality, Gram–Schmidt, least squares, and matrix decompositions are outside this release.
