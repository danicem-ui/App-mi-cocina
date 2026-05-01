import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ 
    apiKey: process.env.GEMINI_API_KEY 
});

export const DISH_TYPES = [
  { id: 'pincho', name: 'Pinchos', icon: '🍡' },
  { id: 'tapa', name: 'Tapas', icon: '🍽️' },
  { id: 'racion', name: 'Raciones', icon: '🥘' },
  { id: 'bocadillo', name: 'Bocadillos', icon: '🥪' },
  { id: 'ensalada', name: 'Ensaladas', icon: '🥗' },
  { id: 'menu', name: 'Menú Diario', icon: '📋' },
] as const;

export const VIBES = [
  { id: 'romantico', name: 'Cita Romántica (Amantes)', icon: '❤️' },
  { id: 'profesional', name: 'Nivel Profesional', icon: '👨‍🍳' },
  { id: 'casual', name: 'Casual con Amigos', icon: '🍻' },
] as const;

export type DishType = typeof DISH_TYPES[number];
export type Vibe = typeof VIBES[number];

export interface RecipeRequest {
  dishType: DishType;
  vibe: Vibe;
  diet: string[];
  allergies: string;
  fridgeItems: string;
}

export async function generateRecipeImage(request: RecipeRequest, recipeText: string): Promise<string | null> {
  const dietsStr = request.diet.length > 0 ? request.diet.join(', ') : 'ninguna';
  
  // Extract dish name or use fallback
  const dishNameMatch = recipeText.match(/# (.*)/);
  const dishName = dishNameMatch ? dishNameMatch[1] : `un plato de tipo ${request.dishType.name}`;

  const prompt = `Fotografía macro culinaria excepcional de: "${dishName}". Vista muy de cerca y enfocada SOLO en la comida (sin elementos extra de fondo, sin ruido). Estilo: ${request.vibe.name}. Ingredientes visuales esperados (basados en esta receta): ${recipeText.substring(0, 250)}. Dieta: ${dietsStr}. Iluminación perfecta de estudio, texturas híper-detalladas y deliciosas, fondo limpio y oscuro o neutro para resaltar, sin nada de texto.`;
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        }
      }
    });

    const parts = response.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Error generando la imagen:", error);
    return null;
  }
}

export async function generateRecipe(request: RecipeRequest): Promise<string> {

  const dietsStr = request.diet.length > 0 ? request.diet.join(', ') : 'ninguna especificamente';
  const allergiesStr = request.allergies.trim() || 'ninguna';
  const fridgeItemsStr = request.fridgeItems.trim() || 'ninguno en particular';

  const prompt = `
Eres un chef experto en la gastronomía española e innovación, especializado en Pinchos, Tapas, Raciones y Menús Diarios.
REGLA DE ORO: Responde EXCLUSIVAMENTE EN ESPAÑOL, sé muy directo, breve y conciso (no uses introducciones largas ni textos excesivos). Todo debe ser fácil de leer de un vistazo.

Tipo de solicitud: ${request.dishType.name}.
Ocasión o estilo: ${request.vibe.name}.
Sobras/Ingredientes disponibles en la nevera: ${fridgeItemsStr} (debes incorporarlos creativamente para evitar el desperdicio).
Sus restricciones dietéticas: ${dietsStr}.
Sus alergias/restricciones: ${allergiesStr}.

Por favor genérale una receta deliciosa, sumamente original y novedosa. Si es un menú diario, da un primer plato, segundo y postre muy resumidos.

Formatea tu respuesta de forma muy estructurada usando Markdown (sin textos de relleno):

# [Nombre creativo, apetitoso y corto de la propuesta]
⏱️ Prep: [x] min | 🍳 Cocción: [x] min

**Ingredientes Principales:**
- [Ingrediente 1]
- [Ingrediente 2]
(solo los necesarios, de forma puntual)

**Paso a paso (Al grano):**
1. [Acción 1]
2. [Acción 2]
3. [Acción 3]

🍷 **Maridaje Recomendado:** [Sugerencia específica de bebida: vino, cerveza, refresco, o cóctel que vaya perfecto con este plato]

> 💡 **Tip:** [Un consejo ultracorto del chef]
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature: 0.8,
      }
    });

    return response.text || "La inspiración culinaria falló. Por favor inténtalo de nuevo más tarde.";
  } catch (error) {
    console.error("Error generating recipe:", error);
    throw new Error("No se pudo contactar al chef. Por favor inténtalo de nuevo.");
  }
}
