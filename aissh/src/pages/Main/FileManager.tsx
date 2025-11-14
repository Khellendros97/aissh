import React, { useState, useEffect } from 'react';
import { 
  Table, 
  Button, 
  Space, 
  Breadcrumb, 
  Input, 
  message, 
  Modal, 
  Form, 
  Upload,
  Tag,
  Typography,
  Card,
  Dropdown,
  MenuProps
} from 'antd';
import { 
  FolderOutlined, 
  FileOutlined, 
  UploadOutlined, 
  DownloadOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  MoreOutlined
} from '@ant-design/icons';
import { useFtpStore } from '../../stores/ftpStore';
import { useConfigStore } from '../../stores/configStore';
import type { FileInfo } from '../../types/ftp';
import './FileManager.css';

const { Text } = Typography;
const { Search } = Input;

interface FileManagerProps {
  fullMode?: boolean;
}

const FileManager: React.FC<FileManagerProps> = ({ fullMode = false }) => {
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [searchText, setSearchText] = useState('');
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileInfo | null>(null);
  const [createForm] = Form.useForm();
  const [renameForm] = Form.useForm();

  const { 
    currentPath, 
    fileList, 
    isConnected, 
    isLoading, 
    actions 
  } = useFtpStore();
  
  const { currentSshConfig } = useConfigStore();

  useEffect(() => {
    if (isConnected && currentSshConfig) {
      actions.listDirectory(currentPath);
    }
  }, [currentPath, isConnected, currentSshConfig]);

  const filteredFiles = fileList.filter(file =>
    file.name.toLowerCase().includes(searchText.toLowerCase())
  );

  const handleFileClick = (file: FileInfo) => {
    if (file.isDir) {
      actions.changeDirectory(file.path);
    } else {
      message.info(`选择了文件: ${file.name}`);
    }
  };

  const handleBreadcrumbClick = (path: string) => {
    actions.changeDirectory(path);
  };

  const handleCreate = async (values: any) => {
    try {
      const { name, type } = values;
      const fullPath = `${currentPath}/${name}`.replace('//', '/');
      
      if (type === 'directory') {
        await actions.createDirectory(fullPath);
        message.success(`目录 ${name} 创建成功`);
      } else {
        // 对于文件，这里可以扩展为创建空文件
        message.info('文件创建功能待实现');
      }
      
      setCreateModalVisible(false);
      createForm.resetFields();
      await actions.listDirectory(currentPath);
    } catch (error) {
      message.error('创建失败');
    }
  };

  const handleRename = async (values: any) => {
    if (!selectedFile) return;
    
    try {
      const { name } = values;
      const newPath = `${currentPath}/${name}`.replace('//', '/');
      await actions.renameFile(selectedFile.path, newPath);
      message.success('重命名成功');
      setRenameModalVisible(false);
      renameForm.resetFields();
      await actions.listDirectory(currentPath);
    } catch (error) {
      message.error('重命名失败');
    }
  };

  const handleDelete = async (file: FileInfo) => {
    Modal.confirm({
      title: `确认删除 ${file.name}?`,
      content: file.isDir ? '此操作将删除整个目录及其内容' : '此操作不可恢复',
      okText: '确认',
      cancelText: '取消',
      okType: 'danger',
      onOk: async () => {
        try {
          await actions.deleteFile(file.path);
          message.success('删除成功');
          await actions.listDirectory(currentPath);
        } catch (error) {
          message.error('删除失败');
        }
      }
    });
  };

  const handleDownload = async (file: FileInfo) => {
    if (file.isDir) {
      message.warning('目录下载功能待实现');
      return;
    }
    
    try {
      // 模拟下载到默认位置
      const localPath = `~/Downloads/${file.name}`;
      await actions.downloadFile(file.path, localPath);
      message.success(`文件已下载到 ${localPath}`);
    } catch (error) {
      message.error('下载失败');
    }
  };

  const handleUpload = (info: any) => {
    if (info.file.status === 'done') {
      message.success(`${info.file.name} 上传成功`);
      actions.listDirectory(currentPath);
    } else if (info.file.status === 'error') {
      message.error(`${info.file.name} 上传失败`);
    }
  };

  const getBreadcrumbItems = () => {
    const paths = currentPath.split('/').filter(Boolean);
    const items = [
      {
        title: (
          <Button 
            type="text" 
            onClick={() => handleBreadcrumbClick('/')}
            icon={<FolderOutlined />}
          >
            根目录
          </Button>
        )
      }
    ];

    let current = '';
    paths.forEach(path => {
      current += `/${path}`;
      items.push({
        title: (
          <Button 
            type="text" 
            onClick={() => handleBreadcrumbClick(current)}
          >
            {path}
          </Button>
        )
      });
    });

    return items;
  };

  const getFileActions = (file: FileInfo): MenuProps['items'] => [
    {
      key: 'download',
      label: '下载',
      icon: <DownloadOutlined />,
      onClick: () => handleDownload(file),
      disabled: file.isDir
    },
    {
      key: 'rename',
      label: '重命名',
      icon: <EditOutlined />,
      onClick: () => {
        setSelectedFile(file);
        renameForm.setFieldsValue({ name: file.name });
        setRenameModalVisible(true);
      }
    },
    {
      type: 'divider'
    },
    {
      key: 'delete',
      label: '删除',
      icon: <DeleteOutlined />,
      danger: true,
      onClick: () => handleDelete(file)
    }
  ];

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: FileInfo) => (
        <Space>
          {record.isDir ? (
            <FolderOutlined style={{ color: '#1890ff' }} />
          ) : (
            <FileOutlined style={{ color: '#52c41a' }} />
          )}
          <Button 
            type="link" 
            onClick={() => handleFileClick(record)}
            style={{ padding: 0, height: 'auto' }}
          >
            {name}
          </Button>
        </Space>
      )
    },
    {
      title: '大小',
      dataIndex: 'size',
      key: 'size',
      width: 120,
      render: (size: number, record: FileInfo) => (
        <Text type="secondary">
          {record.isDir ? '-' : formatFileSize(size)}
        </Text>
      )
    },
    {
      title: '修改时间',
      dataIndex: 'modified',
      key: 'modified',
      width: 180,
      render: (modified: string) => (
        <Text type="secondary">
          {new Date(modified).toLocaleString()}
        </Text>
      )
    },
    {
      title: '类型',
      key: 'type',
      width: 100,
      render: (record: FileInfo) => (
        <Tag color={record.isDir ? 'blue' : 'green'}>
          {record.isDir ? '目录' : '文件'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'actions',
      width: 100,
      render: (record: FileInfo) => (
        <Dropdown menu={{ items: getFileActions(record) }} trigger={['click']}>
          <Button type="text" icon={<MoreOutlined />} />
        </Dropdown>
      )
    }
  ];

  if (!currentSshConfig || !isConnected) {
    return (
      <div className="file-manager-disconnected">
        <Card className="disconnected-card">
          <div className="disconnected-content">
            <FileOutlined style={{ fontSize: 48, color: '#d9d9d9', marginBottom: 16 }} />
            <Text type="secondary">
              {!currentSshConfig ? '请先配置SSH服务器' : '请先连接到服务器'}
            </Text>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="file-manager">
      {/* 工具栏 */}
      <div className="file-toolbar">
        <Space>
          <Breadcrumb items={getBreadcrumbItems()} />
        </Space>
        
        <Space>
          <Search
            placeholder="搜索文件..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 200 }}
          />
          
          <Button 
            icon={<ReloadOutlined />} 
            onClick={() => actions.listDirectory(currentPath)}
            loading={isLoading}
          >
            刷新
          </Button>
          
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => setCreateModalVisible(true)}
          >
            新建
          </Button>
          
          <Upload
            showUploadList={false}
            customRequest={({ file, onSuccess, onError }: any) => {
              // 模拟上传
              setTimeout(() => {
                onSuccess?.('ok');
              }, 1000);
            }}
            onChange={handleUpload}
          >
            <Button icon={<UploadOutlined />}>
              上传
            </Button>
          </Upload>
        </Space>
      </div>

      {/* 文件列表 */}
      <div className="file-table">
        <Table
          dataSource={filteredFiles}
          columns={columns}
          rowKey="path"
          size="small"
          loading={isLoading}
          pagination={false}
          scroll={{ y: fullMode ? 400 : 300 }}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys
          }}
          onRow={(record) => ({
            onDoubleClick: () => handleFileClick(record)
          })}
        />
      </div>

      {/* 创建文件/目录模态框 */}
      <Modal
        title="新建"
        open={createModalVisible}
        onCancel={() => {
          setCreateModalVisible(false);
          createForm.resetFields();
        }}
        footer={null}
      >
        <Form form={createForm} onFinish={handleCreate} layout="vertical">
          <Form.Item
            name="type"
            label="类型"
            initialValue="directory"
            rules={[{ required: true, message: '请选择类型' }]}
          >
            <Input.Group>
              <Button 
                type={createForm.getFieldValue('type') === 'directory' ? 'primary' : 'default'}
                onClick={() => createForm.setFieldValue('type', 'directory')}
                style={{ marginRight: 8 }}
              >
                <FolderOutlined /> 目录
              </Button>
              <Button 
                type={createForm.getFieldValue('type') === 'file' ? 'primary' : 'default'}
                onClick={() => createForm.setFieldValue('type', 'file')}
              >
                <FileOutlined /> 文件
              </Button>
            </Input.Group>
          </Form.Item>
          
          <Form.Item
            name="name"
            label="名称"
            rules={[{ required: true, message: '请输入名称' }]}
          >
            <Input placeholder="请输入名称" />
          </Form.Item>
          
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                创建
              </Button>
              <Button onClick={() => setCreateModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 重命名模态框 */}
      <Modal
        title="重命名"
        open={renameModalVisible}
        onCancel={() => {
          setRenameModalVisible(false);
          renameForm.resetFields();
        }}
        footer={null}
      >
        <Form form={renameForm} onFinish={handleRename} layout="vertical">
          <Form.Item
            name="name"
            label="新名称"
            rules={[{ required: true, message: '请输入新名称' }]}
          >
            <Input placeholder="请输入新名称" />
          </Form.Item>
          
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                确认
              </Button>
              <Button onClick={() => setRenameModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

// 格式化文件大小
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export default FileManager;