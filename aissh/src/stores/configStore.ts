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

// localStorage 键名
const SSH_CONFIGS_KEY = 'aissh_ssh_configs';
const AI_CONFIGS_KEY = 'aissh_ai_configs';
const APP_CONFIG_KEY = 'aissh_app_config';

// 使用 localStorage 作为持久化方案
function loadConfigFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.warn(`Failed to load config from localStorage ${key}:`, error);
  }
  return defaultValue;
}

function saveConfigToStorage<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error(`Failed to save config to localStorage ${key}:`, error);
    throw error;
  }
}

export const useConfigStore = create<ConfigState>((set, get) => ({
  sshConfigs: [],
  aiConfigs: [],
  currentSshConfig: null,
  currentAiConfig: null,
  appConfig: defaultAppConfig,
  
  actions: {
    loadConfigs: async () => {
      try {
        // 从 localStorage 加载配置
        const sshConfigs = loadConfigFromStorage<SshConfig[]>(SSH_CONFIGS_KEY, []);
        const aiConfigs = loadConfigFromStorage<AiConfig[]>(AI_CONFIGS_KEY, []);
        const appConfig = loadConfigFromStorage<AppConfig>(APP_CONFIG_KEY, defaultAppConfig);
        
        set({ sshConfigs, aiConfigs, appConfig });
      } catch (error) {
        console.error('Failed to load configs:', error);
        // 如果加载失败，使用默认值
        set({
          sshConfigs: [],
          aiConfigs: [],
          appConfig: defaultAppConfig
        });
      }
    },
    
    saveSshConfig: async (config: SshConfig) => {
      try {
        const { sshConfigs } = get();
        const existingIndex = sshConfigs.findIndex(c => c.id === config.id);
        
        let updatedConfigs: SshConfig[];
        if (existingIndex >= 0) {
          updatedConfigs = [...sshConfigs];
          updatedConfigs[existingIndex] = config;
        } else {
          updatedConfigs = [...sshConfigs, config];
        }
        
        // 保存到 localStorage
        saveConfigToStorage(SSH_CONFIGS_KEY, updatedConfigs);
        
        set({ sshConfigs: updatedConfigs });
      } catch (error) {
        console.error('Failed to save SSH config:', error);
        throw error;
      }
    },
    
    saveAiConfig: async (config: AiConfig) => {
      try {
        const { aiConfigs } = get();
        const existingIndex = aiConfigs.findIndex(c => c.id === config.id);
        
        let updatedConfigs: AiConfig[];
        if (existingIndex >= 0) {
          updatedConfigs = [...aiConfigs];
          updatedConfigs[existingIndex] = config;
        } else {
          updatedConfigs = [...aiConfigs, config];
        }
        
        // 保存到 localStorage
        saveConfigToStorage(AI_CONFIGS_KEY, updatedConfigs);
        
        set({ aiConfigs: updatedConfigs });
      } catch (error) {
        console.error('Failed to save AI config:', error);
        throw error;
      }
    },
    
    setCurrentSshConfig: async (configId: string) => {
      try {
        const { sshConfigs } = get();
        const config = sshConfigs.find(c => c.id === configId);
        if (config) {
          // 更新应用配置中的当前SSH配置
          const { appConfig } = get();
          const updatedAppConfig = { ...appConfig, currentSshConfigId: configId };
          
          // 保存应用配置
          saveConfigToStorage(APP_CONFIG_KEY, updatedAppConfig);
          
          set({ currentSshConfig: config, appConfig: updatedAppConfig });
        }
      } catch (error) {
        console.error('Failed to set current SSH config:', error);
        throw error;
      }
    },
    
    setCurrentAiConfig: async (configId: string) => {
      try {
        const { aiConfigs } = get();
        const config = aiConfigs.find(c => c.id === configId);
        if (config) {
          // 更新应用配置中的当前AI配置
          const { appConfig } = get();
          const updatedAppConfig = { ...appConfig, currentAiConfigId: configId };
          
          // 保存应用配置
          saveConfigToStorage(APP_CONFIG_KEY, updatedAppConfig);
          
          set({ currentAiConfig: config, appConfig: updatedAppConfig });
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
        const { appConfig } = get();
        const updatedAppConfig = { ...appConfig, ...config };
        
        // 保存应用配置
        saveConfigToStorage(APP_CONFIG_KEY, updatedAppConfig);
        
        set({ appConfig: updatedAppConfig });
      } catch (error) {
        console.error('Failed to update app config:', error);
        throw error;
      }
    },
  },
}));