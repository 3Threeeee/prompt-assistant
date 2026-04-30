import { storage } from './utils/storage';

// 初始化默认数据
async function initializeData() {
  const existingPrompts = await storage.getPrompts();

  if (existingPrompts.length === 0) {
    console.log('prompt小助手: 初始化默认数据');

    await chrome.storage.local.set({
      promptflow_initialized: true,
      promptflow_version: '1.0.0',
    });
  }
}

// 扩展安装/更新时触发
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('prompt小助手: 首次安装');
    initializeData();
  } else if (details.reason === 'update') {
    console.log('prompt小助手: 更新到新版本');
  }
});

// 监听来自 content script 和 popup 的消息
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  (async () => {
    try {
      switch (request.type) {
        case 'GET_PROMPTS':
          const prompts = await storage.getPrompts();
          sendResponse({ success: true, data: prompts });
          break;

        case 'SAVE_PROMPT':
          await storage.savePrompt(request.payload);
          sendResponse({ success: true });
          break;

        case 'DELETE_PROMPT':
          await storage.deletePrompt(request.payload);
          sendResponse({ success: true });
          break;

        case 'COPY_TO_CLIPBOARD':
          await navigator.clipboard.writeText(request.payload);
          sendResponse({ success: true });
          break;

        default:
          sendResponse({ success: false, error: '未知消息类型' });
      }
    } catch (error) {
      console.error('prompt小助手 Background Error:', error);
      sendResponse({ success: false, error: (error as Error).message });
    }
  })();

  return true; // 保持消息通道开放
});

// 监听快捷键
chrome.commands.onCommand.addListener((command) => {
  if (command === 'open_popup') {
    chrome.action.openPopup();
  }
});

console.log('prompt小助手: Background script loaded');
