import { create } from 'zustand';
import { SshSession, CommandResult } from '../types/ssh';
import { useConfigStore } from './configStore';

interface SshState {
  sessions: SshSession[];
  activeSessionId: string | null;
  isConnecting: boolean;
  
  actions: {
    connect: (configId: string) => Promise<void>;
    executeCommand: (sessionId: string, command: string) => Promise<CommandResult>;
    closeSession: (sessionId: string) => Promise<void>;
    createNewSession: (configId: string) => Promise<void>;
    setActiveSession: (sessionId: string) => void;
    clearSessionHistory: (sessionId: string) => void;
  };
}

export const useSshStore = create<SshState>((set, get) => ({
  sessions: [],
  activeSessionId: null,
  isConnecting: false,
  
  actions: {
    connect: async (configId: string) => {
      try {
        set({ isConnecting: true });
        
        const { sshConfigs } = useConfigStore.getState();
        const config = sshConfigs.find(c => c.id === configId);
        
        if (!config) {
          throw new Error('SSH配置不存在');
        }
        
        // 模拟连接过程
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const newSession: SshSession = {
          id: Math.random().toString(36).substring(2) + Date.now().toString(36),
          config,
          isConnected: true,
          history: []
        };
        
        set(state => ({
          sessions: [...state.sessions, newSession],
          activeSessionId: newSession.id,
          isConnecting: false
        }));
        
      } catch (error) {
        set({ isConnecting: false });
        throw error;
      }
    },
    
    executeCommand: async (sessionId: string, command: string): Promise<CommandResult> => {
      try {
        const { sessions } = get();
        const session = sessions.find(s => s.id === sessionId);
        
        if (!session) {
          throw new Error('会话不存在');
        }
        
        if (!session.isConnected) {
          throw new Error('会话未连接');
        }
        
        // 模拟命令执行
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const result: CommandResult = {
          command,
          output: `命令执行结果: ${command}\n模拟输出内容...`,
          error: '',
          exitCode: 0,
          timestamp: new Date().toISOString()
        };
        
        // 更新会话历史
        set(state => ({
          sessions: state.sessions.map(s => 
            s.id === sessionId 
              ? { ...s, history: [...s.history, result] }
              : s
          )
        }));
        
        return result;
      } catch (error) {
        const errorResult: CommandResult = {
          command,
          output: '',
          error: error instanceof Error ? error.message : '执行命令时发生错误',
          exitCode: 1,
          timestamp: new Date().toISOString()
        };
        
        // 更新会话历史
        set(state => ({
          sessions: state.sessions.map(s => 
            s.id === sessionId 
              ? { ...s, history: [...s.history, errorResult] }
              : s
          )
        }));
        
        return errorResult;
      }
    },
    
    closeSession: async (sessionId: string) => {
      set(state => ({
        sessions: state.sessions.filter(s => s.id !== sessionId),
        activeSessionId: state.activeSessionId === sessionId ? null : state.activeSessionId
      }));
    },
    
    createNewSession: async (configId: string) => {
      const { connect } = get().actions;
      await connect(configId);
    },
    
    setActiveSession: (sessionId: string) => {
      set({ activeSessionId: sessionId });
    },
    
    clearSessionHistory: (sessionId: string) => {
      set(state => ({
        sessions: state.sessions.map(s => 
          s.id === sessionId 
            ? { ...s, history: [] }
            : s
        )
      }));
    }
  }
}));