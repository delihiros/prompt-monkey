import { useState, useEffect, useCallback, useRef } from 'react';
import { Prompt, TextPrompt, ChainPrompt } from '@/types';
import { PromptManager } from '@/lib/promptManager';

export interface UsePromptManagerReturn {
  prompts: Prompt[];
  isLoading: boolean;
  error: string | null;
  loadPrompts: () => Promise<void>;
  createTextPrompt: (
    title: string,
    content: string,
    outputFormat: 'markdown' | 'plain'
  ) => Promise<TextPrompt>;
  createChainPrompt: (
    title: string,
    promptIds: string[],
    outputFormat: 'markdown' | 'plain'
  ) => Promise<ChainPrompt>;
  updatePrompt: (
    id: string,
    updates: Partial<Prompt>
  ) => Promise<Prompt | null>;
  deletePrompt: (id: string) => Promise<boolean>;
  getPromptById: (id: string) => Prompt | null;
  getTextPrompts: () => TextPrompt[];
  getChainPrompts: () => ChainPrompt[];
  resolveChainPrompt: (chainPrompt: ChainPrompt) => string;
  searchPrompts: (query: string) => Prompt[];
  toggleFavorite: (id: string) => Promise<Prompt | null>;
  getFavoritePrompts: () => Prompt[];
  incrementUseCount: (id: string) => Promise<Prompt | null>;
  getSortedPrompts: () => Prompt[];
}

export function usePromptManager(): UsePromptManagerReturn {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const promptManagerRef = useRef<PromptManager | null>(null);
  if (!promptManagerRef.current) {
    promptManagerRef.current = new PromptManager();
  }

  const loadPrompts = useCallback(async () => {
    if (!promptManagerRef.current) return;

    setIsLoading(true);
    setError(null);

    try {
      const loadedPrompts = await promptManagerRef.current.loadPrompts();
      setPrompts(loadedPrompts);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'プロンプトの読み込みに失敗しました';
      setError(errorMessage);
      console.error('プロンプトの読み込みに失敗しました:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createTextPrompt = useCallback(
    async (
      title: string,
      content: string,
      outputFormat: 'markdown' | 'plain' = 'plain'
    ): Promise<TextPrompt> => {
      if (!promptManagerRef.current)
        throw new Error('PromptManager not initialized');

      try {
        const newPrompt = await promptManagerRef.current.createTextPrompt(
          title,
          content,
          outputFormat
        );
        await loadPrompts();
        return newPrompt;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'プロンプトの作成に失敗しました';
        setError(errorMessage);
        throw err;
      }
    },
    [loadPrompts]
  );

  const createChainPrompt = useCallback(
    async (
      title: string,
      promptIds: string[],
      outputFormat: 'markdown' | 'plain' = 'plain'
    ): Promise<ChainPrompt> => {
      if (!promptManagerRef.current)
        throw new Error('PromptManager not initialized');

      try {
        const newPrompt = await promptManagerRef.current.createChainPrompt(
          title,
          promptIds,
          outputFormat
        );
        await loadPrompts();
        return newPrompt;
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : 'チェーンプロンプトの作成に失敗しました';
        setError(errorMessage);
        throw err;
      }
    },
    [loadPrompts]
  );

  const updatePrompt = useCallback(
    async (id: string, updates: Partial<Prompt>): Promise<Prompt | null> => {
      if (!promptManagerRef.current)
        throw new Error('PromptManager not initialized');

      try {
        const updatedPrompt = await promptManagerRef.current.updatePrompt(
          id,
          updates
        );
        if (updatedPrompt) {
          await loadPrompts();
        }
        return updatedPrompt;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'プロンプトの更新に失敗しました';
        setError(errorMessage);
        throw err;
      }
    },
    [loadPrompts]
  );

  const deletePrompt = useCallback(
    async (id: string): Promise<boolean> => {
      if (!promptManagerRef.current)
        throw new Error('PromptManager not initialized');

      try {
        const success = await promptManagerRef.current.deletePrompt(id);
        if (success) {
          await loadPrompts();
        }
        return success;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'プロンプトの削除に失敗しました';
        setError(errorMessage);
        throw err;
      }
    },
    [loadPrompts]
  );

  const getPromptById = useCallback((id: string): Prompt | null => {
    if (!promptManagerRef.current) return null;
    return promptManagerRef.current.getPromptById(id);
  }, []);

  const getTextPrompts = useCallback((): TextPrompt[] => {
    if (!promptManagerRef.current) return [];
    return promptManagerRef.current.getTextPrompts();
  }, []);

  const getChainPrompts = useCallback((): ChainPrompt[] => {
    if (!promptManagerRef.current) return [];
    return promptManagerRef.current.getChainPrompts();
  }, []);

  const resolveChainPrompt = useCallback((chainPrompt: ChainPrompt): string => {
    if (!promptManagerRef.current) return '';
    return promptManagerRef.current.resolveChainPrompt(chainPrompt);
  }, []);

  const searchPrompts = useCallback(
    (query: string): Prompt[] => {
      if (!promptManagerRef.current) return [];

      const currentPrompts = prompts;

      if (!query.trim()) {
        return currentPrompts;
      }

      const searchQuery = query.toLowerCase();
      return currentPrompts.filter(prompt => {
        if (prompt.title.toLowerCase().includes(searchQuery)) return true;

        if (
          prompt.type === 'text' &&
          prompt.content.toLowerCase().includes(searchQuery)
        )
          return true;

        if (prompt.type === 'chain') {
          return prompt.promptIds.some(promptId => {
            const linkedPrompt = currentPrompts.find(p => p.id === promptId);
            return linkedPrompt?.title.toLowerCase().includes(searchQuery);
          });
        }

        return false;
      });
    },
    [prompts]
  );

  const toggleFavorite = useCallback(
    async (id: string): Promise<Prompt | null> => {
      if (!promptManagerRef.current) return null;

      try {
        const updatedPrompt = await promptManagerRef.current.toggleFavorite(id);
        if (updatedPrompt) {
          await loadPrompts();
        }
        return updatedPrompt;
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : 'お気に入りの切り替えに失敗しました';
        setError(errorMessage);
        throw err;
      }
    },
    [loadPrompts]
  );

  const getFavoritePrompts = useCallback((): Prompt[] => {
    if (!promptManagerRef.current) return [];
    return promptManagerRef.current.getFavoritePrompts();
  }, []);

  const incrementUseCount = useCallback(
    async (id: string): Promise<Prompt | null> => {
      if (!promptManagerRef.current) return null;

      try {
        const updatedPrompt =
          await promptManagerRef.current.incrementUseCount(id);
        if (updatedPrompt) {
          await loadPrompts();
        }
        return updatedPrompt;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : '使用回数の更新に失敗しました';
        setError(errorMessage);
        throw err;
      }
    },
    [loadPrompts]
  );

  const getSortedPrompts = useCallback((): Prompt[] => {
    if (!promptManagerRef.current) return [];

    return [...prompts].sort((a, b) => {
      if (a.isFavorite && !b.isFavorite) return -1;
      if (!a.isFavorite && b.isFavorite) return 1;

      const aUseCount = a.useCount || 0;
      const bUseCount = b.useCount || 0;
      if (aUseCount !== bUseCount) return bUseCount - aUseCount;

      return a.title.localeCompare(b.title, 'ja');
    });
  }, [prompts]);

  useEffect(() => {
    loadPrompts();
  }, [loadPrompts]);

  return {
    prompts,
    isLoading,
    error,
    loadPrompts,
    createTextPrompt,
    createChainPrompt,
    updatePrompt,
    deletePrompt,
    getPromptById,
    getTextPrompts,
    getChainPrompts,
    resolveChainPrompt,
    searchPrompts,
    toggleFavorite,
    getFavoritePrompts,
    incrementUseCount,
    getSortedPrompts,
  };
}
