import type { Metadata } from "next";

import { VectorLab } from "@/components/modules/VectorLab";

export const metadata: Metadata = {
  title: "Vector Explorer",
  description:
    "Build, scale, add, and drag exact vectors in two and three dimensions.",
};

export default function VectorExplorerPage() {
  return <VectorLab />;
}
