import type { Metadata } from "next";
import { EliminationLab } from "@/components/modules/EliminationLab";

export const metadata: Metadata = {
  title: "Gaussian elimination",
  description:
    "Step through exact row operations and connect RREF to unique, infinite, and inconsistent systems.",
};
export default function EliminationPage() {
  return <EliminationLab />;
}
