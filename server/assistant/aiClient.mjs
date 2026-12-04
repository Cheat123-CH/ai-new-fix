// This file sends a task prompt to Gemini from the server only.
// The API key is read from GEMINI_API_KEY and is never sent to the browser or written to logs.
export async function generateAnswer(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) throw new Error('AI provider is not configured.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 1400 } }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('AI provider request failed. Check server configuration or provider availability.');
    const result = await response.json();
    const text = result?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    if (!text) throw new Error('AI provider returned an empty answer.');
    return text;
  } finally {
    clearTimeout(timeout);
  }
}
