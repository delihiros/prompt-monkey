import { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { RefreshCw, Settings, FileText, ArrowDown } from 'lucide-react';
import SettingsPage from './SettingsPage';
import PromptsPage from './PromptsPage';
import EditableContentCard from '@/components/ui/editable-content-card';
import { PageType, Prompt } from '@/types';
import { useContentExtractor } from '@/hooks/useContentExtractor';
import { usePromptManager } from '@/hooks/usePromptManager';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageType>('home');
  const [editedContent, setEditedContent] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [executionResults, setExecutionResults] = useState<
    Array<{ id: string; prompt: Prompt; result: string; timestamp: Date }>
  >([]);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [latestResultId, setLatestResultId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    pageData,
    loading,
    error,
    extractContent,
    copyToClipboard,
    downloadContent,
  } = useContentExtractor();

  const { getSortedPrompts, incrementUseCount } = usePromptManager();

  const handleCopyToClipboard = async () => {
    if (!pageData) return;

    try {
      await copyToClipboard(editedContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('クリップボードへのコピーに失敗しました:', err);
    }
  };

  const handleDownloadContent = () => {
    if (!pageData) return;
    downloadContent(editedContent, pageData.title);
  };

  const handleResultCreated = (result: {
    id: string;
    prompt: Prompt;
    result: string;
    timestamp: Date;
  }) => {
    setExecutionResults(prev => [...prev, result]);
    setLatestResultId(result.id);
    setShowScrollButton(true);

    // 3秒後にスクロールボタンを非表示にする
    setTimeout(() => {
      setShowScrollButton(false);
    }, 3000);
  };

  const handlePromptExecuted = async (promptId: string) => {
    try {
      await incrementUseCount(promptId);
    } catch (err) {
      console.error('使用回数の更新に失敗しました:', err);
    }
  };

  const scrollToLatestResult = () => {
    if (latestResultId && containerRef.current) {
      const resultElement = document.getElementById(`result-${latestResultId}`);
      if (resultElement) {
        resultElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    }
  };

  const handleContentChange = (value: string) => {
    setEditedContent(value);
  };

  useEffect(() => {
    // 初回読み込み時にコンテンツを抽出
    if (currentPage === 'home') {
      extractContent();
    }
  }, [currentPage, extractContent]);

  // ページデータが更新されたときに編集コンテンツを初期化
  useEffect(() => {
    if (pageData) {
      setEditedContent(pageData.content);
    }
  }, [pageData]);

  if (currentPage === 'settings') {
    return <SettingsPage onBack={() => setCurrentPage('home')} />;
  }

  if (currentPage === 'prompts') {
    return <PromptsPage onBack={() => setCurrentPage('home')} />;
  }

  return (
    <div className="p-4 space-y-4" ref={containerRef}>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Prompt Monkey</h1>
        <div className="flex space-x-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage('settings')}
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>設定</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage('prompts')}
                >
                  <FileText className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>プロンプト管理</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={extractContent}
                  disabled={loading}
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>コンテンツを再抽出</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <p>コンテンツを抽出中...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {pageData && !loading && (
        <>
          <div id="original-content-card">
            <EditableContentCard
              content={editedContent}
              onContentChange={handleContentChange}
              onCopy={handleCopyToClipboard}
              onDownload={handleDownloadContent}
              prompts={getSortedPrompts()}
              copied={copied}
              showDownloadButton={true}
              showPromptButton={true}
              onResultCreated={handleResultCreated}
              onPromptExecuted={handlePromptExecuted}
              title="元のコンテンツ"
            />
          </div>

          {/* 実行結果の表示 */}
          {executionResults.map(execution => (
            <div key={execution.id} id={`result-${execution.id}`}>
              <EditableContentCard
                content={execution.result}
                onContentChange={() => {}} // 読み取り専用
                onCopy={handleCopyToClipboard}
                onDownload={handleDownloadContent}
                prompts={getSortedPrompts()}
                copied={copied}
                showDownloadButton={true}
                showPromptButton={true}
                placeholder="実行結果がここに表示されます..."
                minHeight="min-h-[200px]"
                className="mt-4"
                isResultCard={true}
                onResultCreated={handleResultCreated}
                onPromptExecuted={handlePromptExecuted}
                showBackToOriginalLink={true}
                title={execution.prompt.title}
                displayMode={
                  execution.prompt.outputFormat === 'markdown'
                    ? 'markdown'
                    : 'text'
                }
              />
            </div>
          ))}

          {/* 実行中のローディング表示 */}
          {/* {isExecuting && executingPrompt && ( // This state was removed, so this block is removed
            <Card className="mt-4">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <div>
                    <p>プロンプト「{executingPrompt.title}」を実行中...</p>
                    {executingStep && executingPrompt.type === 'chain' && (
                      <p className="text-sm text-muted-foreground">
                        ステップ {executingStep.current}/{executingStep.total}: 「{executingStep.promptTitle}」
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )} */}
        </>
      )}

      {/* スクロールボタン */}
      {showScrollButton && (
        <div className="fixed bottom-4 right-4 z-50">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="default"
                  size="icon"
                  onClick={scrollToLatestResult}
                  className="shadow-lg"
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>最新の結果にスクロール</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}
    </div>
  );
}
