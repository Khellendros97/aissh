import React, { useState, useRef, useEffect } from 'react';
import { 
  Input, 
  Button, 
  Space, 
  message, 
  Typography, 
  Card, 
  Tabs,
  Dropdown,
  MenuProps,
  Tag,
  Avatar,
  Tooltip
} from 'antd';
import { 
  SendOutlined, 
  PlusOutlined, 
  DeleteOutlined, 
  UserOutlined,
  RobotOutlined,
  MoreOutlined,
  CopyOutlined,
  ClearOutlined
} from '@ant-design/icons';
import { useAiStore } from '../../stores/aiStore';
import { useConfigStore } from '../../stores/configStore';
import type { ChatMessage } from '../../types/ai';
import './AiChat.css';

const { TextArea } = Input;
const { Text, Title } = Typography;

const AiChat: React.FC = () => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { 
    chatSessions, 
    activeSessionId, 
    isGenerating, 
    actions 
  } = useAiStore();
  
  const { currentAiConfig } = useConfigStore();

  const activeSession = chatSessions.find(s => s.id === activeSessionId);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages]);

  const handleSend = async () => {
    if (!input.trim()) {
      message.warning('请输入消息');
      return;
    }

    if (!currentAiConfig) {
      message.warning('请先配置AI服务');
      return;
    }

    try {
      await actions.sendMessage(input);
      setInput('');
    } catch (error) {
      message.error('发送消息失败');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewChat = () => {
    actions.createNewChat();
    message.success('新对话已创建');
  };

  const handleDeleteChat = (sessionId: string) => {
    if (chatSessions.length <= 1) {
      message.warning('至少需要保留一个对话');
      return;
    }

    actions.deleteSession(sessionId);
    message.success('对话已删除');
  };

  const handleClearMessages = (sessionId: string) => {
    actions.clearSessionMessages(sessionId);
    message.success('消息已清空');
  };

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content)
      .then(() => message.success('消息已复制到剪贴板'))
      .catch(() => message.error('复制失败'));
  };

  const getMessageActions = (message: ChatMessage): MenuProps['items'] => [
    {
      key: 'copy',
      label: '复制',
      icon: <CopyOutlined />,
      onClick: () => handleCopyMessage(message.content)
    }
  ];

  const getSessionActions = (sessionId: string): MenuProps['items'] => [
    {
      key: 'clear',
      label: '清空消息',
      icon: <ClearOutlined />,
      onClick: () => handleClearMessages(sessionId)
    },
    {
      type: 'divider'
    },
    {
      key: 'delete',
      label: '删除对话',
      icon: <DeleteOutlined />,
      danger: true,
      onClick: () => handleDeleteChat(sessionId)
    }
  ];

  const renderMessage = (message: ChatMessage) => {
    const isUser = message.role === 'user';
    
    return (
      <div key={message.id} className={`message ${isUser ? 'user-message' : 'ai-message'}`}>
        <div className="message-avatar">
          <Avatar 
            size="small" 
            icon={isUser ? <UserOutlined /> : <RobotOutlined />}
            style={{ 
              backgroundColor: isUser ? '#1890ff' : '#52c41a' 
            }}
          />
        </div>
        
        <div className="message-content">
          <div className="message-header">
            <Text strong className="message-sender">
              {isUser ? '你' : 'AI助手'}
            </Text>
            <Text type="secondary" className="message-time">
              {new Date(message.timestamp).toLocaleTimeString()}
            </Text>
          </div>
          
          <div className="message-body">
            <Text className="message-text">
              {message.content}
            </Text>
          </div>
          
          <div className="message-actions">
            <Dropdown menu={{ items: getMessageActions(message) }} trigger={['click']}>
              <Button type="text" size="small" icon={<MoreOutlined />} />
            </Dropdown>
          </div>
        </div>
      </div>
    );
  };

  if (!currentAiConfig) {
    return (
      <div className="ai-chat-disconnected">
        <Card className="disconnected-card">
          <div className="disconnected-content">
            <RobotOutlined style={{ fontSize: 48, color: '#d9d9d9', marginBottom: 16 }} />
            <Title level={4} type="secondary">AI助手</Title>
            <Text type="secondary">请先配置AI服务以启用智能助手功能</Text>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="ai-chat">
      {/* 会话标签页 */}
      <div className="chat-header">
        <div className="chat-tabs">
          <Tabs
            type="card"
            size="small"
            activeKey={activeSessionId || ''}
            onChange={actions.switchSession}
            tabBarExtraContent={
              <Button 
                type="primary" 
                size="small" 
                icon={<PlusOutlined />}
                onClick={handleNewChat}
              >
                新建
              </Button>
            }
            items={chatSessions.map(session => ({
              key: session.id,
              label: (
                <Space>
                  <Text>{session.title}</Text>
                  <Dropdown menu={{ items: getSessionActions(session.id) }} trigger={['click']}>
                    <Button 
                      type="text" 
                      size="small" 
                      icon={<MoreOutlined />}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </Dropdown>
                </Space>
              )
            }))}
          />
        </div>
        
        <div className="ai-config-info">
          <Tag color="blue" className="model-tag">
            {currentAiConfig.model}
          </Tag>
        </div>
      </div>

      {/* 消息区域 */}
      <div className="chat-messages">
        {activeSession?.messages.length === 0 ? (
          <div className="empty-messages">
            <RobotOutlined style={{ fontSize: 64, color: '#d9d9d9', marginBottom: 16 }} />
            <Title level={4} type="secondary">开始对话</Title>
            <Text type="secondary">向AI助手提问，获取服务器管理建议</Text>
          </div>
        ) : (
          <>
            {activeSession?.messages.map(renderMessage)}
            {isGenerating && (
              <div className="message ai-message generating">
                <div className="message-avatar">
                  <Avatar 
                    size="small" 
                    icon={<RobotOutlined />}
                    style={{ backgroundColor: '#52c41a' }}
                  />
                </div>
                <div className="message-content">
                  <div className="message-header">
                    <Text strong className="message-sender">AI助手</Text>
                    <Text type="secondary" className="message-time">正在输入...</Text>
                  </div>
                  <div className="message-body">
                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* 输入区域 */}
      <div className="chat-input-area">
        <div className="input-container">
          <TextArea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="输入消息... (Enter发送，Shift+Enter换行)"
            autoSize={{ minRows: 1, maxRows: 4 }}
            className="message-input"
            disabled={isGenerating}
          />
          
          <Tooltip title="发送消息">
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={handleSend}
              loading={isGenerating}
              disabled={!input.trim()}
              className="send-button"
            />
          </Tooltip>
        </div>
        
        <div className="input-tips">
          <Text type="secondary" className="tips-text">
            AI助手可以帮你分析系统状态、提供命令建议、协助文件操作等
          </Text>
        </div>
      </div>
    </div>
  );
};

export default AiChat;