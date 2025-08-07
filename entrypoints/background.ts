/// <reference types="chrome"/>

declare function defineBackground(config: any): any;

export default defineBackground({
  main() {
    console.log('Prompt Monkey background script loaded');

    chrome.action.onClicked.addListener(async (tab: chrome.tabs.Tab) => {
      console.log('Extension icon clicked');

      if (tab.id) {
        await chrome.sidePanel.open({ tabId: tab.id });
      }
    });
  },
});
