export interface Prompt {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  isFavorite: boolean;
  useCount: number;
}

export interface AIConfig {
  provider: 'kimi' | 'openai' | 'claude' | 'custom';
  apiKey: string;
  baseUrl?: string;
  model: string;
  temperature: number;
}

export type CheckFramework = 'crispe' | 'costar' | 'icio' | 'custom';

export interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  language: 'zh' | 'en';
  checkFramework: CheckFramework;
  customChecklist: string[];
}

export interface UserProfile {
  writingStyle: string;
  commonPatterns: string[];
  preferredLength: 'short' | 'medium' | 'long';
  frequentlyUsedTags: string[];
  lastAnalyzedAt?: number;
}

export type TabType = 'workbench' | 'favorites' | 'settings';

export interface CheckResult {
  score: number;
  missing: string[];
  suggestions: string[];
  framework: string;
}

export interface FrameworkInfo {
  id: CheckFramework;
  name: string;
  description: string;
  applicable: string;
  dimensions: string[];
}
