import { useState } from "react";
import reactLogo from "./assets/react.svg";
import { invoke } from "@tauri-apps/api/core";
import { Button, Input, Card, Space, Typography, Divider, Row, Col } from "antd";
import "./App.css";

const { Title, Paragraph, Text } = Typography;

function App() {
  const [greetMsg, setGreetMsg] = useState("");
  const [name, setName] = useState("");

  async function greet() {
    // Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
    setGreetMsg(await invoke("greet", { name }));
  }

  return (
    <main className="container">
      <Card style={{ maxWidth: 800, margin: "0 auto" }}>
        <Title level={1}>Welcome to Tauri + React + Ant Design</Title>
        
        <Paragraph>
          This is a demo application using <Text strong>Tauri</Text>, <Text strong>React</Text>, and <Text strong>Ant Design</Text>.
        </Paragraph>

        <Divider />

        <Row gutter={[16, 16]} justify="center">
          <Col>
            <a href="https://vite.dev" target="_blank" rel="noopener noreferrer">
              <img src="/vite.svg" className="logo vite" alt="Vite logo" />
            </a>
          </Col>
          <Col>
            <a href="https://tauri.app" target="_blank" rel="noopener noreferrer">
              <img src="/tauri.svg" className="logo tauri" alt="Tauri logo" />
            </a>
          </Col>
          <Col>
            <a href="https://react.dev" target="_blank" rel="noopener noreferrer">
              <img src={reactLogo} className="logo react" alt="React logo" />
            </a>
          </Col>
        </Row>

        <Paragraph style={{ textAlign: "center", marginTop: 16 }}>
          Click on the Tauri, Vite, and React logos to learn more.
        </Paragraph>

        <Divider />

        <Space direction="vertical" style={{ width: "100%" }} size="large">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              greet();
            }}
          >
            <Space.Compact style={{ width: "100%" }}>
              <Input
                id="greet-input"
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter a name..."
                value={name}
                size="large"
              />
              <Button type="primary" htmlType="submit" size="large">
                Greet
              </Button>
            </Space.Compact>
          </form>
          
          {greetMsg && (
            <Card type="inner" title="Greeting Message">
              <Text>{greetMsg}</Text>
            </Card>
          )}
        </Space>
      </Card>
    </main>
  );
}

export default App;
