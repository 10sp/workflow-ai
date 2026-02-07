# Model Fallback Mechanism

## Overview

The model fallback mechanism automatically switches between different Gemini models when one reaches its quota or encounters errors. This ensures your application continues to function even when the primary model is unavailable.

## How It Works

### Fallback Chain

The system tries models in this order:

1. **gemini-2.5-flash** (Primary) - Latest, fastest, most capable
2. **gemini-2.5-flash-lite** (Secondary) - Lightweight alternative
3. **gemini-3-flash** (Tertiary) - Newer model option
4. **gemini-2.0-flash** (Fallback) - Stable older version

### Automatic Switching

When a model fails with a quota or rate limit error:
- The system marks that model as failed for the current session
- Automatically tries the next model in the chain
- Logs the attempt for debugging
- Returns the response from the first successful model

### Error Handling

Different error types are handled differently:

| Error Type | Action |
|-----------|--------|
| Quota Exceeded | Try next model |
| Rate Limited | Try next model |
| Invalid API Key | Stop and show error |
| Network Error | Try next model |
| Parse Error | Stop and show error |
| Model Not Found | Try next model |

## Configuration

### Adding New Models

Edit `modelConfig.js` to add new models to the fallback chain:

```javascript
export const MODEL_FALLBACK_CHAIN = [
  {
    name: "your-new-model",
    description: "Description of the model",
    tier: "primary|secondary|tertiary|fallback",
  },
  // ... other models
];
```

### Model Metrics

Update `MODEL_METRICS` to track performance characteristics:

```javascript
export const MODEL_METRICS = {
  "your-new-model": {
    avgLatency: 1200, // milliseconds
    costPerMillion: 0.075, // USD
    rpmLimit: 1000, // Requests per minute
    tpmLimit: 4000000, // Tokens per minute
  },
};
```

## Usage

### In geminiService.js

The fallback mechanism is automatically used in all API calls:

```javascript
// Automatically tries models in fallback chain
const response = await callModelWithFallback(prompt, schema);
```

### Monitoring

Check the browser console for fallback attempts:

```
Attempting API call with model: gemini-2.5-flash (attempt 1/4)
Error with model gemini-2.5-flash: quota exceeded
Quota exceeded for gemini-2.5-flash, trying next model...
Attempting API call with model: gemini-2.5-flash-lite (attempt 2/4)
Successfully received response from model: gemini-2.5-flash-lite
```

## Environment Variables

Required in `.env`:

```env
REACT_APP_GEMINI_API_KEY=your_api_key_here
```

The same API key works for all models in the fallback chain.

## Performance Considerations

### Latency

- First attempt: ~1200ms (gemini-2.5-flash)
- Fallback attempt: +800-1500ms per retry
- Total worst case: ~5 seconds for all 4 models

### Cost

Models are ordered by capability and cost. Using fallback models may increase costs slightly but ensures availability.

### Rate Limits

Each model has different rate limits. The system respects these limits by:
- Tracking failed models per session
- Attempting models in order
- Resetting after all models fail

## Troubleshooting

### All Models Failing

If you see "All fallback models have exceeded their quota":

1. Check your API key is valid
2. Verify your Gemini API quota
3. Wait a few minutes and try again
4. Check Google Cloud Console for quota details

### Specific Model Errors

Check the console logs for which model is failing:

```javascript
// Enable detailed logging
console.log(`Attempting API call with model: ${model}`);
console.error(`Error with model ${model}:`, error.message);
```

### Network Issues

If you see network errors:
- Check your internet connection
- Verify firewall/proxy settings
- Check if Google API is accessible from your location

## Future Enhancements

Potential improvements to the fallback system:

1. **Intelligent Model Selection** - Choose models based on prompt complexity
2. **Cost Optimization** - Prefer cheaper models when possible
3. **Performance Tracking** - Track latency and success rates
4. **Caching** - Cache responses to reduce API calls
5. **Batch Processing** - Group requests to optimize quota usage
6. **Custom Fallback Chains** - Allow per-feature fallback configurations

## API Reference

### callModelWithFallback(prompt, schema)

Executes an API call with automatic fallback.

**Parameters:**
- `prompt` (string): The prompt to send to the model
- `schema` (object): The response schema for structured output

**Returns:** Promise that resolves with the API response

**Throws:** Error if all models fail

**Example:**
```javascript
const response = await callModelWithFallback(
  "Your prompt here",
  enhancedWorkflowSchema
);
```

### classifyError(error)

Classifies an error to determine fallback behavior.

**Parameters:**
- `error` (Error): The error to classify

**Returns:** String indicating error type (see ERROR_TYPES)

### isRetryableError(errorType)

Determines if an error should trigger fallback.

**Parameters:**
- `errorType` (string): The classified error type

**Returns:** Boolean indicating if error is retryable

## Support

For issues with the fallback mechanism:
1. Check the console logs
2. Verify your API key and quota
3. Review this documentation
4. Check Google Gemini API status
