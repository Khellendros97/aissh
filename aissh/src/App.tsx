import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { Button, Layout, Space, Typography, App } from 'antd';
import { SettingOutlined, HomeOutlined, RocketOutlined } from '@ant-design/icons';
import ConfigPage from './pages/Config/ConfigPage';
import WelcomePage from './pages/Welcome/WelcomePage';
import MainPage from './pages/Main/MainPage';
import './App.css';

const { Header, Content } = Layout;
const { Title } = Typography;

function AppComponent() {
  return (
    <App>
      <Router>
        <Routes>
          {/* 欢迎页面 - 独立布局 */}
          <Route path="/" element={<WelcomePage />} />
          
          {/* 配置页面 - 带导航布局 */}
          <Route path="/config" element={
            <Layout style={{ minHeight: '100vh' }}>
              <Header style={{
                background: '#001529',
                padding: '0 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <Title level={3} style={{ color: 'white', margin: 0 }}>
                  AISSH
                </Title>
                <Space>
                  <Link to="/">
                    <Button type="text" style={{ color: 'white' }} icon={<HomeOutlined />}>
                      首页
                    </Button>
                  </Link>
                  <Link to="/main">
                    <Button type="text" style={{ color: 'white' }} icon={<RocketOutlined />}>
                      主界面
                    </Button>
                  </Link>
                </Space>
              </Header>
              
              <Content
                style={{
                  background: '#fff',
                  padding: 24,
                  margin: 0,
                  minHeight: 280,
                }}
              >
                <ConfigPage />
              </Content>
            </Layout>
          } />
          
          {/* 主页面 - 独立布局 */}
          <Route path="/main" element={<MainPage />} />
        </Routes>
      </Router>
    </App>
  );
}

export default AppComponent;
