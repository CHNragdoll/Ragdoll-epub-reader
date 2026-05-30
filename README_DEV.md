# 开发指南（保姆级）

最后更新：2026-03-16

目标：让第一次接手这个仓库的人也能独立完成开发、调试、回归和发布前检查。

## 1. 先搞清楚项目形态

- 这是单仓库、单后端进程、单页面前端。
- 后端主入口：`backend/main.py`
- 前端主入口：`frontend/index.html` + `frontend/app.js`
- 数据主文件：`reader.db`
- 书库运行目录：`.books/` 和你配置的 `library_root`

## 2. 本地环境准备

### 2.1 必需工具

- Python 3.10+
- `pip`
- 推荐编辑器：PyCharm / VS Code

### 2.2 初始化步骤

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2.3 启动服务

```bash
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8004
```

访问：`http://127.0.0.1:8004`

健康检查：

```bash
curl http://127.0.0.1:8004/health
```

## 3. 开发时最重要的认知

### 3.1 后端是“函数分区”而非“文件分层”

`backend/main.py` 大致分区：

- 常量与 DB 初始化
- Pydantic 模型
- 书库与 EPUB 处理函数
- 审计函数
- API 路由

改代码前先 `rg` 搜函数名，确认调用链。

### 3.2 前端是“全局状态机”

`frontend/app.js` 有大量全局状态：

- 当前书、当前章节、当前 source（book/notebook）
- 评注列表、评论缓存、目录展开状态
- 笔记本自动保存状态（dirty/saving/pending/task）

新增功能时要避免破坏这些状态约束。

## 4. 常用开发任务模板

### 4.1 新增一个后端接口（标准流程）

1. 先定义请求/响应 `BaseModel`（如果需要）。
2. 写业务函数，尽量复用现有工具函数。
3. 增加 `@app.get/post/patch/...` 路由。
4. 若涉及 DB 改动，更新 `init_db()` 兼容逻辑。
5. 前端新增 `api()` 封装方法。
6. 更新 `README_API.md`。
7. 手工回归相关链路。

### 4.2 新增一个数据库字段（兼容式）

当前项目没有独立迁移系统，遵循这个模板：

1. 在 `CREATE TABLE IF NOT EXISTS` 保持新库完整字段。
2. 用 `PRAGMA table_info` 检查老库是否缺列。
3. 缺列则 `ALTER TABLE ADD COLUMN`。
4. 如需要，执行 `UPDATE` 回填默认值。
5. 回归：
  - 用旧库启动一次
  - 用新空库启动一次

### 4.3 新增一个前端面板按钮（标准流程）

1. `index.html` 新增按钮元素并加 `id`。
2. `app.js` 顶部 DOM 引用区补变量。
3. 在初始化绑定区加事件监听。
4. 如需请求后端，封装到 `api()` 族函数。
5. 更新状态栏与错误提示（`setStatus`）。
6. 手工测试点击路径和异常路径。

## 5. 调试指南（问题定位顺序）

### 5.1 后端问题

1. 看 Uvicorn 控制台日志。
2. `curl` 直接打接口，确认是否前端问题。
3. 打印关键路径（book_id、source_type、locator、file path）。
4. 检查 `reader.db` 和 `index.json` 是否一致。

### 5.2 前端问题

1. 打开浏览器 Console。
2. 看 `setStatus` 是否显示 API 报错。
3. Network 面板看请求路径和状态码。
4. 检查全局状态变量是否被错误覆盖。

### 5.3 数据问题

常见不一致来源：

- 索引有记录，但文件被手工删了。
- 旧布局数据与新布局目录混合。
- 笔记本 `content_json` 不是合法 JSON。

## 6. 手工回归清单（每次提交前）

### 6.1 基础链路

1. 服务可启动。
2. `/health` 正常。
3. 首页可打开。

### 6.2 书库链路

1. 设置书库目录。
2. 导入 EPUB（至少一种方式）。
3. 打开书并切章节。
4. 删除书并确认列表刷新。

### 6.3 评注链路

1. 创建评注。
2. 编辑评注。
3. 删除评注。
4. 查看评注历史。

### 6.4 评论链路

1. 新增评论。
2. 编辑评论。
3. 删除评论。
4. 查看评论历史。

### 6.5 笔记本链路

1. 新建笔记本。
2. 编辑 markdown 并自动保存。
3. 切换回来后内容仍在。
4. 删除笔记本。

### 6.6 样式与分析链路

1. 修改字号/行高/段间距。
2. 修改高亮色（HEX 与 CMYK 互转）。
3. 打开分析面板，确认数据正常展示。

## 7. 开发中的“高风险点”

- `register_book_blob()`：导入/复用 ID 的核心，改坏会导致历史错位。
- `build_book_manifest()`：目录和章节的根函数，改坏会无法阅读。
- `buildAnnotationIntervals()`：高亮定位核心，改坏会标注错位。
- `saveNotebookMarkdownNow()`：自动保存并发控制核心，改坏会丢内容。
- `get_asset()/get_book_resource()`：路径安全边界，改坏会有安全风险。

## 8. 推荐提交粒度

尽量每次提交只做一类事情：

- `feat`: 新功能
- `fix`: 缺陷修复
- `refactor`: 重构不改行为
- `docs`: 文档更新

示例：

```text
feat: add notebook autosave pending flush strategy
fix: clamp reading progress ratio to [0,1]
docs: expand API docs with notebook and history routes
```

## 9. 你可以直接复用的命令

### 9.1 列出所有 API 路由

```bash
rg "^@app\.(get|post|put|patch|delete)" -n backend/main.py
```

### 9.2 查某个函数定义

```bash
rg "^def register_book_blob|^def build_book_manifest" -n backend/main.py
```

### 9.3 查前端 API 调用

```bash
rg "api\(" -n frontend/app.js
```

## 10. 中长期重构建议

1. 后端拆文件，按领域分模块。
2. 前端拆 ES modules，减少全局变量。
3. 引入测试：
  - 后端：pytest + TestClient
  - 前端：Playwright 冒烟
4. 引入 CI：
  - 启动校验
  - API 回归
  - 文档链接检查

