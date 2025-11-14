import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Card, 
  Button, 
  Space, 
  Typography, 
  List, 
  Tag, 
  message, 
  Empty,
  Modal,
  Form,
  Input,
  Select,
  Switch,
  Divider
} from 'antd';
import { 
  PlusOutlined, 
  SettingOutlined, 
  PlayCircleOutlined, 
  DeleteOutlined,
  EditOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { useConfigStore } from '../../stores/configStore';
import { useSshStore } from '../../stores/sshStore';
import type { SshConfig } from '../../types/ssh';
import './WelcomePage.css';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const WelcomePage: React.FC = () => {
  const navigate = useNavigate();
  const [configModalVisible, setConfigModalVisible] = useState(false);
  const [editingConfig, setEditingConfig] = useState<SshConfig | null>(null);
  const [form] = Form.useForm();

  const { 
    sshConfigs, 
    currentSshConfig, 
    actions: configActions 
  } = useConfigStore();
  
  const { 
    actions: sshActions,
    isConnecting 
  } = useSshStore();

  useEffect(() => {
    configActions.loadConfigs();
  }, []);

  const handleServerSelect = async (config: SshConfig) => {
    try {
      await sshActions.connect(config.id);
      message.success(`已连接到 ${config.name}`);
      navigate('/main');
    } catch (error) {
      message.error('连接失败，请检查配置');
    }
  };

  const handleQuickStart = () => {
    if (currentSshConfig) {
      handleServerSelect(currentSshConfig);
    } else if (sshConfigs.length > 0) {
      handleServerSelect(sshConfigs[0]);
    } else {
      message.info('请先添加服务器配置');
      setConfigModalVisible(true);
    }
  };

  const handleCreateConfig = (values: any) => {
    const newConfig: SshConfig = {
      id: editingConfig?.id || Math.random().toString(36).substring(2) + Date.now().toString(36),
      name: values.name,
      host: values.host,
      port: values.port,
      username: values.username,
      authMethod: values.authMethod,
      ...(values.authMethod === 'password' && { password: values.password }),
      ...(values.authMethod === 'privateKey' && { privateKeyPath: values.privateKeyPath }),
    };

    configActions.saveSshConfig(newConfig)
      .then(() => {
        message.success(editingConfig ? '配置更新成功' : '配置创建成功');
        setConfigModalVisible(false);
        setEditingConfig(null);
        form.resetFields();
      })
      .catch(() => {
        message.error('保存配置失败');
      });
  };

  const handleEditConfig = (config: SshConfig) => {
    setEditingConfig(config);
    form.setFieldsValue(config);
    setConfigModalVisible(true);
  };

  const handleDeleteConfig = (config: SshConfig) => {
    Modal.confirm({
      title: `确认删除 ${config.name}?`,
      content: '此操作不可恢复',
      okText: '确认',
      cancelText: '取消',
      okType: 'danger',
      onOk: () => {
        // 这里需要实现删除配置的逻辑
        message.info('删除功能待实现');
      }
    });
  };

  const handleSetCurrentConfig = (config: SshConfig) => {
    configActions.setCurrentSshConfig(config.id)
      .then(() => {
        message.success(`已设置为默认配置: ${config.name}`);
      })
      .catch(() => {
        message.error('设置默认配置失败');
      });
  };

  const renderServerCard = (config: SshConfig) => (
    <Card
      key={config.id}
      className={`server-card ${currentSshConfig?.id === config.id ? 'current-server' : ''}`}
      actions={[
        <Button 
          type="link" 
          icon={<PlayCircleOutlined />}
          onClick={() => handleServerSelect(config)}
          loading={isConnecting}
        >
          连接
        </Button>,
        <Button 
          type="link" 
          icon={<EditOutlined />}
          onClick={() => handleEditConfig(config)}
        >
          编辑
        </Button>,
        <Button 
          type="link" 
          icon={<CheckCircleOutlined />}
          onClick={() => handleSetCurrentConfig(config)}
        >
          设为默认
        </Button>,
        <Button 
          type="link" 
          danger 
          icon={<DeleteOutlined />}
          onClick={() => handleDeleteConfig(config)}
        >
          删除
        </Button>
      ]}
    >
      <div className="server-info">
        <div className="server-header">
          <Title level={4} className="server-name">
            {config.name}
            {currentSshConfig?.id === config.id && (
              <Tag color="blue" className="current-tag">默认</Tag>
            )}
          </Title>
          <Tag color="green" className="status-tag">就绪</Tag>
        </div>
        
        <div className="server-details">
          <div className="detail-item">
            <Text type="secondary">地址: </Text>
            <Text strong>{config.host}:{config.port}</Text>
          </div>
          <div className="detail-item">
            <Text type="secondary">用户: </Text>
            <Text strong>{config.username}</Text>
          </div>
          <div className="detail-item">
            <Text type="secondary">认证: </Text>
            <Text strong>
              {config.authMethod === 'password' ? '密码' : 
               config.authMethod === 'privateKey' ? '密钥' : '代理'}
            </Text>
          </div>
        </div>
      </div>
    </Card>
  );

  return (
    <div className="welcome-page">
      {/* 头部区域 */}
      <div className="welcome-header">
        <div className="header-content">
          <Title level={1} className="app-title">AISSH</Title>
          <Title level={3} type="secondary" className="app-subtitle">
            AI 增强的远程服务器管理工具
          </Title>
          <Paragraph className="app-description">
            集成了 SSH 终端、文件管理和 AI 助手的现代化服务器管理工具
          </Paragraph>
        </div>
      </div>

      {/* 主要内容区域 */}
      <div className="welcome-content">
        <div className="quick-actions">
          <Card className="actions-card">
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Button 
                type="primary" 
                size="large" 
                icon={<PlayCircleOutlined />}
                onClick={handleQuickStart}
                loading={isConnecting}
                block
              >
                快速开始
              </Button>
              
              <Button 
                size="large" 
                icon={<PlusOutlined />}
                onClick={() => {
                  setEditingConfig(null);
                  form.resetFields();
                  setConfigModalVisible(true);
                }}
                block
              >
                添加服务器
              </Button>
              
              <Button 
                size="large" 
                icon={<SettingOutlined />}
                onClick={() => navigate('/config')}
                block
              >
                配置管理
              </Button>
            </Space>
          </Card>
        </div>

        <div className="server-list">
          <Card 
            title={
              <Space>
                <Title level={4} style={{ margin: 0 }}>服务器列表</Title>
                <Tag color="blue">{sshConfigs.length} 个服务器</Tag>
              </Space>
            }
            className="servers-card"
          >
            {sshConfigs.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="暂无服务器配置"
              >
                <Button 
                  type="primary" 
                  icon={<PlusOutlined />}
                  onClick={() => setConfigModalVisible(true)}
                >
                  添加第一个服务器
                </Button>
              </Empty>
            ) : (
              <div className="servers-grid">
                {sshConfigs.map(renderServerCard)}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* 配置模态框 */}
      <Modal
        title={editingConfig ? '编辑服务器配置' : '添加服务器配置'}
        open={configModalVisible}
        onCancel={() => {
          setConfigModalVisible(false);
          setEditingConfig(null);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateConfig}
          initialValues={{
            port: 22,
            authMethod: 'password'
          }}
        >
          <Form.Item
            name="name"
            label="配置名称"
            rules={[{ required: true, message: '请输入配置名称' }]}
          >
            <Input placeholder="例如：生产服务器" />
          </Form.Item>

          <Form.Item
            name="host"
            label="服务器地址"
            rules={[{ required: true, message: '请输入服务器地址' }]}
          >
            <Input placeholder="例如：192.168.1.100 或 example.com" />
          </Form.Item>

          <Form.Item
            name="port"
            label="端口"
            rules={[{ required: true, message: '请输入端口号' }]}
          >
            <Input type="number" placeholder="默认 22" />
          </Form.Item>

          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="例如：root" />
          </Form.Item>

          <Form.Item
            name="authMethod"
            label="认证方式"
            rules={[{ required: true, message: '请选择认证方式' }]}
          >
            <Select>
              <Option value="password">密码认证</Option>
              <Option value="privateKey">私钥认证</Option>
              <Option value="agent">SSH代理</Option>
            </Select>
          </Form.Item>

          <Form.Item
            noStyle
            shouldUpdate={(prevValues, currentValues) => 
              prevValues.authMethod !== currentValues.authMethod
            }
          >
            {({ getFieldValue }) => {
              const authMethod = getFieldValue('authMethod');
              
              if (authMethod === 'password') {
                return (
                  <Form.Item
                    name="password"
                    label="密码"
                    rules={[{ required: true, message: '请输入密码' }]}
                  >
                    <Input.Password placeholder="请输入密码" />
                  </Form.Item>
                );
              }
              
              if (authMethod === 'privateKey') {
                return (
                  <Form.Item
                    name="privateKeyPath"
                    label="私钥路径"
                    rules={[{ required: true, message: '请输入私钥路径' }]}
                  >
                    <Input placeholder="例如：~/.ssh/id_rsa" />
                  </Form.Item>
                );
              }
              
              return null;
            }}
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                {editingConfig ? '更新配置' : '创建配置'}
              </Button>
              <Button onClick={() => setConfigModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default WelcomePage;