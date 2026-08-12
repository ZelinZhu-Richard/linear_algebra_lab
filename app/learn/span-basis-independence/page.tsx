import type { Metadata } from "next";

import { SpanLab } from "@/components/modules/SpanLab";

export const metadata: Metadata = {
  title: "Span, Basis, and Independence Explorer",
  description:
    "Explore reachable lines, planes, and spaces while identifying bases, redundancy, dependence, and exact target membership.",
};

export default function SpanBasisIndependencePage() {
  return <SpanLab />;
}
