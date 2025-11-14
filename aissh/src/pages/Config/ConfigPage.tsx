import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tabs, Card, message, Button, Space } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useConfigStore } from '../../stores/configStore';
import SshConfigPanel from './SshConfigPanel';
import AiConfigPanel from './AiConfigPanel';
import AppConfigPanel from './AppConfigPanel';

const ConfigPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    sshConfigs,
    aiConfigs,
    currentSshConfig,
    currentAiConfig,
    actions
  } = useConfigStore();
  
  const [activeTab, setActiveTab] = useState<'ssh' | 'ai' | 'app'>('ssh');

  useEffect(() => {
    // 加载配置数据
    actions.loadConfigs();
  }, []);

  const handleSaveSshConfig = async (config: any) => {
    try {
      await actions.saveSshConfig(config);
      message.success('SSH 配置保存成功');
    } catch (error) {
      message.error('SSH 配置保存失败');
    }
  };

  const handleSaveAiConfig = async (config: any) => {
    try {
      await actions.saveAiConfig(config);
      message.success('AI 配置保存成功');
    } catch (error) {
      message.error('AI 配置保存失败');
    }
  };

  const handleTestSshConnection = async (config: any) => {
    try {
      const success = await actions.testSshConnection(config);
      return success;
    } catch (error) {
      message.error('SSH 连接测试失败');
      return false;
    }
  };

  const handleTestAiConnection = async (config: any) => {
    try {
      const success = await actions.testAiConnection(config);
      return success;
    } catch (error) {
      message.error('AI 连接测试失败');
      return false;
    }
  };

  const handleSetCurrentSshConfig = async (configId: string) => {
    try {
      await actions.setCurrentSshConfig(configId);
      message.success('已设置为当前 SSH 配置');
    } catch (error) {
      message.error('设置当前 SSH 配置失败');
    }
  };

  const handleSetCurrentAiConfig = async (configId: string) => {
    try {
      await actions.setCurrentAiConfig(configId);
      message.success('已设置为当前 AI 配置');
    } catch (error) {
      message.error('设置当前 AI 配置失败');
    }
  };

  return (
    <div className="config-page" style={{ padding: '24px' }}>
      <Card>
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/')}
              size="large"
            >
              返回首页
            </Button>
          </Space>
        </div>
        <Tabs
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key as any)}
          items={[
            {
              key: 'ssh',
              label: 'SSH 配置',
              children: (
                <SshConfigPanel
                  configs={sshConfigs}
                  currentConfig={currentSshConfig}
                  onSave={handleSaveSshConfig}
                  onSetCurrent={handleSetCurrentSshConfig}
                  onTest={handleTestSshConnection}
                />
              ),
            },
            {
              key: 'ai',
              label: 'AI 配置',
              children: (
                <AiConfigPanel
                  configs={aiConfigs}
                  currentConfig={currentAiConfig}
                  onSave={handleSaveAiConfig}
                  onSetCurrent={handleSetCurrentAiConfig}
                  onTest={handleTestAiConnection}
                />
              ),
            },
            {
              key: 'app',
              label: '应用设置',
              children: <AppConfigPanel />,
            },
          ]}
        />
      </Card>
    </div>
  );
};

export default ConfigPage;