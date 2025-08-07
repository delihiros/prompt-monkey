import { Prompt, TextPrompt, ChainPrompt, STORAGE_KEYS } from '@/types';

/**
 * プロンプト管理クラス
 */
export class PromptManager {
  private prompts: Prompt[] = [];

  constructor() {}

  /**
   * プロンプトをストレージから読み込み
   */
  async loadPrompts(): Promise<Prompt[]> {
    return new Promise(resolve => {
      chrome.storage.local.get([STORAGE_KEYS.SAVED_PROMPTS], result => {
        this.prompts = result[STORAGE_KEYS.SAVED_PROMPTS] || [];
        resolve(this.prompts);
      });
    });
  }

  /**
   * プロンプトをストレージに保存
   */
  async savePrompts(): Promise<void> {
    return new Promise(resolve => {
      chrome.storage.local.set(
        { [STORAGE_KEYS.SAVED_PROMPTS]: this.prompts },
        () => {
          resolve();
        }
      );
    });
  }

  /**
   * 新しいテキストプロンプトを作成
   */
  async createTextPrompt(
    title: string,
    content: string,
    outputFormat: 'markdown' | 'plain' = 'plain'
  ): Promise<TextPrompt> {
    const newPrompt: TextPrompt = {
      id: Date.now().toString(),
      title: title.trim(),
      type: 'text',
      outputFormat,
      content: content.trim(),
      isFavorite: false,
      useCount: 0,
      createdAt: new Date().toISOString(),
    };

    this.prompts.push(newPrompt);
    await this.savePrompts();
    return newPrompt;
  }

  /**
   * 新しいチェーンプロンプトを作成
   */
  async createChainPrompt(
    title: string,
    promptIds: string[],
    outputFormat: 'markdown' | 'plain' = 'plain'
  ): Promise<ChainPrompt> {
    const newPrompt: ChainPrompt = {
      id: Date.now().toString(),
      title: title.trim(),
      type: 'chain',
      outputFormat,
      promptIds: promptIds,
      isFavorite: false,
      useCount: 0,
      createdAt: new Date().toISOString(),
    };

    this.prompts.push(newPrompt);
    await this.savePrompts();
    return newPrompt;
  }

  /**
   * プロンプトを更新
   */
  async updatePrompt(
    id: string,
    updates: Partial<Prompt>
  ): Promise<Prompt | null> {
    const index = this.prompts.findIndex(p => p.id === id);
    if (index === -1) return null;

    const currentPrompt = this.prompts[index];
    this.prompts[index] = {
      ...currentPrompt,
      ...updates,
      updatedAt: new Date().toISOString(),
    } as Prompt;

    await this.savePrompts();
    return this.prompts[index];
  }

  /**
   * プロンプトを削除
   */
  async deletePrompt(id: string): Promise<boolean> {
    const index = this.prompts.findIndex(p => p.id === id);
    if (index === -1) return false;

    this.prompts.splice(index, 1);
    await this.savePrompts();
    return true;
  }

  /**
   * プロンプトをIDで取得
   */
  getPromptById(id: string): Prompt | null {
    return this.prompts.find(p => p.id === id) || null;
  }

  /**
   * すべてのプロンプトを取得
   */
  getAllPrompts(): Prompt[] {
    return [...this.prompts];
  }

  /**
   * テキストプロンプトのみを取得
   */
  getTextPrompts(): TextPrompt[] {
    return this.prompts.filter(p => p.type === 'text') as TextPrompt[];
  }

  /**
   * チェーンプロンプトのみを取得
   */
  getChainPrompts(): ChainPrompt[] {
    return this.prompts.filter(p => p.type === 'chain') as ChainPrompt[];
  }

  /**
   * チェーンプロンプトの内容を解決（実際のテキストに変換）
   */
  resolveChainPrompt(chainPrompt: ChainPrompt): string {
    const resolvedPrompts: string[] = [];

    for (const promptId of chainPrompt.promptIds) {
      const prompt = this.getPromptById(promptId);
      if (prompt && prompt.type === 'text') {
        resolvedPrompts.push(prompt.content);
      }
    }

    return resolvedPrompts.join('\n\n');
  }

  /**
   * プロンプトを検索
   */
  searchPrompts(query: string): Prompt[] {
    if (!query.trim()) return this.prompts;

    const searchQuery = query.toLowerCase();
    return this.prompts.filter(prompt => {
      if (prompt.title.toLowerCase().includes(searchQuery)) return true;

      if (
        prompt.type === 'text' &&
        prompt.content.toLowerCase().includes(searchQuery)
      )
        return true;

      if (prompt.type === 'chain') {
        return prompt.promptIds.some(promptId => {
          const linkedPrompt = this.getPromptById(promptId);
          return linkedPrompt?.title.toLowerCase().includes(searchQuery);
        });
      }

      return false;
    });
  }

  /**
   * お気に入りを切り替え
   */
  async toggleFavorite(id: string): Promise<Prompt | null> {
    const prompt = this.getPromptById(id);
    if (!prompt) return null;

    const updatedPrompt = await this.updatePrompt(id, {
      isFavorite: !prompt.isFavorite,
    });

    return updatedPrompt;
  }

  /**
   * お気に入りのプロンプトのみを取得
   */
  getFavoritePrompts(): Prompt[] {
    return this.prompts.filter(prompt => prompt.isFavorite);
  }

  /**
   * プロンプトの使用回数を増やす
   */
  async incrementUseCount(id: string): Promise<Prompt | null> {
    const prompt = this.getPromptById(id);
    if (!prompt) return null;

    const updatedPrompt = await this.updatePrompt(id, {
      useCount: (prompt.useCount || 0) + 1,
    });

    return updatedPrompt;
  }

  /**
   * ソートされたプロンプトリストを取得
   * 優先順位: お気に入り > 使用回数 > あいうえお順
   */
  getSortedPrompts(): Prompt[] {
    return [...this.prompts].sort((a, b) => {
      if (a.isFavorite && !b.isFavorite) return -1;
      if (!a.isFavorite && b.isFavorite) return 1;

      const aUseCount = a.useCount || 0;
      const bUseCount = b.useCount || 0;
      if (aUseCount !== bUseCount) return bUseCount - aUseCount;

      return a.title.localeCompare(b.title, 'ja');
    });
  }
}
