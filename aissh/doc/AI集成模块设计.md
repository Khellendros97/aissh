
# AISSH AI 集成模块设计

## 模块架构

```
ai/
├── mod.rs              # 模块导出
├── client.rs           # AI 客户端管理
├── chat.rs             # 聊天会话管理
├── command_gen.rs      # 命令生成器
├── context.rs          # 上下文管理
├── manager.rs          # AI 管理器
└── error.rs           # 错误处理
```

## 核心数据结构

### AI 客户端
```rust
// ai/client.rs
pub struct AiClient {
    pub id: String,
    pub config: AiConfig,
    pub http_client: reqwest::Client,
    pub is_connected: bool,
    pub last_activity: DateTime<Utc>,
}

impl AiClient {
    pub fn new(config: AiConfig) -> Result<Self> {
        let http_client = reqwest::Client::new();
        
        // 测试连接
        let is_connected = Self::test_connection(&http_client, &config).await?;
        
        Ok(AiClient {
            id: Uuid::new_v4().to_string(),
            config,
            http_client,
            is_connected,
            last_activity: Utc::now(),
        })
    }
    
    async fn test_connection(client: &reqwest::Client, config: &AiConfig) -> Result<bool> {
        let response = client
            .get(&format!("{}/models", config.api_url))
            .header("Authorization", format!("Bearer {}", config.api_key))
            .header("Content-Type", "application/json")
            .timeout(Duration::from_secs(config.timeout))
            .send()
            .await?;
        
        Ok(response.status().is_success())
    }
    
    pub async fn send_message(&mut self, messages: Vec<ChatMessage>) -> Result<ChatMessage> {
        let request_body = ChatCompletionRequest {
            model: self.config.model.clone(),
            messages: messages.into_iter().map(|m| m.into()).collect(),
            temperature: Some(self.config.temperature),
            max_tokens: Some(self.config.max_tokens),
            stream: Some(false),
        };
        
        let response = self.http_client
            .post(&format!("{}/chat/completions", self.config.api_url))
            .header("Authorization", format!("Bearer {}", self.config.api_key))
            .header("Content-Type", "application/json")
            .json(&request_body)
            .timeout(Duration::from_secs(self.config.timeout))
            .send()
            .await?;
        
        if !response.status().is_success() {
            let error_text = response.text().await?;
            return Err(anyhow::anyhow!("AI API error: {}", error_text));
        }
        
        let completion_response: ChatCompletionResponse = response.json().await?;
        
        let assistant_message = completion_response.choices
            .first()
            .ok_or_else(|| anyhow::anyhow!("No response from AI"))?
            .message
            .clone();
        
        self.last_activity = Utc::now();
        
        Ok(ChatMessage {
            id: Uuid::new_v4().to_string(),
            role: MessageRole::Assistant,
            content: assistant_message.content,
            timestamp: Utc::now(),
        })
    }
    
    pub async fn generate_command_suggestion(
        &mut self,
        task_description: &str,
        context: &ChatContext,
    ) -> Result<CommandSuggestion> {
        let system_prompt = Self::build_command_generation_prompt(context);
        let user_prompt = format!("任务描述: {}", task_description);
        
        let messages = vec![
            ChatMessage {
                id: Uuid::new_v4().to_string(),
                role: MessageRole::System,
                content: system_prompt,
                timestamp: Utc::now(),
            },
            ChatMessage {
                id: Uuid::new_v4().to_string(),
                role: MessageRole::User,
                content: user_prompt,
                timestamp: Utc::now(),
            },
        ];
        
        let response = self.send_message(messages).await?;
        
        // 解析 AI 响应为命令建议
        Self::parse_command_suggestion(&response.content)
    }
    
    fn build_command_generation_prompt(context: &ChatContext) -> String {
        format!(
            r#"你是一个专业的系统管理员助手。请根据用户的任务描述生成合适的 Linux 命令。

当前环境信息:
- 操作系统: {}
- 当前目录: {}
- 可用工具: {}

请遵循以下规则:
1. 只生成单个命令或简单的命令序列
2. 对于危险操作（如 rm -rf, dd, chmod 等），必须明确警告风险
3. 提供命令的简要解释
4. 如果任务需要多个步骤，请分步骤说明
5. 优先使用安全的替代方案

请以以下 JSON 格式回复:
{{
  "command": "生成的命令",
  "explanation": "命令解释",
  "risk_level": "low|medium|high",
  "requires_confirmation": true|false
}}"#,
            context.os_info,
            context.current_directory,
            context.available_tools.join(", ")
        )
    }
    
    fn parse_command_suggestion(response: &str) -> Result<CommandSuggestion> {
        // 尝试解析 JSON 响应
        if let Ok(suggestion) = serde_json::from_str::<CommandSuggestion>(response) {
            return Ok(suggestion);
        }
        
        // 如果 JSON 解析失败，尝试从文本中提取
        let lines: Vec<&str> = response.lines().collect();
        let mut command = String::new();
        let mut explanation = String::new();
        let mut risk_level = RiskLevel::Medium;
        let mut requires_confirmation = false;
        
        for line in lines {
            if line.trim().starts_with("命令:") || line.trim().starts_with("command:") {
                command = line.split(':').nth(1).unwrap_or("").trim().to_string();
            } else if line.trim().starts_with("解释:") || line.trim().starts_with("explanation:") {
                explanation = line.split(':').nth(1).unwrap_or("").trim().to_string();
            } else if line.contains("高风险") || line.contains("high risk") {
                risk_level = RiskLevel::High;
                requires_confirmation = true;
            } else if line.contains("中等风险") || line.contains("medium risk") {
                risk_level = RiskLevel::Medium;
                requires_confirmation = true;
            } else if line.contains("低风险") || line.contains("low risk") {
                risk_level = RiskLevel::Low;
            }
        }
        
        if command.is_empty() {
            // 如果没有明确找到命令，使用第一行非空文本
            command = lines.iter()
                .find(|line| !line.trim().is_empty())
                .map(|line| line.trim().to_string())
                .unwrap_or_default();
        }
        
        Ok(CommandSuggestion {
            command,
            explanation,
            risk_level,
            requires_confirmation,
        })
    }
}
```

### 聊天会话
```rust
// ai/chat.rs
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatMessage {
    pub id: String,
    pub role: MessageRole,
    pub content: String,
    pub timestamp: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum MessageRole {
    System,
    User,
    Assistant,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatSession {
    pub id: String,
    pub title: String,
    pub messages: Vec<ChatMessage>,
    pub context: ChatContext,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl ChatSession {
    pub fn new(title: String, context: ChatContext) -> Self {
        Self {
            id: Uuid::new_v4().to_string(),
            title,
            messages: Vec::new(),
            context,
            created_at: Utc::now(),
            updated_at: Utc::now(),
        }
    }
    
    pub fn add_message(&mut self, message: ChatMessage) {
        self.messages.push(message);
        self.updated_at = Utc::now();
        
        // 限制消息历史长度以避免 token 超限
        if self.messages.len() > 50 {
            self.messages.remove(0);
        }
    }
    
    pub fn get_recent_messages(&self, limit: usize) -> &[ChatMessage] {
        let start = self.messages.len().saturating_sub(limit);
        &self.messages[start..]
    }
    
    pub fn clear_messages(&mut self) {
        self.messages.clear();
        self.updated_at = Utc::now();
    }
    
    pub fn update_context(&mut self, context: ChatContext) {
        self.context = context;
        self.updated_at = Utc::now();
    }
}
```

### 命令建议
```rust
// ai/command_gen.rs
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandSuggestion {
    pub command: String,
    pub explanation: String,
    pub risk_level: RiskLevel,
    pub requires_confirmation: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum RiskLevel {
    Low,
    Medium,
    High,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatContext {
    pub os_info: String,
    pub current_directory: String,
    pub available_tools: Vec<String>,
    pub recent_commands: Vec<String>,
    pub file_system_state: FileSystemState,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileSystemState {
    pub current_directory_files: Vec<String>,
    pub disk_usage: String,
    pub system_info: String,
}
```

## AI 管理器

```rust
// ai/manager.rs
pub struct AiManager {
    clients: HashMap<String, Arc<Mutex<AiClient>>>,
    sessions: HashMap<String, ChatSession>,
    command_whitelist: HashSet<String>,
}

impl AiManager {
    pub fn new() -> Self {
        let mut whitelist = HashSet::new();
        // 添加安全命令到白名单
        whitelist.insert("ls".to_string());
        whitelist.insert("pwd".to_string());
        whitelist.insert("whoami".to_string());
        whitelist.insert("date".to_string());
        whitelist.insert("echo".to_string());
        
        Self {
            clients: HashMap::new(),
            sessions: HashMap::new(),
            command_whitelist: whitelist,
        }
    }
    
    pub async fn create_client(&mut self, config_id: String) -> Result<String> {
        let config_manager = ConfigManager::new()?;
        let config = config_manager
            .get_ai_config(&config_id)
            .ok_or_else(|| anyhow::anyhow!("AI config not found: {}", config_id))?;
        
        let client = Arc::new(Mutex::new(AiClient::new(config).await?));
        let client_id = client.lock().await.id.clone();
        self.clients.insert(client_id.clone(), client);
        
        Ok(client_id)
    }
    
    pub async fn send_message(
        &mut self,
        client_id: &str,
        message: String,
        session_id: Option<String>,
    ) -> Result<ChatMessage> {
        let client = self.clients
            .get(client_id)
            .ok_or_else(|| anyhow::anyhow!("AI client not found: {}", client_id))?;
        
        let mut client_guard = client.lock().await;
        
        // 获取或创建会话
        let session_id = session_id.unwrap_or_else(|| Uuid::new_v4().to_string());
        let session = self.sessions
            .entry(session_id.clone())
            .or_insert_with(|| ChatSession::new(
                "新对话".to_string(),
                ChatContext::default(),
            ));
        
        // 添加用户消息
        let user_message = ChatMessage {
            id: Uuid::new_v4().to_string(),
            role: MessageRole::User,
            content: message,
            timestamp: Utc::now(),
        };
        session.add_message(user_message.clone());
        
        // 获取最近消息作为上下文
        let recent_messages = session.get_recent_messages(10).to_vec();
        
        // 发送到 AI
        let assistant_message = client_guard.send_message(recent_messages).await?;
        
        // 添加助手回复
        session.add_message(assistant_message.clone());
        
        Ok(assistant_message)
    }
    
    pub async fn generate_command_suggestion(
        &mut self,
        client_id: &str,
        task_description: String,
        context: ChatContext,
    ) -> Result<CommandSuggestion> {
        let client = self.clients
            .get(client_id)
            .ok_or_else(|| anyhow::anyhow!("AI client not found: {}", client_id))?;
        
        let mut client_guard = client.lock().await;
        let suggestion = client_guard.generate_command_suggestion(&task_description, &context).await?;
        
        // 检查命令是否在白名单中
        let base_command = suggestion.command.split_whitespace().next().unwrap_or("");
        if self.command_whitelist.contains(base_command) {
            // 白名单命令不需要确认
            Ok(CommandSuggestion {
                requires_confirmation: false,
                ..suggestion
            })
        } else {
            Ok(suggestion)
        }
    }
    
    pub fn create_chat_session(&mut self, title: String, context: ChatContext) -> String {
        let session = ChatSession::new(title, context);
        let session_id = session.id.clone();
        self.sessions.insert(session_id.clone(), session);
        session_id
    }
    
    pub fn get_chat_session(&self, session_id: &str) -> Option<&ChatSession> {
        self.sessions.get(session_id)
    }
    
    pub fn list_chat_sessions(&self) -> Vec<&ChatSession> {
        self.sessions.values().collect()
    }
    
    pub fn delete_chat_session(&mut self, session_id: &str) -> Result<()> {
        self.sessions
            .remove(session_id)
            .ok_or_else(|| anyhow::anyhow!("Chat session not found: {}", session_id))?;
        Ok(())
    }
    
    pub fn add_to_whitelist(&mut self, command: String) {
        self.command_whitelist.insert(command);
    }
    
    pub fn remove_from_whitelist(&mut self, command: &str) {
        self.command_whitelist.remove(command);
    }
    
    pub fn get_whitelist(&self) -> &HashSet<String> {
        &self.command_whitelist
    }
}
```

## Tauri 命令接口

```rust
// lib.rs - AI 相关命令
#[tauri::command]
async fn ai_create_client(
    state: State<'_, AppState>,
    config_id: String,
) -> Result<String, String> {
    let mut ai_manager = state.ai_manager.lock().await;
    ai_manager
        .create_client(config_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ai_send_message(
    state: State<'_, AppState>,
    client_id: String,
    message: String,
    session_id: Option<String>,
) -> Result<ChatMessage, String> {
    let mut ai_manager = state.ai_manager.lock().await;
    ai_manager
        .send_message(&client_id, message, session_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ai_generate_command_suggestion(
    state: State<'_, AppState>,
    client_id: String,
    task_description: String,
    context: ChatContext,
) -> Result<CommandSuggestion, String> {
    let mut ai_manager = state.ai_manager.lock().await;
    ai_manager
        .generate_command_suggestion(&client_id, task_description, context)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ai_create_chat_session(
    state: State<'_, AppState>,
    title: String,
    context: ChatContext,
) -> Result<String, String> {
    let mut ai_manager = state.ai_manager.lock().await;
    Ok(ai_manager.create_chat_session(title, context))
}

#[tauri::command]
async fn ai_get_chat_session(
    state: State<'_, AppState>,
    session_id: String,
) -> Result<ChatSession, String> {
    let ai_manager = state.ai_manager.lock().await;
    ai_manager
        .get_chat_session(&session_id)
        .cloned()
        .ok_or_else(|| "Chat session not found".to_string())
}

#[tauri::command]
async fn ai_list_chat_sessions(
    state: State<'_, AppState>,
) -> Result<Vec<ChatSession>, String> {
    let ai_manager = state.ai_manager.lock().await;
    Ok(ai_manager.list_chat_sessions().into_iter().cloned().collect())
}
```

## 安全机制

### 命令白名单验证
```rust
// ai/security.rs
pub struct CommandValidator {
    whitelist: HashSet<String>,
    blacklist: HashSet<String>,
    dangerous_patterns: Vec<Regex>,
}

impl CommandValidator {
    pub fn new() -> Self {
        let mut validator = Self {
            whitelist: HashSet::new(),
            blacklist: HashSet::new(),
            dangerous_patterns: Vec::new(),
        };
        
        // 初始化危险命令模式
        validator.dangerous_patterns.push(Regex::new(r"rm\s+-rf").unwrap());
        validator.dangerous_patterns.push(Regex::new(r"dd\s+if=").unwrap());
        validator.dangerous_patterns.push(Regex::new(r"chmod\s+[0-7]{3,4}").unwrap());
        validator.dangerous_patterns.push(Regex::new(r">\s*/dev/sd").unwrap());
        
        validator
    }
    
    pub fn validate_command(&self, command: &str) -> ValidationResult {
        let base_command = command.split_whitespace().next().unwrap_or("");
        
        // 检查黑名单
        if self.blacklist.contains(base_command) {
            return ValidationResult::Blacklisted;
        }
        
        // 检查白