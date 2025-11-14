import { create } from 'zustand';
import { ChatSession, ChatMessage, CommandSuggestion } from '../types/ai';
import { useConfigStore } from './configStore';

interface AiState {
  chatSessions: ChatSession[];
  activeSessionId: string | null;
  isGenerating: boolean;
  
  actions: {
    sendMessage: (message: string, sessionId?: string) => Promise<void>;
    createNewChat: () => void;
    switchSession: (sessionId: string) => void;
    deleteSession: (sessionId: string) => void;
    getCommandSuggestion: (task: string) => Promise<CommandSuggestion>;
    executeSuggestion: (suggestion: CommandSuggestion) => Promise<void>;
    clearSessionMessages: (sessionId: string) => void;
  };
}

// 模拟初始聊天会话
const initialSession: ChatSession = {
  id: 'default-session',
  messages: [
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: '你好！我是AISSH助手，可以帮助你管理远程服务器。你可以问我关于服务器管理、命令执行、文件操作等问题。',
      timestamp: new Date().toISOString()
    }
  ],
  title: '欢迎对话',
  createdAt: new Date().toISOString()
};

export const useAiStore = create<AiState>((set, get) => ({
  chatSessions: [initialSession],
  activeSessionId: 'default-session',
  isGenerating: false,
  
  actions: {
    sendMessage: async (message: string, sessionId?: string) => {
      try {
        const { chatSessions, activeSessionId } = get();
        const targetSessionId = sessionId || activeSessionId;
        
        if (!targetSessionId) {
          throw new Error('没有活跃的聊天会话');
        }
        
        set({ isGenerating: true });
        
        // 添加用户消息
        const userMessage: ChatMessage = {
          id: Math.random().toString(36).substring(2) + Date.now().toString(36),
          role: 'user',
          content: message,
          timestamp: new Date().toISOString()
        };
        
        // 更新会话消息
        const updatedSessions = chatSessions.map(session => 
          session.id === targetSessionId
            ? { ...session, messages: [...session.messages, userMessage] }
            : session
        );
        
        set({ chatSessions: updatedSessions });
        
        // 模拟AI响应
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // 生成AI响应
        const aiResponse: ChatMessage = {
          id: Math.random().toString(36).substring(2) + Date.now().toString(36),
          role: 'assistant',
          content: generateAiResponse(message),
          timestamp: new Date().toISOString()
        };
        
        // 更新会话消息
        const finalSessions = updatedSessions.map(session => 
          session.id === targetSessionId
            ? { ...session, messages: [...session.messages, aiResponse] }
            : session
        );
        
        set({ 
          chatSessions: finalSessions,
          isGenerating: false 
        });
        
      } catch (error) {
        set({ isGenerating: false });
        throw error;
      }
    },
    
    createNewChat: () => {
      const newSession: ChatSession = {
        id: Math.random().toString(36).substring(2) + Date.now().toString(36),
        messages: [
          {
            id: 'welcome-msg',
            role: 'assistant',
            content: '你好！我是AISSH助手，有什么可以帮助你的吗？',
            timestamp: new Date().toISOString()
          }
        ],
        title: '新对话',
        createdAt: new Date().toISOString()
      };
      
      set(state => ({
        chatSessions: [...state.chatSessions, newSession],
        activeSessionId: newSession.id
      }));
    },
    
    switchSession: (sessionId: string) => {
      set({ activeSessionId: sessionId });
    },
    
    deleteSession: (sessionId: string) => {
      set(state => ({
        chatSessions: state.chatSessions.filter(session => session.id !== sessionId),
        activeSessionId: state.activeSessionId === sessionId ? 
          (state.chatSessions.length > 1 ? state.chatSessions[0].id : null) : 
          state.activeSessionId
      }));
    },
    
    getCommandSuggestion: async (task: string): Promise<CommandSuggestion> => {
      try {
        // 模拟AI分析任务并生成命令建议
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const suggestions: Record<string, CommandSuggestion> = {
          '查看磁盘使用情况': {
            command: 'df -h',
            explanation: '显示磁盘空间使用情况，以人类可读的格式',
            riskLevel: 'low',
            requiresConfirmation: false
          },
          '查看系统负载': {
            command: 'uptime',
            explanation: '显示系统运行时间和平均负载',
            riskLevel: 'low',
            requiresConfirmation: false
          },
          '重启服务': {
            command: 'sudo systemctl restart nginx',
            explanation: '重启nginx服务，需要管理员权限',
            riskLevel: 'medium',
            requiresConfirmation: true
          },
          '删除日志文件': {
            command: 'sudo rm -rf /var/log/nginx/*.log',
            explanation: '删除nginx日志文件，此操作不可逆',
            riskLevel: 'high',
            requiresConfirmation: true
          }
        };
        
        // 根据任务内容返回相应的建议
        const matchedKey = Object.keys(suggestions).find(key => 
          task.toLowerCase().includes(key.toLowerCase())
        );
        
        return matchedKey ? suggestions[matchedKey] : {
          command: 'ls -la',
          explanation: '列出当前目录的详细文件信息',
          riskLevel: 'low',
          requiresConfirmation: false
        };
        
      } catch (error) {
        throw new Error('获取命令建议失败');
      }
    },
    
    executeSuggestion: async (suggestion: CommandSuggestion) => {
      // 这里可以集成到SSH store执行命令
      console.log('执行命令建议:', suggestion);
      // TODO: 集成到SSH执行逻辑
    },
    
    clearSessionMessages: (sessionId: string) => {
      set(state => ({
        chatSessions: state.chatSessions.map(session => 
          session.id === sessionId
            ? { ...session, messages: [] }
            : session
        )
      }));
    }
  }
}));

// 模拟AI响应生成
function generateAiResponse(userMessage: string): string {
  const responses: Record<string, string> = {
    '你好': '你好！我是AISSH助手，可以帮助你管理远程服务器。',
    '帮助': '我可以帮助你：\n1. 执行SSH命令\n2. 管理远程文件\n3. 分析系统状态\n4. 提供命令建议\n请告诉我你需要什么帮助？',
    '磁盘空间': '要查看磁盘空间使用情况，可以执行命令：`df -h`\n这个命令会以人类可读的格式显示磁盘使用情况。',
    '系统状态': '要查看系统状态，可以执行：\n- `uptime` - 查看系统负载\n- `free -h` - 查看内存使用\n- `top` - 查看进程信息',
    '文件操作': '常用的文件操作命令：\n- `ls -la` - 列出文件\n- `cd` - 切换目录\n- `cp` - 复制文件\n- `mv` - 移动文件\n- `rm` - 删除文件'
  };
  
  const matchedKey = Object.keys(responses).find(key => 
    userMessage.toLowerCase().includes(key.toLowerCase())
  );
  
  return matchedKey ? responses[matchedKey] : 
    `我理解你想了解关于"${userMessage}"的信息。作为AISSH助手，我可以帮你：\n\n1. 执行相关的系统命令\n2. 分析服务器状态\n3. 提供最佳实践建议\n4. 协助文件管理操作\n\n请告诉我更具体的要求，或者我可以为你生成相应的命令建议。`;
}