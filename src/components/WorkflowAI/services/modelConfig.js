/**
 * Model Configuration and Fallback Settings
 * This file manages the model fallback chain and provides utilities for model management
 */

/**
 * Primary model fallback chain
 * Models are tried in order until one succeeds
 * Add new models here to extend the fallback chain
 */
export const MODEL_FALLBACK_CHAIN = [
  {
    name: "gemini-2.5-flash",
    description: "Latest Gemini 2.5 Flash model - fastest and most capable",
    tier: "primary",
  },
  {
    name: "gemini-2.5-flash-lite",
    description: "Lightweight version of Gemini 2.5 Flash",
    tier: "secondary",
  },
  {
    name: "gemini-2.0-flash",
    description: "Gemini 2.0 Flash model - stable alternative",
    tier: "tertiary",
  },
  {
    name: "gemini-1.5-flash",
    description: "Gemini 1.5 Flash model - older but reliable",
    tier: "fallback",
  },
  {
    name: "gemini-1.5-pro",
    description: "Gemini 1.5 Pro model - high quality fallback",
    tier: "fallback",
  },
];

/**
 * Model performance metrics (for future optimization)
 */
export const MODEL_METRICS = {
  "gemini-2.5-flash": {
    avgLatency: 1200, // ms
    costPerMillion: 0.075, // USD
    rpmLimit: 1000,
    tpmLimit: 4000000,
  },
  "gemini-2.5-flash-lite": {
    avgLatency: 800, // ms
    costPerMillion: 0.0375, // USD
    rpmLimit: 1000,
    tpmLimit: 4000000,
  },
  "gemini-2.0-flash": {
    avgLatency: 1500, // ms
    costPerMillion: 0.05, // USD
    rpmLimit: 300,
    tpmLimit: 1000000,
  },
  "gemini-1.5-flash": {
    avgLatency: 1000, // ms
    costPerMillion: 0.075, // USD
    rpmLimit: 300,
    tpmLimit: 1000000,
  },
  "gemini-1.5-pro": {
    avgLatency: 2000, // ms
    costPerMillion: 1.5, // USD
    rpmLimit: 100,
    tpmLimit: 500000,
  },
};

/**
 * Error classification for better fallback decisions
 */
export const ERROR_TYPES = {
  QUOTA_EXCEEDED: "QUOTA_EXCEEDED",
  RATE_LIMITED: "RATE_LIMITED",
  INVALID_API_KEY: "INVALID_API_KEY",
  MODEL_NOT_FOUND: "MODEL_NOT_FOUND",
  NETWORK_ERROR: "NETWORK_ERROR",
  PARSE_ERROR: "PARSE_ERROR",
  UNKNOWN: "UNKNOWN",
};

/**
 * Classify an error to determine if we should fallback
 * @param {Error} error - The error to classify
 * @returns {string} The error type
 */
export function classifyError(error) {
  const message = error.message.toLowerCase();

  if (message.includes("quota") || message.includes("429") || message.includes("resource_exhausted")) {
    return ERROR_TYPES.QUOTA_EXCEEDED;
  }
  if (message.includes("rate limit") || message.includes("too many requests")) {
    return ERROR_TYPES.RATE_LIMITED;
  }
  if (message.includes("api key") || message.includes("401") || message.includes("unauthenticated")) {
    return ERROR_TYPES.INVALID_API_KEY;
  }
  if (message.includes("model") && message.includes("not found")) {
    return ERROR_TYPES.MODEL_NOT_FOUND;
  }
  if (message.includes("network") || message.includes("fetch") || message.includes("connection")) {
    return ERROR_TYPES.NETWORK_ERROR;
  }
  if (message.includes("parse") || message.includes("json")) {
    return ERROR_TYPES.PARSE_ERROR;
  }

  return ERROR_TYPES.UNKNOWN;
}

/**
 * Determine if an error is retryable
 * @param {string} errorType - The classified error type
 * @returns {boolean} Whether the error should trigger a fallback
 */
export function isRetryableError(errorType) {
  const nonRetryableErrors = [
    ERROR_TYPES.INVALID_API_KEY,
    ERROR_TYPES.PARSE_ERROR,
  ];

  return !nonRetryableErrors.includes(errorType);
}

/**
 * Get user-friendly error message
 * @param {string} errorType - The classified error type
 * @returns {string} User-friendly message
 */
export function getErrorMessage(errorType) {
  const messages = {
    [ERROR_TYPES.QUOTA_EXCEEDED]: "API quota exceeded. Trying alternative model...",
    [ERROR_TYPES.RATE_LIMITED]: "Rate limit reached. Trying alternative model...",
    [ERROR_TYPES.INVALID_API_KEY]: "Invalid API key. Please check your configuration.",
    [ERROR_TYPES.MODEL_NOT_FOUND]: "Model not available. Trying alternative...",
    [ERROR_TYPES.NETWORK_ERROR]: "Network error. Please check your connection.",
    [ERROR_TYPES.PARSE_ERROR]: "Failed to parse response. Please try again.",
    [ERROR_TYPES.UNKNOWN]: "An error occurred. Trying alternative model...",
  };

  return messages[errorType] || "An unexpected error occurred.";
}
