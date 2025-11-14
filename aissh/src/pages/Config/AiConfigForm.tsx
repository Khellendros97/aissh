import React, { useState } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  Space,
  message,
  Divider,
  Alert,
  Slider,
  Row,
  Col
} from 'antd';
import { AiConfig } from '../../types/ai';
import { generateId } from '../../types';

interface AiConfigFormProps {
  config?: AiConfig;
  onSave: (config: AiConfig) => Promise<void>;
  onTest: (config: AiConfig) => Promise<boolean>;
  onCancel: () => void;
}

const AiConfigForm: React.FC<AiConfigFormProps> = ({
  config,
  onSave,
  onTest,
  onCancel,
}) => {
  const [form] = Form.useForm();
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [temperature, setTemperature] = useState(config?.temperature || 0.7);

  const handleTest = async () => {
    try {
      const values = await form.validateFields();
      setTesting(true);
      
      const testConfig: AiConfig = {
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
      
      const aiConfig: AiConfig = {
        ...values,
        id: config?.id || generateId(),
      };
      
      await onSave(aiConfig);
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
        apiUrl: config?.apiUrl || '',
        apiKey: config?.apiKey || '',
        model: config?.model || '',
        temperature: config?.temperature || 0.7,
        maxTokens: config?.maxTokens || 2000,
        timeout: config?.timeout || 60,
      }}
    >
      <Alert
        message="AI 配置说明"
        description="支持 OpenAI API 兼容的 AI 服务，如 OpenAI、Azure OpenAI、本地部署的模型等。"
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />

      <Form.Item
        name="name"
        label="配置名称"
        rules={[{ required: true, message: '请输入配置名称' }]}
      >
        <Input placeholder="例如：OpenAI GPT-4" />
      </Form.Item>

      <Form.Item
        name="apiUrl"
        label="API 地址"
        rules={[{ required: true, message: '请输入 API 地址' }]}
        help="例如：https://api.openai.com/v1 或 http://localhost:8080/v1"
      >
        <Input placeholder="AI 服务的 API 地址" />
      </Form.Item>

      <Form.Item
        name="apiKey"
        label="API 密钥"
        rules={[{ required: true, message: '请输入 API 密钥' }]}
        help="部分本地部署的模型可能不需要 API 密钥"
      >
        <Input.Password placeholder="输入 API 密钥" />
      </Form.Item>

      <Form.Item
        name="model"
        label="模型名称"
        rules={[{ required: true, message: '请输入模型名称' }]}
        help="例如：gpt-4、gpt-3.5-turbo、local-model"
      >
        <Input placeholder="模型标识符" />
      </Form.Item>

      <Form.Item
        name="temperature"
        label="温度 (Temperature)"
        help="控制输出的随机性，值越高输出越随机 (0.0 - 2.0)"
        rules={[
          { required: true, message: '请输入温度值' },
          { type: 'number', min: 0, max: 2, message: '温度值必须在 0.0 到 2.0 之间' }
        ]}
      >
        <Row gutter={16}>
          <Col span={16}>
            <Slider
              min={0}
              max={2}
              step={0.1}
              value={temperature}
              onChange={(value) => {
                setTemperature(value);
                form.setFieldValue('temperature', value);
              }}
              marks={{
                0: '0.0',
                0.5: '0.5',
                1: '1.0',
                1.5: '1.5',
                2: '2.0'
              }}
            />
          </Col>
          <Col span={8}>
            <InputNumber
              min={0}
              max={2}
              step={0.1}
              style={{ width: '100%' }}
              value={temperature}
              onChange={(value) => {
                if (value !== null) {
                  setTemperature(value);
                  form.setFieldValue('temperature', value);
                }
              }}
              placeholder="0.7"
            />
          </Col>
        </Row>
      </Form.Item>

      <Form.Item
        name="maxTokens"
        label="最大令牌数"
        help="控制生成的最大令牌数量"
        rules={[
          { required: true, message: '请输入最大令牌数' },
          { type: 'number', min: 1, message: '最大令牌数必须大于 0' }
        ]}
      >
        <InputNumber 
          min={1} 
          max={100000}
          style={{ width: '100%' }}
          placeholder="默认：2000"
        />
      </Form.Item>

      <Form.Item
        name="timeout"
        label="请求超时（秒）"
      >
        <InputNumber 
          min={10} 
          max={300} 
          style={{ width: '100%' }}
          placeholder="默认：60"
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

export default AiConfigForm;