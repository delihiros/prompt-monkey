import { useState, useCallback } from 'react';
import { PageData } from '@/types';

export interface UseContentExtractorReturn {
  pageData: PageData | null;
  loading: boolean;
  error: string | null;
  extractContent: () => Promise<void>;
  copyToClipboard: (content: string) => Promise<void>;
  downloadContent: (content: string, title: string) => void;
}

export function useContentExtractor(): UseContentExtractorReturn {
  const [pageData, setPageData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const extractContent = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (!tab.id) {
        throw new Error('アクティブなタブが見つかりません');
      }

      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'getPageContent',
      });

      if (response.error) {
        throw new Error(response.error);
      }

      setPageData(response);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'コンテンツの抽出に失敗しました';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const copyToClipboard = useCallback(async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
    } catch (err) {
      console.error('クリップボードへのコピーに失敗しました:', err);
      throw new Error('クリップボードへのコピーに失敗しました');
    }
  }, []);

  const downloadContent = useCallback((content: string, title: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  return {
    pageData,
    loading,
    error,
    extractContent,
    copyToClipboard,
    downloadContent,
  };
}
