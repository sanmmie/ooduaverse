
import { GoogleGenAI, Type, Chat, Modality } from "@google/genai";
import { YorubaTranslation } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const translationSchema = {
    type: Type.OBJECT,
    properties: {
        translation: {
            type: Type.STRING,
            description: "The Yorùbá translation of the English text.",
        },
        note: {
            type: Type.STRING,
            description: "A brief cultural or linguistic note about the translation, including context or explanation of tonal marks.",
        },
    },
    required: ["translation", "note"],
};

const MAX_RETRIES = 3;

export const generateYorubaTranslation = async (text: string, fastMode: boolean): Promise<YorubaTranslation> => {
    let lastError: any = null;
    for (let i = 0; i < MAX_RETRIES; i++) {
        try {
            const prompt = `You are YorubaGPT, an expert in the Yorùbá language and culture. Translate the following English phrase to Yorùbá. Ensure you provide correct tonal marks. Also, provide a brief cultural or linguistic note about the translation. Phrase: "${text}"`;
            
            const model = fastMode ? 'gemini-flash-lite-latest' : 'gemini-2.5-flash';

            const response = await ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: translationSchema,
                }
            });

            const jsonString = response.text.trim();
            const parsed = JSON.parse(jsonString);

            if(parsed && typeof parsed.translation === 'string' && typeof parsed.note === 'string') {
                return parsed;
            } else {
                throw new Error("Invalid response format from Gemini API");
            }
        } catch (error) {
            lastError = error;
            console.error(`Error calling Gemini API for translation (attempt ${i + 1}/${MAX_RETRIES}):`, error);
            if (i < MAX_RETRIES - 1) {
                await new Promise(res => setTimeout(res, 1000 * (i + 1))); // simple linear backoff
            }
        }
    }
    console.error("Failed to get translation after all retries:", lastError);
    throw new Error("Failed to get translation. Please try again.");
};


export const generateCulturalContent = async (topic: string, deepDive: boolean): Promise<string> => {
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const prompt = `You are a Yorùbá cultural historian and storyteller within the OoduaVerse. Generate a brief, engaging description (around ${deepDive ? 300 : 100} words) of Yorùbá ${topic}, suitable for a digital metaverse exhibit. Include its historical significance and artistic style. Make it sound profound and captivating.`;
      
      const model = deepDive ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
      const config = deepDive ? { thinkingConfig: { thinkingBudget: 32768 } } : {};

      const response = await ai.models.generateContent({
          model: model,
          contents: prompt,
          ...(Object.keys(config).length > 0 && { config }),
      });

      return response.text;
    } catch (error) {
      console.error(`Error generating cultural content for ${topic} (attempt ${i + 1}/${MAX_RETRIES}):`, error);
      if (i < MAX_RETRIES - 1) {
        await new Promise(res => setTimeout(res, 1000 * (i + 1))); // simple linear backoff
      }
    }
  }
  return `Could not load content about Yorùbá ${topic}. The spirits of the ancestors are currently resting.`;
};

export const startChat = (): Chat => {
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: 'You are an AI assistant for OoduaVerse, a digital realm for Yorùbá heritage. You are knowledgeable about Yorùbá culture, language, history, and the OoduaVerse digital ecosystem. Be helpful, respectful, and engaging.',
        },
    });
};

export const generateTextToSpeech = async (text: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `In a clear, gentle voice, please say the following in Yorùbá: ${text}` }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
            },
        },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("No audio data received from API.");
    }
    return base64Audio;
};

export const generateStudyPlan = async (title: string, description: string): Promise<string> => {
    const prompt = `Create a concise, actionable study plan for a course titled "${title}". The course is described as: "${description}". The plan should be broken down into key modules or weekly goals. For each part, list 2-3 key learning objectives or topics to cover. The tone should be encouraging and motivating for a learner in the OoduaVerse. Format the output using markdown.`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: prompt
    });
    return response.text;
};

// --- Audio Decoding Utilities ---

export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
