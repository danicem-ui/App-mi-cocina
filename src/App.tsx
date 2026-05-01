import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Utensils, ChefHat, Info, ArrowLeft, Loader2, BookOpen, Bookmark, BookmarkCheck, LibraryBig, Trash2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { DISH_TYPES, VIBES, DishType, Vibe, generateRecipe, generateRecipeImage } from './lib/gemini';

interface SavedRecipe {
  id: string;
  recipe: string;
  image: string | null;
  date: string;
}

export default function App() {
  const [selectedDish, setSelectedDish] = useState<DishType | null>(null);
  const [selectedVibe, setSelectedVibe] = useState<Vibe | null>(null);
  const [diets, setDiets] = useState<string[]>([]);
  const [allergies, setAllergies] = useState('');
  const [fridgeItems, setFridgeItems] = useState('');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [recipe, setRecipe] = useState<string | null>(null);
  const [recipeImage, setRecipeImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('gourmet_recipes');
    if (saved) {
      try {
        setSavedRecipes(JSON.parse(saved));
      } catch (e) {
        console.error("Error al cargar recetas", e);
      }
    }
  }, []);

  const toggleDiet = (diet: string) => {
    setDiets(prev => 
      prev.includes(diet) ? prev.filter(d => d !== diet) : [...prev, diet]
    );
  };

  const handleGenerate = async () => {
    if (!selectedDish || !selectedVibe) return;
    
    setIsGenerating(true);
    setError(null);
    setRecipeImage(null);
    setIsSaved(false);
    try {
      const generatedRecipe = await generateRecipe({
        dishType: selectedDish,
        vibe: selectedVibe,
        diet: diets,
        allergies,
        fridgeItems
      });
      // Mostramos la receta tan pronto como entra
      setRecipe(generatedRecipe);

      const generatedImage = await generateRecipeImage({
        dishType: selectedDish,
        vibe: selectedVibe,
        diet: diets,
        allergies,
        fridgeItems
      }, generatedRecipe);

      setRecipeImage(generatedImage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error en la cocina.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = () => {
    if (!recipe || isSaved) return;
    const newSaved = [{
      id: Date.now().toString(),
      recipe,
      image: recipeImage,
      date: new Date().toLocaleDateString()
    }, ...savedRecipes];
    
    setSavedRecipes(newSaved);
    localStorage.setItem('gourmet_recipes', JSON.stringify(newSaved));
    setIsSaved(true);
  };

  const handleRemoveSaved = (id: string) => {
    const newSaved = savedRecipes.filter(r => r.id !== id);
    setSavedRecipes(newSaved);
    localStorage.setItem('gourmet_recipes', JSON.stringify(newSaved));
  };

  const reset = () => {
    setRecipe(null);
    setRecipeImage(null);
    setSelectedDish(null);
    setSelectedVibe(null);
    setDiets([]);
    setAllergies('');
    setFridgeItems('');
  };

  return (
    <div className="min-h-screen relative overflow-hidden font-sans pb-20">
      <div className="absolute top-4 right-6 z-50">
        <button
          onClick={() => setShowSaved(!showSaved)}
          className="flex items-center gap-2 px-4 py-2 bg-gourmet-900 border border-gourmet-700 rounded-full text-slate-300 hover:text-white hover:border-accent-400 transition-colors shadow-lg"
        >
          <LibraryBig className="w-5 h-5" />
          <span className="font-medium text-sm hidden sm:inline">Guardadas</span>
          {savedRecipes.length > 0 && (
            <span className="bg-accent-500 text-gourmet-950 font-bold text-xs w-5 h-5 flex items-center justify-center rounded-full leading-none">
              {savedRecipes.length}
            </span>
          )}
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-6 pt-12 relative z-10">
        <header className="text-center mb-12">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center gap-3 mb-4 text-accent-400"
          >
            <Utensils className="w-8 h-8" />
            <h1 className="font-serif text-4xl md:text-5xl font-bold tracking-wider text-white">Gourmet Creativo</h1>
            <ChefHat className="w-8 h-8" />
          </motion.div>
          <p className="text-gourmet-600 text-lg max-w-lg mx-auto font-medium text-slate-300">
            Descubre recetas de tapas, raciones y especialidades novedosas. Adaptadas a cada ocasión, para amantes, profesionales y considerando cualquier alergia o dieta.
          </p>
        </header>

        <AnimatePresence mode="wait">
          {showSaved ? (
            <motion.div
              key="saved-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-3xl font-serif text-white">Tus Recetas</h2>
                <button 
                  onClick={() => setShowSaved(false)}
                  className="flex items-center gap-2 text-gourmet-600 hover:text-accent-400 transition-colors text-sm font-medium"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Volver
                </button>
              </div>

              {savedRecipes.length === 0 ? (
                <div className="text-center py-20 bg-gourmet-900/40 border border-gourmet-800 rounded-2xl">
                  <LibraryBig className="w-12 h-12 text-gourmet-700 mx-auto mb-4" />
                  <p className="text-slate-400 text-lg">Aún no tienes recetas guardadas.</p>
                </div>
              ) : (
                <div className="grid gap-6">
                  {savedRecipes.map(item => {
                    const titleMatch = item.recipe.match(/# (.*)/);
                    const title = titleMatch ? titleMatch[1] : 'Receta Deliciosa';
                    return (
                      <div key={item.id} className="bg-gourmet-900/80 border border-gourmet-700 rounded-2xl overflow-hidden flex flex-col sm:flex-row shadow-xl">
                        {item.image && (
                          <div className="w-full sm:w-48 h-48 sm:h-auto shrink-0 border-b sm:border-b-0 sm:border-r border-gourmet-700">
                            <img src={item.image} alt={title} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="p-6 flex-1 flex flex-col relative w-full overflow-hidden">
                          <button 
                            onClick={() => handleRemoveSaved(item.id)}
                            className="absolute top-4 right-4 p-2 text-gourmet-600 hover:text-red-400 hover:bg-gourmet-800 rounded-full transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                          <h3 className="font-serif text-xl text-accent-400 mb-2 truncate pr-10">{title}</h3>
                          <p className="text-xs text-gourmet-500 font-mono mb-4">Guardado el {item.date}</p>
                          <div className="prose prose-invert prose-sm line-clamp-3 text-slate-400 mb-4 h-20 overflow-hidden leading-snug">
                            <Markdown>{item.recipe.replace(/^# .*\n?/, '')}</Markdown>
                          </div>
                          <button 
                            onClick={() => {
                              setRecipe(item.recipe);
                              setRecipeImage(item.image);
                              setIsSaved(true);
                              setShowSaved(false);
                            }}
                            className="mt-auto self-start text-sm font-medium text-white bg-gourmet-800 hover:bg-gourmet-700 px-4 py-2 rounded-lg transition-colors"
                          >
                            Ver receta completa
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : !recipe && !isGenerating ? (
            <motion.div 
              key="form"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-12"
            >
              <section>
                <div className="flex items-center gap-2 mb-6 border-b border-gourmet-800 pb-2">
                  <span className="bg-gourmet-800 text-accent-400 w-8 h-8 rounded-full flex items-center justify-center font-serif text-xl border border-gourmet-700">1</span>
                  <h2 className="text-2xl font-serif text-white">¿Qué te gustaría preparar?</h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {DISH_TYPES.map((dish) => (
                    <button
                      key={dish.id}
                      onClick={() => setSelectedDish(dish)}
                      className={`p-4 rounded-xl border transition-all duration-300 flex flex-col items-center gap-2 ${
                        selectedDish?.id === dish.id 
                          ? 'border-accent-400 bg-gourmet-800/80 shadow-[0_0_15px_rgba(251,146,60,0.15)] transform scale-105' 
                          : 'border-gourmet-800 bg-gourmet-900/50 hover:border-gourmet-600 hover:bg-gourmet-800/50'
                      }`}
                    >
                      <span className="text-3xl filter drop-shadow-md">{dish.icon}</span>
                      <span className="text-sm font-medium text-slate-200 text-center">{dish.name}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <div className="flex items-center gap-2 mb-6 border-b border-gourmet-800 pb-2">
                  <span className="bg-gourmet-800 text-accent-400 w-8 h-8 rounded-full flex items-center justify-center font-serif text-xl border border-gourmet-700">2</span>
                  <h2 className="text-2xl font-serif text-white">¿Cuál es la ocasión?</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {VIBES.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVibe(v)}
                      className={`p-4 rounded-xl border transition-all duration-300 flex flex-col items-center gap-2 ${
                        selectedVibe?.id === v.id 
                          ? 'border-accent-400 bg-gourmet-800/80 shadow-[0_0_15px_rgba(251,146,60,0.15)] transform scale-105' 
                          : 'border-gourmet-800 bg-gourmet-900/50 hover:border-gourmet-600 hover:bg-gourmet-800/50'
                      }`}
                    >
                      <span className="text-3xl filter drop-shadow-md">{v.icon}</span>
                      <span className="text-sm font-medium text-slate-200 text-center">{v.name}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <div className="flex items-center gap-2 mb-6 border-b border-gourmet-800 pb-2">
                  <span className="bg-gourmet-800 text-accent-400 w-8 h-8 rounded-full flex items-center justify-center font-serif text-xl border border-gourmet-700">3</span>
                  <h2 className="text-2xl font-serif text-white">Tu Despensa y Necesidades</h2>
                </div>
                
                <div className="bg-gourmet-900/50 border border-gourmet-800 rounded-2xl p-6 sm:p-8 space-y-6">
                  <div>
                    <label htmlFor="fridge" className="block text-sm font-medium text-slate-300 mb-2">
                      ¿Qué sobras o ingredientes tienes en la nevera?
                    </label>
                    <textarea
                      id="fridge"
                      rows={2}
                      value={fridgeItems}
                      onChange={(e) => setFridgeItems(e.target.value)}
                      placeholder="ej. Medio pimiento, pollo asado de ayer, un trozo de queso..."
                      className="w-full bg-gourmet-950 border border-gourmet-800 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-gourmet-600 focus:ring-1 focus:ring-accent-400 transition-colors resize-none mb-2"
                    />
                  </div>

                  <div className="border-t border-gourmet-800/50 pt-6">
                    <label className="block text-sm font-medium text-slate-300 mb-3">Estilos de vida y restricciones dietéticas</label>
                    <div className="flex flex-wrap gap-3">
                      {['Vegano', 'Vegetariano', 'Sin Gluten', 'Sin Lácteos', 'Keto', 'Paleo'].map(diet => (
                        <button
                          key={diet}
                          onClick={() => toggleDiet(diet)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border ${
                            diets.includes(diet)
                              ? 'bg-gourmet-700 border-gourmet-600 text-white shadow-inner'
                              : 'bg-transparent border-gourmet-800 text-slate-400 hover:border-gourmet-700 hover:text-slate-200'
                          }`}
                        >
                          {diet}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="allergies" className="block text-sm font-medium text-slate-300 mb-2">
                      Alergias o disgustos específicos
                    </label>
                    <input
                      id="allergies"
                      type="text"
                      value={allergies}
                      onChange={(e) => setAllergies(e.target.value)}
                      placeholder="ej., Cacahuetes, mariscos, cilantro..."
                      className="w-full bg-gourmet-950 border border-gourmet-800 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-gourmet-600 focus:ring-1 focus:ring-accent-400 transition-colors"
                    />
                  </div>
                </div>
              </section>

              <div className="flex justify-center pt-6">
                <button
                  onClick={handleGenerate}
                  disabled={!selectedDish || !selectedVibe}
                  className={`relative overflow-hidden group px-8 py-4 rounded-full font-serif text-xl font-medium transition-all duration-300 ${
                    selectedDish && selectedVibe
                      ? 'bg-accent-500 text-gourmet-950 hover:bg-accent-400 hover:shadow-[0_0_30px_rgba(249,115,22,0.3)] transform hover:-translate-y-1' 
                      : 'bg-gourmet-800 text-gourmet-600 cursor-not-allowed border border-gourmet-700'
                  }`}
                >
                  <span className="flex items-center gap-2 relative z-10">
                    <BookOpen className="w-6 h-6" />
                    Crear Receta
                  </span>
                  {(selectedDish && selectedVibe) && (
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out rounded-full" />
                  )}
                </button>
              </div>
            </motion.div>
          ) : isGenerating ? (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 space-y-6"
            >
              <Loader2 className="w-12 h-12 text-accent-400 animate-spin" />
              <p className="text-xl font-serif text-slate-300 animate-pulse text-center">
                El chef está preparando {selectedDish?.name.toLowerCase()}...
              </p>
            </motion.div>
          ) : (
            <motion.div 
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <button 
                  onClick={() => setRecipe(null)}
                  className="flex items-center gap-2 text-gourmet-600 hover:text-accent-400 transition-colors text-sm font-medium"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Volver a la cocina
                </button>

                <button
                  onClick={handleSave}
                  disabled={isSaved}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition-all shadow-md ${
                    isSaved 
                      ? 'bg-green-600/20 text-green-400 border border-green-600/30'
                      : 'bg-accent-500 text-gourmet-950 border border-transparent hover:bg-accent-400 hover:scale-105'
                  }`}
                >
                  {isSaved ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" />
                      ¡Guardado!
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" />
                      Guardar Receta
                    </>
                  )}
                </button>
              </div>

              <div className="bg-gourmet-900/80 border border-gourmet-700 rounded-3xl pb-8 md:pb-12 shadow-2xl relative overflow-hidden backdrop-blur-sm">
                
                {recipeImage ? (
                  <div className="w-full relative aspect-square sm:aspect-[4/3] sm:h-[60vh] sm:aspect-auto border-b border-gourmet-700 mb-8 overflow-hidden bg-gourmet-950">
                     <img src={recipeImage} alt="Fotografía del plato" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-full h-48 sm:h-64 border-b border-gourmet-800 mb-8 bg-gourmet-950/50 flex flex-col items-center justify-center text-gourmet-600/50 animate-pulse">
                    <Utensils className="w-12 h-12 mb-4" />
                    <span className="text-sm tracking-widest uppercase">Emplatando...</span>
                  </div>
                )}

                <div className="absolute top-8 right-8 p-0 opacity-5 pointer-events-none mix-blend-overlay">
                  <span className="text-[12rem] leading-none">{selectedDish?.icon}</span>
                </div>

                <div className="px-8 md:px-12 prose prose-invert max-w-none relative z-10 text-slate-300">
                  <Markdown>{recipe}</Markdown>
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <button
                  onClick={reset}
                  className="px-6 py-3 rounded-xl border border-gourmet-700 text-slate-300 hover:text-white hover:border-accent-400 hover:bg-gourmet-800 transition-all duration-200"
                >
                  Empezar de Nuevo
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 p-4 bg-red-900/30 border border-red-800 rounded-xl text-red-200 flex items-start gap-3"
          >
            <Info className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{error}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
