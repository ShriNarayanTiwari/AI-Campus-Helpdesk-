import { GoogleGenAI, Type } from '@google/genai';
import { ALL_WORKSPACE_MODULES, CAMPUS_CATEGORIES } from '../types/platform';

const DEFAULT_MODEL = 'gemini-4-hydrogen';
const BLOCKED_LEGACY_MODELS = new Set([
  'gemini-1.0-pro',
  'gemini-pro',
  'gemini-1.5-pro',
  'gemini-1.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
  'gemini-2.0-flash-lite',
]);

export function getConfiguredModel(): string {
  const envModel = (process.env.GEMINI_MODEL || '').trim();
  if (!envModel || BLOCKED_LEGACY_MODELS.has(envModel)) {
    return DEFAULT_MODEL;
  }
  return envModel;
}

const PLACEHOLDER_KEY_PATTERNS = /^(your[_-]?api[_-]?key|placeholder|replace[_-]?me|changeme|none|null|undefined)$/i;

/**
 * Resolves the server-side Gemini API key from environment secrets.
 * Prefers GEMINI_API_KEY (AI Studio Secrets & standard Gemini SDK env var),
 * with server-only fallback to GOOGLE_API_KEY or API_KEY for compatible runtimes.
 * Never exposed to client code or logged.
 */
export function resolveServerApiKey(): string | null {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.API_KEY,
  ];
  for (const raw of candidates) {
    const trimmed = (raw || '').trim();
    if (trimmed && !PLACEHOLDER_KEY_PATTERNS.test(trimmed)) {
      return trimmed;
    }
  }
  return null;
}

export function isAiConfigured(): boolean {
  return Boolean(resolveServerApiKey());
}

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

export function getGeminiClient(): GoogleGenAI | null {
  const key = resolveServerApiKey();
  if (!key) return null;
  if (!cachedClient || cachedKey !== key) {
    cachedKey = key;
    cachedClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export interface ClassifiedAiError {
  status: number;
  code: 'API_UNAVAILABLE' | 'RATE_LIMITED' | 'TIMEOUT' | 'CANCELLED' | 'INVALID_OUTPUT' | 'PROVIDER_ERROR';
  message: string;
}

export function classifyGeminiError(err: unknown): ClassifiedAiError {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();

  if (lower.includes('abort') || lower.includes('cancel')) {
    return {
      status: 499,
      code: 'CANCELLED',
      message: 'Generation was cancelled.',
    };
  }
  if (lower.includes('timeout') || lower.includes('deadline')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      message: 'The AI service timed out before finishing. Please retry with a shorter message or smaller request.',
    };
  }
  if (lower.includes('429') || lower.includes('rate') || lower.includes('quota') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message:
        'The AI service is currently rate-limited or out of quota. Wait a moment and try again, or verify your API key tier in Settings > Secrets.',
    };
  }
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key') ||
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('permission')
  ) {
    return {
      status: 503,
      code: 'API_UNAVAILABLE',
      message:
        'Server-side Gemini API credentials are missing or invalid. Check GEMINI_API_KEY in Settings > Secrets (or your hosting environment secrets) and restart/redeploy.',
    };
  }
  if (lower.includes('404') || lower.includes('not_found') || lower.includes('model not found')) {
    return {
      status: 502,
      code: 'PROVIDER_ERROR',
      message: `Configured Gemini model ("${getConfiguredModel()}") was not found. Check GEMINI_MODEL on the server.`,
    };
  }
  return {
    status: 502,
    code: 'PROVIDER_ERROR',
    message: 'The AI service could not complete this request right now. Please retry shortly.',
  };
}

const CATEGORY_ENUM = CAMPUS_CATEGORIES.map((c) => c.id);
const MODULE_ENUM = [...ALL_WORKSPACE_MODULES];

/**
 * Structured output schema for AI Role One (Campus Setup AI).
 */
export const SETUP_AI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    replyMarkdown: {
      type: Type.STRING,
      description:
        'Helpful, natural conversational response in the same language/style as the user (English, Hindi, or Hinglish). Never claim to have read unattached files. Explicitly note suggestions vs facts from files.',
    },
    hasProposal: {
      type: Type.BOOLEAN,
      description: 'True when proposing structured workspace settings or extracted records for user review.',
    },
    proposal: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        detectedCategory: { type: Type.STRING, enum: CATEGORY_ENUM },
        suggestedCampusName: { type: Type.STRING },
        suggestedTagline: { type: Type.STRING },
        suggestedLocation: { type: Type.STRING },
        suggestedModules: {
          type: Type.ARRAY,
          items: { type: Type.STRING, enum: MODULE_ENUM },
        },
        changeSummary: { type: Type.ARRAY, items: { type: Type.STRING } },
        missingDetails: { type: Type.ARRAY, items: { type: Type.STRING } },
        conflictsAndDuplicates: { type: Type.ARRAY, items: { type: Type.STRING } },
        proposedRecords: {
          type: Type.OBJECT,
          properties: {
            departments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  code: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  location: { type: Type.STRING },
                  hours: { type: Type.STRING },
                  contactEmail: { type: Type.STRING },
                  contactPhone: { type: Type.STRING },
                },
                required: ['id', 'name', 'summary', 'location'],
              },
            },
            facilities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  type: { type: Type.STRING },
                  building: { type: Type.STRING },
                  hours: { type: Type.STRING },
                  accessNotes: { type: Type.STRING },
                  departmentId: { type: Type.STRING },
                },
                required: ['id', 'name', 'type', 'building', 'hours', 'accessNotes'],
              },
            },
            services: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  departmentId: { type: Type.STRING },
                  feeAmount: { type: Type.NUMBER },
                  feeCurrency: { type: Type.STRING },
                  feePeriod: { type: Type.STRING },
                  feeNote: { type: Type.STRING },
                },
                required: ['id', 'name', 'category', 'summary', 'steps'],
              },
            },
            faqs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING },
                  answer: { type: Type.STRING },
                  category: { type: Type.STRING },
                  sourceTitle: { type: Type.STRING },
                },
                required: ['id', 'question', 'answer', 'category'],
              },
            },
            announcements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  category: { type: Type.STRING },
                  date: { type: Type.STRING },
                  location: { type: Type.STRING },
                },
                required: ['id', 'title', 'summary', 'category', 'date'],
              },
            },
            sourceDocuments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  content: { type: Type.STRING },
                  version: { type: Type.STRING },
                  effectiveDate: { type: Type.STRING },
                },
                required: ['id', 'title', 'category', 'content', 'version'],
              },
            },
          },
          required: ['departments', 'facilities', 'services', 'faqs', 'announcements', 'sourceDocuments'],
        },
      },
      required: [
        'detectedCategory',
        'suggestedCampusName',
        'suggestedTagline',
        'suggestedLocation',
        'suggestedModules',
        'changeSummary',
        'missingDetails',
        'conflictsAndDuplicates',
        'proposedRecords',
      ],
    },
  },
  required: ['replyMarkdown', 'hasProposal'],
};

/**
 * Structured output schema for Fictional Campus Database Generator.
 */
export const SAMPLE_GENERATOR_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    tagline: { type: Type.STRING },
    description: { type: Type.STRING },
    location: { type: Type.STRING },
    departments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          code: { type: Type.STRING },
          summary: { type: Type.STRING },
          location: { type: Type.STRING },
          hours: { type: Type.STRING },
          contactEmail: { type: Type.STRING },
          contactPhone: { type: Type.STRING },
        },
        required: ['id', 'name', 'summary', 'location', 'hours', 'contactEmail', 'contactPhone'],
      },
    },
    facilities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          type: { type: Type.STRING },
          building: { type: Type.STRING },
          hours: { type: Type.STRING },
          accessNotes: { type: Type.STRING },
          departmentId: { type: Type.STRING },
        },
        required: ['id', 'name', 'type', 'building', 'hours', 'accessNotes'],
      },
    },
    services: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          summary: { type: Type.STRING },
          steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          departmentId: { type: Type.STRING },
          feeAmount: { type: Type.NUMBER },
          feeCurrency: { type: Type.STRING },
          feePeriod: { type: Type.STRING },
          feeNote: { type: Type.STRING },
        },
        required: ['id', 'name', 'category', 'summary', 'steps'],
      },
    },
    faqs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          question: { type: Type.STRING },
          answer: { type: Type.STRING },
          category: { type: Type.STRING },
          sourceTitle: { type: Type.STRING },
        },
        required: ['id', 'question', 'answer', 'category'],
      },
    },
    announcements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          category: { type: Type.STRING },
          date: { type: Type.STRING },
          location: { type: Type.STRING },
        },
        required: ['id', 'title', 'summary', 'category', 'date'],
      },
    },
    sourceDocuments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          category: { type: Type.STRING },
          content: { type: Type.STRING },
          version: { type: Type.STRING },
          effectiveDate: { type: Type.STRING },
        },
        required: ['id', 'title', 'category', 'content', 'version'],
      },
    },
    educationExtras: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        programmes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              programme: { type: Type.STRING },
              branchOrTrack: { type: Type.STRING },
              tuitionPerYear: { type: Type.NUMBER },
              currency: { type: Type.STRING },
              periodLabel: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
            required: ['id', 'programme', 'tuitionPerYear', 'currency', 'periodLabel'],
          },
        },
        housingTiers: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              label: { type: Type.STRING },
              annualFee: { type: Type.NUMBER },
              currency: { type: Type.STRING },
              periodLabel: { type: Type.STRING },
              availabilityNote: { type: Type.STRING },
            },
            required: ['id', 'label', 'annualFee', 'currency', 'periodLabel'],
          },
        },
        mealPlanAnnual: { type: Type.NUMBER },
        mealPlanCurrency: { type: Type.STRING },
        coverageNote: { type: Type.STRING },
      },
    },
  },
  required: ['tagline', 'description', 'location', 'departments', 'facilities', 'services', 'faqs', 'announcements', 'sourceDocuments'],
};
