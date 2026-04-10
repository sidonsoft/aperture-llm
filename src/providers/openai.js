/**
 * OpenAI provider adapter with streaming support
 */

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

/**
 * Stream response from OpenAI
 * @param {object} config - Request configuration
 * @param {string} prompt - User prompt
 * @param {object} res - Express response object
 * @returns {Promise<string>} Full response text
 */
export async function openaiStream({ model, prompt, res, temperature = 0.7, maxTokens = 2048 }) {
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error("OpenAI API key not configured");
  }

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      stream: true,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${response.status} - ${error}`);
  }

  // Set up streaming response
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullResponse = "";
  let usage = null;

  // Process streaming chunks
  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split("\n");

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") {
            break;
          }

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || "";
            
            if (content) {
              fullResponse += content;
              // Forward chunk to client
              res.write(`data: ${JSON.stringify({ content })}\n\n`);
            }

            if (parsed.usage) {
              usage = parsed.usage;
            }
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }
    }
  } catch (err) {
    console.error("[OpenAI] Stream error:", err.message);
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
  } finally {
    res.write("data: [DONE]\n\n");
    res.end();
  }

  return { text: fullResponse, usage };
}

/**
 * Non-streaming OpenAI call
 * @param {object} config - Request configuration
 * @param {string} prompt - User prompt
 * @returns {Promise<object>} Response with text and usage
 */
export async function openaiCall({ model, prompt, temperature = 0.7, maxTokens = 2048 }) {
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error("OpenAI API key not configured");
  }

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      stream: false,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return {
    text: data.choices?.[0]?.message?.content || "",
    usage: data.usage,
  };
}
