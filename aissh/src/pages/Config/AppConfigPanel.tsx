import React, { useState } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  Space,
  Card,
  Switch,
  Divider,
  Typography,
  Row,
  Col,
  message
} from 'antd';
import { useConfigStore } from '../../stores/configStore';

const { Title } = Typography;

const AppConfigPanel: React.FC = () => {
  const { appConfig, actions } = useConfigStore();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const handleSave = async (values: any) => {
    console.log('handleSave called with values:', values);
    try {
      setSaving(true);
      console.log('Calling updateAppConfig...');
      await actions.updateAppConfig(values);
      console.log('updateAppConfig completed successfully');
      messageApi.success('应用设置保存成功');
    } catch (error) {
      console.error('Failed to update app config:', error);
      messageApi.error('应用设置保存失败，请重试');
    } finally {
      setSaving(false);
      console.log('handleSave completed');
    }
  };

  return (
    <div className="app-config-panel">
      {contextHolder}
      <Form
        form={form}
        layout="vertical"
        initialValues={appConfig}
        onFinish={handleSave}
      >
        <Card title="界面设置" style={{ marginBottom: 16 }}>
          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="theme"
                label="主题"
                tooltip="选择应用的主题风格"
              >
                <Select>
                  <Select.Option value="light">浅色</Select.Option>
                  <Select.Option value="dark">深色</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="language"
                label="语言"
                tooltip="选择界面语言"
              >
                <Select>
                  <Select.Option value="zh-CN">简体中文</Select.Option>
                  <Select.Option value="en-US">English</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="defaultLayout"
                label="默认布局"
                tooltip="应用启动时的默认布局"
              >
                <Select>
                  <Select.Option value="split">分栏布局</Select.Option>
                  <Select.Option value="terminal">终端优先</Select.Option>
                  <Select.Option value="files">文件管理优先</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="fontSize"
                label="字体大小"
                tooltip="设置编辑器字体大小"
              >
                <InputNumber 
                  min={10} 
                  max={24} 
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="showLineNumbers"
                label="显示行号"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="安全设置" style={{ marginBottom: 16 }}>
          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="encryptSensitiveData"
                label="加密敏感数据"
                valuePropName="checked"
                tooltip="启用后，密码和API密钥将被加密存储"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="requireConfirmation"
                label="需要确认"
                valuePropName="checked"
                tooltip="执行危险操作前需要用户确认"
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="autoLockTimeout"
                label="自动锁定超时（秒）"
                tooltip="应用闲置多长时间后自动锁定"
              >
                <InputNumber 
                  min={60} 
                  max={3600} 
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="日志设置" style={{ marginBottom: 16 }}>
          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="loggingLevel"
                label="日志级别"
                tooltip="设置日志记录的详细程度"
              >
                <Select>
                  <Select.Option value="debug">调试</Select.Option>
                  <Select.Option value="info">信息</Select.Option>
                  <Select.Option value="warn">警告</Select.Option>
                  <Select.Option value="error">错误</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="maxFileSize"
                label="最大日志文件大小"
                tooltip="单个日志文件的最大大小"
              >
                <Select>
                  <Select.Option value="1MB">1 MB</Select.Option>
                  <Select.Option value="5MB">5 MB</Select.Option>
                  <Select.Option value="10MB">10 MB</Select.Option>
                  <Select.Option value="50MB">50 MB</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="retentionDays"
                label="日志保留天数"
                tooltip="日志文件保留的天数"
              >
                <InputNumber 
                  min={1} 
                  max={365} 
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Divider />

        <Form.Item>
          <Space>
            <Button
              type="primary"
              htmlType="submit"
              loading={saving}
            >
              保存设置
            </Button>
            <Button
              onClick={() => form.resetFields()}
              disabled={saving}
            >
              重置
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </div>
  );
};

export default AppConfigPanel;