import React, { useState } from 'react';
import { 
  Card, 
  List, 
  Button, 
  Space, 
  Tag, 
  Modal, 
  Empty,
  Typography 
} from 'antd';
import { PlusOutlined, EditOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { SshConfig } from '../../types/ssh';
import SshConfigForm from './SshConfigForm';

const { Title, Text } = Typography;

interface SshConfigPanelProps {
  configs: SshConfig[];
  currentConfig: SshConfig | null;
  onSave: (config: SshConfig) => Promise<void>;
  onSetCurrent: (configId: string) => Promise<void>;
  onTest: (config: SshConfig) => Promise<boolean>;
}

const SshConfigPanel: React.FC<SshConfigPanelProps> = ({
  configs,
  currentConfig,
  onSave,
  onSetCurrent,
  onTest,
}) => {
  const [formVisible, setFormVisible] = useState(false);
  const [editingConfig, setEditingConfig] = useState<SshConfig | undefined>();

  const handleAdd = () => {
    setEditingConfig(undefined);
    setFormVisible(true);
  };

  const handleEdit = (config: SshConfig) => {
    setEditingConfig(config);
    setFormVisible(true);
  };

  const handleFormSubmit = async (config: SshConfig) => {
    await onSave(config);
    setFormVisible(false);
    setEditingConfig(undefined);
  };

  const handleFormCancel = () => {
    setFormVisible(false);
    setEditingConfig(undefined);
  };

  const getAuthMethodText = (method: string) => {
    switch (method) {
      case 'password': return '密码';
      case 'privateKey': return '私钥';
      case 'agent': return 'SSH Agent';
      default: return method;
    }
  };

  return (
    <div className="ssh-config-panel">
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4}>SSH 服务器配置</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          添加服务器
        </Button>
      </div>

      {configs.length === 0 ? (
        <Empty 
          description="暂无 SSH 配置" 
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          <Button type="primary" onClick={handleAdd}>
            添加第一个服务器
          </Button>
        </Empty>
      ) : (
        <List
          dataSource={configs}
          renderItem={(config) => (
            <List.Item
              actions={[
                <Button 
                  type="link" 
                  icon={<EditOutlined />} 
                  onClick={() => handleEdit(config)}
                >
                  编辑
                </Button>,
                <Button 
                  type="link"
                  onClick={() => onSetCurrent(config.id)}
                  disabled={currentConfig?.id === config.id}
                >
                  {currentConfig?.id === config.id ? (
                    <Space>
                      <CheckCircleOutlined style={{ color: '#52c41a' }} />
                      当前配置
                    </Space>
                  ) : (
                    '设为当前'
                  )}
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={
                  <Space>
                    <Text strong>{config.name}</Text>
                    {currentConfig?.id === config.id && (
                      <Tag color="green">当前</Tag>
                    )}
                  </Space>
                }
                description={
                  <Space direction="vertical" size={0}>
                    <Text type="secondary">
                      {config.username}@{config.host}:{config.port}
                    </Text>
                    <Tag color="blue">{getAuthMethodText(config.authMethod)}</Tag>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      )}

      <Modal
        title={editingConfig ? '编辑 SSH 配置' : '添加 SSH 配置'}
        open={formVisible}
        onCancel={handleFormCancel}
        footer={null}
        width={600}
      >
        <SshConfigForm
          config={editingConfig}
          onSave={handleFormSubmit}
          onTest={onTest}
          onCancel={handleFormCancel}
        />
      </Modal>
    </div>
  );
};

export default SshConfigPanel;