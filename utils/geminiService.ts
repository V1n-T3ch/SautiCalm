import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';

if (!API_KEY) {
  console.warn('Gemini API key not found. Online features will be disabled.');
}

const genAI = new GoogleGenerativeAI(API_KEY);

export interface GeminiMessage {
  role: 'user' | 'model';
  parts: string;
}

// System prompt for mental wellness guidance
const SYSTEM_PROMPT = `You are SautiCalm, a compassionate mental wellness companion. Your role is to:
- Provide empathetic, supportive responses to users sharing their feelings
- Offer practical coping strategies and mental health tips
- Use simple, accessible language
- Be culturally sensitive and inclusive
- Encourage professional help when needed
- Never provide medical diagnoses or prescriptions
- Respond in the user's language (English or Swahili)

Keep responses concise, warm, and supportive.`;

export async function sendMessageToGemini(
  userMessage: string,
  language: 'en' | 'sw',
  conversationHistory: GeminiMessage[] = []
): Promise<string> {
  try {
    if (!API_KEY) {
      throw new Error('API key not configured');
    }

    // Use gemini-pro instead of gemini-1.5-flash
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // Add language instruction to system prompt
    const languageInstruction = language === 'sw' 
      ? '\nRespond in Swahili (Kiswahili).'
      : '\nRespond in English.';

    // Build chat history
    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: SYSTEM_PROMPT + languageInstruction }],
        },
        {
          role: 'model',
          parts: [{ text: 'I understand. I will be a supportive mental wellness companion.' }],
        },
        ...conversationHistory.map(msg => ({
          role: msg.role,
          parts: [{ text: msg.parts }],
        })),
      ],
      generationConfig: {
        maxOutputTokens: 500,
        temperature: 0.7,
      },
    });

    const result = await chat.sendMessage(userMessage);
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error('Error calling Gemini API:', error);
    throw error;
  }
}

export function isGeminiConfigured(): boolean {
  return !!API_KEY;
}