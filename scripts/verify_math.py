#!/usr/bin/env python3
"""Optional independent SymPy oracle for the TypeScript exact math engine."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parent.parent
TSX = ROOT / "node_modules" / ".bin" / "tsx"
VERIFY_MATH = ROOT / "scripts" / "verify-math.ts"


def scalar_text(value: Any) -> str:
    return str(value)


def matrix_text(matrix: Any) -> list[list[str]]:
    return [
        [scalar_text(matrix[row, column]) for column in range(matrix.cols)]
        for row in range(matrix.rows)
    ]


def vector_text(vector: Any) -> list[str]:
    return [scalar_text(vector[row, 0]) for row in range(vector.rows)]


def load_typescript_cases() -> dict[str, Any]:
    if not TSX.exists():
        raise RuntimeError(
            "The local tsx executable is missing. Run npm install before the oracle."
        )
    completed = subprocess.run(
        [str(TSX), str(VERIFY_MATH), "--oracle-json"],
        cwd=ROOT,
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(completed.stdout)


def main() -> int:
    try:
        import sympy  # type: ignore[import-not-found]
    except ImportError:
        print(
            "SymPy oracle skipped: install development-only requirements with "
            "`python3 -m pip install -r requirements-verification.txt`."
        )
        return 0

    payload = load_typescript_cases()
    cases = payload["cases"]
    comparisons = 0

    for index, case in enumerate(cases):
        matrix = sympy.Matrix(case["matrix"])
        rref_matrix, _ = matrix.rref()
        expected_rref = matrix_text(rref_matrix)
        if case["rref"] != expected_rref:
            raise AssertionError(
                f"Case {index}: RREF mismatch\nTypeScript: {case['rref']}\n"
                f"SymPy: {expected_rref}"
            )
        comparisons += 1

        rank = int(matrix.rank())
        if case["rank"] != rank:
            raise AssertionError(
                f"Case {index}: rank mismatch ({case['rank']} != {rank})"
            )
        comparisons += 1

        expected_nullspace = [vector_text(vector) for vector in matrix.nullspace()]
        if case["nullSpaceBasis"] != expected_nullspace:
            raise AssertionError(
                f"Case {index}: null-space basis mismatch\n"
                f"TypeScript: {case['nullSpaceBasis']}\nSymPy: {expected_nullspace}"
            )
        comparisons += 1

        if matrix.rows == matrix.cols:
            determinant = scalar_text(matrix.det())
            if case["determinant"] != determinant:
                raise AssertionError(
                    f"Case {index}: determinant mismatch "
                    f"({case['determinant']} != {determinant})"
                )
            comparisons += 1

            expected_inverse = None if matrix.det() == 0 else matrix_text(matrix.inv())
            if case["inverse"] != expected_inverse:
                raise AssertionError(
                    f"Case {index}: inverse mismatch\nTypeScript: {case['inverse']}\n"
                    f"SymPy: {expected_inverse}"
                )
            comparisons += 1

    print(
        f"SymPy oracle passed: {comparisons} independent comparisons across "
        f"{len(cases)} matrices (seed {payload['seed']}, SymPy {sympy.__version__})."
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (AssertionError, RuntimeError, subprocess.SubprocessError, json.JSONDecodeError) as error:
        print(f"SymPy oracle failed: {error}", file=sys.stderr)
        raise SystemExit(1) from error

