"use client";

import { Html, Line, OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from "react";
import * as THREE from "three";

import {
  lineSubspaceEndpoints,
  planePatchCorners,
  type LineSubspace3D,
  type PlanePatch3D,
  type VectorTuple3,
} from "@/lib/visual/three-geometry";

export type {
  LineSubspace3D,
  PlanePatch3D,
  VectorTuple3,
} from "@/lib/visual/three-geometry";

export interface Vector3D {
  readonly value: VectorTuple3;
  readonly label: string;
  readonly color: string;
}

export interface Parallelepiped3D {
  /** The three transformed basis columns, in column order. */
  readonly basis: readonly [VectorTuple3, VectorTuple3, VectorTuple3];
  readonly determinant: number;
  readonly singular?: boolean;
  readonly color?: string;
}

export interface VectorScene3DProps {
  readonly vectors: readonly Vector3D[];
  readonly parallelepiped?: Parallelepiped3D;
  readonly planePatches?: readonly PlanePatch3D[];
  readonly lineSubspaces?: readonly LineSubspace3D[];
  readonly description?: string;
  /** Changing this value resets the controlled camera. */
  readonly resetKey?: string | number;
}

export interface SceneFrame {
  readonly target: VectorTuple3;
  readonly radius: number;
  readonly axisExtent: number;
}

function Arrow({
  value,
  label,
  color,
  sceneRadius,
}: Vector3D & { readonly sceneRadius: number }) {
  const [x, y, z] = value;
  const length = Math.hypot(x, y, z);
  const geometry = useMemo(() => {
    if (length <= 1e-9) return null;
    const direction = new THREE.Vector3(x, y, z).normalize();
    const headLength = Math.min(
      length * 0.24,
      Math.max(0.16, sceneRadius * 0.05),
    );
    const headRadius = Math.min(
      headLength * 0.46,
      Math.max(0.075, sceneRadius * 0.022),
    );
    const shaftEnd = direction
      .clone()
      .multiplyScalar(Math.max(0, length - headLength * 0.82));
    const conePosition = direction
      .clone()
      .multiplyScalar(length - headLength / 2);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction,
    );
    return {
      shaftEnd: [shaftEnd.x, shaftEnd.y, shaftEnd.z] as VectorTuple3,
      conePosition: [
        conePosition.x,
        conePosition.y,
        conePosition.z,
      ] as VectorTuple3,
      quaternion,
      headLength,
      headRadius,
    };
  }, [length, sceneRadius, x, y, z]);

  if (!geometry) {
    return (
      <group>
        <mesh>
          <sphereGeometry args={[0.09, 16, 12]} />
          <meshBasicMaterial color={color} />
        </mesh>
        <Html position={[0, 0.18, 0]} center distanceFactor={8}>
          <span className="three-label" style={{ color }}>
            {label} = 0
          </span>
        </Html>
      </group>
    );
  }

  return (
    <group>
      <Line
        points={[[0, 0, 0], geometry.shaftEnd]}
        color={color}
        lineWidth={3}
      />
      <mesh
        position={[...geometry.conePosition]}
        quaternion={geometry.quaternion}
      >
        <coneGeometry
          args={[geometry.headRadius, geometry.headLength, 20, 1]}
        />
        <meshBasicMaterial color={color} />
      </mesh>
      <Html position={[...value]} center distanceFactor={8}>
        <span className="three-label" style={{ color }}>
          {label}
        </span>
      </Html>
    </group>
  );
}

function add(...vectors: readonly VectorTuple3[]): [number, number, number] {
  return vectors.reduce<[number, number, number]>(
    (sum, vector) => [
      sum[0] + vector[0],
      sum[1] + vector[1],
      sum[2] + vector[2],
    ],
    [0, 0, 0],
  );
}

export function getSceneFrame(
  vectors: readonly Vector3D[],
  parallelepiped?: Parallelepiped3D,
  planePatches: readonly PlanePatch3D[] = [],
  lineSubspaces: readonly LineSubspace3D[] = [],
): SceneFrame {
  const points: VectorTuple3[] = [
    [0, 0, 0],
    ...vectors.map(({ value }) => value),
  ];

  if (parallelepiped) {
    const [a, b, c] = parallelepiped.basis;
    points.push(a, b, c, add(a, b), add(a, c), add(b, c), add(a, b, c));
  }

  planePatches.forEach((patch) => {
    const corners = planePatchCorners(patch);
    if (corners) points.push(...corners);
  });
  lineSubspaces.forEach((line) => {
    const endpoints = lineSubspaceEndpoints(line);
    if (endpoints) points.push(...endpoints);
  });

  const finitePoints = points.filter((point) => point.every(Number.isFinite));
  const minima = [Infinity, Infinity, Infinity];
  const maxima = [-Infinity, -Infinity, -Infinity];
  finitePoints.forEach((point) => {
    for (let axis = 0; axis < 3; axis += 1) {
      minima[axis] = Math.min(minima[axis], point[axis]);
      maxima[axis] = Math.max(maxima[axis], point[axis]);
    }
  });
  const target: VectorTuple3 = [
    (minima[0] + maxima[0]) / 2,
    (minima[1] + maxima[1]) / 2,
    (minima[2] + maxima[2]) / 2,
  ];
  const radius = Math.max(
    0,
    ...finitePoints.map((point) =>
      Math.hypot(
        point[0] - target[0],
        point[1] - target[1],
        point[2] - target[2],
      ),
    ),
  );
  const maximumCoordinate = Math.max(
    1,
    ...finitePoints.flatMap((point) => point.map((value) => Math.abs(value))),
  );

  return {
    target,
    radius: Math.max(1.75, radius * 1.32),
    axisExtent: Math.max(3, Math.ceil(maximumCoordinate * 1.35)),
  };
}

function CameraRig({
  target,
  radius,
  controlsRef,
}: Pick<SceneFrame, "target" | "radius"> & {
  readonly controlsRef: RefObject<ComponentRef<typeof OrbitControls> | null>;
}) {
  const { camera, size, invalidate } = useThree();
  const [targetX, targetY, targetZ] = target;

  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const frameId = window.requestAnimationFrame(() => {
      const aspect = Math.max(size.width / Math.max(size.height, 1), 0.1);
      const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * aspect);
      const limitingHalfFov = Math.min(verticalHalfFov, horizontalHalfFov);
      const distance =
        (radius / Math.max(Math.sin(limitingHalfFov), 0.1)) * 1.08;
      const direction = new THREE.Vector3(1, 0.82, 1.15).normalize();

      camera.aspect = aspect;
      camera.near = Math.max(0.01, radius / 1_000);
      camera.far = Math.max(100, distance + radius * 20);
      camera.position
        .set(targetX, targetY, targetZ)
        .addScaledVector(direction, distance);
      camera.lookAt(targetX, targetY, targetZ);
      camera.updateProjectionMatrix();
      controlsRef.current?.target.set(targetX, targetY, targetZ);
      controlsRef.current?.update();
      invalidate();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [
    camera,
    controlsRef,
    invalidate,
    radius,
    size.height,
    size.width,
    targetX,
    targetY,
    targetZ,
  ]);

  return null;
}

const parallelepipedEdges = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 4],
  [1, 5],
  [2, 4],
  [2, 6],
  [3, 5],
  [3, 6],
  [4, 7],
  [5, 7],
  [6, 7],
] as const;

const parallelepipedTriangles = [
  0, 1, 4, 0, 4, 2, 0, 1, 5, 0, 5, 3, 0, 2, 6, 0, 6, 3, 3, 5, 7, 3, 7, 6, 2, 4,
  7, 2, 7, 6, 1, 4, 7, 1, 7, 5,
] as const;

function Parallelepiped({
  basis,
  determinant,
  singular = false,
  color = "#ff7d61",
}: Parallelepiped3D) {
  const vertices = useMemo(() => {
    const [a, b, c] = basis;
    return [
      [0, 0, 0] as VectorTuple3,
      a,
      b,
      c,
      add(a, b),
      add(a, c),
      add(b, c),
      add(a, b, c),
    ];
  }, [basis]);

  const geometry = useMemo(() => {
    const result = new THREE.BufferGeometry();
    result.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices.flat(), 3),
    );
    result.setIndex([...parallelepipedTriangles]);
    result.computeVertexNormals();
    return result;
  }, [vertices]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const labelPosition = vertices[7];
  return (
    <group>
      <mesh geometry={geometry}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={singular ? 0.08 : 0.16}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {parallelepipedEdges.map(([start, end]) => (
        <Line
          key={`${start}-${end}`}
          points={[vertices[start], vertices[end]]}
          color={color}
          lineWidth={1.5}
          opacity={0.82}
          transparent
        />
      ))}
      <Html position={[...labelPosition]} center distanceFactor={9}>
        <span className="three-label" style={{ color }}>
          |det A| ={" "}
          {Math.abs(determinant)
            .toPrecision(4)
            .replace(/\.?0+$/u, "")}
        </span>
      </Html>
    </group>
  );
}

function PlanePatch({
  color = "#44d6bf",
  opacity = 0.16,
  label = "Plane through the origin",
  ...patch
}: PlanePatch3D) {
  const corners = useMemo(
    () => planePatchCorners({ ...patch, color, opacity, label }),
    [color, label, opacity, patch],
  );
  const geometry = useMemo(() => {
    if (!corners) return null;
    const result = new THREE.BufferGeometry();
    result.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(corners.flat(), 3),
    );
    result.setIndex([0, 1, 2, 0, 2, 3]);
    result.computeVertexNormals();
    return result;
  }, [corners]);

  useEffect(() => () => geometry?.dispose(), [geometry]);
  if (!corners || !geometry) return null;

  return (
    <group>
      <mesh geometry={geometry}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={Math.min(0.5, Math.max(0.04, opacity))}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {[0, 1, 2, 3].map((start) => (
        <Line
          key={start}
          points={[corners[start], corners[(start + 1) % 4]]}
          color={color}
          lineWidth={1.5}
          opacity={0.76}
          transparent
        />
      ))}
      <Html position={[...corners[2]]} center distanceFactor={9}>
        <span className="three-label" style={{ color }}>
          {label}
        </span>
      </Html>
    </group>
  );
}

function LineSubspace({
  color = "#a991ff",
  opacity = 0.82,
  label = "Line through the origin",
  ...line
}: LineSubspace3D) {
  const endpoints = useMemo(
    () => lineSubspaceEndpoints({ ...line, color, opacity, label }),
    [color, label, line, opacity],
  );
  if (!endpoints) return null;
  return (
    <group>
      <Line
        points={[endpoints[0], endpoints[1]]}
        color={color}
        lineWidth={5}
        opacity={Math.min(1, Math.max(0.08, opacity))}
        transparent
      />
      <Html position={[...endpoints[1]]} center distanceFactor={9}>
        <span className="three-label" style={{ color }}>
          {label}
        </span>
      </Html>
    </group>
  );
}

function Scene({
  vectors,
  parallelepiped,
  planePatches,
  lineSubspaces,
  frame,
}: Pick<
  VectorScene3DProps,
  "vectors" | "parallelepiped" | "planePatches" | "lineSubspaces"
> & {
  readonly frame: SceneFrame;
}) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const axis = frame.axisExtent;
  const gridSize = Math.max(10, Math.ceil(axis * 2));
  const gridDivisions = Math.min(40, Math.max(10, gridSize));
  return (
    <>
      <ambientLight intensity={1.2} />
      <Line
        points={[
          [-axis, 0, 0],
          [axis, 0, 0],
        ]}
        color="#b8c9c8"
        opacity={0.45}
        transparent
      />
      <Line
        points={[
          [0, -axis, 0],
          [0, axis, 0],
        ]}
        color="#b8c9c8"
        opacity={0.45}
        transparent
      />
      <Line
        points={[
          [0, 0, -axis],
          [0, 0, axis],
        ]}
        color="#b8c9c8"
        opacity={0.45}
        transparent
      />
      <gridHelper args={[gridSize, gridDivisions, "#31565a", "#18383d"]} />
      {planePatches?.map((patch, index) => (
        <PlanePatch key={`${patch.label ?? "plane"}-${index}`} {...patch} />
      ))}
      {lineSubspaces?.map((line, index) => (
        <LineSubspace key={`${line.label ?? "line"}-${index}`} {...line} />
      ))}
      {parallelepiped ? <Parallelepiped {...parallelepiped} /> : null}
      {vectors.map((vector, index) => (
        <Arrow
          key={`${vector.label}-${index}`}
          {...vector}
          sceneRadius={frame.radius}
        />
      ))}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        minDistance={Math.max(0.5, frame.radius * 0.35)}
        maxDistance={Math.max(18, frame.radius * 8)}
        minPolarAngle={0.15}
        maxPolarAngle={Math.PI - 0.15}
        target={[...frame.target]}
      />
      <CameraRig
        target={frame.target}
        radius={frame.radius}
        controlsRef={controlsRef}
      />
    </>
  );
}

function defaultDescription(
  vectors: readonly Vector3D[],
  planePatches: readonly PlanePatch3D[],
  lineSubspaces: readonly LineSubspace3D[],
): string {
  const summary = vectors
    .map(
      ({ label, value }) =>
        `${label} equals (${value.map((entry) => Number(entry.toFixed(3))).join(", ")})`,
    )
    .join("; ");
  const subspaces = [
    ...planePatches.map(
      ({ label = "Plane through the origin" }) => `${label} is shaded`,
    ),
    ...lineSubspaces.map(
      ({ label = "Line through the origin" }) => `${label} is emphasized`,
    ),
  ].join("; ");
  return `Interactive three-dimensional coordinate scene. Drag to orbit and scroll to zoom. ${summary}.${subspaces ? ` ${subspaces}.` : ""}`;
}

export default function VectorScene3D({
  vectors,
  parallelepiped,
  planePatches = [],
  lineSubspaces = [],
  description,
  resetKey = "default",
}: VectorScene3DProps) {
  const [cameraRevision, setCameraRevision] = useState(0);
  const [layoutReady, setLayoutReady] = useState(false);
  const canvasKey = `${resetKey}-${cameraRevision}`;
  const frame = useMemo(
    () => getSceneFrame(vectors, parallelepiped, planePatches, lineSubspaces),
    [lineSubspaces, parallelepiped, planePatches, vectors],
  );

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => setLayoutReady(true));
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return (
    <div className="three-canvas" style={{ position: "relative" }}>
      <button
        type="button"
        className="secondary-button"
        style={{ position: "absolute", zIndex: 4, top: 62, right: 14 }}
        onClick={() => setCameraRevision((revision) => revision + 1)}
      >
        Reset 3D camera
      </button>
      {layoutReady ? (
        <div
          role="img"
          aria-label={
            description ??
            defaultDescription(vectors, planePatches, lineSubspaces)
          }
          style={{ width: "100%", height: "100%", minHeight: 600 }}
        >
          <Canvas
            key={canvasKey}
            camera={{
              position: [10, 8.2, 11.5],
              fov: 45,
              near: 0.1,
              far: 1_000,
            }}
            dpr={[1, 1.5]}
            frameloop="demand"
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: "high-performance",
            }}
          >
            <color attach="background" args={["#071d22"]} />
            <Suspense fallback={null}>
              <Scene
                vectors={vectors}
                parallelepiped={parallelepiped}
                planePatches={planePatches}
                lineSubspaces={lineSubspaces}
                frame={frame}
              />
            </Suspense>
          </Canvas>
        </div>
      ) : (
        <div className="scene-loading" role="status">
          Fitting the 3D teaching camera…
        </div>
      )}
    </div>
  );
}
