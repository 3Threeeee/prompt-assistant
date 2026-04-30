import { useState, useEffect } from 'react';
import {
  Key,
  Moon,
  Sun,
  Monitor,
  UserCircle,
  Wand2,
  Download,
  Upload,
  RefreshCw,
  Plus,
  X,
  CheckSquare,
  ShieldCheck,
  Globe,
  Cpu,
  Thermometer,
  Sparkles
} from 'lucide-react';
import type { AIConfig, UserSettings, UserProfile, FrameworkInfo } from '../types';
import { storage } from '../utils/storage';
import { analyzeStyle } from '../utils/ai';
import { useTheme } from '../hooks/useTheme';

const frameworkInfos: FrameworkInfo[] = [
  {
    id: 'crispe',
    name: 'CRISPE',
    description: '强调角色扮演与多轮对话的完整框架',
    applicable: '适合需要AI扮演特定角色、进行深度对话的场景，如学术辅导、创意写作、专业咨询等',
    dimensions: ['Capacity and Role（能力与角色）', 'Insight（背景与洞察）', 'Statement（任务陈述）', 'Personality（个性与风格）', 'Experiment（示例与实验）'],
  },
  {
    id: 'costar',
    name: 'CO-STAR',
    description: '新加坡政府推广的结构化框架',
    applicable: '适合大多数通用场景，特别是需要明确输出格式和受众的商业、办公、内容创作场景',
    dimensions: ['Context（背景）', 'Objective（目标）', 'Style（风格）', 'Tone（语气）', 'Audience（受众）', 'Response（响应）'],
  },
  {
    id: 'icio',
    name: 'ICIO',
    description: '简洁高效的指令型框架',
    applicable: '适合编程、数据处理、技术问答等需要精确输入输出定义的场景',
    dimensions: ['Instruction（指令）', 'Context（背景）', 'Input（输入）', 'Output（输出）'],
  },
  {
    id: 'custom',
    name: '自定义',
    description: '根据你的需求自定义检查清单',
    applicable: '适合有特定行业规范或个人审查习惯的高级用户',
    dimensions: [],
  },
];

// 预设的模型厂商配置
const presetProviders = [
  {
    id: 'kimi',
    name: 'Kimi (Moonshot)',
    baseUrl: 'https://api.moonshot.cn/v1',
    models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k'],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo'],
  },
  {
    id: 'claude',
    name: 'Claude (Anthropic)',
    baseUrl: 'https://api.anthropic.com/v1',
    models: ['claude-3-haiku', 'claude-3-sonnet', 'claude-3-opus'],
  },
  {
    id: 'custom',
    name: '自定义',
    baseUrl: '',
    models: [],
  },
];

interface SettingsPanelProps {
  onSettingsChange: (settings: UserSettings) => void;
}

export function SettingsPanel({ onSettingsChange }: SettingsPanelProps) {
  const [aiConfig, setAiConfig] = useState<AIConfig | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [config, s, p] = await Promise.all([
      storage.getAIConfig(),
      storage.getSettings(),
      storage.getProfile(),
    ]);
    setAiConfig(config);
    setSettings(s);
    setProfile(p);
  };

  const handleSaveAIConfig = async (config: AIConfig) => {
    await storage.saveAIConfig(config);
    setAiConfig(config);
  };

  const handleSaveSettings = async (newSettings: UserSettings) => {
    await storage.saveSettings(newSettings);
    setSettings(newSettings);
    onSettingsChange(newSettings);
  };

  const handleProviderChange = (providerId: string) => {
    const preset = presetProviders.find(p => p.id === providerId);
    if (!preset) return;

    const newConfig: AIConfig = {
      provider: providerId as any,
      apiKey: aiConfig?.apiKey || '',
      baseUrl: preset.baseUrl,
      model: preset.models[0] || '',
      temperature: aiConfig?.temperature ?? 0.7,
    };
    handleSaveAIConfig(newConfig);
  };

  const handleAnalyzeStyle = async () => {
    if (!aiConfig?.apiKey) {
      alert('请先配置 AI API');
      return;
    }

    const prompts = await storage.getPrompts();
    if (prompts.length < 3) {
      alert('需要至少 3 个提示词才能分析风格');
      return;
    }

    setIsAnalyzing(true);
    try {
      const contents = prompts.slice(0, 10).map(p => p.content);
      const style = await analyzeStyle(contents, aiConfig);

      const newProfile: UserProfile = {
        writingStyle: style,
        commonPatterns: [],
        preferredLength: 'medium',
        frequentlyUsedTags: [],
        lastAnalyzedAt: Date.now(),
      };

      await storage.saveProfile(newProfile);
      setProfile(newProfile);
      alert('风格分析完成！');
    } catch (error) {
      alert('分析失败: ' + (error as Error).message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExport = async () => {
    const data = await storage.exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `promptflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = event.target?.result as string;
        await storage.importData(data);
        await loadData();
        alert('数据导入成功！');
      } catch (error) {
        alert('导入失败: ' + (error as Error).message);
      }
    };
    reader.readAsText(file);
  };

  const handleAddCustomItem = () => {
    if (!settings) return;
    const newItem = prompt('输入新的检查项');
    if (newItem?.trim()) {
      handleSaveSettings({
        ...settings,
        customChecklist: [...settings.customChecklist, newItem.trim()],
      });
    }
  };

  const handleRemoveCustomItem = (index: number) => {
    if (!settings) return;
    const newList = [...settings.customChecklist];
    newList.splice(index, 1);
    handleSaveSettings({
      ...settings,
      customChecklist: newList,
    });
  };

  const currentPreset = presetProviders.find(p => p.id === aiConfig?.provider);
  const isCustomProvider = aiConfig?.provider === 'custom';

  if (!settings) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="p-4 space-y-6">
        {/* AI Configuration */}
        <section>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
            <Sparkles className="w-4 h-4 text-primary-500" />
            AI 配置
          </h3>
          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-4">
            {/* Provider Selection */}
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
                模型厂商
              </label>
              <div className="grid grid-cols-2 gap-2">
                {presetProviders.map((provider) => (
                  <button
                    key={provider.id}
                    onClick={() => handleProviderChange(provider.id)}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                      aiConfig?.provider === provider.id
                        ? 'bg-primary-500 text-white'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }`}
                  >
                    {provider.name}
                  </button>
                ))}
              </div>
            </div>

            {/* API Key */}
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
                <div className="flex items-center gap-1">
                  <Key className="w-3 h-3" />
                  API Key
                </div>
              </label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={aiConfig?.apiKey || ''}
                  onChange={(e) => handleSaveAIConfig({
                    ...(aiConfig || { provider: 'kimi', baseUrl: '', model: '', temperature: 0.7 }),
                    apiKey: e.target.value
                  })}
                  placeholder={`输入你的 ${currentPreset?.name || 'API'} Key`}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                />
                <button
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-neutral-600"
                >
                  {showApiKey ? '隐藏' : '显示'}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-neutral-400">
                API Key 仅存储在本地，不会上传到任何服务器
              </p>
            </div>

            {/* Base URL */}
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
                <div className="flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  Base URL
                </div>
              </label>
              <input
                type="text"
                value={aiConfig?.baseUrl || ''}
                onChange={(e) => handleSaveAIConfig({
                  ...(aiConfig || { provider: 'custom', apiKey: '', model: '', temperature: 0.7 }),
                  baseUrl: e.target.value
                })}
                placeholder="https://api.example.com/v1"
                disabled={!isCustomProvider && aiConfig?.provider !== 'custom'}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              />
              {!isCustomProvider && (
                <p className="mt-1 text-[10px] text-neutral-400">
                  使用预设厂商时自动填充，选择「自定义」可手动修改
                </p>
              )}
            </div>

            {/* Model */}
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
                <div className="flex items-center gap-1">
                  <Cpu className="w-3 h-3" />
                  模型名称
                </div>
              </label>
              {isCustomProvider ? (
                <input
                  type="text"
                  value={aiConfig?.model || ''}
                  onChange={(e) => handleSaveAIConfig({
                    ...(aiConfig || { provider: 'custom', apiKey: '', baseUrl: '', temperature: 0.7 }),
                    model: e.target.value
                  })}
                  placeholder="输入模型名称，如 gpt-3.5-turbo"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                />
              ) : (
                <>
                  <select
                    value={aiConfig?.model || ''}
                    onChange={(e) => handleSaveAIConfig({
                      ...(aiConfig || { provider: 'kimi', apiKey: '', baseUrl: '', temperature: 0.7 }),
                      model: e.target.value
                    })}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                  >
                    <option value="">选择模型</option>
                    {currentPreset?.models.map((model) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleSaveAIConfig({
                      ...(aiConfig || { provider: 'custom', apiKey: '', baseUrl: '', model: '', temperature: 0.7 }),
                      provider: 'custom',
                    })}
                    className="mt-1.5 text-xs text-primary-500 hover:text-primary-600 transition-colors"
                  >
                    手动输入模型名称
                  </button>
                </>
              )}
            </div>

            {/* Temperature */}
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
                <div className="flex items-center gap-1">
                  <Thermometer className="w-3 h-3" />
                  Temperature: {aiConfig?.temperature ?? 0.7}
                </div>
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={aiConfig?.temperature ?? 0.7}
                onChange={(e) => handleSaveAIConfig({
                  ...(aiConfig || { provider: 'kimi', apiKey: '', baseUrl: '', model: '' }),
                  temperature: parseFloat(e.target.value)
                })}
                className="w-full accent-primary-500"
              />
              <div className="flex justify-between text-xs text-neutral-400 mt-1">
                <span>精确</span>
                <span>创意</span>
              </div>
            </div>
          </div>
        </section>

        {/* Prompt Check Framework */}
        <section>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
            <ShieldCheck className="w-4 h-4 text-primary-500" />
            提示词审查框架
          </h3>
          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              选择默认的提示词审查框架，点击审查按钮时将优先使用此框架
            </p>
            <div className="space-y-2">
              {frameworkInfos.map((fw) => (
                <div
                  key={fw.id}
                  onClick={() => handleSaveSettings({ ...settings, checkFramework: fw.id })}
                  className={`cursor-pointer rounded-lg border p-3 transition-all ${
                    settings.checkFramework === fw.id
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      settings.checkFramework === fw.id
                        ? 'border-primary-500'
                        : 'border-neutral-300 dark:border-neutral-600'
                    }`}>
                      {settings.checkFramework === fw.id && (
                        <div className="w-2 h-2 rounded-full bg-primary-500" />
                      )}
                    </div>
                    <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      {fw.name}
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      {fw.description}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 ml-6">
                    适用：{fw.applicable}
                  </p>
                  {fw.dimensions.length > 0 && (
                    <div className="flex flex-wrap gap-1 ml-6 mt-1.5">
                      {fw.dimensions.map((dim) => (
                        <span
                          key={dim}
                          className="text-[10px] px-1.5 py-0.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 rounded"
                        >
                          {dim}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Custom Checklist */}
            {settings.checkFramework === 'custom' && (
              <div className="mt-3 pt-3 border-t border-neutral-200 dark:border-neutral-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    自定义检查清单
                  </span>
                  <button
                    onClick={handleAddCustomItem}
                    className="flex items-center gap-1 px-2 py-1 text-xs bg-primary-500 hover:bg-primary-600 text-white rounded transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    添加
                  </button>
                </div>
                {settings.customChecklist.length === 0 ? (
                  <p className="text-xs text-neutral-400 text-center py-2">
                    暂无检查项，点击上方按钮添加
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {settings.customChecklist.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between px-2 py-1.5 bg-neutral-50 dark:bg-neutral-800 rounded text-xs text-neutral-700 dark:text-neutral-300"
                      >
                        <div className="flex items-center gap-1.5">
                          <CheckSquare className="w-3.5 h-3.5 text-primary-500" />
                          {item}
                        </div>
                        <button
                          onClick={() => handleRemoveCustomItem(index)}
                          className="p-0.5 text-neutral-400 hover:text-red-500 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Appearance */}
        <section>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
            <Monitor className="w-4 h-4 text-primary-500" />
            外观
          </h3>
          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setTheme('light');
                  handleSaveSettings({ ...settings, theme: 'light' });
                }}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  theme === 'light'
                    ? 'bg-primary-500 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                <Sun className="w-4 h-4" />
                浅色
              </button>
              <button
                onClick={() => {
                  setTheme('dark');
                  handleSaveSettings({ ...settings, theme: 'dark' });
                }}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  theme === 'dark'
                    ? 'bg-primary-500 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                <Moon className="w-4 h-4" />
                深色
              </button>
              <button
                onClick={() => {
                  setTheme('system');
                  handleSaveSettings({ ...settings, theme: 'system' });
                }}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  theme === 'system'
                    ? 'bg-primary-500 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                <Monitor className="w-4 h-4" />
                跟随系统
              </button>
            </div>
          </div>
        </section>

        {/* User Profile */}
        <section>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
            <UserCircle className="w-4 h-4 text-primary-500" />
            用户画像
          </h3>
          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
            {profile ? (
              <div className="space-y-3">
                <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                  <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    {profile.writingStyle}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-neutral-400">
                  <span>
                    上次分析: {profile.lastAnalyzedAt
                      ? new Date(profile.lastAnalyzedAt).toLocaleDateString('zh-CN')
                      : '从未'
                    }
                  </span>
                  <button
                    onClick={handleAnalyzeStyle}
                    disabled={isAnalyzing}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-500 hover:bg-primary-600 disabled:bg-neutral-300 text-white rounded-lg transition-colors"
                  >
                    <RefreshCw className={`w-3 h-3 ${isAnalyzing ? 'animate-spin' : ''}`} />
                    重新分析
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-3">
                  分析你的写作风格，获取个性化建议
                </p>
                <button
                  onClick={handleAnalyzeStyle}
                  disabled={isAnalyzing}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-neutral-300 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  <Wand2 className={`w-4 h-4 ${isAnalyzing ? 'animate-pulse' : ''}`} />
                  {isAnalyzing ? '分析中...' : '开始分析'}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Data Management */}
        <section>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
            <Download className="w-4 h-4 text-primary-500" />
            数据管理
          </h3>
          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
            <button
              onClick={handleExport}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              导出数据
            </button>

            <label className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg text-sm font-medium transition-colors cursor-pointer">
              <Upload className="w-4 h-4" />
              导入数据
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
          </div>
        </section>

        {/* About */}
        <section className="text-center pt-4 border-t border-neutral-200 dark:border-neutral-800">
          <p className="text-xs text-neutral-400">
            prompt小助手 v1.0.0
          </p>
          <p className="text-xs text-neutral-400 mt-1">
            智能提示词管理工具
          </p>
        </section>
      </div>
    </div>
  );
}
