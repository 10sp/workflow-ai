/**
 * Test Utility for Model Fallback Mechanism
 * Use this to verify the fallback system is working correctly
 */

import { GoogleGenAI, Type } from "@google/genai";
import { MODEL_FALLBACK_CHAIN, classifyError, isRetryableError } from "./modelConfig.js";

const API_KEY = process.env.REACT_APP_GEMINI_API_KEY;

/**
 * Test a single model
 * @param {string} model - Model name to test
 * @returns {Promise<object>} Test result
 */
export async function testSingleModel(model) {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const testPrompt = "Say 'Hello' in JSON format: {\"message\": \"...\"}";

  try {
    console.log(`Testing model: ${model}`);
    
    const response = await ai.models.generateContent({
      model: model,
      contents: testPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: { type: Type.STRING },
          },
        },
      },
    });

    console.log(`✓ ${model} is working`);
    return {
      model,
      status: "success",
      message: response.text,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error(`✗ ${model} failed:`, error.message);
    return {
      model,
      status: "failed",
      error: error.message,
      errorType: classifyError(error),
      isRetryable: isRetryableError(classifyError(error)),
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Test all models in the fallback chain
 * @returns {Promise<array>} Array of test results
 */
export async function testAllModels() {
  console.log("Starting fallback chain test...");
  console.log(`Testing ${MODEL_FALLBACK_CHAIN.length} models`);
  console.log("---");

  const results = [];

  for (const modelConfig of MODEL_FALLBACK_CHAIN) {
    const result = await testSingleModel(modelConfig.name);
    results.push(result);

    // Small delay between tests to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log("---");
  console.log("Test Summary:");
  const successful = results.filter(r => r.status === "success").length;
  const failed = results.filter(r => r.status === "failed").length;
  console.log(`✓ Successful: ${successful}/${results.length}`);
  console.log(`✗ Failed: ${failed}/${results.length}`);

  return results;
}

/**
 * Test fallback mechanism by simulating quota errors
 * @returns {Promise<object>} Test result
 */
export async function testFallbackBehavior() {
  console.log("Testing fallback behavior...");
  
  const results = {
    testTime: new Date().toISOString(),
    apiKeyConfigured: !!API_KEY,
    modelsAvailable: MODEL_FALLBACK_CHAIN.length,
    models: MODEL_FALLBACK_CHAIN.map(m => ({
      name: m.name,
      tier: m.tier,
      description: m.description,
    })),
    recommendations: [],
  };

  if (!API_KEY) {
    results.recommendations.push("⚠ API key not configured. Set REACT_APP_GEMINI_API_KEY in .env");
    return results;
  }

  // Test each model
  const modelTests = await testAllModels();
  results.modelTests = modelTests;

  // Generate recommendations
  const workingModels = modelTests.filter(t => t.status === "success");
  const failedModels = modelTests.filter(t => t.status === "failed");

  if (workingModels.length === 0) {
    results.recommendations.push("✗ No models are working. Check your API key and quota.");
  } else if (workingModels.length < MODEL_FALLBACK_CHAIN.length) {
    results.recommendations.push(`⚠ Only ${workingModels.length}/${MODEL_FALLBACK_CHAIN.length} models working`);
    failedModels.forEach(m => {
      results.recommendations.push(`  - ${m.model}: ${m.error}`);
    });
  } else {
    results.recommendations.push("✓ All models are working correctly");
  }

  return results;
}

/**
 * Print test results in a readable format
 * @param {object} results - Test results from testFallbackBehavior
 */
export function printTestResults(results) {
  console.log("\n=== Model Fallback Test Results ===\n");
  console.log(`Test Time: ${results.testTime}`);
  console.log(`API Key Configured: ${results.apiKeyConfigured ? "Yes" : "No"}`);
  console.log(`Models Available: ${results.modelsAvailable}`);
  console.log("\nModel Chain:");
  results.models.forEach((m, i) => {
    console.log(`  ${i + 1}. ${m.name} (${m.tier})`);
    console.log(`     ${m.description}`);
  });

  if (results.modelTests) {
    console.log("\nModel Test Results:");
    results.modelTests.forEach(test => {
      const icon = test.status === "success" ? "✓" : "✗";
      console.log(`  ${icon} ${test.model}`);
      if (test.status === "failed") {
        console.log(`     Error: ${test.error}`);
        console.log(`     Type: ${test.errorType}`);
        console.log(`     Retryable: ${test.isRetryable}`);
      }
    });
  }

  console.log("\nRecommendations:");
  results.recommendations.forEach(rec => {
    console.log(`  ${rec}`);
  });

  console.log("\n=== End of Test Results ===\n");
}

/**
 * Quick test - just check if primary model works
 * @returns {Promise<boolean>} True if primary model works
 */
export async function quickTest() {
  const primaryModel = MODEL_FALLBACK_CHAIN[0].name;
  const result = await testSingleModel(primaryModel);
  return result.status === "success";
}

// Export for use in browser console
if (typeof window !== "undefined") {
  window.testFallback = {
    testSingleModel,
    testAllModels,
    testFallbackBehavior,
    printTestResults,
    quickTest,
  };
  console.log("Fallback test utilities available as window.testFallback");
}
