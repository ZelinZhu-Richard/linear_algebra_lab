import type { Metadata } from "next";
import {
  ArrowRight,
  FlaskConical,
  MousePointer2,
  PlayCircle,
} from "lucide-react";
import Link from "next/link";
import { HomeOverview } from "@/components/home/HomeOverview";
import {
  GLOBAL_CONVENTIONS,
  LEARNING_MODULES,
  RECOMMENDED_STUDY_ROUTINE,
} from "@/lib/content";

export const metadata: Metadata = {
  description:
    "See vectors, matrices, systems, pivots, rank, span, and basis as one connected geometric story.",
};

export default function Home() {
  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <FlaskConical size={14} aria-hidden="true" /> Built for UNC MATH 347
          </span>
          <h1>
            Make the algebra <em>move.</em>
          </h1>
          <p>
            Linear Algebra Visual Lab connects every row operation and matrix
            equation to a geometric change you can see, pause, predict, and
            manipulate.
          </p>
          <div className="hero-actions">
            <Link
              className="primary-button"
              href="/learn/vectors"
              prefetch={false}
            >
              Start with vectors <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link
              className="secondary-button"
              href="/guide/math-input"
              prefetch={false}
            >
              Learn to type math
            </Link>
          </div>
          <div className="hero-proof">
            <span>Exact fractions</span>
            <span>2D + 3D</span>
            <span>No AI required</span>
          </div>
        </div>
        <div className="hero-visual">
          <HomeOverview />
        </div>
      </section>
      <section className="section-block">
        <div className="section-heading">
          <span className="eyebrow">The concept pathway</span>
          <h2>Five labs. One connected idea.</h2>
          <p>
            Each module keeps asking the same question: which output directions
            can your inputs reach?
          </p>
        </div>
        <div className="pathway-grid">
          {LEARNING_MODULES.map((module) => (
            <Link
              className="pathway-card"
              href={module.route}
              key={module.id}
              prefetch={false}
            >
              <span className="number">
                {String(module.sequence).padStart(2, "0")}
              </span>
              <h3>{module.shortTitle}</h3>
              <p>{module.description}</p>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
      <section className="section-block">
        <div className="section-heading">
          <span className="eyebrow">
            <PlayCircle size={14} aria-hidden="true" /> Two ways to learn
          </span>
          <h2>Follow the story. Then take control.</h2>
        </div>
        <div className="convention-grid">
          <article className="convention-card">
            <PlayCircle aria-hidden="true" />
            <h3>Explain mode</h3>
            <p>
              A deterministic timeline coordinates equations, geometry,
              captions, and camera. Pause or scrub any step.
            </p>
          </article>
          <article className="convention-card">
            <MousePointer2 aria-hidden="true" />
            <h3>Explore mode</h3>
            <p>
              Drag vectors and edit matrices. The algebra and geometry update
              from the same validated state.
            </p>
          </article>
          <article className="convention-card">
            <h3>Column vectors</h3>
            <p>
              {GLOBAL_CONVENTIONS[0]} {GLOBAL_CONVENTIONS[1]}
            </p>
          </article>
          <article className="convention-card">
            <h3>Honest precision</h3>
            <p>
              {GLOBAL_CONVENTIONS[3]} {GLOBAL_CONVENTIONS[4]}
            </p>
          </article>
        </div>
      </section>
      <section className="section-block">
        <div className="section-heading">
          <span className="eyebrow">Study without dependence</span>
          <h2>A repeatable eight-step routine.</h2>
          <p>The visualizer should train your reasoning, not replace it.</p>
        </div>
        <div className="study-grid">
          {RECOMMENDED_STUDY_ROUTINE.map((item, index) => (
            <div className="study-step" key={item}>
              <strong>{String(index + 1).padStart(2, "0")}</strong>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
