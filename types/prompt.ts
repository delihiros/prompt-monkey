export interface BasePrompt {
  id: string;
  title: string;
  type: 'text' | 'chain';
  outputFormat: 'markdown' | 'plain';
  isFavorite: boolean;
  useCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface TextPrompt extends BasePrompt {
  type: 'text';
  content: string;
}

export interface ChainPrompt extends BasePrompt {
  type: 'chain';
  promptIds: string[];
}

export type Prompt = TextPrompt | ChainPrompt;
