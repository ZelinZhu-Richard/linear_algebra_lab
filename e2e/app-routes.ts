export const APP_ROUTES = [
  {
    label: "Home",
    path: "/",
    heading: "Make the algebra move.",
    smokeMarker: "Make the algebra",
  },
  {
    label: "Math input guide",
    path: "/guide/math-input",
    heading: "Type mathematics without fighting the keyboard.",
    smokeMarker: "Type mathematics without fighting the keyboard",
  },
  {
    label: "Vectors",
    path: "/learn/vectors",
    heading: "Vector Explorer",
    smokeMarker: "Vector Explorer",
  },
  {
    label: "Transformations",
    path: "/learn/transformations",
    heading: "Matrix Transformation and Determinant Lab",
    smokeMarker: "Matrix Transformation and Determinant Lab",
  },
  {
    label: "Elimination",
    path: "/learn/elimination",
    heading: "Gaussian elimination stepper",
    smokeMarker: "Gaussian elimination stepper",
  },
  {
    label: "Rank and pivots",
    path: "/learn/rank-and-pivots",
    heading: "Rank and Pivot Explorer",
    smokeMarker: "Rank and Pivot Explorer",
  },
  {
    label: "Span, basis, and independence",
    path: "/learn/span-basis-independence",
    heading: "Span, Basis, and Independence Explorer",
    smokeMarker: "Span, Basis, and Independence Explorer",
  },
] as const;

export type AppRoute = (typeof APP_ROUTES)[number];
export type AppRoutePath = AppRoute["path"];
