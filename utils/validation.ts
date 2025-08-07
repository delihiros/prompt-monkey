export const VALIDATION_MESSAGES = {
  TITLE_REQUIRED: 'タイトルを入力してください',
  CONTENT_REQUIRED: 'プロンプト内容を入力してください',
  PROMPTS_REQUIRED: 'プロンプトを選択してください',
  API_KEY_REQUIRED: 'APIキーを入力してください',
  API_KEY_TOO_SHORT: 'APIキーが短すぎます。有効なAPIキーを入力してください。',
  TAB_NOT_FOUND: 'アクティブなタブが見つかりません',
  CONTENT_EXTRACTION_FAILED: 'コンテンツの抽出に失敗しました',
  CLIPBOARD_COPY_FAILED: 'クリップボードへのコピーに失敗しました',
} as const;

export interface ValidationResult {
  isValid: boolean;
  message?: string;
}

export function validatePromptTitle(title: string): ValidationResult {
  if (!title.trim()) {
    return {
      isValid: false,
      message: VALIDATION_MESSAGES.TITLE_REQUIRED,
    };
  }
  return { isValid: true };
}

export function validatePromptContent(content: string): ValidationResult {
  if (!content.trim()) {
    return {
      isValid: false,
      message: VALIDATION_MESSAGES.CONTENT_REQUIRED,
    };
  }
  return { isValid: true };
}

export function validateSelectedPrompts(prompts: any[]): ValidationResult {
  if (prompts.length === 0) {
    return {
      isValid: false,
      message: VALIDATION_MESSAGES.PROMPTS_REQUIRED,
    };
  }
  return { isValid: true };
}

export function validateApiKey(apiKey: string): ValidationResult {
  if (!apiKey.trim()) {
    return {
      isValid: false,
      message: VALIDATION_MESSAGES.API_KEY_REQUIRED,
    };
  }

  if (apiKey.length < 10) {
    return {
      isValid: false,
      message: VALIDATION_MESSAGES.API_KEY_TOO_SHORT,
    };
  }

  return { isValid: true };
}
