// Content Script - 用于与页面交互

console.log('prompt小助手: Content script loaded');

// 监听来自 popup 的消息
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.type === 'INSERT_TEXT') {
    const activeElement = document.activeElement as HTMLElement;

    if (activeElement && (
      activeElement.tagName === 'TEXTAREA' ||
      activeElement.tagName === 'INPUT' ||
      (activeElement as HTMLElement).isContentEditable
    )) {
      if ((activeElement as HTMLElement).isContentEditable) {
        // 处理 contentEditable 元素
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          range.insertNode(document.createTextNode(request.text));
        }
      } else {
        // 处理 input 和 textarea
        const input = activeElement as HTMLInputElement;
        const start = input.selectionStart || 0;
        const end = input.selectionEnd || 0;
        const value = input.value;

        input.value = value.substring(0, start) + request.text + value.substring(end);
        input.selectionStart = input.selectionEnd = start + request.text.length;

        // 触发 input 事件
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }

      sendResponse({ success: true });
    } else {
      sendResponse({ success: false, error: '没有找到可输入的元素' });
    }
  }

  return true;
});

// 检测是否在 AI 聊天页面
const isAIPage = /(chat|kimi|claude|gpt|bard)/i.test(window.location.hostname);

if (isAIPage) {
  console.log('prompt小助手: 检测到 AI 页面');
  // 可以在这里添加页面特定的优化
}
