
import os
import json
from google.genai import GoogleGenAI

# Smart Engine AI Layer
def perform_deep_analysis(query, context_results):
    """
    Python-based orchestration for Gemini Technical Analysis
    """
    api_key = os.getenv("API_KEY")
    ai = GoogleGenAI(apiKey=api_key)
    
    prompt = f"""
    [SYSTEM_DEBUG_MODE]
    ANALYZE: {query}
    CONTEXT_BUFFER: {json.dumps(context_results)}
    
    REQUIREMENTS:
    1. Low-level architectural review.
    2. Complexity Analysis (Big O).
    3. Systems integration path.
    """
    
    response = ai.models.generateContent(
        model="gemini-3-pro-preview",
        contents=prompt,
        config={
            "thinkingConfig": {"thinkingBudget": 5000}
        }
    )
    
    return response.text
