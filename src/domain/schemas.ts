import { Schema } from "firebase/ai";

export const roomAnalysisSchema = Schema.object({
  properties: {
    conditionScore: Schema.integer({
      description: "Whole number from 1 (poor) to 5 (sound).",
    }),
    overallCategory: Schema.enumString({
      enum: ["cosmetic", "structural", "uncertain", "mixed"],
      description: "Overall condition category.",
    }),
    defects: Schema.array({
      items: Schema.string(),
      description: "Defects supported by the photo or note. Empty if none.",
    }),
    punchItems: Schema.array({
      items: Schema.object({
        properties: {
          title: Schema.string(),
          detail: Schema.string(),
          category: Schema.enumString({
            enum: ["cosmetic", "structural", "uncertain", "other"],
          }),
        },
        optionalProperties: ["detail"],
      }),
    }),
    summary: Schema.string(),
  },
});

export const memoSchema = Schema.object({
  properties: {
    budgetRangeLowUsd: Schema.integer({
      description: "Low end of a rough rehab range in US dollars. Not a bid.",
    }),
    budgetRangeHighUsd: Schema.integer({
      description: "High end of a rough rehab range in US dollars. Not a bid.",
    }),
    memoMarkdown: Schema.string({
      description: "One-page English offer memo.",
    }),
  },
});

export const redactionSchema = Schema.object({
  properties: {
    text: Schema.string({
      description: "The same text with person names, phones, emails, and street addresses replaced by tokens.",
    }),
  },
});

export const hybridCheckSchema = Schema.object({
  properties: {
    status: Schema.enumString({ enum: ["ready"] }),
    note: Schema.string(),
  },
});
