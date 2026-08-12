import type { Metadata } from "next";

import { RankLab } from "@/components/modules/RankLab";

export const metadata: Metadata = {
  title: "Rank and Pivot Explorer",
  description:
    "Trace pivots to original columns, verify the fundamental spaces, and connect rank-nullity to geometric dimension.",
};

export default function RankAndPivotsPage() {
  return <RankLab />;
}
