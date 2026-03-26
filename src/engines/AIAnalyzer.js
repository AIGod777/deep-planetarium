// ClearView — Optional AI Analyzer (Gemini Integration)
// Only activated when user provides their own API key
// Privacy: Content is only sent when user explicitly triggers AI analysis

import { getApiKey, getState } from '../store.js';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

const SYSTEM_PROMPT = `You are ClearView AI — a social media analysis assistant specializing in propaganda detection, bias scoring, source credibility, and echo chamber analysis. You are privacy-focused and always transparent about your analysis.

When analyzing content, provide your response in the following JSON format:
{
  "propaganda": {
    "detected": boolean,
    "score": 0-100,
    "techniques": [{"name": string, "confidence": 0-1, "evidence": string}],
    "summary": string
  },
  "bias": {
    "leftRight": -3 to 3,
    "sensationalism": 0-100,
    "framing": "positive" | "negative" | "neutral",
    "label": string,
    "explanation": string
  },
  "credibility": {
    "assessment": string,
    "concerns": [string],
    "factCheckSuggestions": [string]
  },
  "manipulation": {
    "emotionalAppeals": [string],
    "logicalFallacies": [string],
    "missingContext": [string]
  },
  "overallAssessment": string
}

Be thorough but fair. Don't assume all content is propagandistic. Explain your reasoning clearly. Focus on techniques and patterns, not on agreeing or disagreeing with the content's political position.`;

export async function aiAnalyze(text, options = {}) {
  const apiKey = await getApiKey();
  
  if (!apiKey) {
    return {
      success: false,
      error: 'No API key configured. Go to Settings to add your Gemini API key.',
    };
  }
  
  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_PROMPT }]
        },
        contents: [{
          parts: [{
            text: `Analyze the following social media content for propaganda, bias, credibility concerns, and manipulation techniques:\n\n---\n${text}\n---\n\nPlatform: ${options.platform || 'unknown'}\nProvide your analysis in the JSON format specified.`
          }]
        }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
        },
      }),
    });
    
    if (!response.ok) {
      const error = await response.text();
      return {
        success: false,
        error: `API error (${response.status}): ${error}`,
      };
    }
    
    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!content) {
      return {
        success: false,
        error: 'No response from AI. Please try again.',
      };
    }
    
    try {
      const parsed = JSON.parse(content);
      return {
        success: true,
        data: parsed,
        aiEnhanced: true,
      };
    } catch {
      return {
        success: true,
        data: { overallAssessment: content },
        aiEnhanced: true,
      };
    }
  } catch (error) {
    return {
      success: false,
      error: `Network error: ${error.message}`,
    };
  }
}

export async function isAIAvailable() {
  const apiKey = await getApiKey();
  return !!apiKey;
}
