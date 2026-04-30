import type { AIConfig, CheckResult, CheckFramework } from '../types';

// 各厂商默认 base URL
const DEFAULT_BASE_URLS: Record<string, string> = {
  kimi: 'https://api.moonshot.cn/v1',
  openai: 'https://api.openai.com/v1',
  claude: 'https://api.anthropic.com/v1',
};

export async function polishPrompt(prompt: string, config: AIConfig): Promise<string> {
  const systemPrompt = '你是一位专业的提示词优化专家，擅长将简单的提示词改写成高质量、结构化的提示词。';

  const userPrompt = `请优化以下提示词，使其更加清晰、具体、有效：

${prompt}

优化要求：
1. 明确任务目标和预期输出
2. 添加必要的上下文和约束条件
3. 使用清晰的结构和格式
4. 保持原意的同时提升表达质量

请直接输出优化后的提示词，不需要解释。`;

  return callAI(systemPrompt, userPrompt, config);
}

export async function analyzeStyle(prompts: string[], config: AIConfig): Promise<string> {
  const systemPrompt = '你是一位专业的写作风格分析师，擅长从文本中提炼用户的写作特点和偏好。';

  const userPrompt = `请分析以下提示词的写作风格特点：

${prompts.join('\n\n---\n\n')}

请从以下维度进行分析：
1. 语言风格（正式/ casual, 详细/简洁等）
2. 常用的表达结构
3. 偏好的提示词框架
4. 独特的写作习惯

请用简洁的语言总结用户的写作风格画像。`;

  return callAI(systemPrompt, userPrompt, config);
}

export async function checkPrompt(
  prompt: string,
  framework: CheckFramework,
  customChecklist: string[],
  config: AIConfig
): Promise<CheckResult> {
  const frameworkDescriptions: Record<string, string> = {
    crispe: `CRISPE框架：
- Capacity and Role（能力与角色）：是否明确了AI要扮演的角色及其能力
- Insight（背景与洞察）：是否提供了足够的背景信息和上下文
- Statement（任务陈述）：任务目标是否清晰明确
- Personality（个性与风格）：期望的输出风格和语气是否说明
- Experiment（示例与实验）：是否提供了示例或要求多版本输出`,
    costar: `CO-STAR框架：
- Context（背景）：是否提供了足够的背景信息
- Objective（目标）：任务目标是否明确
- Style（风格）：期望的输出风格是否指定
- Tone（语气）：期望的语气是否说明
- Audience（受众）：目标受众是否明确
- Response（响应）：期望的响应格式是否定义`,
    icio: `ICIO框架：
- Instruction（指令）：核心指令是否清晰
- Context（背景）：是否提供了必要的背景
- Input（输入）：输入数据的格式是否说明
- Output（输出）：期望的输出格式是否定义`,
    custom: `自定义检查清单：\n${customChecklist.map(item => `- ${item}`).join('\n')}`,
  };

  const systemPrompt = '你是一位专业的提示词质量评估专家。';

  const userPrompt = `请评估以下提示词的质量，使用${framework.toUpperCase()}框架：

${frameworkDescriptions[framework]}

待评估的提示词：
${prompt}

请以JSON格式输出：
{
  "score": 0-100的分数,
  "missing": ["缺少的要素1", "缺少的要素2"],
  "suggestions": ["改进建议1", "改进建议2"]
}`;

  try {
    const response = await callAI(systemPrompt, userPrompt, config);
    // 提取 JSON 内容（处理 markdown 代码块包裹的情况）
    let jsonStr = response.trim();
    const codeBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch) {
      jsonStr = codeBlockMatch[1].trim();
    }
    const parsed = JSON.parse(jsonStr);
    return {
      score: parsed.score || 0,
      missing: Array.isArray(parsed.missing) ? parsed.missing : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
      framework: framework.toUpperCase(),
    };
  } catch {
    return {
      score: 0,
      missing: ['解析评估结果失败，请重试'],
      suggestions: [],
      framework: framework.toUpperCase(),
    };
  }
}

async function callAI(systemPrompt: string, userPrompt: string, config: AIConfig): Promise<string> {
  // 使用用户配置的 baseUrl，如果没有则使用默认的
  const baseUrl = config.baseUrl || DEFAULT_BASE_URLS[config.provider] || '';

  if (!baseUrl) {
    throw new Error('未配置 Base URL，请在设置中填写');
  }

  if (!config.apiKey) {
    throw new Error('未配置 API Key，请在设置中填写');
  }

  if (!config.model) {
    throw new Error('未配置模型名称，请在设置中选择或填写');
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: config.temperature ?? 0.7,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`AI API 错误: ${error}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
