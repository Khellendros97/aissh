import { BaseConfig } from './index';

// SSH 认证方式
export type AuthMethod = 'password' | 'privateKey' | 'agent';

// SSH 配置
export interface SshConfig extends BaseConfig {
  host: string;
  port: number;
  username: string;
  authMethod: AuthMethod;
  privateKeyPath?: string;
  password?: string;
  timeout?: number;
}

// SSH 会话
export interface SshSession {
  id: string;
  config: SshConfig;
  isConnected: boolean;
  history: CommandResult[];
}

// 命令执行结果
export interface CommandResult {
  command: string;
  output: string;
  error: string;
  exitCode: number;
  timestamp: string;
}