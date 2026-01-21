
export type Gender = 'Male' | 'Female' | 'Non-binary';

export type ImageSize = 'Profile' | 'Full Body' | 'Half Body';

export type GameType = 
  | 'Strategy' 
  | 'Roleplay' 
  | 'Cartoon' 
  | 'MMO' 
  | 'RPG' 
  | 'AI Technology' 
  | 'Car Race' 
  | 'Action' 
  | 'Adventure';

export interface GenerationState {
  isProcessing: boolean;
  step: 'idle' | 'expanding_prompt' | 'generating_image' | 'completed' | 'error';
  errorMessage?: string;
}

export interface PersonaResult {
  imageUrl: string;
  expandedPrompt: string;
}
