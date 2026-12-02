import { Type, Schema } from "@google/genai";

export const QUESTIONS_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          englishPrompt: {
            type: Type.STRING,
            description:
              "Natural question or workplace prompt in US English from a recruiter or manager.",
          },
          spanishHint: {
            type: Type.STRING,
            description:
              "Clear translation or context in neutral Latin American Spanish.",
          },
          tipInSpanish: {
            type: Type.STRING,
            description:
              "1 concise practical tip in Spanish on how to structure a winning answer.",
          },
        },
        required: ["englishPrompt", "spanishHint", "tipInSpanish"],
      },
    },
  },
  required: ["questions"],
};

export const EVALUATION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    transcript: {
      type: Type.STRING,
      description:
        "Exact transcription of what the user said in the audio (keep their real words, grammar, and Spanglish if any).",
    },
    overallScore: {
      type: Type.INTEGER,
      description: "Overall communication score from 0 to 100 for a remote job.",
    },
    scores: {
      type: Type.OBJECT,
      properties: {
        clarity: {
          type: Type.INTEGER,
          description: "Clarity and structure score from 0 to 100.",
        },
        naturalness: {
          type: Type.INTEGER,
          description: "Natural US workplace phrasing score from 0 to 100.",
        },
        professionalVocabulary: {
          type: Type.INTEGER,
          description: "Role-appropriate professional vocabulary from 0 to 100.",
        },
      },
      required: ["clarity", "naturalness", "professionalVocabulary"],
    },
    positiveNoteInSpanish: {
      type: Type.STRING,
      description:
        "1 warm, specific sentence in Spanish highlighting what the candidate communicated well.",
    },
    topMistakes: {
      type: Type.ARRAY,
      description:
        "Up to 3 highest-impact mistakes or awkward literal translations from Spanish.",
      items: {
        type: Type.OBJECT,
        properties: {
          whatYouSaid: {
            type: Type.STRING,
            description: "The exact phrase or fragment the user said.",
          },
          explanationInSpanish: {
            type: Type.STRING,
            description:
              "Simple, friendly explanation in LATAM Spanish (avoid heavy academic grammar jargon).",
          },
          betterEnglish: {
            type: Type.STRING,
            description: "How a natural professional would phrase that fragment in English.",
          },
        },
        required: ["whatYouSaid", "explanationInSpanish", "betterEnglish"],
      },
    },
    improvedResponse: {
      type: Type.STRING,
      description:
        "A natural, confident B2+/C1 rewrite in spoken US English preserving the user's OWN ideas, facts, and story (4 to 6 sentences max so it is easy to shadow).",
    },
    improvedResponseNoteEs: {
      type: Type.STRING,
      description:
        "1 brief sentence in Spanish explaining why this rewritten version sounds more convincing to a US recruiter or manager.",
    },
    keyPhrases: {
      type: Type.ARRAY,
      description: "2 reusable power phrases from the improved response.",
      items: {
        type: Type.OBJECT,
        properties: {
          english: { type: Type.STRING },
          spanishMeaning: { type: Type.STRING },
        },
        required: ["english", "spanishMeaning"],
      },
    },
  },
  required: [
    "transcript",
    "overallScore",
    "scores",
    "positiveNoteInSpanish",
    "topMistakes",
    "improvedResponse",
    "improvedResponseNoteEs",
    "keyPhrases",
  ],
};
