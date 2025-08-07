import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Copy,
  Download,
  Play,
  RefreshCw,
  ArrowUp,
  Eye,
  FileText,
} from 'lucide-react';
import { formatCharacterCount } from '@/utils/format';
import PromptSelectorModal from './prompt-selector-modal';
import { Prompt } from '@/types';
import { GeminiClient } from '@/lib/gemini-client';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export interface EditableContentCardProps {
  content: string;
  onContentChange: (content: string) => void;
  onCopy?: () => void;
  onDownload?: () => void;
  prompts?: Prompt[];
  copied?: boolean;
  placeholder?: string;
  minHeight?: string;

  showCopyButton?: boolean;
  showDownloadButton?: boolean;
  showPromptButton?: boolean;
  isLoading?: boolean;
  className?: string;
  isResultCard?: boolean;
  onResultCreated?: (result: {
    id: string;
    prompt: Prompt;
    result: string;
    timestamp: Date;
  }) => void;
  showBackToOriginalLink?: boolean;
  title?: string;
  onPromptExecuted?: (promptId: string) => void;
  displayMode?: 'text' | 'markdown';
}

export default function EditableContentCard({
  content,
  onContentChange,
  onCopy,
  onDownload,
  prompts,
  copied = false,
  placeholder = 'コンテンツがここに表示されます...',
  minHeight = 'min-h-[300px]',

  showCopyButton = true,
  showDownloadButton = false,
  showPromptButton = false,
  isLoading = false,
  className = '',
  onResultCreated,
  showBackToOriginalLink = false,
  title,
  onPromptExecuted,
  displayMode = 'text',
}: EditableContentCardProps) {
  const [isPromptSelectorOpen, setIsPromptSelectorOpen] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executingPrompt, setExecutingPrompt] = useState<Prompt | null>(null);
  const [executingStep, setExecutingStep] = useState<{
    current: number;
    total: number;
    promptTitle: string;
  } | null>(null);
  const [currentDisplayMode, setCurrentDisplayMode] = useState<
    'text' | 'markdown'
  >(displayMode);

  useEffect(() => {
    setCurrentDisplayMode(displayMode);
  }, [displayMode]);
  const geminiClient = new GeminiClient();

  const scrollToOriginalCard = () => {
    const originalCard = document.getElementById('original-content-card');
    if (originalCard) {
      originalCard.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  const handleExecutePrompt = async (prompt: Prompt, content: string) => {
    setIsExecuting(true);
    setExecutingPrompt(prompt);
    const newResultId = Date.now().toString();

    try {
      let finalResult = '';

      if (prompt.type === 'text') {
        const response = await geminiClient.executePrompt(
          prompt.content,
          content
        );

        if (response.success && response.content) {
          finalResult = response.content;
        } else {
          const errorMessage = response.error || '不明なエラーが発生しました';
          finalResult = `エラー: ${errorMessage}`;
        }
      } else {
        const textPrompts =
          (prompts?.filter(p => p.type === 'text') as any[]) || [];
        let currentInput = content;

        for (let i = 0; i < prompt.promptIds.length; i++) {
          const promptId = prompt.promptIds[i];
          const linkedPrompt = textPrompts.find(p => p.id === promptId);

          if (!linkedPrompt) {
            console.warn(`プロンプトID ${promptId} が見つかりません`);
            continue;
          }

          setExecutingStep({
            current: i + 1,
            total: prompt.promptIds.length,
            promptTitle: linkedPrompt.title,
          });

          const response = await geminiClient.executePrompt(
            linkedPrompt.content,
            currentInput
          );

          if (response.success && response.content) {
            currentInput = response.content;
            finalResult = response.content;
          } else {
            const errorMessage = response.error || '不明なエラーが発生しました';
            finalResult = `エラー: ${errorMessage}`;
            break;
          }
        }
      }

      const result = {
        id: newResultId,
        prompt,
        result: finalResult,
        timestamp: new Date(),
      };

      if (onPromptExecuted) {
        onPromptExecuted(prompt.id);
      }

      if (onResultCreated) {
        onResultCreated(result);
      }
    } catch (err) {
      console.error('プロンプト実行中にエラーが発生しました:', err);
      const errorMessage =
        err instanceof Error ? err.message : '不明なエラーが発生しました';

      const result = {
        id: newResultId,
        prompt,
        result: `エラー: ${errorMessage}`,
        timestamp: new Date(),
      };

      if (onResultCreated) {
        onResultCreated(result);
      }
    } finally {
      setIsExecuting(false);
      setExecutingPrompt(null);
      setExecutingStep(null);
    }
  };

  return (
    <Card className={className}>
      {title && (
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between pt-4">
          <p className="text-sm text-muted-foreground">
            文字数: {formatCharacterCount(content.length)}
          </p>
          <div className="flex space-x-2">
            {showCopyButton && onCopy && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={onCopy}
                      disabled={isLoading || isExecuting}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      {copied ? 'コピーしました！' : 'クリップボードにコピー'}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {showDownloadButton && onDownload && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={onDownload}
                      disabled={isLoading || isExecuting}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>ファイルをダウンロード</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {showPromptButton && prompts && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setIsPromptSelectorOpen(true)}
                      disabled={isLoading || isExecuting}
                      className="bg-green-600 hover:bg-green-700 text-white border-green-600 hover:border-green-700"
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>プロンプトを実行</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {showBackToOriginalLink && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={scrollToOriginalCard}
                      disabled={isLoading || isExecuting}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>元のカードに戻る</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() =>
                      setCurrentDisplayMode(
                        currentDisplayMode === 'text' ? 'markdown' : 'text'
                      )
                    }
                    disabled={isLoading || isExecuting}
                  >
                    {currentDisplayMode === 'text' ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    {currentDisplayMode === 'text'
                      ? 'Markdown表示'
                      : 'プレーンテキスト表示'}
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
        {isLoading || isExecuting ? (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center space-x-2">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <div>
                <p className="text-sm text-muted-foreground">
                  {isExecuting && executingPrompt
                    ? 'プロンプト実行中...'
                    : '処理中...'}
                </p>
                {isExecuting &&
                  executingStep &&
                  executingPrompt?.type === 'chain' && (
                    <p className="text-xs text-muted-foreground">
                      ステップ {executingStep.current}/{executingStep.total}: 「
                      {executingStep.promptTitle}」
                    </p>
                  )}
              </div>
            </div>
          </div>
        ) : currentDisplayMode === 'markdown' ? (
          <div
            className={`${minHeight} border rounded-md p-3 bg-background overflow-y-auto prose prose-sm max-w-none dark:prose-invert`}
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </div>
        ) : (
          <Textarea
            value={content}
            onChange={e => onContentChange(e.target.value)}
            className={`${minHeight} resize-none`}
            placeholder={placeholder}
            disabled={isLoading || isExecuting}
          />
        )}
      </CardContent>
      {isPromptSelectorOpen && prompts && (
        <PromptSelectorModal
          isOpen={isPromptSelectorOpen}
          onClose={() => setIsPromptSelectorOpen(false)}
          prompts={prompts}
          onExecutePrompt={handleExecutePrompt}
          currentContent={content}
        />
      )}
    </Card>
  );
}
