import { useState, useEffect } from 'react';
import {
  Wand2,
  CheckCircle,
  Save,
  Sparkles,
  Loader2,
  Send,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  Lightbulb,
  X,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import type { Prompt, AIConfig, CheckResult, UserSettings, FrameworkInfo } from '../types';
import { storage } from '../utils/storage';
import { polishPrompt, checkPrompt, generateId } from '../utils/ai';

const frameworkInfos: FrameworkInfo[] = [
  {
    id: 'crispe',
    name: 'CRISPE',
    description: '强调角色扮演与多轮对话',
    applicable: '适合需要AI扮演特定角色的场景',
    dimensions: ['Capacity and Role', 'Insight', 'Statement', 'Personality', 'Experiment'],
  },
  {
    id: 'costar',
    name: 'CO-STAR',
    description: '新加坡政府推广的结构化框架',
    applicable: '适合通用商业和内容创作场景',
    dimensions: ['Context', 'Objective', 'Style', 'Tone', 'Audience', 'Response'],
  },
  {
    id: 'icio',
    name: 'ICIO',
    description: '简洁高效的指令型框架',
    applicable: '适合编程、数据处理等技术场景',
    dimensions: ['Instruction', 'Context', 'Input', 'Output'],
  },
  {
    id: 'custom',
    name: '自定义',
    description: '使用你自己定义的检查清单',
    applicable: '适合有特定审查习惯的用户',
    dimensions: [],
  },
];

export function Workbench() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [aiConfig, setAiConfig] = useState<AIConfig | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isPolishing, setIsPolishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [recentPrompts, setRecentPrompts] = useState<Prompt[]>([]);

  // Check & Polish flow states
  const [showCheckModal, setShowCheckModal] = useState(false);
  const [checkResult, setCheckResult] = useState<CheckResult | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [selectedFramework, setSelectedFramework] = useState<string>('');
  const [enhancedContent, setEnhancedContent] = useState('');
  const [showPolishConfirm, setShowPolishConfirm] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [config, s] = await Promise.all([
      storage.getAIConfig(),
      storage.getSettings(),
    ]);
    setAiConfig(config);
    setSettings(s);
    const prompts = await storage.getPrompts();
    setRecentPrompts(prompts.slice(0, 5));
  };

  const handlePolish = async () => {
    if (!content.trim()) {
      alert('请先输入提示词内容');
      return;
    }
    if (!aiConfig?.apiKey) {
      alert('请先配置 AI API');
      return;
    }

    setIsPolishing(true);
    try {
      const polished = await polishPrompt(content, aiConfig);
      setContent(polished);
    } catch (error) {
      alert('润色失败: ' + (error as Error).message);
    } finally {
      setIsPolishing(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      alert('请填写标题和内容');
      return;
    }

    const now = Date.now();
    const prompt: Prompt = {
      id: generateId(),
      title: title.trim(),
      content: content.trim(),
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      createdAt: now,
      updatedAt: now,
      isFavorite: false,
      useCount: 0,
    };

    await storage.savePrompt(prompt);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);

    setTitle('');
    setContent('');
    setTags('');
    loadData();
  };

  const handleUse = async () => {
    if (!content.trim()) {
      alert('请先输入提示词内容');
      return;
    }

    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab.id) {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: (text: string) => {
            const activeElement = document.activeElement;
            if (activeElement && (activeElement.tagName === 'TEXTAREA' || activeElement.tagName === 'INPUT')) {
              (activeElement as HTMLInputElement).value = text;
              activeElement.dispatchEvent(new Event('input', { bubbles: true }));
            }
          },
          args: [content],
        });
      }
    } catch {
      // 忽略插入失败
    }
  };

  const handleLoadRecent = (prompt: Prompt) => {
    setTitle(prompt.title);
    setContent(prompt.content);
    setTags(prompt.tags.join(', '));
  };

  const handleClear = () => {
    setTitle('');
    setContent('');
    setTags('');
  };

  // Check & Polish flow
  const handleOpenCheck = () => {
    if (!content.trim()) {
      alert('请先输入提示词内容');
      return;
    }
    if (!aiConfig?.apiKey) {
      alert('请先配置 AI API');
      return;
    }
    setShowCheckModal(true);
    setSelectedFramework(settings?.checkFramework || 'costar');
    setCheckResult(null);
    setEnhancedContent(content);
    setShowPolishConfirm(false);
  };

  const handleRunCheck = async () => {
    if (!aiConfig || !settings) return;

    setIsChecking(true);
    try {
      const result = await checkPrompt(
        content,
        selectedFramework as any,
        settings.customChecklist,
        aiConfig
      );
      setCheckResult(result);
      setEnhancedContent(content);
    } catch (error) {
      alert('审查失败: ' + (error as Error).message);
    } finally {
      setIsChecking(false);
    }
  };

  const handleCloseCheck = () => {
    setShowCheckModal(false);
    setCheckResult(null);
    setSelectedFramework('');
    setEnhancedContent('');
    setShowPolishConfirm(false);
  };

  const handleAskPolish = () => {
    setShowPolishConfirm(true);
  };

  const handleRunPolish = async () => {
    if (!aiConfig || !enhancedContent.trim()) return;

    setIsPolishing(true);
    try {
      const polished = await polishPrompt(enhancedContent, aiConfig);
      setContent(polished);
      handleCloseCheck();
    } catch (error) {
      alert('润色失败: ' + (error as Error).message);
    } finally {
      setIsPolishing(false);
    }
  };

  const handleSkipPolish = () => {
    if (enhancedContent !== content) {
      setContent(enhancedContent);
    }
    handleCloseCheck();
  };

  return (
    <div className="h-full flex flex-col">
      {/* Input Area */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="p-4 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              标题
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="给提示词起个名字（可选）"
              className="w-full px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              提示词内容
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="输入提示词内容..."
              rows={8}
              className="w-full px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm resize-none placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              标签
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="用逗号分隔多个标签（可选）"
              className="w-full px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          {/* Recent Prompts */}
          {recentPrompts.length > 0 && (
            <div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">最近保存</p>
              <div className="flex flex-wrap gap-2">
                {recentPrompts.map((prompt) => (
                  <button
                    key={prompt.id}
                    onClick={() => handleLoadRecent(prompt)}
                    className="px-2.5 py-1 text-xs bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                  >
                    {prompt.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons - 3 Rows Layout */}
      <div className="flex-none px-4 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-2">
        {/* Row 1: 审查 + 快速润色 */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleOpenCheck}
            disabled={!content.trim()}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white rounded-lg text-sm font-medium transition-all"
          >
            <ShieldCheck className="w-4 h-4" />
            审查
          </button>
          <button
            onClick={handlePolish}
            disabled={isPolishing || !content.trim()}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-primary-500 hover:bg-primary-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white rounded-lg text-sm font-medium transition-all"
          >
            {isPolishing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            {isPolishing ? '润色中...' : '快速润色'}
          </button>
        </div>

        {/* Row 2: 使用 + 保存到收藏夹 */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleUse}
            disabled={!content.trim()}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-50 text-neutral-700 dark:text-neutral-300 rounded-lg text-sm font-medium transition-all"
          >
            {copied ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <Send className="w-4 h-4" />}
            {copied ? '已复制' : '使用'}
          </button>
          <button
            onClick={handleSave}
            disabled={!content.trim()}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-50 text-neutral-700 dark:text-neutral-300 rounded-lg text-sm font-medium transition-all"
          >
            {saved ? <CheckCircle className="w-4 h-4 text-primary-500" /> : <Save className="w-4 h-4" />}
            {saved ? '已保存' : '保存到收藏夹'}
          </button>
        </div>

        {/* Row 3: 清空 */}
        <button
          onClick={handleClear}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg text-sm font-medium transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          清空
        </button>
      </div>

      {/* Check & Polish Modal */}
      {showCheckModal && (
        <CheckPolishModal
          content={content}
          selectedFramework={selectedFramework}
          onSelectFramework={setSelectedFramework}
          onRunCheck={handleRunCheck}
          onClose={handleCloseCheck}
          isChecking={isChecking}
          result={checkResult}
          enhancedContent={enhancedContent}
          onEnhancedContentChange={setEnhancedContent}
          showPolishConfirm={showPolishConfirm}
          onAskPolish={handleAskPolish}
          onRunPolish={handleRunPolish}
          onSkipPolish={handleSkipPolish}
          isPolishing={isPolishing}
        />
      )}
    </div>
  );
}

interface CheckPolishModalProps {
  content: string;
  selectedFramework: string;
  onSelectFramework: (fw: string) => void;
  onRunCheck: () => void;
  onClose: () => void;
  isChecking: boolean;
  result: CheckResult | null;
  enhancedContent: string;
  onEnhancedContentChange: (content: string) => void;
  showPolishConfirm: boolean;
  onAskPolish: () => void;
  onRunPolish: () => void;
  onSkipPolish: () => void;
  isPolishing: boolean;
}

function CheckPolishModal({
  content,
  selectedFramework,
  onSelectFramework,
  onRunCheck,
  onClose,
  isChecking,
  result,
  enhancedContent,
  onEnhancedContentChange,
  showPolishConfirm,
  onAskPolish,
  onRunPolish,
  onSkipPolish,
  isPolishing,
}: CheckPolishModalProps) {
  return (
    <div className="absolute inset-0 z-50 bg-neutral-50 dark:bg-neutral-950">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex-none flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">
              审查 / 润色
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
          {/* Prompt Preview */}
          <div className="p-3 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
            <p className="text-xs text-neutral-500 mb-1">待审查提示词</p>
            <p className="text-sm text-neutral-800 dark:text-neutral-200 line-clamp-3">
              {content}
            </p>
          </div>

          {/* Framework Selection */}
          {!result && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                选择审查框架
              </p>
              {frameworkInfos.map((fw) => (
                <div
                  key={fw.id}
                  onClick={() => onSelectFramework(fw.id)}
                  className={`cursor-pointer rounded-lg border p-3 transition-all ${
                    selectedFramework === fw.id
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                      : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selectedFramework === fw.id
                          ? 'border-emerald-500'
                          : 'border-neutral-300 dark:border-neutral-600'
                      }`}>
                        {selectedFramework === fw.id && (
                          <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        )}
                      </div>
                      <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        {fw.name}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400" />
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 ml-6">
                    {fw.description} · {fw.applicable}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Result */}
          {result && !showPolishConfirm && (
            <div className="space-y-4">
              {/* Missing */}
              {result.missing.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                    <AlertCircle className="w-4 h-4 text-amber-500" />
                    缺少的要素
                  </div>
                  <div className="space-y-1.5">
                    {result.missing.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-2 px-3 py-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg"
                      >
                        <span className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">•</span>
                        <span className="text-sm text-amber-800 dark:text-amber-300">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {result.suggestions.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                    <Lightbulb className="w-4 h-4 text-primary-500" />
                    改进建议
                  </div>
                  <div className="space-y-1.5">
                    {result.suggestions.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-2 px-3 py-2 bg-primary-50 dark:bg-primary-900/20 rounded-lg"
                      >
                        <span className="text-xs text-primary-600 dark:text-primary-400 mt-0.5">{index + 1}.</span>
                        <span className="text-sm text-primary-800 dark:text-primary-300">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Enhanced Content Editor */}
              <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                    补充完善后的提示词
                  </label>
                  <span className="text-xs text-neutral-400">
                    根据审查结果修改后，可选择润色
                  </span>
                </div>
                <textarea
                  value={enhancedContent}
                  onChange={(e) => onEnhancedContentChange(e.target.value)}
                  rows={6}
                  className="w-full px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                />
              </div>
            </div>
          )}

          {/* Polish Confirm */}
          {showPolishConfirm && (
            <div className="space-y-4">
              <div className="p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg text-center">
                <Wand2 className="w-8 h-8 text-primary-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                  是否基于完善后的内容进行 AI 润色？
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  润色将基于你补充后的提示词进行优化
                </p>
              </div>
              <div className="p-3 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                <p className="text-xs text-neutral-500 mb-1">当前内容</p>
                <p className="text-sm text-neutral-800 dark:text-neutral-200 line-clamp-4">
                  {enhancedContent}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-none px-4 py-3 border-t border-neutral-200 dark:border-neutral-800">
          {!result ? (
            <button
              onClick={onRunCheck}
              disabled={isChecking || !selectedFramework}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white rounded-lg font-medium transition-all"
            >
              {isChecking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              {isChecking ? '审查中...' : '开始审查'}
            </button>
          ) : showPolishConfirm ? (
            <div className="flex gap-2">
              <button
                onClick={onSkipPolish}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg font-medium transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                跳过润色
              </button>
              <button
                onClick={onRunPolish}
                disabled={isPolishing}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white rounded-lg font-medium transition-all"
              >
                {isPolishing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                {isPolishing ? '润色中...' : '确认润色'}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  onSelectFramework(selectedFramework);
                  onRunCheck();
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg font-medium transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                重新审查
              </button>
              <button
                onClick={onAskPolish}
                disabled={!enhancedContent.trim()}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white rounded-lg font-medium transition-all"
              >
                <ArrowRight className="w-4 h-4" />
                下一步：润色
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
