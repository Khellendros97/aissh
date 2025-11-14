import React, { useState } from 'react';
import { Layout, Tabs, Button, Space, message, Typography } from 'antd';
import { PlusOutlined, SettingOutlined, HomeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useConfigStore } from '../../stores/configStore';
import { useSshStore } from '../../stores/sshStore';
import SshTerminal from './SshTerminal';
import FileManager from './FileManager';
import AiChat from './AiChat';
import './MainPage.css';

const { Header, Content, Sider } = Layout;
const { Title } = Typography;

const MainPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'ssh' | 'files'>('ssh');
  
  const { currentSshConfig } = useConfigStore();
  const { sessions, actions: sshActions } = useSshStore();

  const handleNewSession = async () => {
    if (!currentSshConfig) {
      message.warning('请先选择SSH配置');
      navigate('/config');
      return;
    }

    try {
      await sshActions.createNewSession(currentSshConfig.id);
      message.success('新会话创建成功');
    } catch (error) {
      message.error('创建会话失败');
    }
  };

  const handleNavigateToConfig = () => {
    navigate('/config');
  };

  const handleNavigateToHome = () => {
    navigate('/');
  };

  return (
    <Layout className="main-layout">
      <Header className="main-header">
        <div className="header-left">
          <Title level={3} style={{ color: 'white', margin: 0 }}>
            AISSH - {currentSshConfig?.name || '未连接'}
          </Title>
        </div>
        
        <div className="header-center">
          <Space>
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={handleNewSession}
              disabled={!currentSshConfig}
            >
              新建会话
            </Button>
            <span className="session-count">
              会话: {sessions.length}
            </span>
          </Space>
        </div>
        
        <div className="header-right">
          <Space>
            <Button 
              type="text" 
              icon={<HomeOutlined />}
              onClick={handleNavigateToHome}
              style={{ color: 'white' }}
            >
              首页
            </Button>
            <Button 
              type="text" 
              icon={<SettingOutlined />}
              onClick={handleNavigateToConfig}
              style={{ color: 'white' }}
            >
              配置
            </Button>
          </Space>
        </div>
      </Header>

      <Layout>
        {/* 左侧面板 - 文件管理器 */}
        <Sider width={300} className="left-panel">
          <div className="panel-header">
            <Title level={4} style={{ margin: 0 }}>文件管理器</Title>
          </div>
          <div className="panel-content">
            <FileManager />
          </div>
        </Sider>

        {/* 中间面板 - SSH终端和文件管理 */}
        <Content className="center-panel">
          <Tabs
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key as 'ssh' | 'files')}
            className="main-tabs"
            items={[
              {
                key: 'ssh',
                label: 'SSH 终端',
                children: <SshTerminal />
              },
              {
                key: 'files',
                label: '文件管理',
                children: <FileManager fullMode={true} />
              }
            ]}
          />
        </Content>

        {/* 右侧面板 - AI聊天 */}
        <Sider width={400} className="right-panel">
          <div className="panel-header">
            <Title level={4} style={{ margin: 0 }}>AI 助手</Title>
          </div>
          <div className="panel-content">
            <AiChat />
          </div>
        </Sider>
      </Layout>
    </Layout>
  );
};

export default MainPage;