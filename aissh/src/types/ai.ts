import { BaseConfig } from './index';

// AI 配置
export interface AiConfig extends BaseConfig {
  apiUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeout?: number;
}

// 聊天消息
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

// 聊天会话
export interface ChatSession {
  id: string;
  messages: ChatMessage[];
  title: string;
  createdAt: string;
}

// 命令建议
export interface CommandSuggestion {
  command: string;
  explanation: string;
  riskLevel: 'low' | 'medium' | 'high';
  requiresConfirmation: boolean;
}