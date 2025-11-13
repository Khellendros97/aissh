// 通用类型定义
export interface BaseConfig {
  id: string;
  name: string;
}

// 生成唯一 ID
export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}