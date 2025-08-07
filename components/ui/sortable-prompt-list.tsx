import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GripVertical, X } from 'lucide-react';
import { TextPrompt } from '@/types';

interface SortablePromptItemProps {
  prompt: TextPrompt;
  onRemove: (id: string) => void;
}

function SortablePromptItem({ prompt, onRemove }: SortablePromptItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: prompt.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="mb-2">
      <Card className={`${isDragging ? 'shadow-lg' : ''}`}>
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="icon"
                className="cursor-grab active:cursor-grabbing"
                {...attributes}
                {...listeners}
              >
                <GripVertical className="h-4 w-4" />
              </Button>
              <div className="flex-1">
                <h4 className="font-medium text-sm">{prompt.title}</h4>
                <p className="text-xs text-muted-foreground">
                  {prompt.content.substring(0, 100)}...
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onRemove(prompt.id)}
              className="text-destructive hover:text-destructive"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface SortablePromptListProps {
  selectedPrompts: TextPrompt[];
  onPromptsChange: (prompts: TextPrompt[]) => void;
  availablePrompts: TextPrompt[];
  onAddPrompt: (prompt: TextPrompt) => void;
}

export default function SortablePromptList({
  selectedPrompts,
  onPromptsChange,
  availablePrompts,
  onAddPrompt,
}: SortablePromptListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = selectedPrompts.findIndex(p => p.id === active.id);
      const newIndex = selectedPrompts.findIndex(p => p.id === over?.id);

      const newPrompts = arrayMove(selectedPrompts, oldIndex, newIndex);
      onPromptsChange(newPrompts);
    }
  };

  const handleRemovePrompt = (id: string) => {
    const newPrompts = selectedPrompts.filter(p => p.id !== id);
    onPromptsChange(newPrompts);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium">選択されたプロンプト</label>
        {selectedPrompts.length === 0 ? (
          <div className="p-4 border-2 border-dashed border-muted-foreground/25 rounded-lg text-center">
            <p className="text-sm text-muted-foreground">
              プロンプトを選択してください
            </p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={selectedPrompts.map(p => p.id)}
              strategy={verticalListSortingStrategy}
            >
              {selectedPrompts.map(prompt => (
                <SortablePromptItem
                  key={prompt.id}
                  prompt={prompt}
                  onRemove={handleRemovePrompt}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">利用可能なプロンプト</label>
        <div className="max-h-60 overflow-y-auto space-y-2">
          {availablePrompts
            .filter(p => !selectedPrompts.find(sp => sp.id === p.id))
            .map(prompt => (
              <Card
                key={prompt.id}
                className="cursor-pointer hover:bg-accent transition-colors"
                onClick={() => onAddPrompt(prompt)}
              >
                <CardContent className="p-3">
                  <h4 className="font-medium text-sm">{prompt.title}</h4>
                  <p className="text-xs text-muted-foreground">
                    {prompt.content.substring(0, 100)}...
                  </p>
                </CardContent>
              </Card>
            ))}
        </div>
      </div>
    </div>
  );
}
