// Core domain types for the Life Portfolio.
// All 0–10 scores are subjective controls for thinking, not measurements.

export type CurvePoint = { age: number; opportunity: number }; // opportunity 0..1

export type CurvePreset =
  | "timeless"
  | "gradual"
  | "youth"
  | "narrow"
  | "parent"
  | "physical"
  | "friends"
  | "wealth"
  | "later"
  | "custom";

export type OpportunityCurve = {
  preset: CurvePreset;
  controlPoints: CurvePoint[];
};

/** Underlying factor curves an experience's opportunity can be composed from. */
export type FactorKey =
  | "physical"
  | "affordability"
  | "relationship"
  | "parentHealth"
  | "friendAvailability"
  | "childObligations"
  | "workFlexibility"
  | "eventTiming"
  | "skill"
  | "freedom";

export type FactorWeight = { factor: FactorKey; weight: number };

export type ProductivityTag =
  | "economically-productive"
  | "experientially-productive"
  | "both"
  | "neither";

export type ComponentKind =
  | "replaceable"
  | "time-specific"
  | "relationship-specific"
  | "life-stage";

export type ExperienceComponent = {
  label: string;
  kind: ComponentKind;
};

export type Category =
  | "Business"
  | "Partner"
  | "Family"
  | "Friends"
  | "Sport"
  | "Adventure"
  | "Travel"
  | "Learning"
  | "Health"
  | "Rest"
  | "Community"
  | "Creativity";

export type Cadence = "weekly" | "quarterly" | "annual" | "multi-year";

export type AlivenessInputs = {
  novelty: number;
  uncertainty: number;
  agency: number;
  physicalEngagement: number;
  socialConnection: number;
  skillChallenge: number;
  environmentalChange: number;
  presence: number;
  emotionalSignificance: number;
  storyValue: number;
  identityExpansion: number;
};

export type DividendInputs = {
  intensity: number;
  memoryDurability: number;
  socialSharing: number;
  identityImpact: number;
  repeatRecall: number;
  relationshipStrengthening: number;
  storyValue: number;
  skillPersistence: number;
};

export type ValueInputs = {
  meaning: number;
  relationshipValue: number;
  growthValue: number;
  healthValue: number;
  identityValue: number;
  participation: number; // 0 consumed → 10 fully participatory
};

export type ActualRating = {
  aliveness?: number;
  meaning?: number;
  memoryStrength?: number;
  novelty?: number;
  socialConnection?: number;
  growth?: number;
};

export type Experience = {
  id: string;
  name: string;
  description?: string;
  category: Category;
  secondaryCategories?: Category[];
  tags: string[];
  cadence?: Cadence;
  productivity: ProductivityTag;

  targetAge?: number;
  durationDays?: number;
  estimatedCost: number; // EUR at targetAge / today
  costCurve?: { age: number; estimatedCost: number }[];

  values: ValueInputs;
  aliveness: AlivenessInputs;
  dividend: DividendInputs;

  opportunityCurve: OpportunityCurve;
  /** Optional: derive opportunity from factor curves via weighted geometric mean. */
  compositeFactors?: FactorWeight[];

  window?: { start?: number; peak?: number; end?: number; label?: string };
  components?: ExperienceComponent[];
  people: string[];
  constraints?: string[];
  notes?: string;

  /** Manual override of "Can money buy this later?" 0..10 for the matrix. */
  buyability?: number;

  completed?: boolean;
  completedAt?: string; // ISO date or year
  ageAtCompletion?: number;
  actualRating?: ActualRating;
};

export type LifeStage = {
  id: string;
  start: number;
  end: number;
  label: string;
  description: string;
};

export type Philosophy = {
  presentVsFuture: number; // 0 present experience … 1 future security
  noveltyVsStability: number;
  compoundingVsExpiration: number; // 0 financial compounding … 1 opportunity expiration
  peakVsBaseline: number;
  plannedVsSpontaneous: number;
};

export type ValueWeights = {
  meaning: number;
  aliveness: number;
  memoryDividend: number;
  relationshipValue: number;
  growthValue: number;
  healthValue: number;
  identityValue: number;
};

export type Finances = {
  currentWealth: number;
  annualIncome: number; // expected this year
  annualSavings: number;
  realReturn: number; // 0.05
  incomeGrowth: number; // expected real income growth per year
  comparisonAge: number; // e.g. 60
  thresholds: {
    security: number;
    comfortable: number;
    highFreedom: number;
    abundance: number;
  };
};

export type Profile = {
  name: string;
  currentAge: number;
  birthYear: number;
  city: string;
  horizonYears: number; // default 10
  secondaryHorizonYears: number; // default 5
  expirationWeight: number; // urgency weight in timeAdjustedPriority
  stages: LifeStage[];
  centralQuestionAnswer: string;
};

export type AllocationCategory = {
  category: Category;
  importance: number; // 0..10 stated importance
  satisfaction: number; // 0..10
  hoursPerWeek: number;
  daysPerYear: number;
  moneyPerYear: number;
  attention: number; // 0..10 share of mental attention
};

export type FactorCurve = {
  key: FactorKey;
  label: string;
  points: CurvePoint[];
};

export type Scenario = {
  id: string;
  name: string;
  description: string;
  businessIntensity: number; // 0..1
  experienceSpend: number; // EUR / year
  adventureDays: number; // days / year
  savingsRate: number; // 0..1 of income saved
  sportHours: number; // hrs / week
  relationshipHours: number;
  /** Optional one-off exit: sale proceeds at an age, followed by gap years of no income and higher spend. */
  exit?: {
    age: number;
    proceeds: number;
    gapYears: number;
    gapSpend: number; // EUR / gap year
    /** Income when work resumes, as a fraction of pre-exit income. */
    reentryIncome: number;
  };
};

export type ReviewAnswers = Record<string, string>;
export type YearlyReview = { year: number; answers: ReviewAnswers; updatedAt: string };

export type RegretComparison = {
  id: string;
  age: number;
  a: string;
  b: string;
  /** -1 = A bothers more, +1 = B bothers more */
  lean: number;
};

export type LifeData = {
  version: number;
  profile: Profile;
  finances: Finances;
  philosophy: Philosophy;
  weights: ValueWeights;
  experiences: Experience[];
  allocations: AllocationCategory[];
  factorCurves: FactorCurve[];
  scenarios: Scenario[];
  reviews: YearlyReview[];
  regrets: RegretComparison[];
  matrixOverrides: Record<string, { x: number; y: number }>;
};
