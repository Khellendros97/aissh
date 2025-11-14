import { create } from 'zustand';
import { FtpClient, FileInfo, FileOperation } from '../types/ftp';

interface FtpState {
  currentClient: FtpClient | null;
  currentPath: string;
  fileList: FileInfo[];
  isConnected: boolean;
  isLoading: boolean;
  
  actions: {
    connect: (config: any) => Promise<void>;
    disconnect: () => Promise<void>;
    listDirectory: (path: string) => Promise<FileInfo[]>;
    downloadFile: (remotePath: string, localPath: string) => Promise<void>;
    uploadFile: (localPath: string, remotePath: string) => Promise<void>;
    deleteFile: (path: string) => Promise<void>;
    createDirectory: (path: string) => Promise<void>;
    renameFile: (oldPath: string, newPath: string) => Promise<void>;
    changeDirectory: (path: string) => Promise<void>;
  };
}

// 模拟文件数据
const mockFiles: FileInfo[] = [
  {
    name: 'home',
    path: '/home',
    size: 4096,
    isDir: true,
    modified: '2024-01-15T10:30:00Z'
  },
  {
    name: 'etc',
    path: '/etc',
    size: 4096,
    isDir: true,
    modified: '2024-01-15T09:15:00Z'
  },
  {
    name: 'var',
    path: '/var',
    size: 4096,
    isDir: true,
    modified: '2024-01-15T08:45:00Z'
  },
  {
    name: 'readme.txt',
    path: '/readme.txt',
    size: 1024,
    isDir: false,
    modified: '2024-01-14T16:20:00Z'
  },
  {
    name: 'config.json',
    path: '/config.json',
    size: 2048,
    isDir: false,
    modified: '2024-01-14T14:10:00Z'
  }
];

export const useFtpStore = create<FtpState>((set, get) => ({
  currentClient: null,
  currentPath: '/',
  fileList: [],
  isConnected: false,
  isLoading: false,
  
  actions: {
    connect: async (config: any) => {
      try {
        set({ isLoading: true });
        
        // 模拟连接过程
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        const newClient: FtpClient = {
          id: Math.random().toString(36).substring(2) + Date.now().toString(36),
          config,
          isConnected: true,
          currentPath: '/',
          operations: []
        };
        
        set({
          currentClient: newClient,
          isConnected: true,
          currentPath: '/',
          fileList: mockFiles,
          isLoading: false
        });
        
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },
    
    disconnect: async () => {
      set({
        currentClient: null,
        isConnected: false,
        currentPath: '/',
        fileList: []
      });
    },
    
    listDirectory: async (path: string): Promise<FileInfo[]> => {
      try {
        set({ isLoading: true });
        
        // 模拟目录列表获取
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // 根据路径返回不同的模拟文件
        const files = path === '/' ? mockFiles : [
          {
            name: 'subfile.txt',
            path: `${path}/subfile.txt`,
            size: 512,
            isDir: false,
            modified: '2024-01-15T11:00:00Z'
          },
          {
            name: 'subdir',
            path: `${path}/subdir`,
            size: 4096,
            isDir: true,
            modified: '2024-01-15T10:45:00Z'
          }
        ];
        
        set({ fileList: files, currentPath: path, isLoading: false });
        return files;
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },
    
    downloadFile: async (remotePath: string, localPath: string) => {
      try {
        set({ isLoading: true });
        
        // 模拟下载过程
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const operation: FileOperation = {
          operationType: 'download',
          source: remotePath,
          destination: localPath,
          timestamp: new Date().toISOString(),
          success: true
        };
        
        // 更新客户端操作记录
        set(state => ({
          currentClient: state.currentClient ? {
            ...state.currentClient,
            operations: [...state.currentClient.operations, operation]
          } : null,
          isLoading: false
        }));
        
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },
    
    uploadFile: async (localPath: string, remotePath: string) => {
      try {
        set({ isLoading: true });
        
        // 模拟上传过程
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const operation: FileOperation = {
          operationType: 'upload',
          source: localPath,
          destination: remotePath,
          timestamp: new Date().toISOString(),
          success: true
        };
        
        // 更新客户端操作记录
        set(state => ({
          currentClient: state.currentClient ? {
            ...state.currentClient,
            operations: [...state.currentClient.operations, operation]
          } : null,
          isLoading: false
        }));
        
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },
    
    deleteFile: async (path: string) => {
      try {
        set({ isLoading: true });
        
        // 模拟删除过程
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const operation: FileOperation = {
          operationType: 'delete',
          source: path,
          timestamp: new Date().toISOString(),
          success: true
        };
        
        // 更新文件列表
        set(state => ({
          fileList: state.fileList.filter(file => file.path !== path),
          currentClient: state.currentClient ? {
            ...state.currentClient,
            operations: [...state.currentClient.operations, operation]
          } : null,
          isLoading: false
        }));
        
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },
    
    createDirectory: async (path: string) => {
      try {
        set({ isLoading: true });
        
        // 模拟创建目录过程
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const newDir: FileInfo = {
          name: path.split('/').pop() || 'newdir',
          path,
          size: 4096,
          isDir: true,
          modified: new Date().toISOString()
        };
        
        const operation: FileOperation = {
          operationType: 'createDir',
          source: path,
          timestamp: new Date().toISOString(),
          success: true
        };
        
        // 更新文件列表
        set(state => ({
          fileList: [...state.fileList, newDir],
          currentClient: state.currentClient ? {
            ...state.currentClient,
            operations: [...state.currentClient.operations, operation]
          } : null,
          isLoading: false
        }));
        
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },
    
    renameFile: async (oldPath: string, newPath: string) => {
      try {
        set({ isLoading: true });
        
        // 模拟重命名过程
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const operation: FileOperation = {
          operationType: 'rename',
          source: oldPath,
          destination: newPath,
          timestamp: new Date().toISOString(),
          success: true
        };
        
        // 更新文件列表
        set(state => ({
          fileList: state.fileList.map(file => 
            file.path === oldPath 
              ? { ...file, name: newPath.split('/').pop() || file.name, path: newPath }
              : file
          ),
          currentClient: state.currentClient ? {
            ...state.currentClient,
            operations: [...state.currentClient.operations, operation]
          } : null,
          isLoading: false
        }));
        
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },
    
    changeDirectory: async (path: string) => {
      const { listDirectory } = get().actions;
      await listDirectory(path);
    }
  }
}));