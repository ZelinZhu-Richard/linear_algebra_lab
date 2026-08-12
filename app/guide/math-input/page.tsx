import type { Metadata } from "next";
import { MathInputGuide } from "@/components/math-input/MathInputGuide";

export const metadata: Metadata = {
  title: "How to type math",
  description:
    "Practice exact fractions, safe expressions, vectors, matrices, and the global symbol palette.",
};

export default function MathInputPage() {
  return (
    <div className="guide-page">
      <span className="eyebrow">Input guide</span>
      <h1>Type mathematics without fighting the keyboard.</h1>
      <p className="guide-lead">
        Use familiar plain syntax or structured templates. The lab preserves
        exact fractions, marks approximations, and explains invalid input before
        it reaches a calculation.
      </p>
      <MathInputGuide />
    </div>
  );
}
