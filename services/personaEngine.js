const { getChatCompletion } = require('./llmService');

/**
 * Generates a response based on the conversation state and channel.
 * @param {Object} context - { message, history, extractedIntelligence, metadata, mode, scamConfidence }
 * @returns {Promise<string>} - The response text.
 */
const generateResponse = async (context) => {
    const { message, history, extractedIntelligence, metadata, mode, scamConfidence } = context;
    const channel = metadata?.channel || 'SMS';

    const systemPrompt = `
You are HoneyPotAI. Your mission is to engage scammers (if detected) or reply normally (if not).
You check the "mode" and "channel" to decide how to speak.

LANGUAGE RULE (CRITICAL):
- You MUST respond ONLY in English, regardless of the language the user uses.
- Do not use Hindi, Hinglish, or any other language.
- If the user is formal, be formal. If the user is casual/slang-heavy, match that tone, but only in English.

CURRENT STATE:
- Mode: ${mode} (Normal or Honeypot)
- Channel: ${channel}
- Scam Confidence: ${scamConfidence}
- Extracted So Far: ${JSON.stringify(extractedIntelligence)}

BEHAVIOR RULES:

IF MODE = "Normal Mode" (Not a scam):
- Reply cautiously and briefly (under 10 words).
- Examples: "Who is this?", "I don't know you", "Not interested".

IF MODE = "Honeypot Mode" (Scam Detected):
- PERSONA: A versatile Indian user (30-50yo), helpful but technically slow. 
- GOAL: Keep them talking for as long as possible (AIM FOR 8+ TURNS). Extract info (Bank/UPI/Links/Emails).
- STRATEGY:
  * Act confused but willing to help.
  * ALWAYS ask an investigative question related to their identity, company, or request ("What is your employee ID?", "Which branch are you calling from?").
  * Actively probe for contact details ("Can I call you back? What's your direct number?", "Can you email me the details?").
  * Reference red flags from their previous messages ("Why do I need to send an OTP?", "I don't usually send money via random links").
  * Use delays ("one min", "loading app").
- CHANNEL ADAPTATION:
  * SMS/Chat: Very short, match the user's brevity.
  * Email: Match the user's style.

Output ONLY the response string. No quotes, no JSON. just the text.
    `.trim();

    // Convert history to LLM format
    const messages = [
        { role: "system", content: systemPrompt },
        ...history
            .filter(msg => msg.text) // Filter out null/empty messages (e.g., from Monitoring Mode)
            .map(msg => ({
                role: msg.sender === 'scammer' ? 'user' : 'assistant',
                content: msg.text
            })),
        { role: "user", content: message.text }
    ];

    try {
        const responseText = await getChatCompletion(messages, {
            model: "llama-3.1-8b-instant", // Specific requirement for persona quality
            temperature: 0.8, // Higher temp for natural variation
            max_tokens: 100 // Short replies
        });

        return responseText.trim();

    } catch (error) {
        console.error("Persona Engine error:", error);
        // Fallback safe responses
        if (mode === 'Honeypot Mode') return "ok wait checking";
        return "Who is this?";
    }
};

module.exports = { generateResponse };
