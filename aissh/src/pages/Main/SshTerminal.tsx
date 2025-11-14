import React, { useState, useRef, useEffect } from 'react';
import { Input, Button, Space, Tabs, message, Typography, Card, Tag } from 'antd';
import { PlayCircleOutlined, ClearOutlined, CopyOutlined } from '@ant-design/icons';
import { useSshStore } from '../../stores/sshStore';
import { useConfigStore } from '../../stores/configStore';
import './SshTerminal.css';

const { TextArea } = Input;
const { Text } = Typography;

const SshTerminal: React.FC = () => {
  const [input, setInput] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
  
  const { sessions, activeSessionId, actions } = useSshStore();
  const { currentSshConfig } = useConfigStore();

  const activeSession = sessions.find(s => s.id === activeSessionId);

  // 自动滚动到底部
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [activeSession?.history]);

  const handleExecute = async () => {
    if (!input.trim()) {
      message.warning('请输入命令');
      return;
    }

    if (!activeSessionId) {
      message.warning('请先连接到服务器');
      return;
    }

    try {
      setIsExecuting(true);
      await actions.executeCommand(activeSessionId, input);
      setInput('');
    } catch (error) {
      message.error('执行命令失败');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleClear = () => {
    if (activeSessionId) {
      actions.clearSessionHistory(activeSessionId);
    }
  };

  const handleCopyOutput = () => {
    if (!activeSession?.history.length) {
      message.warning('没有输出内容可复制');
      return;
    }

    const outputText = activeSession.history
      .map(result => `$ ${result.command}\n${result.output}${result.error ? `\n错误: ${result.error}` : ''}`)
      .join('\n\n');

    navigator.clipboard.writeText(outputText)
      .then(() => message.success('输出内容已复制到剪贴板'))
      .catch(() => message.error('复制失败'));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      handleExecute();
    }
  };

  const renderCommandResult = (result: any, index: number) => (
    <div key={index} className="command-result">
      <div className="command-line">
        <Tag color="blue" className="prompt-tag">$</Tag>
        <Text className="command-text">{result.command}</Text>
      </div>
      
      {result.output && (
        <div className="output-section">
          <Text className="output-text">{result.output}</Text>
        </div>
      )}
      
      {result.error && (
        <div className="error-section">
          <Tag color="red" className="error-tag">错误</Tag>
          <Text type="danger" className="error-text">{result.error}</Text>
        </div>
      )}
      
      <div className="result-meta">
        <Text type="secondary" className="timestamp">
          {new Date(result.timestamp).toLocaleString()}
        </Text>
        <Tag color={result.exitCode === 0 ? 'green' : 'red'} className="exit-code">
          退出码: {result.exitCode}
        </Tag>
      </div>
    </div>
  );

  if (!currentSshConfig) {
    return (
      <div className="ssh-terminal-disconnected">
        <Card className="disconnected-card">
          <div className="disconnected-content">
            <Text type="secondary">请先配置并连接到SSH服务器</Text>
            <Button type="primary" className="connect-button">
              前往配置
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!activeSession) {
    return (
      <div className="ssh-terminal-disconnected">
        <Card className="disconnected-card">
          <div className="disconnected-content">
            <Text type="secondary">未连接到服务器</Text>
            <Button 
              type="primary" 
              className="connect-button"
              onClick={() => actions.connect(currentSshConfig.id)}
            >
              连接服务器
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="ssh-terminal">
      {/* 会话标签页 */}
      {sessions.length > 1 && (
        <div className="session-tabs">
          <Tabs
            type="card"
            activeKey={activeSessionId || ''}
            onChange={actions.setActiveSession}
            items={sessions.map(session => ({
              key: session.id,
              label: (
                <Space>
                  <Tag color={session.isConnected ? 'green' : 'red'} className="status-tag">
                    {session.isConnected ? '已连接' : '未连接'}
                  </Tag>
                  {session.config.name}
                </Space>
              )
            }))}
          />
        </div>
      )}

      {/* 终端输出区域 */}
      <div className="terminal-output" ref={outputRef}>
        {activeSession.history.length === 0 ? (
          <div className="empty-output">
            <Text type="secondary">终端就绪，请输入命令...</Text>
          </div>
        ) : (
          activeSession.history.map(renderCommandResult)
        )}
      </div>

      {/* 命令输入区域 */}
      <div className="command-input-area">
        <div className="input-container">
          <TextArea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="输入命令 (Ctrl+Enter 执行)"
            autoSize={{ minRows: 1, maxRows: 3 }}
            className="command-input"
            disabled={isExecuting || !activeSession.isConnected}
          />
          
          <Space className="input-actions" direction="vertical">
            <Button
              type="primary"
              icon={<PlayCircleOutlined />}
              onClick={handleExecute}
              loading={isExecuting}
              disabled={!input.trim() || !activeSession.isConnected}
              className="execute-button"
            >
              执行
            </Button>
            
            <Space direction="vertical" size="small">
              <Button
                icon={<ClearOutlined />}
                onClick={handleClear}
                disabled={!activeSession.history.length}
                className="clear-button"
              >
                清空
              </Button>
              
              <Button
                icon={<CopyOutlined />}
                onClick={handleCopyOutput}
                disabled={!activeSession.history.length}
                className="copy-button"
              >
                复制
              </Button>
            </Space>
          </Space>
        </div>
        
        <div className="connection-status">
          <Tag color={activeSession.isConnected ? 'green' : 'red'}>
            {activeSession.isConnected ? '已连接' : '未连接'} - {activeSession.config.host}:{activeSession.config.port}
          </Tag>
        </div>
      </div>
    </div>
  );
};

export default SshTerminal;