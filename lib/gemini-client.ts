import {
  GoogleGenerativeAI,
  HarmBlockThreshold,
  HarmCategory,
} from '@google/generative-ai';
import { STORAGE_KEYS } from '@/types';

export interface GeminiResponse {
  success: boolean;
  content?: string;
  error?: string;
}

export class GeminiClient {
  private apiKey: string = '';
  private genAI: GoogleGenerativeAI | null = null;
  private model: any = null;

  constructor() {
    this.loadApiKey();
  }

  /**
   * APIキーを読み込み
   */
  private async loadApiKey(): Promise<void> {
    try {
      const result = await chrome.storage.local.get([
        STORAGE_KEYS.GEMINI_API_KEY,
      ]);
      const savedApiKey = result[STORAGE_KEYS.GEMINI_API_KEY];

      if (savedApiKey) {
        this.apiKey = savedApiKey;
        console.log('Gemini API key loaded');
      } else {
        console.log('No Gemini API key found');
      }
    } catch (error) {
      console.error('Failed to load API key:', error);
    }
  }

  /**
   * モデルを初期化
   */
  private async initializeModel(): Promise<void> {
    if (!this.apiKey) {
      throw new Error(
        'API key is not set. Please enter your API key in the settings page.'
      );
    }

    if (this.apiKey.length < 10) {
      throw new Error(
        'API key format is incorrect. Please enter a valid API key.'
      );
    }

    try {
      const safetySettings = [
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
      ];

      this.genAI = new GoogleGenerativeAI(this.apiKey);
      this.model = this.genAI.getGenerativeModel({
        model: 'gemini-2.0-flash',
        safetySettings,
        generationConfig: {
          temperature: 0.7,
        },
      });

      console.log('Gemini model initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Gemini model:', error);
      throw new Error(
        `Failed to configure API key: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * プロンプトを実行
   */
  async executePrompt(
    promptText: string,
    content: string
  ): Promise<GeminiResponse> {
    try {
      console.log('Executing prompt:', promptText);
      console.log('Content length:', content.length);

      if (!this.model) {
        console.log('Model not initialized, initializing...');
        await this.initializeModel();
      }

      const finalPrompt = `${promptText}

以下の内容に対して実行してください：

${content}`;

      console.log('Making API request with prompt length:', finalPrompt.length);

      const result = await this.model.generateContent(finalPrompt);
      const response = await result.response;
      const text = response.text();

      console.log('API request successful, response length:', text.length);

      return {
        success: true,
        content: text,
      };
    } catch (error) {
      console.error('Gemini API Error:', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  /**
   * APIキーを設定
   */
  async setApiKey(apiKey: string): Promise<void> {
    this.apiKey = apiKey;
    this.model = null;
  }
}
