
import { GoogleGenAI, Type } from "@google/genai";
import { YorubaTranslation } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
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

export const generateYorubaTranslation = async (text: string): Promise<YorubaTranslation> => {
    try {
        const prompt = `You are YorubaGPT, an expert in the Yorùbá language and culture. Translate the following English phrase to Yorùbá. Ensure you provide correct tonal marks. Also, provide a brief cultural or linguistic note about the translation. Phrase: "${text}"`;
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            }
        });

        // FIX: Trim whitespace from the JSON string response before parsing to prevent errors.
        const jsonString = response.text.trim();
        const parsed = JSON.parse(jsonString);

        if(parsed && typeof parsed.translation === 'string' && typeof parsed.note === 'string') {
            return parsed;
        } else {
            throw new Error("Invalid response format from Gemini API");
        }

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to get translation. Please try again.");
    }
};


export const generateCulturalContent = async (topic: string): Promise<string> => {
  try {
    const prompt = `You are a Yorùbá cultural historian and storyteller within the OoduaVerse. Generate a brief, engaging description (around 100 words) of Yorùbá ${topic}, suitable for a digital metaverse exhibit. Include its historical significance and artistic style. Make it sound profound and captivating.`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt
    });

    return response.text;
  } catch (error) {
    console.error(`Error generating cultural content for ${topic}:`, error);
    return `Could not load content about Yorùbá ${topic}. The spirits of the ancestors are currently resting.`;
  }
};