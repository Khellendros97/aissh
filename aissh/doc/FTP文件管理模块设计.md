
# AISSH FTP 文件管理模块设计

## 模块架构

```
ftp/
├── mod.rs              # 模块导出
├── client.rs           # FTP 客户端管理
├── file_ops.rs         # 文件操作
├── transfer.rs         # 文件传输管理
├── manager.rs          # FTP 管理器
├── client_pool.rs      # 客户端连接池
└── error.rs           # 错误处理
```

## 核心数据结构

### FTP 客户端
```rust
// ftp/client.rs
pub struct FtpClient {
    pub id: String,
    pub config: SshConfig,
    pub client: Arc<Mutex<suppaftp::FtpStream>>,
    pub is_connected: bool,
    pub current_directory: String,
    pub last_activity: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
}

impl FtpClient {
    pub fn new(config: SshConfig) -> Result<Self> {
        let mut ftp_stream = suppaftp::FtpStream::connect(&format!("{}:{}", config.host, config.port))?;
        
        // 登录认证
        match config.auth_method {
            AuthMethod::Password => {
                ftp_stream.login(&config.username, config.password.as_ref().unwrap())?;
            }
            AuthMethod::PrivateKey => {
                // FTP 通常不支持私钥认证，使用密码或匿名登录
                ftp_stream.login(&config.username, "")?;
            }
            AuthMethod::Agent => {
                // FTP 不支持 SSH Agent
                ftp_stream.login(&config.username, "")?;
            }
        }
        
        let current_directory = ftp_stream.pwd()?;
        
        Ok(FtpClient {
            id: Uuid::new_v4().to_string(),
            config,
            client: Arc::new(Mutex::new(ftp_stream)),
            is_connected: true,
            current_directory,
            last_activity: Utc::now(),
            created_at: Utc::now(),
        })
    }
    
    pub fn list_directory(&self, path: Option<&str>) -> Result<Vec<FileInfo>> {
        let mut client = self.client.lock().unwrap();
        
        // 切换到指定目录
        if let Some(path) = path {
            client.cwd(path)?;
        }
        
        let entries = client.list(None)?;
        let mut files = Vec::new();
        
        for entry in entries {
            if let Ok(file_info) = Self::parse_list_entry(&entry) {
                files.push(file_info);
            }
        }
        
        Ok(files)
    }
    
    fn parse_list_entry(entry: &str) -> Result<FileInfo> {
        // 解析 FTP LIST 命令的输出
        // 示例: "drwxr-xr-x 2 user group 4096 Dec 12 12:34 directory"
        let parts: Vec<&str> = entry.split_whitespace().collect();
        
        if parts.len() < 9 {
            return Err(anyhow::anyhow!("Invalid FTP list entry: {}", entry));
        }
        
        let permissions = parts[0];
        let is_dir = permissions.starts_with('d');
        let size = parts[4].parse::<u64>().unwrap_or(0);
        let name = parts[8..].join(" ");
        
        Ok(FileInfo {
            name,
            path: name.clone(), // 相对路径
            size,
            is_dir,
            modified: Utc::now(), // FTP LIST 时间解析较复杂，暂时使用当前时间
        })
    }
    
    pub fn download_file(&self, remote_path: &str, local_path: &Path) -> Result<()> {
        let mut client = self.client.lock().unwrap();
        
        // 获取文件
        let remote_file = client.retr(remote_path)?;
        let data = remote_file.into_inner();
        
        // 写入本地文件
        std::fs::write(local_path, data)?;
        
        Ok(())
    }
    
    pub fn upload_file(&self, local_path: &Path, remote_path: &str) -> Result<()> {
        let mut client = self.client.lock().unwrap();
        
        // 读取本地文件
        let data = std::fs::read(local_path)?;
        
        // 上传文件
        client.put(remote_path, &data)?;
        
        Ok(())
    }
    
    pub fn create_directory(&self, path: &str) -> Result<()> {
        let mut client = self.client.lock().unwrap();
        client.mkdir(path)?;
        Ok(())
    }
    
    pub fn delete_file(&self, path: &str) -> Result<()> {
        let mut client = self.client.lock().unwrap();
        client.rm(path)?;
        Ok(())
    }
    
    pub fn delete_directory(&self, path: &str) -> Result<()> {
        let mut client = self.client.lock().unwrap();
        client.rmdir(path)?;
        Ok(())
    }
    
    pub fn rename(&self, from: &str, to: &str) -> Result<()> {
        let mut client = self.client.lock().unwrap();
        client.rename(from, to)?;
        Ok(())
    }
    
    pub fn test_connection(&self) -> bool {
        match self.list_directory(Some(".")) {
            Ok(_) => true,
            Err(_) => false,
        }
    }
}
```

### 文件信息
```rust
// ftp/file_ops.rs
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileInfo {
    pub name: String,
    pub path: String,
    pub size: u64,
    pub is_dir: bool,
    pub modified: DateTime<Utc>,
    pub permissions: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileOperation {
    pub id: String,
    pub operation_type: FileOpType,
    pub source: String,
    pub destination: Option<String>,
    pub timestamp: DateTime<Utc>,
    pub success: bool,
    pub error_message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum FileOpType {
    Upload,
    Download,
    Delete,
    Rename,
    CreateDirectory,
    DeleteDirectory,
}

impl FileOperation {
    pub fn new(operation_type: FileOpType, source: String) -> Self {
        Self {
            id: Uuid::new_v4().to_string(),
            operation_type,
            source,
            destination: None,
            timestamp: Utc::now(),
            success: false,
            error_message: None,
        }
    }
    
    pub fn mark_success(&mut self) {
        self.success = true;
        self.error_message = None;
    }
    
    pub fn mark_failure(&mut self, error: String) {
        self.success = false;
        self.error_message = Some(error);
    }
}
```

## FTP 管理器

```rust
// ftp/manager.rs
pub struct FtpManager {
    clients: HashMap<String, Arc<FtpClient>>,
    operations: Vec<FileOperation>,
    client_pool: FtpClientPool,
}

impl FtpManager {
    pub fn new() -> Self {
        Self {
            clients: HashMap::new(),
            operations: Vec::new(),
            client_pool: FtpClientPool::new(),
        }
    }
    
    pub async fn create_client(&mut self, config_id: String) -> Result<String> {
        // 从配置管理器获取配置
        let config_manager = ConfigManager::new()?;
        let config = config_manager
            .get_ssh_config(&config_id)
            .ok_or_else(|| anyhow::anyhow!("SSH config not found: {}", config_id))?;
        
        // 检查连接池中是否有可复用的客户端
        let client = if let Some(client) = self.client_pool.get_client(&config_id) {
            if client.test_connection() {
                client
            } else {
                // 客户端已断开，创建新客户端
                let new_client = Arc::new(FtpClient::new(config)?);
                self.client_pool.add_client(config_id.clone(), new_client.clone());
                new_client
            }
        } else {
            // 创建新客户端
            let new_client = Arc::new(FtpClient::new(config)?);
            self.client_pool.add_client(config_id.clone(), new_client.clone());
            new_client
        };
        
        let client_id = client.id.clone();
        self.clients.insert(client_id.clone(), client);
        
        Ok(client_id)
    }
    
    pub fn list_directory(&self, client_id: &str, path: Option<&str>) -> Result<Vec<FileInfo>> {
        let client = self.clients
            .get(client_id)
            .ok_or_else(|| anyhow::anyhow!("FTP client not found: {}", client_id))?;
        
        client.list_directory(path)
    }
    
    pub fn download_file(&mut self, client_id: &str, remote_path: &str, local_path: &Path) -> Result<()> {
        let mut operation = FileOperation::new(FileOpType::Download, remote_path.to_string());
        
        let client = self.clients
            .get(client_id)
            .ok_or_else(|| anyhow::anyhow!("FTP client not found: {}", client_id))?;
        
        match client.download_file(remote_path, local_path) {
            Ok(()) => {
                operation.mark_success();
                self.operations.push(operation);
                Ok(())
            }
            Err(e) => {
                operation.mark_failure(e.to_string());
                self.operations.push(operation);
                Err(e)
            }
        }
    }
    
    pub fn upload_file(&mut self, client_id: &str, local_path: &Path, remote_path: &str) -> Result<()> {
        let mut operation = FileOperation::new(FileOpType::Upload, local_path.to_string_lossy().to_string());
        operation.destination = Some(remote_path.to_string());
        
        let client = self.clients
            .get(client_id)
            .ok_or_else(|| anyhow::anyhow!("FTP client not found: {}", client_id))?;
        
        match client.upload_file(local_path, remote_path) {
            Ok(()) => {
                operation.mark_success();
                self.operations.push(operation);
                Ok(())
            }
            Err(e) => {
                operation.mark_failure(e.to_string());
                self.operations.push(operation);
                Err(e)
            }
        }
    }
    
    pub fn create_directory(&mut self, client_id: &str, path: &str) -> Result<()> {
        let mut operation = FileOperation::new(FileOpType::CreateDirectory, path.to_string());
        
        let client = self.clients
            .get(client_id)
            .ok_or_else(|| anyhow::anyhow!("FTP client not found: {}", client_id))?;
        
        match client.create_directory(path) {
            Ok(()) => {
                operation.mark_success();
                self.operations.push(operation);
                Ok(())
            }
            Err(e) => {
                operation.mark_failure(e.to_string());
                self.operations.push(operation);
                Err(e)
            }
        }
    }
    
    pub fn get_operation_history(&self, limit: Option<usize>) -> &[FileOperation] {
        if let Some(limit) = limit {
            let start = self.operations.len().saturating_sub(limit);
            &self.operations[start..]
        } else {
            &self.operations
        }
    }
    
    pub fn close_client(&mut self, client_id: &str) -> Result<()> {
        self.clients
            .remove(client_id)
            .ok_or_else(|| anyhow::anyhow!("FTP client not found: {}", client_id))?;
        
        self.cleanup_unused_clients();
        
        Ok(())
    }
    
    fn cleanup_unused_clients(&mut self) {
        let active_client_ids: HashSet<String> = self.clients
            .keys()
            .cloned()
            .collect();
        
        self.client_pool.cleanup(|config_id, _| {
            !active_client_ids.contains(config_id)
        });
    }
}
```

## Tauri 命令接口

```rust
// lib.rs - FTP 相关命令
#[tauri::command]
async fn ftp_create_client(
    state: State<'_, AppState>,
    config_id: String,
) -> Result<String, String> {
    let mut ftp_manager = state.ftp_manager.lock().await;
    ftp_manager
        .create_client(config_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ftp_list_directory(
    state: State<'_, AppState>,
    client_id: String,
    path: Option<String>,
) -> Result<Vec<FileInfo>, String> {
    let ftp_manager = state.ftp_manager.lock().await;
    ftp_manager
        .list_directory(&client_id, path.as_deref())
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ftp_download_file(
    state: State<'_, AppState>,
    client_id: String,
    remote_path: String,
    local_path: String,
) -> Result<(), String> {
    let mut ftp_manager = state.ftp_manager.lock().await;
    ftp_manager
        .download_file(&client_id, &remote_path, Path::new(&local_path))
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ftp_upload_file(
    state: State<'_, AppState>,
    client_id: String,
    local_path: String,
    remote_path: String,
) -> Result<(), String> {
    let mut ftp_manager = state.ftp_manager.lock().await;
    ftp_manager
        .upload_file(&client_id, Path::new(&local_path), &remote_path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ftp_create_directory(
    state: State<'_, AppState>,
    client_id: String,
    path: String,
) -> Result<(), String> {
    let mut ftp_manager = state.ftp_manager.lock().await;
    ftp_manager
        .create_directory(&client_id, &path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn ftp_close_client(
    state: State<'_, AppState>,
    client_id: String,
) -> Result<(), String> {
    let mut ftp_manager = state.ftp_manager.lock().await;
    ftp_manager
        .close_client(&client_id)
        .map_err(|e| e.to_string())
}
```

## 错误处理

```rust
// ftp/error.rs
#[derive(Debug, Error)]
pub enum FtpError {
    #[error("FTP connection failed: {0}")]
    Connection(String),
    
    #[error("FTP authentication failed: {0}")]
    Authentication(String),
    
    #[error("FTP operation failed: {0}")]
    Operation(String),
    
    #[error("File not found: {0}")]
    FileNotFound(String),
    
    #[error("Permission denied: {0}")]
    PermissionDenied(String),
    
    #[error("Transfer failed: {0}")]
    Transfer(String),
}

impl From<suppaftp::FtpError> for FtpError {
    fn from(error: suppaftp::FtpError) -> Self {
        match error {
            suppaftp::FtpError::ConnectionError(e) => FtpError::Connection(e),
            suppaftp::FtpError::InvalidResponse(e) => FtpError::Operation(e),
            suppaftp::FtpError::InvalidAddress(e) => FtpError::Connection(e),
            suppaftp::FtpError::SecurityError(e) => FtpError::Authentication(e),
            suppaftp::FtpError::IoError(e) => FtpError::Transfer(e.to_string()),
            _ => FtpError::Operation(error.to_string()),
        }
    }
}
```

## 前端集成

### FTP 文件浏览器组件
```typescript
// components/ui/FileBrowser.tsx
const FileBrowser: React.FC<{
  clientId: string;
  currentPath: string;
  onPathChange: (path: string) => void;
  onFileSelect: (file: FileInfo) => void;
}> = ({ clientId, currentPath, onPathChange, onFileSelect }) => {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(false);
  
  const loadDirectory = async (path?: string) => {
    setLoading(true);
    try {
      const fileList = await invoke<FileInfo[]>('ftp_list_directory', {
        clientId,
        path: path || currentPath,
      });
      setFiles(fileList);
    } catch (error) {
      message.error('加载目录失败');
    } finally {
      setLoading(false);
    }
  };
  
  const handleDirectoryClick = (file: FileInfo) => {
    if (file.isDir) {
      onPathChange(file.path);
    } else {
      onFileSelect(file);
    }
  };
  
  const handleDownload = async (file: FileInfo) => {
    try {
      const { filePath } = await dialog.save({
        title: '保存文件',
        defaultPath: file.name,
      });
      
      if (filePath) {
        await invoke('ftp_download_file', {
          clientId,
          remotePath: file.path,
          localPath: filePath,
        });
        message.success('文件下载成功');
      }
    } catch (error) {
      message.error('文件下载失败');
    }
  };
  
  return (
    <div className="file-browser">
      <div className="file-browser-header">
        <Breadcrumb>
          <Breadcrumb.Item onClick={() => onPathChange('/')}>根目录</Breadcrumb.Item>
          {/* 动态生成面包屑 */}
        </Breadcrumb>
      </div>
      
      <div className="file-list">
        {loading ? (
          <Spin tip="加载中..." />
        ) : (
          <List
            dataSource={files}
            renderItem={file => (
              <List.Item
                className={`file-item ${file.isDir ? 'directory' : 'file'}`}
                onClick={() => handleDirectoryClick(file)}
                actions={[
