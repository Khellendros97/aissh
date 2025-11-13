
# AISSH SSH 连接管理模块设计

## 模块架构

```
ssh/
├── mod.rs              # 模块导出
├── connection.rs        # SSH 连接管理
├── session.rs          # SSH 会话管理
├── command.rs          # 命令执行和结果处理
├── channel.rs          # SSH 通道管理
├── manager.rs          # SSH 管理器
├── connection_pool.rs  # 连接池
├── interactive.rs      # 交互式 Shell
├── sftp.rs            # SFTP 文件传输
└── error.rs           # 错误处理
```

## 核心数据结构

### SSH 连接
```rust
// ssh/connection.rs
pub struct SshConnection {
    pub id: String,
    pub config: SshConfig,
    pub session: Arc<Mutex<ssh2::Session>>,
    pub is_connected: bool,
    pub last_activity: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
}

impl SshConnection {
    pub fn new(config: SshConfig) -> Result<Self> {
        let session = ssh2::Session::new()?;
        let socket = TcpStream::connect((config.host.as_str(), config.port))?;
        session.set_tcp_stream(socket);
        session.handshake()?;
        
        // 认证
        match config.auth_method {
            AuthMethod::Password => {
                session.userauth_password(&config.username, config.password.as_ref().unwrap())?;
            }
            AuthMethod::PrivateKey => {
                let key_path = config.private_key_path.as_ref().unwrap();
                session.userauth_pubkey_file(&config.username, None, Path::new(key_path), None)?;
            }
            AuthMethod::Agent => {
                session.userauth_agent(&config.username)?;
            }
        }
        
        if !session.authenticated() {
            return Err(anyhow::anyhow!("SSH authentication failed"));
        }
        
        Ok(SshConnection {
            id: Uuid::new_v4().to_string(),
            config,
            session: Arc::new(Mutex::new(session)),
            is_connected: true,
            last_activity: Utc::now(),
            created_at: Utc::now(),
        })
    }
    
    pub fn execute_command(&self, command: &str) -> Result<CommandResult> {
        let session = self.session.lock().unwrap();
        let mut channel = session.channel_session()?;
        
        channel.exec(command)?;
        
        let mut output = String::new();
        let mut error = String::new();
        
        // 读取标准输出
        let mut buffer = [0u8; 1024];
        loop {
            match channel.read(&mut buffer) {
                Ok(0) => break,
                Ok(n) => {
                    output.push_str(&String::from_utf8_lossy(&buffer[..n]));
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    // 非阻塞读取，等待数据
                    std::thread::sleep(Duration::from_millis(10));
                    continue;
                }
                Err(e) => return Err(anyhow::anyhow!("Read error: {}", e)),
            }
        }
        
        // 读取标准错误
        loop {
            match channel.stderr().read(&mut buffer) {
                Ok(0) => break,
                Ok(n) => {
                    error.push_str(&String::from_utf8_lossy(&buffer[..n]));
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => break,
                Err(e) => return Err(anyhow::anyhow!("Stderr read error: {}", e)),
            }
        }
        
        channel.close()?;
        channel.wait_close()?;
        
        let exit_code = channel.exit_status()?;
        
        Ok(CommandResult {
            command: command.to_string(),
            output,
            error,
            exit_code,
            timestamp: Utc::now(),
        })
    }
    
    pub fn test_connection(&self) -> bool {
        match self.execute_command("echo 'test'") {
            Ok(result) => result.exit_code == 0,
            Err(_) => false,
        }
    }
}
```

### SSH 会话
```rust
// ssh/session.rs
pub struct SshSession {
    pub id: String,
    pub connection: Arc<SshConnection>,
    pub history: Vec<CommandResult>,
    pub current_directory: String,
    pub environment: HashMap<String, String>,
    pub created_at: DateTime<Utc>,
}

impl SshSession {
    pub fn new(connection: Arc<SshConnection>) -> Result<Self> {
        // 获取当前工作目录
        let pwd_result = connection.execute_command("pwd")?;
        let current_directory = if pwd_result.exit_code == 0 {
            pwd_result.output.trim().to_string()
        } else {
            "/".to_string()
        };
        
        // 获取环境变量
        let env_result = connection.execute_command("env")?;
        let environment = if env_result.exit_code == 0 {
            env_result
                .output
                .lines()
                .filter_map(|line| {
                    let parts: Vec<&str> = line.splitn(2, '=').collect();
                    if parts.len() == 2 {
                        Some((parts[0].to_string(), parts[1].to_string()))
                    } else {
                        None
                    }
                })
                .collect()
        } else {
            HashMap::new()
        };
        
        Ok(SshSession {
            id: Uuid::new_v4().to_string(),
            connection,
            history: Vec::new(),
            current_directory,
            environment,
            created_at: Utc::now(),
        })
    }
    
    pub fn execute_command(&mut self, command: &str) -> Result<CommandResult> {
        let result = self.connection.execute_command(command)?;
        self.history.push(result.clone());
        
        // 更新当前目录（如果是 cd 命令）
        if command.trim().starts_with("cd ") {
            if let Some(new_dir) = command.trim().strip_prefix("cd ") {
                let trimmed_dir = new_dir.trim();
                if !trimmed_dir.is_empty() {
                    let pwd_result = self.connection.execute_command("pwd")?;
                    if pwd_result.exit_code == 0 {
                        self.current_directory = pwd_result.output.trim().to_string();
                    }
                }
            }
        }
        
        Ok(result)
    }
    
    pub fn get_history(&self, limit: Option<usize>) -> &[CommandResult] {
        if let Some(limit) = limit {
            let start = self.history.len().saturating_sub(limit);
            &self.history[start..]
        } else {
            &self.history
        }
    }
    
    pub fn clear_history(&mut self) {
        self.history.clear();
    }
}
```

### 命令结果
```rust
// ssh/command.rs
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandResult {
    pub id: String,
    pub command: String,
    pub output: String,
    pub error: String,
    pub exit_code: i32,
    pub timestamp: DateTime<Utc>,
    pub duration: Duration,
}

impl CommandResult {
    pub fn new(command: String) -> Self {
        Self {
            id: Uuid::new_v4().to_string(),
            command,
            output: String::new(),
            error: String::new(),
            exit_code: 0,
            timestamp: Utc::now(),
            duration: Duration::default(),
        }
    }
    
    pub fn is_success(&self) -> bool {
        self.exit_code == 0
    }
    
    pub fn has_output(&self) -> bool {
        !self.output.is_empty() || !self.error.is_empty()
    }
}
```

## SSH 管理器

```rust
// ssh/manager.rs
pub struct SshManager {
    connections: HashMap<String, Arc<SshConnection>>,
    sessions: HashMap<String, SshSession>,
    connection_pool: ConnectionPool,
}

impl SshManager {
    pub fn new() -> Self {
        Self {
            connections: HashMap::new(),
            sessions: HashMap::new(),
            connection_pool: ConnectionPool::new(),
        }
    }
    
    pub async fn create_session(&mut self, config_id: String) -> Result<String> {
        // 从配置管理器获取配置
        let config_manager = ConfigManager::new()?;
        let config = config_manager
            .get_ssh_config(&config_id)
            .ok_or_else(|| anyhow::anyhow!("SSH config not found: {}", config_id))?;
        
        // 检查连接池中是否有可复用的连接
        let connection = if let Some(conn) = self.connection_pool.get_connection(&config_id) {
            if conn.test_connection() {
                conn
            } else {
                // 连接已断开，创建新连接
                let new_conn = Arc::new(SshConnection::new(config)?);
                self.connection_pool.add_connection(config_id.clone(), new_conn.clone());
                new_conn
            }
        } else {
            // 创建新连接
            let new_conn = Arc::new(SshConnection::new(config)?);
            self.connection_pool.add_connection(config_id.clone(), new_conn.clone());
            new_conn
        };
        
        // 创建会话
        let session = SshSession::new(connection)?;
        let session_id = session.id.clone();
        self.sessions.insert(session_id.clone(), session);
        
        Ok(session_id)
    }
    
    pub fn execute_command(&mut self, session_id: &str, command: &str) -> Result<CommandResult> {
        let session = self.sessions
            .get_mut(session_id)
            .ok_or_else(|| anyhow::anyhow!("Session not found: {}", session_id))?;
        
        session.execute_command(command)
    }
    
    pub fn get_session(&self, session_id: &str) -> Option<&SshSession> {
        self.sessions.get(session_id)
    }
    
    pub fn get_session_mut(&mut self, session_id: &str) -> Option<&mut SshSession> {
        self.sessions.get_mut(session_id)
    }
    
    pub fn list_sessions(&self) -> Vec<&SshSession> {
        self.sessions.values().collect()
    }
    
    pub fn close_session(&mut self, session_id: &str) -> Result<()> {
        self.sessions
            .remove(session_id)
            .ok_or_else(|| anyhow::anyhow!("Session not found: {}", session_id))?;
        
        // 如果这是该连接的最后一个会话，关闭连接
        self.cleanup_unused_connections();
        
        Ok(())
    }
    
    fn cleanup_unused_connections(&mut self) {
        let active_connection_ids: HashSet<String> = self.sessions
            .values()
            .map(|session| session.connection.config.id.clone())
            .collect();
        
        self.connection_pool.cleanup(|config_id, _| {
            !active_connection_ids.contains(config_id)
        });
    }
}
```

## 连接池实现

```rust
// ssh/connection_pool.rs
pub struct ConnectionPool {
    connections: HashMap<String, Arc<SshConnection>>,
    max_connections: usize,
    connection_timeout: Duration,
}

impl ConnectionPool {
    pub fn new() -> Self {
        Self {
            connections: HashMap::new(),
            max_connections: 10,
            connection_timeout: Duration::from_secs(300), // 5分钟
        }
    }
    
    pub fn get_connection(&self, config_id: &str) -> Option<Arc<SshConnection>> {
        self.connections.get(config_id).cloned()
    }
    
    pub fn add_connection(&mut self, config_id: String, connection: Arc<SshConnection>) {
        // 清理过期连接
        self.cleanup_expired();
        
        // 如果达到最大连接数，移除最旧的连接
        if self.connections.len() >= self.max_connections {
            if let Some(oldest_key) = self.find_oldest_connection() {
                self.connections.remove(&oldest_key);
            }
        }
        
        self.connections.insert(config_id, connection);
    }
    
    pub fn cleanup<F>(&mut self, predicate: F)
    where
        F: Fn(&String, &Arc<SshConnection>) -> bool,
    {
        self.connections.retain(|config_id, connection| {
            !predicate(config_id, connection)
        });
    }
    
    fn cleanup_expired(&mut self) {
        let now = Utc::now();
        self.connections.retain(|_, connection| {
            let elapsed = now - connection.last_activity;
            elapsed < self.connection_timeout && connection.test_connection()
        });
    }
    
    fn find_oldest_connection(&self) -> Option<String> {
        self.connections
            .iter()
            .min_by_key(|(_, conn)| conn.last_activity)
            .map(|(config_id, _)| config_id.clone())
    }
}
```

## Tauri 命令接口

```rust
// lib.rs - SSH 相关命令
#[tauri::command]
async fn ssh_create_session(
    state: State<'_, AppState>,
    config_id: String,
) -> Result<String, String> {
    let mut ssh_manager = state.ssh_manager.lock().await;
    ssh_manager
        .create_session(config_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ssh_execute_command(
    state: State<'_, AppState>,
    session_id: String,
    command: String,
) -> Result<CommandResult, String> {
    let mut ssh_manager = state.ssh_manager.lock().await;
    ssh_manager
        .execute_command(&session_id, &command)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ssh_list_sessions(
    state: State<'_, AppState>,
) -> Result<Vec<SshSession>, String> {
    let ssh_manager = state.ssh_manager.lock().await;
    Ok(ssh_manager.list_sessions().into_iter().cloned().collect())
}

#[tauri::command]
async fn ssh_close_session(
    state: State<'_, AppState>,
    session_id: String,
) -> Result<(), String> {
    let mut ssh_manager = state.ssh_manager.lock().await;
    ssh_manager
        .close_session(&session_id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ssh_get_session_history(
    state: State<'_, AppState>,
    session_id: String,
    limit: Option<usize>,
) -> Result<Vec<CommandResult>, String> {
    let ssh_manager = state.ssh_manager.lock().await;
    let session = ssh_manager
        .get_session(&session_id)
        .ok_or_else(|| "Session not found".to_string())?;
    
    Ok(session.get_history(limit).to_vec())
}
```

## 高级功能

### 交互式 Shell
```rust
// ssh/interactive.rs
pub struct InteractiveShell {
    session: Arc<SshConnection>,
    channel: ssh2::Channel,
}

impl InteractiveShell {
    pub fn new(session: Arc<SshConnection>) -> Result<Self> {
        let session_guard = session.session.lock().unwrap();
        let channel = session_guard.channel_session()?;
        
        channel.request_pty("xterm", None, None)?;
        channel.shell()?;
        
        Ok(InteractiveShell {
            session,
            channel,
        })
    }
    
    pub fn write(&mut self, data: &[u8]) -> Result<usize> {
        self.channel.write(data)
    }
    
    pub fn read(&mut self, buffer: &mut [u8]) -> Result<usize> {
        self.channel.read(buffer)
    }
    
    pub fn set_pty_size(&mut self, width: u32, height: u32) -> Result<()> {
        self.channel.request_pty_size(width, height, None, None)?;
        Ok(())
    }
}
```

### 文件传输
```rust
// ssh/sftp.rs
pub struct SftpClient {
    session: Arc<SshConnection>,
    sftp: ssh2::Sftp,
}

impl SftpClient {
    pub fn new(session: Arc<SshConnection>) -> Result<Self> {
        let session_guard = session.session.lock().unwrap();
        let sftp = session_guard.sftp()?;
        
        Ok(SftpClient { session, sftp })
    }
    
    pub fn upload_file(&self, local_path: &Path, remote_path: &Path) -> Result<()> {
        let mut local_file = File::open(local_path)?;
        let mut remote_file = self.sftp.create(remote_path)?;
        
        let mut buffer = [0u8; 8192];
        loop {
            let bytes_read = local_file.read(&mut buffer)?;
            if bytes_read == 0 {
                break;
            }
            remote_file.write(&buffer[..bytes_read])?;
        }
        
        Ok(())
    }
    
    pub fn download_file(&self, remote_path: &Path, local_path: &Path) -> Result<()> {
        let mut remote_file = self.sftp.open(remote_path)?;
        let mut local_file = File::create(local_path)?;
        
        let mut buffer = [0u8; 8192];
        loop {
            let bytes_read = remote_file.read(&mut buffer)?;
            if bytes_read == 0 {
                break;
            }
            local_file.write(&buffer[..bytes_read])?;
        }
        
        Ok(())
    }
    
    pub fn list_directory(&self, path: &Path) -> Result<Vec<FileInfo>> {
        let files = self.sftp.readdir(path)?;
        
        Ok(files
            .into_iter()
            .map(|(filename, stat)| FileInfo {
                name: filename.to_string_lossy().to_string(),
                path: path.join(filename).to_string_lossy().to_string(),
                size: stat.size.unwrap_or(0) as u64,
                is_dir: stat.is_dir(),
                modified: DateTime::from(stat.mtime.unwrap_or(0)),
            })
            .collect