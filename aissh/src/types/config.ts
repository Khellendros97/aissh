import { SshConfig } from './ssh';
import { AiConfig } from './ai';

// 应用配置
export interface AppConfig {
  name: string;
  version: string;
  theme: 'light' | 'dark';
  language: string;
  defaultLayout: 'split' | 'terminal' | 'files';
  fontSize: number;
  showLineNumbers: boolean;
  encryptSensitiveData: boolean;
  autoLockTimeout: number;
  requireConfirmation: boolean;
  loggingLevel: 'debug' | 'info' | 'warn' | 'error';
  maxFileSize: string;
  retentionDays: number;
  currentSshConfigId?: string;
  currentAiConfigId?: string;
}

// 当前配置
export interface CurrentConfig {
  sshConfigId: string | null;
  aiConfigId: string | null;
  workspacePath: string | null;
}

// 配置状态
export interface ConfigState {
  sshConfigs: SshConfig[];
  aiConfigs: AiConfig[];
  currentSshConfig: SshConfig | null;
  currentAiConfig: AiConfig | null;
  appConfig: AppConfig;
}