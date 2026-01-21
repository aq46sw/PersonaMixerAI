
import { GoogleGenAI, Type } from "@google/genai";
import { Gender, ImageSize, GameType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Expands a simple outfit keyword into a detailed visual prompt using Gemini.
 */
export async function expandOutfitPrompt(
  outfit: string, 
  gender: Gender, 
  size: ImageSize, 
  gameType: GameType
): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Transform the keyword "${outfit}" into a highly detailed visual description for a character in a ${gameType} style game. 
    The character is ${gender} and the shot framing is ${size}. 
    Focus on fabric textures, accessories, background lighting, and atmosphere specific to ${gameType}. 
    Keep it as a single descriptive paragraph suitable for an image generator prompt.`,
    config: {
      temperature: 0.7,
      topP: 0.95,
    },
  });

  return response.text || `A high-quality ${gameType} style ${size} portrait of a ${gender} wearing ${outfit} themed clothing.`;
}

/**
 * Mixes the uploaded image with the generated outfit prompt.
 */
export async function mixImageWithOutfit(
  base64Image: string,
  outfitPrompt: string,
  gender: Gender,
  size: ImageSize,
  gameType: GameType
): Promise<string> {
  // Clean up the base64 string if it contains the prefix
  const cleanedBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

  const imagePart = {
    inlineData: {
      mimeType: 'image/png',
      data: cleanedBase64,
    },
  };

  const textPart = {
    text: `Generate a new high-resolution image based on the person in the provided photo. 
    Maintain the exact facial features, face shape, and identity of the person. 
    Transform the outfit, background, and art style to match this: ${outfitPrompt}. 
    The style must strictly adhere to ${gameType} aesthetics. 
    The framing must be a ${size} view. 
    The final output should be a professional-grade ${gameType} character illustration or high-fidelity 3D render.`
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts: [imagePart, textPart] },
  });

  // Extract the image from candidates
  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  throw new Error("No image was generated in the response.");
}
