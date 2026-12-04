// This file sends a task prompt to Gemini from the server only.
// The API key is read from GEMINI_API_KEY and is never sent to the browser or written to logs.
export async function generateAnswer(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) {
    const error = new Error('AI provider is not configured.');
    error.code = 'PROVIDER_ERROR';
    throw error;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 1400 } }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const error = new Error('AI provider request failed.');
      error.code = 'PROVIDER_ERROR';
      throw error;
    }
    const result = await response.json();
    const text = result?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    if (!text) {
      const error = new Error('AI provider returned an empty answer.');
      error.code = 'PROVIDER_ERROR';
      throw error;
    }
    return text;
  } catch (error) {
    if (error?.name === 'AbortError' || error?.code === 'PROVIDER_ERROR') throw error;
    const providerError = new Error('AI provider request failed.');
    providerError.code = 'PROVIDER_ERROR';
    throw providerError;
  } finally {
    clearTimeout(timeout);
  }
}
