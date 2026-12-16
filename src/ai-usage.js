const usage = { requests: 0, succeeded: 0, failed: 0, promptTokens: 0, completionTokens: 0, lastErrorCode: null, lastRequestAt: null };

export function recordAiProviderRequest() {
  usage.requests += 1;
  usage.lastRequestAt = new Date().toISOString();
}

export function recordAiProviderSuccess(providerUsage = {}) {
  usage.succeeded += 1;
  usage.lastErrorCode = null;
  usage.promptTokens += Number(providerUsage.prompt_tokens ?? 0) || 0;
  usage.completionTokens += Number(providerUsage.completion_tokens ?? 0) || 0;
}

export function recordAiProviderFailure(code) {
  usage.failed += 1;
  usage.lastErrorCode = String(code || 'provider_error').slice(0, 40);
}

export function getAiUsageMetrics() { return { ...usage }; }
