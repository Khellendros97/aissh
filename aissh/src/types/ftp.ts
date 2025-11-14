import { BaseConfig } from './index';

// FTP 配置
export interface FtpConfig extends BaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  secure: boolean;
  timeout?: number;
}

// 文件信息
export interface FileInfo {
  name: string;
  path: string;
  size: number;
  isDir: boolean;
  modified: string;
  permissions?: string;
}

// 文件操作
export interface FileOperation {
  operationType: 'upload' | 'download' | 'delete' | 'rename' | 'createDir';
  source: string;
  destination?: string;
  timestamp: string;
  success: boolean;
  error?: string;
}

// FTP 客户端状态
export interface FtpClient {
  id: string;
  config: FtpConfig;
  isConnected: boolean;
  currentPath: string;
  operations: FileOperation[];
}