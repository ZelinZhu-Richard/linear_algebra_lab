import type { Metadata } from "next";

import { TransformationLab } from "@/components/modules/TransformationLab";

export const metadata: Metadata = {
  title: "Matrix Transformation and Determinant Lab",
  description:
    "Transform basis vectors, deform area and volume, and test singular matrices in 2D and 3D.",
};

export default function TransformationLabPage() {
  return <TransformationLab />;
}
