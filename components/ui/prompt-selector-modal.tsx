import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Play, X, FileText, Link, Star } from 'lucide-react';
import { Prompt } from '@/types';
import { formatDate, getOutputFormatLabel, truncateText } from '@/utils/format';

export interface PromptSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  prompts: Prompt[];
  onExecutePrompt: (prompt: Prompt, content: string) => void;
  currentContent: string;
}

export default function PromptSelectorModal({
  isOpen,
  onClose,
  prompts,
  onExecutePrompt,
  currentContent,
}: PromptSelectorModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);

  if (!isOpen) return null;

  const filteredPrompts = prompts.filter(prompt => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      prompt.title.toLowerCase().includes(query) ||
      (prompt.type === 'text' && prompt.content.toLowerCase().includes(query))
    );
  });

  const handleExecutePrompt = () => {
    if (selectedPrompt) {
      onExecutePrompt(selectedPrompt, currentContent);
      onClose();
      setSelectedPrompt(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-background rounded-lg shadow-lg w-full max-w-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">プロンプトを選択</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-4 space-y-4">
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

          {/* プロンプト一覧 */}
          <div className="max-h-[400px] overflow-y-auto space-y-2">
            {filteredPrompts.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">
                {searchQuery
                  ? '検索結果がありません。'
                  : 'プロンプトがありません。'}
              </p>
            ) : (
              filteredPrompts.map(prompt => (
                <Card
                  key={prompt.id}
                  className={`cursor-pointer transition-colors ${
                    selectedPrompt?.id === prompt.id
                      ? 'border-primary bg-primary/5'
                      : 'hover:bg-muted/50'
                  }`}
                  onClick={() => setSelectedPrompt(prompt)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2 flex-1">
                        {prompt.isFavorite && (
                          <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                        )}
                        {prompt.type === 'text' ? (
                          <FileText className="h-4 w-4 text-blue-500" />
                        ) : (
                          <Link className="h-4 w-4 text-green-500" />
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium truncate">
                            {prompt.title}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {prompt.type === 'text'
                              ? 'テキストプロンプト'
                              : 'チェーンプロンプト'}
                            {' • '}
                            {getOutputFormatLabel(prompt.outputFormat)}
                            {' • '}
                            {formatDate(prompt.createdAt)}
                          </p>
                          {prompt.type === 'text' && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {truncateText(prompt.content, 100)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* アクションボタン */}
        <div className="flex items-center justify-end space-x-2 p-4 border-t">
          <Button variant="outline" onClick={onClose}>
            キャンセル
          </Button>
          <Button 
            onClick={handleExecutePrompt} 
            disabled={!selectedPrompt}
            className="bg-green-600 hover:bg-green-700 text-white border-green-600 hover:border-green-700"
          >
            <Play className="h-4 w-4 mr-2" />
            プロンプトを実行
          </Button>
        </div>
      </div>
    </div>
  );
}
