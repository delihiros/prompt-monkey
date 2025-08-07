export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString('ja-JP');
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatCharacterCount(count: number): string {
  return count.toLocaleString();
}

export function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

export function getOutputFormatLabel(format: 'markdown' | 'plain'): string {
  return format === 'markdown' ? 'Markdown' : 'プレーンテキスト';
}
