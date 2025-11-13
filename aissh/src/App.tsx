import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Button, Layout, Menu, Space, Typography } from 'antd';
import { SettingOutlined, HomeOutlined } from '@ant-design/icons';
import ConfigPage from './pages/Config/ConfigPage';
import './App.css';

const { Header, Content, Sider } = Layout;
const { Title } = Typography;

// 欢迎页面组件
const WelcomePage: React.FC = () => {
  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center',
      height: '100vh',
      textAlign: 'center'
    }}>
      <Title level={1}>AISSH</Title>
      <Title level={3} type="secondary">AI 增强的远程服务器管理工具</Title>
      
      <Space direction="vertical" size="large" style={{ marginTop: 40 }}>
        <Button type="primary" size="large">
          开始使用
        </Button>
        <Link to="/config">
          <Button icon={<SettingOutlined />} size="large">
            配置管理
          </Button>
        </Link>
      </Space>
    </div>
  );
};

function App() {
  return (
    <Router>
      <Layout style={{ minHeight: '100vh' }}>
        <Header style={{ 
          background: '#001529', 
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center'
        }}>
          <Title level={3} style={{ color: 'white', margin: 0 }}>
            AISSH
          </Title>
        </Header>
        
        <Layout>
          <Sider width={200} style={{ background: '#fff' }}>
            <Menu
              mode="inline"
              defaultSelectedKeys={['1']}
              style={{ height: '100%', borderRight: 0 }}
              items={[
                {
                  key: '1',
                  icon: <HomeOutlined />,
                  label: <Link to="/">首页</Link>,
                },
                {
                  key: '2',
                  icon: <SettingOutlined />,
                  label: <Link to="/config">配置管理</Link>,
                },
              ]}
            />
          </Sider>
          
          <Layout style={{ padding: '0 24px 24px' }}>
            <Content
              style={{
                background: '#fff',
                padding: 24,
                margin: 0,
                minHeight: 280,
              }}
            >
              <Routes>
                <Route path="/" element={<WelcomePage />} />
                <Route path="/config" element={<ConfigPage />} />
              </Routes>
            </Content>
          </Layout>
        </Layout>
      </Layout>
    </Router>
  );
}

export default App;
