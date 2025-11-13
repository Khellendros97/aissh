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
import { AiConfig } from '../../types/ai';
import AiConfigForm from './AiConfigForm';

const { Title, Text } = Typography;

interface AiConfigPanelProps {
  configs: AiConfig[];
  currentConfig: AiConfig | null;
  onSave: (config: AiConfig) => Promise<void>;
  onSetCurrent: (configId: string) => Promise<void>;
  onTest: (config: AiConfig) => Promise<boolean>;
}

const AiConfigPanel: React.FC<AiConfigPanelProps> = ({
  configs,
  currentConfig,
  onSave,
  onSetCurrent,
  onTest,
}) => {
  const [formVisible, setFormVisible] = useState(false);
  const [editingConfig, setEditingConfig] = useState<AiConfig | undefined>();

  const handleAdd = () => {
    setEditingConfig(undefined);
    setFormVisible(true);
  };

  const handleEdit = (config: AiConfig) => {
    setEditingConfig(config);
    setFormVisible(true);
  };

  const handleFormSubmit = async (config: AiConfig) => {
    await onSave(config);
    setFormVisible(false);
    setEditingConfig(undefined);
  };

  const handleFormCancel = () => {
    setFormVisible(false);
    setEditingConfig(undefined);
  };

  return (
    <div className="ai-config-panel">
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4}>AI 服务配置</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          添加 AI 服务
        </Button>
      </div>

      {configs.length === 0 ? (
        <Empty 
          description="暂无 AI 配置" 
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          <Button type="primary" onClick={handleAdd}>
            添加第一个 AI 服务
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
                      {config.apiUrl}
                    </Text>
                    <Space>
                      <Tag color="blue">{config.model}</Tag>
                      <Tag color="orange">温度: {config.temperature}</Tag>
                      <Tag color="purple">最大令牌: {config.maxTokens}</Tag>
                    </Space>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      )}

      <Modal
        title={editingConfig ? '编辑 AI 配置' : '添加 AI 配置'}
        open={formVisible}
        onCancel={handleFormCancel}
        footer={null}
        width={600}
      >
        <AiConfigForm
          config={editingConfig}
          onSave={handleFormSubmit}
          onTest={onTest}
          onCancel={handleFormCancel}
        />
      </Modal>
    </div>
  );
};

export default AiConfigPanel;