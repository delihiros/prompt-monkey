/// <reference types="chrome"/>

declare function defineContentScript(config: any): any;

import { ContentScriptMessage } from '@/types';

export default defineContentScript({
  matches: ['<all_urls>'],
  main() {
    console.log('Prompt Monkey content script loaded');

    chrome.runtime.onMessage.addListener(
      (request: ContentScriptMessage, sender: any, sendResponse: any) => {
        console.log('Content script received message:', request);

        if (request.action === 'getPageContent') {
          console.log('Getting page content...');

          getPageContent()
            .then(pageData => {
              console.log('Page content extracted:', pageData);
              sendResponse(pageData);
            })
            .catch(error => {
              console.error('Failed to extract page content:', error);
              sendResponse({ error: error.message });
            });

          return true;
        }
      }
    );
  },
});

const CONSTANTS = {
  LOG_PREFIX: 'Content script',
  PDF: {
    SELECTORS: [
      'embed[type="application/pdf"]',
      'object[type="application/pdf"]',
      'iframe[src*=".pdf"]',
      '#viewer',
      '.pdf-viewer',
      '[data-pdf-viewer]',
    ],
    CONTENT_SELECTORS: [
      'article',
      'main',
      '.content',
      '.post-content',
      '.entry-content',
      '.article-content',
      '#content',
      '.main-content',
    ],
  },
  URLS: {
    PDFJS_MAIN: 'pdf.min.mjs',
    PDFJS_WORKER: 'pdf.worker.min.mjs',
  },
};

/**
 * ページの内容を取得
 */
async function getPageContent() {
  try {
    const isPDF = isPDFPage();
    console.log('Page type:', isPDF ? 'PDF' : 'Web page');

    if (isPDF) {
      console.log('PDF page detected, extracting PDF content...');
      return await getPDFContent();
    } else {
      console.log('Web page detected, extracting web content...');
      return getWebPageContent();
    }
  } catch (error) {
    console.error('Failed to get page content:', error);
    throw error;
  }
}

/**
 * PDFページかどうかを判定
 */
function isPDFPage(): boolean {
  const url = window.location.href.toLowerCase();
  if (url.endsWith('.pdf') || url.includes('.pdf')) {
    console.log('PDF detected from URL:', url);
    return true;
  }

  const contentType = document.contentType || '';
  if (contentType.includes('application/pdf')) {
    console.log('PDF detected from Content-Type:', contentType);
    return true;
  }

  for (const selector of CONSTANTS.PDF.SELECTORS) {
    const element = document.querySelector(selector);
    if (element) {
      console.log('PDF viewer detected:', selector);
      return true;
    }
  }

  return false;
}

/**
 * PDFコンテンツを取得
 */
async function getPDFContent() {
  const url = window.location.href;
  console.log('PDF URL:', url);

  if (url.startsWith('chrome://') || url.startsWith('chrome-extension://')) {
    console.log('Chrome PDF viewer detected');
    const pdfUrl = getPDFUrlFromViewer();
    if (pdfUrl) {
      console.log('PDF URL from viewer:', pdfUrl);
      return await extractPDFContent(pdfUrl);
    }
  }

  console.log('Processing PDF directly from URL');
  return await extractPDFContent(url);
}

/**
 * ChromeのPDFビューアーからPDFファイルのURLを取得
 */
function getPDFUrlFromViewer(): string | null {
  const iframes = document.querySelectorAll('iframe');
  for (const iframe of iframes) {
    const src = iframe.src;
    if (src && src.toLowerCase().includes('.pdf')) {
      console.log('PDF URL from iframe:', src);
      return src;
    }
  }

  const links = document.querySelectorAll('a[href*=".pdf"]');
  if (links.length > 0) {
    const link = links[0] as HTMLAnchorElement;
    console.log('PDF URL from link:', link.href);
    return link.href;
  }

  console.warn('Could not get PDF URL from viewer');
  return null;
}

/**
 * PDFの内容を抽出
 */
async function extractPDFContent(url: string) {
  try {
    console.log('Initializing PDF.js library...');

    const pdfjsLib = await import(
      chrome.runtime.getURL(CONSTANTS.URLS.PDFJS_MAIN)
    );

    pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL(
      CONSTANTS.URLS.PDFJS_WORKER
    );

    console.log('PDF.js library initialized successfully');

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `Failed to fetch PDF: ${response.status} ${response.statusText}`
      );
    }

    const arrayBuffer = await response.arrayBuffer();

    // PDFを読み込み
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    let fullText = '';

    // 各ページのテキストを抽出
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      // テキストアイテムを結合
      const pageText = textContent.items.map((item: any) => item.str).join(' ');

      fullText += pageText + '\n';
    }

    return {
      title: document.title || 'PDF Document',
      content: fullText.trim(),
      url: url,
      type: 'pdf',
    };
  } catch (error: any) {
    console.error('PDF extraction failed:', error);
    throw new Error(`Failed to extract PDF content: ${error.message}`);
  }
}

/**
 * ウェブページの内容を取得
 */
function getWebPageContent() {
  const title = document.title;
  const content = extractMainContent();

  return {
    title: title,
    content: content,
    url: window.location.href,
    type: 'webpage',
  };
}

/**
 * メインコンテンツを抽出
 */
function extractMainContent(): string {
  let mainElement: Element | null = null;

  // 優先順位でコンテンツを取得
  for (const selector of CONSTANTS.PDF.CONTENT_SELECTORS) {
    mainElement = document.querySelector(selector);
    if (mainElement) {
      console.log('Main element found:', selector);
      break;
    }
  }

  // メイン要素が見つからない場合は body を使用
  if (!mainElement) {
    console.log('No main element found, using body');
    mainElement = document.body;
  }

  // テキストコンテンツを抽出
  let content =
    mainElement.textContent || (mainElement as HTMLElement).innerText || '';

  // 不要な空白を削除
  content = content.replace(/\s+/g, ' ').trim();

  return content;
}
