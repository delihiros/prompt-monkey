import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, CheckCircle, XCircle, ExternalLink } from 'lucide-react';
import { SettingsPageProps, STORAGE_KEYS } from '@/types';
import { validateApiKey } from '@/utils/validation';

export default function SettingsPage({ onBack }: SettingsPageProps) {
  const [apiKey, setApiKey] = useState('');
  const [isValid, setIsValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadApiKey();
  }, []);

  const loadApiKey = async () => {
    try {
      const result = await chrome.storage.local.get([
        STORAGE_KEYS.GEMINI_API_KEY,
      ]);
      const savedApiKey = result[STORAGE_KEYS.GEMINI_API_KEY];

      if (savedApiKey) {
        setApiKey(savedApiKey);
        setIsValid(true);
        setMessage('APIキーが設定されています');
      } else {
        setIsValid(false);
        setMessage('APIキーが設定されていません');
      }
    } catch (error) {
      console.error('APIキーの読み込みに失敗しました:', error);
      setIsValid(false);
      setMessage('APIキーの読み込みに失敗しました');
    }
  };

  const saveApiKey = async () => {
    const validation = validateApiKey(apiKey);
    if (!validation.isValid) {
      setMessage(validation.message || '');
      setIsValid(false);
      return;
    }

    setIsLoading(true);

    try {
      await chrome.storage.local.set({
        [STORAGE_KEYS.GEMINI_API_KEY]: apiKey.trim(),
      });
      setIsValid(true);
      setMessage(
        'APIキーが保存されました。実際の使用時に有効性が確認されます。'
      );

      // 3秒後にメッセージをクリア
      setTimeout(() => {
        setMessage('');
      }, 3000);
    } catch (error) {
      console.error('APIキーの保存に失敗しました:', error);
      setMessage('APIキーの保存に失敗しました');
      setIsValid(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      saveApiKey();
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center space-x-2">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-xl font-bold">設定</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Gemini APIキー</CardTitle>
          <CardDescription>
            Google Gemini APIを使用するために、APIキーを設定してください。
            <a
              href="https://ai.google.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center text-primary hover:underline ml-1"
            >
              APIキーを取得
              <ExternalLink className="h-3 w-3 ml-1" />
            </a>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Input
              type="password"
              placeholder="Gemini APIキーを入力してください"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full"
            />
            <Button
              onClick={saveApiKey}
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? '保存中...' : '保存'}
            </Button>
          </div>
          <div className="flex items-center space-x-2">
            {isValid ? (
              <CheckCircle className="h-4 w-4 text-green-500" />
            ) : (
              <XCircle className="h-4 w-4 text-red-500" />
            )}
            <span className="text-sm text-muted-foreground">{message}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>使用方法</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm">
            <li>Google AI StudioでAPIキーを取得</li>
            <li>上記の入力フィールドにAPIキーを入力</li>
            <li>「保存」ボタンをクリック</li>
            <li>メインページに戻ってコンテンツ抽出機能を使用</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
