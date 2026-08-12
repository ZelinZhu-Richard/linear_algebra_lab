"use client";

import {
  lazy,
  Suspense,
  useSyncExternalStore,
  type ComponentProps,
} from "react";

import { SceneErrorBoundary } from "./SceneErrorBoundary";

const Scene = lazy(() => import("./VectorScene3D"));
const subscribe = () => () => undefined;
let cachedWebGLSupport: boolean | undefined;

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) return false;
    const loseContext = context.getExtension("WEBGL_lose_context") as {
      loseContext: () => void;
    } | null;
    loseContext?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function supportsWebGL(): boolean {
  cachedWebGLSupport ??= detectWebGL();
  return cachedWebGLSupport;
}

export function LazyVectorScene3D(props: ComponentProps<typeof Scene>) {
  const available = useSyncExternalStore(subscribe, supportsWebGL, () => true);
  if (available === false) {
    return (
      <div className="webgl-fallback" role="status">
        <strong>3D view is unavailable.</strong>
        <p>
          {props.description ??
            "The current vectors and algebra remain available; switch to 2D for the geometric explanation."}
        </p>
      </div>
    );
  }
  return (
    <SceneErrorBoundary>
      <Suspense
        fallback={
          <div className="scene-loading" role="status">
            Preparing the 3D scene…
          </div>
        }
      >
        <Scene {...props} />
      </Suspense>
    </SceneErrorBoundary>
  );
}
