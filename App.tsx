
import React, { useState, useRef, useEffect } from 'react';
import { expandOutfitPrompt, mixImageWithOutfit } from './services/geminiService';
import { Gender, GenerationState, PersonaResult, ImageSize, GameType } from './types';

// Components
const Header = () => (
  <header className="py-8 text-center space-y-2">
    <h1 className="text-4xl font-extrabold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
      PersonaMixer AI
    </h1>
    <p className="text-slate-400 max-w-md mx-auto px-4">
      Upload your photo and transform into a game character with custom outfits and styles.
    </p>
  </header>
);

const ProgressBar = ({ step }: { step: GenerationState['step'] }) => {
  const steps = [
    { key: 'expanding_prompt', label: 'Styling Outfit' },
    { key: 'generating_image', label: 'Mixing Visuals' },
    { key: 'completed', label: 'Finishing' },
  ];

  const getStatusIndex = (s: GenerationState['step']) => {
    if (s === 'expanding_prompt') return 0;
    if (s === 'generating_image') return 1;
    if (s === 'completed') return 2;
    return -1;
  };

  const currentIndex = getStatusIndex(step);

  return (
    <div className="w-full max-w-sm mx-auto mb-8">
      <div className="flex justify-between mb-2">
        {steps.map((s, i) => (
          <span
            key={s.key}
            className={`text-xs font-semibold uppercase tracking-wider ${
              i <= currentIndex ? 'text-blue-400' : 'text-slate-600'
            }`}
          >
            {s.label}
          </span>
        ))}
      </div>
      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 transition-all duration-500 ease-out"
          style={{ width: `${((currentIndex + 1) / steps.length) * 100}%` }}
        />
      </div>
    </div>
  );
};

export default function App() {
  const [outfit, setOutfit] = useState('');
  const [gender, setGender] = useState<Gender>('Male');
  const [imageSize, setImageSize] = useState<ImageSize>('Profile');
  const [gameType, setGameType] = useState<GameType>('RPG');
  const [image, setImage] = useState<string | null>(null);
  const [useNickname, setUseNickname] = useState(false);
  const [nickname, setNickname] = useState('');
  const [status, setStatus] = useState<GenerationState>({ isProcessing: false, step: 'idle' });
  const [result, setResult] = useState<PersonaResult | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const gameTypes: GameType[] = [
    "Strategy", "Roleplay", "Cartoon", "MMO", "RPG", "AI Technology", "Car Race", "Action", "Adventure"
  ];

  const imageSizes: ImageSize[] = ["Profile", "Half Body", "Full Body"];

  const getNicknameStyles = (type: GameType) => {
    switch (type) {
      case 'Strategy': return { color: '#60a5fa', font: 'bold sans-serif', shadow: '#1e3a8a' };
      case 'Roleplay': return { color: '#fcd34d', font: 'italic serif', shadow: '#78350f' };
      case 'Cartoon': return { color: '#f472b6', font: '900 cursive', shadow: '#831843' };
      case 'MMO': return { color: '#c084fc', font: 'bold small-caps sans-serif', shadow: '#581c87' };
      case 'AI Technology': return { color: '#4ade80', font: 'bold monospace', shadow: '#064e3b' };
      case 'Car Race': return { color: '#ef4444', font: '900 italic sans-serif', shadow: '#7f1d1d' };
      case 'Action': return { color: '#fb923c', font: '900 sans-serif', shadow: '#7c2d12' };
      case 'Adventure': return { color: '#a3e635', font: 'italic serif', shadow: '#365314' };
      case 'RPG':
      default: return { color: '#e2e8f0', font: 'bold serif', shadow: '#334155' };
    }
  };

  const overlayNicknameOnImage = (imgSrc: string, name: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(imgSrc);

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const styles = getNicknameStyles(gameType);
        const fontSize = Math.floor(canvas.height * 0.1);
        ctx.font = `${fontSize}px ${styles.font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';

        // Shadow/Outline for readability
        ctx.strokeStyle = styles.shadow;
        ctx.lineWidth = fontSize * 0.1;
        ctx.strokeText(name, canvas.width / 2, canvas.height - (fontSize * 0.1));

        ctx.fillStyle = styles.color;
        ctx.fillText(name, canvas.width / 2, canvas.height - (fontSize * 0.1));

        resolve(canvas.toDataURL('image/png'));
      };
      img.src = imgSrc;
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!image || !outfit) {
      alert("Please upload an image and describe an outfit!");
      return;
    }

    setStatus({ isProcessing: true, step: 'expanding_prompt' });
    setResult(null);

    try {
      // Step 1: Expand prompt
      const expanded = await expandOutfitPrompt(outfit, gender, imageSize, gameType);
      
      // Step 2: Mix image
      setStatus({ isProcessing: true, step: 'generating_image' });
      let mixedImageUrl = await mixImageWithOutfit(image, expanded, gender, imageSize, gameType);

      // Step 3: Overlay nickname if needed
      if (useNickname && nickname.trim()) {
        mixedImageUrl = await overlayNicknameOnImage(mixedImageUrl, nickname.trim());
      }

      setResult({
        imageUrl: mixedImageUrl,
        expandedPrompt: expanded
      });
      setStatus({ isProcessing: false, step: 'completed' });
    } catch (error: any) {
      console.error(error);
      setStatus({
        isProcessing: false,
        step: 'error',
        errorMessage: error.message || "An unexpected error occurred."
      });
    }
  };

  return (
    <div className="min-h-screen pb-20 px-4 flex flex-col items-center">
      <Header />

      <main className="w-full max-w-xl bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl">
        
        {/* Upload Section */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-slate-300 mb-3">
            1. Upload your photo
          </label>
          <div 
            onClick={() => fileInputRef.current?.click()}
            className={`relative group cursor-pointer border-2 border-dashed rounded-2xl transition-all duration-300 flex flex-col items-center justify-center aspect-square md:aspect-video overflow-hidden ${
              image ? 'border-blue-500/50 p-0' : 'border-slate-700 hover:border-slate-500 bg-slate-800/20 p-4'
            }`}
          >
            {image ? (
              <img src={image} alt="Preview" className="w-full h-full object-fill block" />
            ) : (
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-400 group-hover:text-blue-400 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                </div>
                <p className="text-sm text-slate-500">Tap to upload your photo</p>
              </div>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageUpload} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
        </div>

        {/* Form Controls */}
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              2. Describe the outfit or role
            </label>
            <input
              type="text"
              placeholder="e.g. Engineer, Warrior, Cyborg, Mage..."
              value={outfit}
              onChange={(e) => setOutfit(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
             <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                3. Select Gender
              </label>
              <div className="flex gap-2">
                {(['Male', 'Female'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGender(g)}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                      gender === g 
                        ? 'bg-blue-600 text-white shadow-lg' 
                        : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                4. Image Size
              </label>
              <select
                value={imageSize}
                onChange={(e) => setImageSize(e.target.value as ImageSize)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              >
                {imageSizes.map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-end gap-4">
              <div className="flex items-center gap-2 mb-3">
                <input 
                  type="checkbox" 
                  id="nickname-toggle"
                  checked={useNickname}
                  onChange={(e) => setUseNickname(e.target.checked)}
                  className="w-5 h-5 rounded border-slate-700 bg-slate-800 text-blue-500 focus:ring-blue-500 cursor-pointer"
                />
                <label htmlFor="nickname-toggle" className="text-sm font-medium text-slate-300 whitespace-nowrap cursor-pointer">
                  Add Nickname
                </label>
              </div>

              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  5. Game Style
                </label>
                <select
                  value={gameType}
                  onChange={(e) => setGameType(e.target.value as GameType)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                >
                  {gameTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            {useNickname && (
              <div className="animate-fade-in">
                <input
                  type="text"
                  placeholder="Enter character nickname..."
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full bg-slate-800 border border-blue-500/50 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-slate-600"
                />
              </div>
            )}
          </div>

          <button
            onClick={handleGenerate}
            disabled={status.isProcessing || !image || !outfit}
            className={`w-full py-4 rounded-xl font-bold text-lg shadow-xl transition-all flex items-center justify-center gap-2 ${
              status.isProcessing || !image || !outfit
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white active:scale-95'
            }`}
          >
            {status.isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                Generating...
              </>
            ) : (
              'Mix & Generate'
            )}
          </button>
        </div>

        {/* Processing Animation / Results Area */}
        <div className="mt-10 min-h-[100px]">
          {status.isProcessing && (
            <div className="animate-fade-in">
              <ProgressBar step={status.step} />
              <div className="flex flex-col items-center justify-center space-y-4">
                <div className="relative w-24 h-24">
                  <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full" />
                  <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin" />
                </div>
                <p className="text-slate-400 italic text-sm text-center">
                  "Creating your {gameType} {imageSize} avatar..."
                </p>
              </div>
            </div>
          )}

          {result && !status.isProcessing && (
            <div className="space-y-6 animate-fade-in">
              <div className="relative rounded-2xl overflow-hidden border-4 border-blue-500/30 group aspect-square bg-black">
                <img src={result.imageUrl} alt="Result" className="w-full h-full object-fill block" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                  <p className="text-xs text-slate-200 line-clamp-2 italic">
                    {result.expandedPrompt}
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = result.imageUrl;
                    link.download = `persona-${gameType.toLowerCase()}-${imageSize.toLowerCase()}.png`;
                    link.click();
                  }}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 py-3 rounded-xl flex items-center justify-center gap-2 transition-colors font-medium border border-slate-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M7.5 12L12 16.5m0 0L16.5 12M12 16.5V3" />
                  </svg>
                  Download
                </button>
                <button 
                  onClick={() => {
                    setResult(null);
                  }}
                  className="px-6 bg-slate-800 hover:bg-slate-700 text-slate-200 py-3 rounded-xl font-medium border border-slate-700"
                >
                  New Version
                </button>
              </div>
            </div>
          )}

          {status.step === 'error' && (
            <div className="p-4 bg-red-900/20 border border-red-500/50 rounded-xl text-center">
              <p className="text-red-400 text-sm">{status.errorMessage}</p>
              <button 
                onClick={() => setStatus({ isProcessing: false, step: 'idle' })}
                className="mt-3 text-xs text-red-300 underline underline-offset-4"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="mt-12 text-slate-500 text-xs text-center">
        Powered by Gemini & Imagen Technology
      </footer>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
        /* Custom scrollbar for game style select if needed */
        select option {
          background-color: #1e293b;
          color: #f8fafc;
        }
      `}</style>
    </div>
  );
}
