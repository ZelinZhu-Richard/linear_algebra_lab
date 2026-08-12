export const LEARNING_MODULE_IDS = [
  "vectors",
  "transformations",
  "elimination",
  "rank-and-pivots",
  "span-basis-independence",
] as const;

export type LearningModuleId = (typeof LEARNING_MODULE_IDS)[number];
export type SpatialDimension = 2 | 3;
export type NumericInputText = string;
export type VectorInputSeed = readonly NumericInputText[];
export type MatrixInputSeed = readonly (readonly NumericInputText[])[];

export interface ContentCallout {
  readonly title: string;
  readonly body: string;
}

export interface WorkedExampleContent {
  readonly title: string;
  readonly setup: string;
  readonly steps: readonly string[];
  readonly conclusion: string;
}

export interface ModuleEducationalCopy {
  readonly conceptSentence: string;
  readonly algebraSummary: string;
  readonly formalDefinition: string;
  readonly notice: ContentCallout;
  readonly commonMistake: ContentCallout;
  readonly workedExample: WorkedExampleContent;
}

export interface VectorSeed {
  readonly label: string;
  readonly components: VectorInputSeed;
  readonly enabled?: boolean;
}

interface PresetBase {
  readonly id: string;
  readonly label: string;
  readonly summary: string;
}

export interface VectorPreset extends PresetBase {
  readonly moduleId: "vectors";
  readonly dimension: SpatialDimension;
  readonly vectors: readonly VectorSeed[];
  readonly coefficients: readonly NumericInputText[];
  readonly target?: VectorInputSeed;
}

export interface TransformationPreset extends PresetBase {
  readonly moduleId: "transformations";
  readonly dimension: SpatialDimension;
  readonly matrix: MatrixInputSeed;
  readonly angleLabel?: string;
  readonly teachingFocus:
    | "basis-images"
    | "rotation"
    | "scaling"
    | "reflection"
    | "shear"
    | "dimension-collapse"
    | "orientation";
}

export interface EliminationPreset extends PresetBase {
  readonly moduleId: "elimination";
  readonly coefficientMatrix: MatrixInputSeed;
  readonly rightHandSide: VectorInputSeed;
  readonly variableLabels?: readonly string[];
}

export interface RankPreset extends PresetBase {
  readonly moduleId: "rank-and-pivots";
  readonly matrix: MatrixInputSeed;
}

export interface SpanPreset extends PresetBase {
  readonly moduleId: "span-basis-independence";
  readonly dimension: SpatialDimension;
  readonly vectors: readonly VectorSeed[];
  readonly target?: VectorInputSeed;
}

export interface ModulePresetMap {
  readonly vectors: VectorPreset;
  readonly transformations: TransformationPreset;
  readonly elimination: EliminationPreset;
  readonly "rank-and-pivots": RankPreset;
  readonly "span-basis-independence": SpanPreset;
}

export type LearningPreset = ModulePresetMap[LearningModuleId];

export interface LearningModuleMetadata<
  TModuleId extends LearningModuleId = LearningModuleId,
> {
  readonly id: TModuleId;
  readonly sequence: 1 | 2 | 3 | 4 | 5;
  readonly route: string;
  readonly shortTitle: string;
  readonly title: string;
  readonly eyebrow: string;
  readonly description: string;
  readonly concepts: readonly string[];
  readonly copy: ModuleEducationalCopy;
  readonly presets: readonly ModulePresetMap[TModuleId][];
  readonly storyboardIds: readonly string[];
  readonly quickCheckIds: readonly string[];
}

export interface StoryboardCheckpoint {
  /** Stable scene-local identifier used by timeline controls and deep links. */
  readonly id: string;
  readonly label: string;
  readonly caption: string;
  /** KaTeX-ready expression; omitted when the checkpoint is purely verbal. */
  readonly equation?: string;
  /** Literal equation tokens that should receive the active semantic color. */
  readonly highlightTokens?: readonly string[];
  /** Stable cue consumed by a scene-specific visual adapter. */
  readonly visualCue: string;
  readonly cameraCue?: string;
  /** Transition duration into this checkpoint. */
  readonly transitionMs: number;
  readonly pauseAfter?: boolean;
  readonly reducedMotion: string;
}

export interface StoryboardDefinition {
  readonly id: string;
  readonly moduleId: LearningModuleId;
  readonly sceneLabel: string;
  readonly title: string;
  readonly learningObjective: string;
  readonly initialCamera: string;
  readonly checkpoints: readonly StoryboardCheckpoint[];
}

export interface HomeOverviewStep {
  readonly id: string;
  readonly label: string;
  readonly caption: string;
  readonly equation?: string;
  readonly visualCue: string;
  readonly transitionMs: number;
  readonly reducedMotion: string;
}

export type SymbolInputContext =
  | "general"
  | "numeric-cell"
  | "vector"
  | "matrix"
  | "row-operation"
  | "conceptual";

export interface MathSymbolDefinition {
  readonly id: string;
  readonly label: string;
  readonly ariaLabel: string;
  readonly plainText: string;
  readonly latex: string;
  readonly contexts: readonly SymbolInputContext[];
  /** Zero-based MathLive placeholder to focus after insertion, when present. */
  readonly focusPlaceholder?: number;
}

export interface MathSymbolCategory {
  readonly id: string;
  readonly label: string;
  readonly symbols: readonly MathSymbolDefinition[];
}

export interface MathInputHelpSection {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly examples: readonly {
    readonly input: string;
    readonly meaning: string;
  }[];
  readonly tips?: readonly string[];
}

export interface QuickCheckOption {
  readonly id: string;
  readonly label: string;
}

export type QuickCheckAnswer =
  | {
      readonly kind: "exact-scalar";
      readonly expected: NumericInputText;
    }
  | {
      readonly kind: "exact-vector";
      readonly expected: VectorInputSeed;
    }
  | {
      readonly kind: "exact-coefficients";
      readonly expected: VectorInputSeed;
    }
  | {
      readonly kind: "choice";
      readonly options: readonly QuickCheckOption[];
      readonly correctOptionIds: readonly string[];
    }
  | {
      readonly kind: "row-operation";
      readonly expected: string;
      readonly acceptedAliases?: readonly string[];
    }
  | {
      readonly kind: "parametric-vector-form";
      readonly particular: VectorInputSeed;
      readonly directions: readonly VectorInputSeed[];
    };

export interface QuickCheckSpecification {
  readonly id: string;
  readonly moduleId: LearningModuleId;
  readonly concept: string;
  readonly prompt: string;
  readonly givens?: readonly string[];
  readonly answer: QuickCheckAnswer;
  readonly feedback: {
    readonly correct: string;
    readonly hint: string;
    readonly explanation: string;
  };
}

export interface QuickCheckBank {
  readonly moduleId: LearningModuleId;
  readonly version: 1;
  /** Salt for a seeded selector; changing it intentionally reshuffles a bank. */
  readonly selectionSalt: string;
  readonly questions: readonly QuickCheckSpecification[];
}
