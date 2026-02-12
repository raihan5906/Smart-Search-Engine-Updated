
import { GoogleGenAI } from "@google/genai";

export const getDeepAnalysis = async (query: string) => {
  const apiKey = (process.env.API_KEY || '').trim();
  
  if (!apiKey || apiKey === 'api_key') {
    throw new Error("CONFIG_ERROR: API_KEY is missing. Verify environment configuration.");
  }

  // Initializing with the latest model recommendation
  const ai = new GoogleGenAI({ apiKey });

  const prompt = `Perform a high-level technical research briefing for: "${query}".
          
  STRICT ARCHITECTURAL CONSTRAINTS:
  - Tone: Professional, systems-oriented, objective.
  - Structure: Use Markdown headers ## and ### for sections.
  - Include: Technical Architecture Node, Complexity & Scalability Analysis, and System Constraints.
  - DO NOT include any date or conversational preamble.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt, // Using simple string for robust response
      config: {
        thinkingConfig: { thinkingBudget: 16000 }
      }
    });
    
    if (!response || !response.text) {
      throw new Error("EMPTY_NODE_RESPONSE: Buffer fault.");
    }
    
    return response.text;
  } catch (error: any) {
    console.error("AI Node Fault:", error);
    const msg = error.message || "Unknown Network Fault";
    throw new Error(`AI_SYSTEM_FAULT: ${msg}`);
  }
};
