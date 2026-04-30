import { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Star,
  Copy,
  Trash2,
  Edit3,
  Wand2,
  CheckCircle,
  X,
  Save,
  Sparkles,
  History,
  ShieldCheck,
  Loader2,
  ChevronRight,
  AlertCircle,
  Lightbulb
} from 'lucide-react';
import type { Prompt, AIConfig, CheckResult, UserSettings, FrameworkInfo } from '../types';
import { storage } from '../utils/storage';
import { polishPrompt, checkPrompt, generateId, formatDate } from '../utils/ai';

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

export function PromptList() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [aiConfig, setAiConfig] = useState<AIConfig | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null);
  const [isPolishing, setIsPolishing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkingPrompt, setCheckingPrompt] = useState<Prompt | null>(null);
  const [checkResult, setCheckResult] = useState<CheckResult | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [selectedFramework, setSelectedFramework] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [p, config, s] = await Promise.all([
      storage.getPrompts(),
      storage.getAIConfig(),
      storage.getSettings(),
    ]);
    setPrompts(p);
    setAiConfig(config);
    setSettings(s);
  };

  const filteredPrompts = prompts.filter(p =>
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSavePrompt = async (prompt: Prompt) => {
    await storage.savePrompt(prompt);
    await loadData();
    setShowCreateModal(false);
    setEditingPrompt(null);
  };

  const handleDeletePrompt = async (id: string) => {
    if (confirm('确定要删除这个提示词吗？')) {
      await storage.deletePrompt(id);
      await loadData();
    }
  };

  const handleToggleFavorite = async (prompt: Prompt) => {
    await storage.savePrompt({ ...prompt, isFavorite: !prompt.isFavorite });
    await loadData();
  };

  const handleCopy = async (content: string, id: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePolish = async (prompt: Prompt) => {
    if (!aiConfig?.apiKey) {
      alert('请先配置 AI API');
      return;
    }

    setIsPolishing(true);
    try {
      const polished = await polishPrompt(prompt.content, aiConfig);
      await storage.savePrompt({
        ...prompt,
        content: polished,
        updatedAt: Date.now(),
      });
      await loadData();
    } catch (error) {
      alert('润色失败: ' + (error as Error).message);
    } finally {
      setIsPolishing(false);
    }
  };

  const handleUsePrompt = async (prompt: Prompt) => {
    await storage.savePrompt({
      ...prompt,
      useCount: prompt.useCount + 1,
      updatedAt: Date.now(),
    });
    await loadData();

    await handleCopy(prompt.content, prompt.id);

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
          args: [prompt.content],
        });
      }
    } catch {
      // 忽略插入失败
    }
  };

  const handleOpenCheck = (prompt: Prompt) => {
    if (!aiConfig?.apiKey) {
      alert('请先配置 AI API');
      return;
    }
    setCheckingPrompt(prompt);
    setSelectedFramework(settings?.checkFramework || 'costar');
    setCheckResult(null);
  };

  const handleRunCheck = async () => {
    if (!checkingPrompt || !aiConfig || !settings) return;

    setIsChecking(true);
    try {
      const result = await checkPrompt(
        checkingPrompt.content,
        selectedFramework as any,
        settings.customChecklist,
        aiConfig
      );
      setCheckResult(result);
    } catch (error) {
      alert('审查失败: ' + (error as Error).message);
    } finally {
      setIsChecking(false);
    }
  };

  const handleCloseCheck = () => {
    setCheckingPrompt(null);
    setCheckResult(null);
    setSelectedFramework('');
  };

  return (
    <div className="h-full flex flex-col">
      {/* Search Bar */}
      <div className="flex-none px-4 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="搜索提示词..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
          />
        </div>
      </div>

      {/* Prompt List */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 scrollbar-thin">
        {filteredPrompts.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-neutral-400">
            <Sparkles className="w-12 h-12 mb-3 opacity-30" />
            <p className="text-sm">暂无提示词</p>
            <p className="text-xs mt-1">点击右下角按钮创建</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPrompts.map((prompt) => (
              <PromptCard
                key={prompt.id}
                prompt={prompt}
                onEdit={() => setEditingPrompt(prompt)}
                onDelete={() => handleDeletePrompt(prompt.id)}
                onToggleFavorite={() => handleToggleFavorite(prompt)}
                onCopy={() => handleCopy(prompt.content, prompt.id)}
                onPolish={() => handlePolish(prompt)}
                onUse={() => handleUsePrompt(prompt)}
                onCheck={() => handleOpenCheck(prompt)}
                isCopied={copiedId === prompt.id}
                isPolishing={isPolishing}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Button */}
      <button
        onClick={() => setShowCreateModal(true)}
        className="absolute bottom-20 right-4 w-12 h-12 bg-primary-500 hover:bg-primary-600 text-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95"
      >
        <Plus className="w-5 h-5" />
      </button>

      {/* Create/Edit Modal */}
      {(showCreateModal || editingPrompt) && (
        <PromptModal
          prompt={editingPrompt}
          onSave={handleSavePrompt}
          onClose={() => {
            setShowCreateModal(false);
            setEditingPrompt(null);
          }}
        />
      )}

      {/* Check Modal */}
      {checkingPrompt && (
        <CheckModal
          prompt={checkingPrompt}
          selectedFramework={selectedFramework}
          onSelectFramework={setSelectedFramework}
          onRunCheck={handleRunCheck}
          onClose={handleCloseCheck}
          isChecking={isChecking}
          result={checkResult}
        />
      )}
    </div>
  );
}

interface PromptCardProps {
  prompt: Prompt;
  onEdit: () => void;
  onDelete: () => void;
  onToggleFavorite: () => void;
  onCopy: () => void;
  onPolish: () => void;
  onUse: () => void;
  onCheck: () => void;
  isCopied: boolean;
  isPolishing: boolean;
}

function PromptCard({
  prompt,
  onEdit,
  onDelete,
  onToggleFavorite,
  onPolish,
  onUse,
  onCheck,
  isCopied,
  isPolishing
}: PromptCardProps) {
  const [showActions, setShowActions] = useState(false);

  return (
    <div
      className="group bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 hover:shadow-md transition-all"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
              {prompt.title}
            </h3>
            {prompt.isFavorite && (
              <Star className="w-3.5 h-3.5 text-primary-500 fill-primary-500 flex-none" />
            )}
          </div>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 line-clamp-2 mb-2">
            {prompt.content}
          </p>
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span className="flex items-center gap-1">
              <History className="w-3 h-3" />
              使用 {prompt.useCount} 次
            </span>
            <span>{formatDate(prompt.updatedAt)}</span>
          </div>
        </div>

        <div className={`flex flex-col gap-1 transition-opacity ${showActions ? 'opacity-100' : 'opacity-0'}`}>
          <button
            onClick={onUse}
            className="p-1.5 text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
            title="使用"
          >
            {isCopied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            onClick={onPolish}
            disabled={isPolishing}
            className="p-1.5 text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800 rounded-lg transition-colors disabled:opacity-50"
            title="AI润色"
          >
            <Wand2 className={`w-4 h-4 ${isPolishing ? 'animate-pulse' : ''}`} />
          </button>
          <button
            onClick={onCheck}
            className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-colors"
            title="审查"
          >
            <ShieldCheck className="w-4 h-4" />
          </button>
          <button
            onClick={onEdit}
            className="p-1.5 text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800 rounded-lg transition-colors"
            title="编辑"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleFavorite}
            className="p-1.5 text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800 rounded-lg transition-colors"
            title="收藏"
          >
            <Star className={`w-4 h-4 ${prompt.isFavorite ? 'fill-primary-500 text-primary-500' : ''}`} />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
            title="删除"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface PromptModalProps {
  prompt: Prompt | null;
  onSave: (prompt: Prompt) => void;
  onClose: () => void;
}

function PromptModal({ prompt, onSave, onClose }: PromptModalProps) {
  const [title, setTitle] = useState(prompt?.title || '');
  const [content, setContent] = useState(prompt?.content || '');
  const [tags, setTags] = useState(prompt?.tags.join(', ') || '');

  const handleSave = () => {
    if (!title.trim() || !content.trim()) return;

    const now = Date.now();
    onSave({
      id: prompt?.id || generateId(),
      title: title.trim(),
      content: content.trim(),
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      createdAt: prompt?.createdAt || now,
      updatedAt: now,
      isFavorite: prompt?.isFavorite || false,
      useCount: prompt?.useCount || 0,
    });
  };

  return (
    <div className="absolute inset-0 z-50 bg-neutral-50 dark:bg-neutral-950">
      <div className="h-full flex flex-col">
        {/* Modal Header */}
        <div className="flex-none flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">
            {prompt ? '编辑提示词' : '新建提示词'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              标题
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="给提示词起个名字"
              className="w-full px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              内容
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="输入提示词内容..."
              rows={8}
              className="w-full px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              标签
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="用逗号分隔多个标签"
              className="w-full px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex-none px-4 py-3 border-t border-neutral-200 dark:border-neutral-800">
          <button
            onClick={handleSave}
            disabled={!title.trim() || !content.trim()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white rounded-lg font-medium transition-all"
          >
            <Save className="w-4 h-4" />
            保存
          </button>
        </div>
      </div>
    </div>
  );
}

interface CheckModalProps {
  prompt: Prompt;
  selectedFramework: string;
  onSelectFramework: (fw: string) => void;
  onRunCheck: () => void;
  onClose: () => void;
  isChecking: boolean;
  result: CheckResult | null;
}

function CheckModal({
  prompt,
  selectedFramework,
  onSelectFramework,
  onRunCheck,
  onClose,
  isChecking,
  result,
}: CheckModalProps) {
  return (
    <div className="absolute inset-0 z-50 bg-neutral-50 dark:bg-neutral-950">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex-none flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">
              提示词审查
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
              {prompt.content}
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
          {result && (
            <div className="space-y-4">
              {/* Score */}
              <div className="flex items-center justify-center py-4">
                <div className="text-center">
                  <div className={`text-4xl font-bold ${
                    result.score >= 80 ? 'text-emerald-500' :
                    result.score >= 60 ? 'text-yellow-500' :
                    'text-red-500'
                  }`}>
                    {result.score}
                  </div>
                  <p className="text-xs text-neutral-400 mt-1">综合评分</p>
                </div>
              </div>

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
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-none px-4 py-3 border-t border-neutral-200 dark:border-neutral-800">
          {result ? (
            <div className="flex gap-2">
              <button
                onClick={() => onSelectFramework(selectedFramework)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg font-medium transition-all"
              >
                重新选择框架
              </button>
              <button
                onClick={onRunCheck}
                disabled={isChecking}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white rounded-lg font-medium transition-all"
              >
                {isChecking ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                {isChecking ? '审查中...' : '再次审查'}
              </button>
            </div>
          ) : (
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
          )}
        </div>
      </div>
    </div>
  );
}
