export interface PageData {
  title: string;
  content: string;
  url: string;
  type: 'webpage' | 'pdf';
}

export type PageType = 'home' | 'settings' | 'prompts';

export interface SettingsPageProps {
  onBack: () => void;
}

export interface PromptsPageProps {
  onBack: () => void;
}

export interface ApiSettings {
  gemini_api_key?: string;
}

export const STORAGE_KEYS = {
  GEMINI_API_KEY: 'gemini_api_key',
  SAVED_PROMPTS: 'savedPrompts',
} as const;

export interface ContentScriptMessage {
  action: 'getPageContent';
}

export interface ContentScriptResponse {
  title: string;
  content: string;
  url: string;
  type: 'webpage' | 'pdf';
  error?: string;
}
