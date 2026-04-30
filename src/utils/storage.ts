import type { Prompt, AIConfig, UserSettings, UserProfile } from '../types';

const STORAGE_KEYS = {
  PROMPTS: 'promptflow_prompts',
  AI_CONFIG: 'promptflow_ai_config',
  SETTINGS: 'promptflow_settings',
  PROFILE: 'promptflow_profile',
} as const;

export const storage = {
  async getPrompts(): Promise<Prompt[]> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.PROMPTS);
    const data = result[STORAGE_KEYS.PROMPTS];
    return Array.isArray(data) ? data : [];
  },

  async savePrompt(prompt: Prompt): Promise<void> {
    const prompts = await this.getPrompts();
    const existingIndex = prompts.findIndex(p => p.id === prompt.id);
    if (existingIndex >= 0) {
      prompts[existingIndex] = prompt;
    } else {
      prompts.unshift(prompt);
    }
    await chrome.storage.local.set({ [STORAGE_KEYS.PROMPTS]: prompts });
  },

  async deletePrompt(id: string): Promise<void> {
    const prompts = await this.getPrompts();
    const filtered = prompts.filter(p => p.id !== id);
    await chrome.storage.local.set({ [STORAGE_KEYS.PROMPTS]: filtered });
  },

  async getAIConfig(): Promise<AIConfig | null> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.AI_CONFIG);
    const data = result[STORAGE_KEYS.AI_CONFIG];
    if (data && typeof data === 'object' && 'provider' in data && 'apiKey' in data) {
      return data as AIConfig;
    }
    return null;
  },

  async saveAIConfig(config: AIConfig): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEYS.AI_CONFIG]: config });
  },

  async getSettings(): Promise<UserSettings> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
    const data = result[STORAGE_KEYS.SETTINGS];
    if (data && typeof data === 'object' && 'theme' in data) {
      return data as UserSettings;
    }
    return {
      theme: 'system',
      language: 'zh',
      checkFramework: 'costar',
      customChecklist: [],
    };
  },

  async saveSettings(settings: UserSettings): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: settings });
  },

  async getProfile(): Promise<UserProfile | null> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.PROFILE);
    const data = result[STORAGE_KEYS.PROFILE];
    if (data && typeof data === 'object' && 'writingStyle' in data) {
      return data as UserProfile;
    }
    return null;
  },

  async saveProfile(profile: UserProfile): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEYS.PROFILE]: profile });
  },

  async exportData(): Promise<string> {
    const data = await chrome.storage.local.get(null);
    return JSON.stringify(data, null, 2);
  },

  async importData(jsonString: string): Promise<void> {
    const data = JSON.parse(jsonString);
    await chrome.storage.local.set(data);
  },
};
