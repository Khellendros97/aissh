import React, { useState } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  Space,
  message,
  Divider
} from 'antd';
import { open } from '@tauri-apps/plugin-dialog';
import { SshConfig, AuthMethod } from '../../types/ssh';
import { generateId } from '../../types';

interface SshConfigFormProps {
  config?: SshConfig;
  onSave: (config: SshConfig) => Promise<void>;
  onTest: (config: SshConfig) => Promise<boolean>;
  onCancel: () => void;
}

const SshConfigForm: React.FC<SshConfigFormProps> = ({
  config,
  onSave,
  onTest,
  onCancel,
}) => {
  const [form] = Form.useForm();
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  const authMethod = Form.useWatch('authMethod', form);

  const handleTest = async () => {
    try {
      const values = await form.validateFields();
      setTesting(true);
      
      const testConfig: SshConfig = {
        ...values,
        id: config?.id || generateId(),
      };
      
      const success = await onTest(testConfig);
      if (success) {
        message.success('连接测试成功');
      } else {
        message.error('连接测试失败');
      }
    } catch (error) {
      message.error('请先填写完整的配置信息');
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      
      const sshConfig: SshConfig = {
        ...values,
        id: config?.id || generateId(),
      };
      
      await onSave(sshConfig);
    } catch (error) {
      console.error('Save failed:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={{
        name: config?.name || '',
        host: config?.host || '',
        port: config?.port || 22,
        username: config?.username || '',
        authMethod: config?.authMethod || 'password',
        privateKeyPath: config?.privateKeyPath || '',
        password: config?.password || '',
        timeout: config?.timeout || 30,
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
        label="主机地址"
        rules={[{ required: true, message: '请输入主机地址' }]}
      >
        <Input placeholder="例如：192.168.1.100 或 example.com" />
      </Form.Item>

      <Form.Item
        name="port"
        label="端口"
        rules={[{ required: true, message: '请输入端口号' }]}
      >
        <InputNumber 
          min={1} 
          max={65535} 
          style={{ width: '100%' }}
          placeholder="默认：22"
        />
      </Form.Item>

      <Form.Item
        name="username"
        label="用户名"
        rules={[{ required: true, message: '请输入用户名' }]}
      >
        <Input placeholder="例如：root 或 admin" />
      </Form.Item>

      <Form.Item
        name="authMethod"
        label="认证方式"
        rules={[{ required: true, message: '请选择认证方式' }]}
      >
        <Select placeholder="选择认证方式">
          <Select.Option value="password">密码认证</Select.Option>
          <Select.Option value="privateKey">私钥认证</Select.Option>
          <Select.Option value="agent">SSH Agent</Select.Option>
        </Select>
      </Form.Item>

      {authMethod === 'password' && (
        <Form.Item
          name="password"
          label="密码"
          rules={[{ required: true, message: '请输入密码' }]}
        >
          <Input.Password placeholder="输入SSH密码" />
        </Form.Item>
      )}

      {authMethod === 'privateKey' && (
        <Form.Item
          name="privateKeyPath"
          label="私钥文件"
          rules={[{ required: true, message: '请选择私钥文件' }]}
        >
          <Space.Compact style={{ width: '100%' }}>
            <Input
              placeholder="点击右侧按钮选择私钥文件"
              value={form.getFieldValue('privateKeyPath')}
              readOnly
            />
            <Button
              type="primary"
              onClick={async () => {
                try {
                  const selected = await open({
                    multiple: false,
                    filters: [{
                      name: 'SSH Private Key',
                      extensions: ['pem', 'key', 'ppk', 'rsa', 'dsa', 'ecdsa', 'ed25519']
                    }]
                  });
                  
                  if (selected) {
                    form.setFieldValue('privateKeyPath', selected as string);
                  }
                } catch (error) {
                  console.error('Failed to open file dialog:', error);
                  message.error('无法打开文件选择器');
                }
              }}
            >
              选择文件
            </Button>
          </Space.Compact>
        </Form.Item>
      )}

      {authMethod === 'agent' && (
        <Form.Item>
          <div style={{ padding: '8px 0', color: '#666' }}>
            将使用系统 SSH Agent 进行认证
          </div>
        </Form.Item>
      )}

      <Form.Item
        name="timeout"
        label="连接超时（秒）"
      >
        <InputNumber 
          min={5} 
          max={300} 
          style={{ width: '100%' }}
          placeholder="默认：30"
        />
      </Form.Item>

      <Divider />

      <Form.Item>
        <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
          <Button onClick={onCancel}>
            取消
          </Button>
          <Button 
            loading={testing} 
            onClick={handleTest}
            disabled={saving}
          >
            测试连接
          </Button>
          <Button 
            type="primary" 
            loading={saving}
            onClick={handleSave}
          >
            {config ? '更新配置' : '保存配置'}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );
};

export default SshConfigForm;