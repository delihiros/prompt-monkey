import { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  FileText,
  Link,
  Type,
  FileCode,
  Save,
  X,
  Search,
  Star,
} from 'lucide-react';
import { Prompt, TextPrompt, ChainPrompt, PromptsPageProps } from '@/types';
import { usePromptManager } from '@/hooks/usePromptManager';
import SortablePromptList from '@/components/ui/sortable-prompt-list';
import {
  validatePromptTitle,
  validatePromptContent,
  validateSelectedPrompts,
} from '@/utils/validation';
import { formatDate, getOutputFormatLabel, truncateText } from '@/utils/format';

type PromptType = 'text' | 'chain';
type OutputFormat = 'markdown' | 'plain';
type EditMode = 'create' | 'edit' | null;

export default function PromptsPage({ onBack }: PromptsPageProps) {
  const [editMode, setEditMode] = useState<EditMode>(null);
  const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null);
  const [promptType, setPromptType] = useState<PromptType>('text');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('plain');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedPrompts, setSelectedPrompts] = useState<TextPrompt[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const {
    getSortedPrompts,
    isLoading,
    error,
    createTextPrompt,
    createChainPrompt,
    updatePrompt,
    deletePrompt,
    toggleFavorite,
  } = usePromptManager();

  // 検索フィルタリング
  const filteredPrompts = useMemo(() => {
    const sortedPrompts = getSortedPrompts();

    if (!searchQuery.trim()) {
      return sortedPrompts;
    }

    const searchQueryLower = searchQuery.toLowerCase();
    return sortedPrompts.filter(prompt => {
      // タイトルで検索
      if (prompt.title.toLowerCase().includes(searchQueryLower)) return true;

      // テキストプロンプトの場合、内容でも検索
      if (
        prompt.type === 'text' &&
        prompt.content.toLowerCase().includes(searchQueryLower)
      )
        return true;

      // チェーンプロンプトの場合、含まれるプロンプトのタイトルでも検索
      if (prompt.type === 'chain') {
        return prompt.promptIds.some(promptId => {
          const linkedPrompt = sortedPrompts.find(p => p.id === promptId);
          return linkedPrompt?.title.toLowerCase().includes(searchQueryLower);
        });
      }

      return false;
    });
  }, [getSortedPrompts, searchQuery]);

  const handleCreatePrompt = () => {
    setEditMode('create');
    setEditingPrompt(null);
    setTitle('');
    setContent('');
    setSelectedPrompts([]);
    setPromptType('text');
    setOutputFormat('plain');
  };

  const handleEditPrompt = (prompt: Prompt) => {
    setEditMode('edit');
    setEditingPrompt(prompt);
    setTitle(prompt.title);
    setPromptType(prompt.type);

    if (prompt.type === 'text') {
      setContent(prompt.content);
      setOutputFormat(prompt.outputFormat);
    } else {
      // チェーンプロンプトの場合、選択されたプロンプトを復元
      const textPrompts = getSortedPrompts().filter(
        p => p.type === 'text'
      ) as TextPrompt[];
      const selectedTextPrompts = textPrompts.filter(p =>
        prompt.promptIds.includes(p.id)
      );
      setSelectedPrompts(selectedTextPrompts);

      // チェーンプロンプトの場合、最後のプロンプトのoutputFormatを自動設定
      if (selectedTextPrompts.length > 0) {
        const lastPrompt = selectedTextPrompts[selectedTextPrompts.length - 1];
        setOutputFormat(lastPrompt.outputFormat);
      } else {
        setOutputFormat(prompt.outputFormat);
      }
    }
  };

  const handleDeletePrompt = async (id: string) => {
    if (confirm('このプロンプトを削除しますか？')) {
      try {
        await deletePrompt(id);
      } catch (error) {
        console.error('プロンプトの削除に失敗しました:', error);
      }
    }
  };

  const handleSavePrompt = async () => {
    // バリデーション
    const titleValidation = validatePromptTitle(title);
    if (!titleValidation.isValid) {
      alert(titleValidation.message);
      return;
    }

    if (promptType === 'text') {
      const contentValidation = validatePromptContent(content);
      if (!contentValidation.isValid) {
        alert(contentValidation.message);
        return;
      }
    } else {
      const promptsValidation = validateSelectedPrompts(selectedPrompts);
      if (!promptsValidation.isValid) {
        alert(promptsValidation.message);
        return;
      }
    }

    try {
      if (editMode === 'create') {
        if (promptType === 'text') {
          await createTextPrompt(title, content, outputFormat);
        } else {
          const promptIds = selectedPrompts.map(p => p.id);
          await createChainPrompt(title, promptIds, outputFormat);
        }
      } else if (editMode === 'edit' && editingPrompt) {
        if (promptType === 'text') {
          await updatePrompt(editingPrompt.id, {
            title,
            content,
            outputFormat,
          } as TextPrompt);
        } else {
          const promptIds = selectedPrompts.map(p => p.id);
          await updatePrompt(editingPrompt.id, {
            title,
            promptIds,
            outputFormat,
          } as ChainPrompt);
        }
      }

      handleCancelEdit();
    } catch (error) {
      console.error('プロンプトの保存に失敗しました:', error);
    }
  };

  const handleCancelEdit = () => {
    setEditMode(null);
    setEditingPrompt(null);
    setTitle('');
    setContent('');
    setSelectedPrompts([]);
    setOutputFormat('plain');
  };

  const handleAddPrompt = (prompt: TextPrompt) => {
    setSelectedPrompts(prev => [...prev, prompt]);
  };

  const handlePromptsChange = (prompts: TextPrompt[]) => {
    setSelectedPrompts(prompts);

    // チェーンプロンプトの場合、最後のプロンプトのoutputFormatを自動設定
    if (promptType === 'chain' && prompts.length > 0) {
      const lastPrompt = prompts[prompts.length - 1];
      setOutputFormat(lastPrompt.outputFormat);
    }
  };

  const handleToggleFavorite = async (id: string) => {
    try {
      await toggleFavorite(id);
    } catch (error) {
      console.error('お気に入りの切り替えに失敗しました:', error);
    }
  };

  const textPrompts = getSortedPrompts().filter(
    p => p.type === 'text'
  ) as TextPrompt[];

  if (editMode) {
    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="icon" onClick={handleCancelEdit}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-xl font-bold">
              {editMode === 'create' ? '新しいプロンプト' : 'プロンプトを編集'}
            </h1>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={handleCancelEdit}>
              <X className="h-4 w-4 mr-2" />
              キャンセル
            </Button>
            <Button onClick={handleSavePrompt}>
              <Save className="h-4 w-4 mr-2" />
              保存
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>プロンプト設定</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">タイトル</label>
              <Input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="プロンプトのタイトルを入力"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">タイプ</label>
              <div className="flex space-x-2">
                <Button
                  variant={promptType === 'text' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPromptType('text')}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  テキスト
                </Button>
                <Button
                  variant={promptType === 'chain' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setPromptType('chain');
                    // チェーンプロンプトに変更時、選択されたプロンプトがある場合は最後のプロンプトのoutputFormatを設定
                    if (selectedPrompts.length > 0) {
                      const lastPrompt =
                        selectedPrompts[selectedPrompts.length - 1];
                      setOutputFormat(lastPrompt.outputFormat);
                    }
                  }}
                >
                  <Link className="h-4 w-4 mr-2" />
                  チェーン
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                出力フォーマット
                {promptType === 'chain' && (
                  <span className="text-xs text-muted-foreground ml-2">
                    (最後のプロンプトに自動設定)
                  </span>
                )}
              </label>
              <div className="flex space-x-2">
                <Button
                  variant={outputFormat === 'plain' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() =>
                    promptType === 'text' && setOutputFormat('plain')
                  }
                  disabled={promptType === 'chain'}
                >
                  <Type className="h-4 w-4 mr-2" />
                  プレーンテキスト
                </Button>
                <Button
                  variant={outputFormat === 'markdown' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() =>
                    promptType === 'text' && setOutputFormat('markdown')
                  }
                  disabled={promptType === 'chain'}
                >
                  <FileCode className="h-4 w-4 mr-2" />
                  Markdown
                </Button>
              </div>
            </div>

            {promptType === 'text' ? (
              <div className="space-y-2">
                <label className="text-sm font-medium">プロンプト内容</label>
                <Textarea
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder="プロンプトの内容を入力してください"
                  className="min-h-[200px]"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  プロンプトを選択・並び替え
                </label>
                <SortablePromptList
                  selectedPrompts={selectedPrompts}
                  onPromptsChange={handlePromptsChange}
                  availablePrompts={textPrompts}
                  onAddPrompt={handleAddPrompt}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-xl font-bold">プロンプト管理</h1>
        </div>
        <Button onClick={handleCreatePrompt}>
          <Plus className="h-4 w-4 mr-2" />
          新しいプロンプト
        </Button>
      </div>

      {/* 検索バー */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="プロンプトを検索..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="pt-6">
            <p>読み込み中...</p>
          </CardContent>
        </Card>
      ) : filteredPrompts.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              {searchQuery
                ? '検索結果がありません。'
                : 'プロンプトがありません。新しいプロンプトを作成してください。'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {filteredPrompts.map(prompt => (
            <Card key={prompt.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {prompt.type === 'text' ? (
                      <FileText className="h-4 w-4 text-blue-500" />
                    ) : (
                      <Link className="h-4 w-4 text-green-500" />
                    )}
                    <div>
                      <CardTitle className="text-base">
                        {prompt.title}
                      </CardTitle>
                      <CardDescription>
                        {prompt.type === 'text'
                          ? 'テキストプロンプト'
                          : 'チェーンプロンプト'}
                        {' • '}
                        {getOutputFormatLabel(prompt.outputFormat)}
                        {' • '}
                        {formatDate(prompt.createdAt)}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleToggleFavorite(prompt.id)}
                          >
                            <Star
                              className={`h-4 w-4 ${prompt.isFavorite ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`}
                            />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>
                            {prompt.isFavorite
                              ? 'お気に入りから削除'
                              : 'お気に入りに追加'}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleEditPrompt(prompt)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>編集</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleDeletePrompt(prompt.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>削除</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {prompt.type === 'text' ? (
                  <p className="text-sm text-muted-foreground">
                    {truncateText(prompt.content, 200)}
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      含まれるプロンプト: {prompt.promptIds.length}個
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {prompt.promptIds.map((promptId, index) => {
                        const linkedPrompt = getSortedPrompts().find(
                          p => p.id === promptId
                        );
                        return (
                          <span
                            key={promptId}
                            className="px-2 py-1 text-xs bg-secondary rounded flex items-center space-x-1"
                          >
                            <span className="text-muted-foreground">
                              {index + 1}.
                            </span>
                            <span>
                              {linkedPrompt?.title || '不明なプロンプト'}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
