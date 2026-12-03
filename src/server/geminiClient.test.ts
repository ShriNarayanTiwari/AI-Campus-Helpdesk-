import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyGeminiError,
  getConfiguredModel,
  isAiConfigured,
  resolveServerApiKey,
} from './geminiClient.ts';

test('resolveServerApiKey prefers GEMINI_API_KEY, supports server fallback, and rejects placeholders', () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevGoogle = process.env.GOOGLE_API_KEY;
  const prevApi = process.env.API_KEY;

  try {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    delete process.env.API_KEY;
    assert.equal(resolveServerApiKey(), null);
    assert.equal(isAiConfigured(), false);

    process.env.GEMINI_API_KEY = 'YOUR_API_KEY';
    assert.equal(resolveServerApiKey(), null);
    assert.equal(isAiConfigured(), false);

    process.env.GOOGLE_API_KEY = 'test-fallback-key-value';
    assert.equal(resolveServerApiKey(), 'test-fallback-key-value');
    assert.equal(isAiConfigured(), true);

    process.env.GEMINI_API_KEY = 'test-primary-key-value';
    assert.equal(resolveServerApiKey(), 'test-primary-key-value');
  } finally {
    if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGemini;
    if (prevGoogle === undefined) delete process.env.GOOGLE_API_KEY;
    else process.env.GOOGLE_API_KEY = prevGoogle;
    if (prevApi === undefined) delete process.env.API_KEY;
    else process.env.API_KEY = prevApi;
  }
});

test('getConfiguredModel blocks deprecated legacy models and defaults to gemini-4-hydrogen', () => {
  const prevModel = process.env.GEMINI_MODEL;
  try {
    delete process.env.GEMINI_MODEL;
    assert.equal(getConfiguredModel(), 'gemini-4-hydrogen');

    process.env.GEMINI_MODEL = 'gemini-2.0-flash';
    assert.equal(getConfiguredModel(), 'gemini-4-hydrogen');

    process.env.GEMINI_MODEL = 'gemini-3.1-flash-lite';
    assert.equal(getConfiguredModel(), 'gemini-3.1-flash-lite');
  } finally {
    if (prevModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = prevModel;
  }
});

test('classifyGeminiError classifies auth, quota, not-found, and timeout errors cleanly', () => {
  assert.equal(classifyGeminiError(new Error('400 API_KEY_INVALID')).code, 'API_UNAVAILABLE');
  assert.equal(classifyGeminiError(new Error('403 PERMISSION_DENIED')).code, 'API_UNAVAILABLE');
  assert.equal(classifyGeminiError(new Error('429 RESOURCE_EXHAUSTED')).code, 'RATE_LIMITED');
  assert.equal(classifyGeminiError(new Error('404 NOT_FOUND')).code, 'PROVIDER_ERROR');
  assert.equal(classifyGeminiError(new Error('Request deadline timeout')).code, 'TIMEOUT');
});
