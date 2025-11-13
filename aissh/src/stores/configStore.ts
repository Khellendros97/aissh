import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import { SshConfig } from '../types/ssh';
import { AiConfig } from '../types/ai';
import { AppConfig, CurrentConfig } from '../types/config';
import { generateId } from '../types';

interface ConfigState {
  sshConfigs: SshConfig[];
  aiConfigs: AiConfig[];
  currentSshConfig: SshConfig | null;
  currentAiConfig: AiConfig | null;
  appConfig: AppConfig;
  
  actions: {
    loadConfigs: () => Promise<void>;
    saveSshConfig: (config: SshConfig) => Promise<void>;
    saveAiConfig: (config: AiConfig) => Promise<void>;
    setCurrentSshConfig: (configId: string) => Promise<void>;
    setCurrentAiConfig: (configId: string) => Promise<void>;
    testSshConnection: (config: SshConfig) => Promise<boolean>;
    testAiConnection: (config: AiConfig) => Promise<boolean>;
    updateAppConfig: (config: Partial<AppConfig>) => Promise<void>;
  };
}

// 默认应用配置
const defaultAppConfig: AppConfig = {
  name: 'AISSH',
  version: '0.1.0',
  theme: 'dark',
  language: 'zh-CN',
  defaultLayout: 'split',
  fontSize: 14,
  showLineNumbers: true,
  encryptSensitiveData: true,
  autoLockTimeout: 300,
  requireConfirmation: true,
  loggingLevel: 'info',
  maxFileSize: '10MB',
  retentionDays: 30,
};

export const useConfigStore = create<ConfigState>((set, get) => ({
  sshConfigs: [],
  aiConfigs: [],
  currentSshConfig: null,
  currentAiConfig: null,
  appConfig: defaultAppConfig,
  
  actions: {
    loadConfigs: async () => {
      try {
        // TODO: 调用后端 API 获取配置
        // const sshConfigs = await invoke<SshConfig[]>('config_get_ssh_configs');
        // const aiConfigs = await invoke<AiConfig[]>('config_get_ai_configs');
        // const appConfig = await invoke<AppConfig>('config_get_app_config');
        
        // 临时使用模拟数据
        const sshConfigs: SshConfig[] = [
          {
            id: 'server-1',
            name: '生产服务器',
            host: '192.168.1.100',
            port: 22,
            username: 'admin',
            authMethod: 'privateKey',
            privateKeyPath: '~/.ssh/id_rsa',
            timeout: 30,
          },
          {
            id: 'server-2',
            name: '测试服务器',
            host: '192.168.1.101',
            port: 22,
            username: 'test',
            authMethod: 'password',
            timeout: 30,
          },
        ];
        
        const aiConfigs: AiConfig[] = [
          {
            id: 'openai-1',
            name: 'OpenAI GPT-4',
            apiUrl: 'https://api.openai.com/v1',
            apiKey: '',
            model: 'gpt-4',
            temperature: 0.7,
            maxTokens: 2000,
            timeout: 60,
          },
        ];
        
        set({ sshConfigs, aiConfigs });
      } catch (error) {
        console.error('Failed to load configs:', error);
      }
    },
    
    saveSshConfig: async (config: SshConfig) => {
      try {
        // TODO: 调用后端 API 保存 SSH 配置
        // await invoke('config_save_ssh_config', { config });
        
        const { sshConfigs } = get();
        const existingIndex = sshConfigs.findIndex(c => c.id === config.id);
        
        let updatedConfigs: SshConfig[];
        if (existingIndex >= 0) {
          updatedConfigs = [...sshConfigs];
          updatedConfigs[existingIndex] = config;
        } else {
          updatedConfigs = [...sshConfigs, config];
        }
        
        set({ sshConfigs: updatedConfigs });
      } catch (error) {
        console.error('Failed to save SSH config:', error);
        throw error;
      }
    },
    
    saveAiConfig: async (config: AiConfig) => {
      try {
        // TODO: 调用后端 API 保存 AI 配置
        // await invoke('config_save_ai_config', { config });
        
        const { aiConfigs } = get();
        const existingIndex = aiConfigs.findIndex(c => c.id === config.id);
        
        let updatedConfigs: AiConfig[];
        if (existingIndex >= 0) {
          updatedConfigs = [...aiConfigs];
          updatedConfigs[existingIndex] = config;
        } else {
          updatedConfigs = [...aiConfigs, config];
        }
        
        set({ aiConfigs: updatedConfigs });
      } catch (error) {
        console.error('Failed to save AI config:', error);
        throw error;
      }
    },
    
    setCurrentSshConfig: async (configId: string) => {
      try {
        // TODO: 调用后端 API 设置当前 SSH 配置
        // await invoke('config_set_current_ssh', { configId });
        
        const { sshConfigs } = get();
        const config = sshConfigs.find(c => c.id === configId);
        if (config) {
          set({ currentSshConfig: config });
        }
      } catch (error) {
        console.error('Failed to set current SSH config:', error);
        throw error;
      }
    },
    
    setCurrentAiConfig: async (configId: string) => {
      try {
        // TODO: 调用后端 API 设置当前 AI 配置
        // await invoke('config_set_current_ai', { configId });
        
        const { aiConfigs } = get();
        const config = aiConfigs.find(c => c.id === configId);
        if (config) {
          set({ currentAiConfig: config });
        }
      } catch (error) {
        console.error('Failed to set current AI config:', error);
        throw error;
      }
    },
    
    testSshConnection: async (config: SshConfig): Promise<boolean> => {
      try {
        // TODO: 调用后端 API 测试 SSH 连接
        // return await invoke<boolean>('ssh_test_connection', { config });
        
        // 模拟连接测试
        await new Promise(resolve => setTimeout(resolve, 1000));
        return Math.random() > 0.3; // 70% 成功率模拟
      } catch (error) {
        console.error('SSH connection test failed:', error);
        return false;
      }
    },
    
    testAiConnection: async (config: AiConfig): Promise<boolean> => {
      try {
        // TODO: 调用后端 API 测试 AI 连接
        // return await invoke<boolean>('ai_test_connection', { config });
        
        // 模拟连接测试
        await new Promise(resolve => setTimeout(resolve, 800));
        return Math.random() > 0.2; // 80% 成功率模拟
      } catch (error) {
        console.error('AI connection test failed:', error);
        return false;
      }
    },
    
    updateAppConfig: async (config: Partial<AppConfig>) => {
      try {
        // TODO: 调用后端 API 更新应用配置
        // await invoke('config_update_app', { config });
        
        const { appConfig } = get();
        set({ appConfig: { ...appConfig, ...config } });
      } catch (error) {
        console.error('Failed to update app config:', error);
        throw error;
      }
    },
  },
}));