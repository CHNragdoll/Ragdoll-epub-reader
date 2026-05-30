# 架构设计文档（超详细）

最后更新：2026-03-16

## 1. 架构目标与约束

### 1.1 目标

- 本地优先：离线文件可直接导入，无云依赖。
- 审计可追溯：评注、评论、笔记本的每次关键变更可回放。
- 单进程可部署：启动成本低，便于个人长期使用。
- 兼容旧数据：目录布局与数据库字段升级尽量平滑。

### 1.2 约束

- 当前无用户鉴权，默认单用户本地环境。
- 前端单文件 JS，复杂度高。
- 后端单文件 Python，模块边界靠函数分区维护。

## 2. 逻辑架构图

```mermaid
flowchart LR
  subgraph Browser["浏览器端"]
    UI["index.html"]
    APP["app.js 状态机"]
    IFRAME["章节 iframe"]
    LS["localStorage"]
  end

  subgraph Server["FastAPI 单体"]
    API["路由层"]
    LIB["书库与索引模块"]
    EPUB["EPUB 解析模块"]
    AUDIT["评注/评论/笔记审计模块"]
    ASSET["附件去重模块"]
  end

  subgraph Storage["持久层"]
    DB["SQLite reader.db"]
    IDX["index.json"]
    FILES["books/<book_id>/..."]
    SHARED["assets_shared"]
    CFG["library_config.json"]
  end

  UI --> APP
  APP --> API
  APP --> IFRAME
  APP --> LS
  API --> LIB
  API --> EPUB
  API --> AUDIT
  API --> ASSET
  LIB --> IDX
  LIB --> FILES
  EPUB --> FILES
  AUDIT --> DB
  ASSET --> DB
  ASSET --> SHARED
  LIB --> CFG
```

## 3. 运行时启动流程

```mermaid
sequenceDiagram
  participant S as 进程启动
  participant A as FastAPI app
  participant DB as SQLite
  participant FS as 文件系统

  S->>A: 创建 app(lifespan)
  A->>DB: init_db()
  DB-->>A: 建表 + 兼容迁移
  A->>FS: preload_library_manifests()
  FS-->>A: 加载现存书籍 manifest 到内存缓存
  A-->>S: 服务可用
```

### 3.1 启动时关键动作

- `init_db()`：
  - 建表（不存在则创建）
  - 兼容迁移（例如补列 `scroll_ratio`、`avatar_type`、`content_json`）
- `preload_library_manifests()`：
  - 扫索引
  - 对存在的书构建 manifest
  - 放入内存字典 `BOOK_MANIFESTS`

## 4. 模块拆解

### 4.1 书库模块

职责：

- 书库根目录读写
- `index.json` 维护
- `book_id` 分配与复用
- 书籍路径布局兼容（v2/v1/v0）

核心函数：

- `load_library_index()` / `save_library_index()`
- `register_book_blob()`
- `ensure_unique_title()`
- `book_storage_paths()`

### 4.2 EPUB 模块

职责：

- EPUB 合法性判断
- ZIP 标准化
- OPF/NCX 解析
- 生成统一 Manifest

核心函数：

- `is_epub_archive()`
- `normalize_zip_to_epub()`
- `parse_opf_context()`
- `build_book_manifest()`

### 4.3 审计模块

职责：

- 评注版本链 `annotation_versions`
- 评论版本链 `annotation_comment_versions`
- 笔记版本链 `notebook_versions`
- 页面历史聚合 `GET /api/page-history`

核心函数：

- `write_version()`
- `write_comment_version()`
- `write_notebook_version()`

### 4.4 附件模块

职责：

- 上传文件 SHA1 去重
- 主记录与引用记录分离
- 支持历史兼容访问路径

核心函数：

- `upsert_uploaded_asset()`
- `append_uploaded_asset_ref()`
- `get_asset()` / `get_uploaded_asset()`

### 4.5 前端状态与渲染模块

职责：

- 书架与阅读器双壳切换
- 当前阅读上下文状态（book/chapter/source/notebook）
- 评注高亮与历史 diff
- 笔记本自动保存状态机

代表函数：

- `api()`
- `buildTocTree()`
- `buildAnnotationIntervals()`
- `buildDiffRows()`
- `saveNotebookMarkdownNow()`

## 5. 数据模型与一致性策略

### 5.1 双层存储模型

- 文件层（适合资源与大对象）：EPUB 原包、解包内容、附件文件。
- 数据库层（适合结构化关系）：评注、评论、版本、进度、映射表。

### 5.2 一致性设计

- 索引与物理文件：
  - 导入成功后才写入 `index.json`
  - 删除书时同时清理索引与物理目录
- 当前态与历史态：
  - 当前态表（如 `annotations`）负责查询性能
  - 历史表（如 `annotation_versions`）负责审计完整性
- 书籍身份：
  - `book_identity` 记录 `content_hash -> book_id`
  - 支持删除后重导恢复历史关联

## 6. 关键算法与复杂度

### 6.1 标题唯一化算法

函数：`ensure_unique_title(base_title, rows)`

逻辑：

- 若标题不存在冲突，直接返回。
- 冲突则尝试 `title-1`, `title-2` ...，直到唯一。

复杂度：`O(N + k)`，其中 `N` 为已有书籍数，`k` 为冲突次数。

### 6.2 导入归一化与匹配算法

函数：`register_book_blob()`

流程图：

```mermaid
flowchart TD
  A["输入字节"] --> B{"是标准EPUB?"}
  B -- 是 --> C["可选规范化"]
  B -- 否 --> D{"ZIP里有EPUB?"}
  D -- 是 --> E["提取内层EPUB"]
  D -- 否 --> F["报错400"]
  C --> G["计算SHA1"]
  E --> G
  G --> H["source/hash/title多策略匹配book_id"]
  H --> I["写 book.epub + content + record.js"]
  I --> J["更新 index + identity + storage"]
```

### 6.3 TOC/章节构建算法

函数：`build_book_manifest()`

- 基于 OPF spine 生成线性章节。
- 基于 NCX navMap 生成树形目录。
- 通过 `rel_to_idx` 建立目录节点到章节索引映射。

复杂度：`O(M + S + T)`。

### 6.4 前端区间高亮算法

函数：`buildAnnotationIntervals()`

- 直接匹配失败时，使用“空白折叠 + 反向索引映射”。
- 可容忍不同空白形式导致的文本偏差。

复杂度：约 `O(K * L)`，`K` 为评注数，`L` 为文本长度。

### 6.5 历史 Diff 算法

函数：`buildDiffRows()`

- 行级同位比较，非最短编辑路径。
- 超长文本降级摘要。

复杂度：`O(max(m, n))`。

### 6.6 阅读进度数学模型

```text
maxScroll = scrollHeight - clientHeight
ratio = clamp(scrollTop / maxScroll, 0, 1)
```

### 6.7 色彩转换数学模型

```text
K = 1 - max(R',G',B')
C = (1 - R' - K) / (1 - K)
M = (1 - G' - K) / (1 - K)
Y = (1 - B' - K) / (1 - K)
```

## 7. 时序图（关键业务）

### 7.1 评注编辑

```mermaid
sequenceDiagram
  participant FE as 前端
  participant API as PATCH /api/annotations/{id}
  participant DB as SQLite

  FE->>API: 发送更新字段
  API->>DB: 读取当前记录
  API->>API: 比较字段差异(changed_fields)
  API->>DB: UPDATE annotations
  API->>DB: INSERT annotation_versions(update)
  API-->>FE: 返回最新 AnnotationOut
```

### 7.2 评论删除

```mermaid
sequenceDiagram
  participant FE as 前端
  participant API as DELETE /api/comments/{id}
  participant DB as SQLite

  FE->>API: 删除评论
  API->>DB: 查询评论
  API->>DB: 写 comment_versions(delete)
  API->>DB: 删除 comment 当前态
  API->>DB: 写 annotation_versions(comment_deleted)
  API-->>FE: {"status":"deleted"}
```

### 7.3 页面历史聚合

```mermaid
flowchart TD
  A["读取 annotation_versions"] --> B["按 book/source/locator 过滤"]
  B --> C{"source_type=notebook?"}
  C -- 否 --> E["返回排序结果"]
  C -- 是 --> D["合并 notebook_versions"]
  D --> E
```

## 8. 安全设计

### 8.1 路径安全

- 所有动态资源路径经过：
  - `normalize_rel_path()`
  - 拼接后 `resolve()`
  - `startswith(base_dir)` 校验

防护目标：目录穿越（`../`）与非法绝对路径逃逸。

### 8.2 上传安全（当前能力）

- 文件名使用 SHA1 重命名，避免原始文件名注入风险。
- 媒体类型使用上传标头或扩展名推断。

### 8.3 当前缺口

- 无用户鉴权和权限隔离。
- 无上传体积限制与病毒扫描。
- CORS 全开放（仅适合本地开发）。

## 9. 性能关注点

- Manifest 缓存：`BOOK_MANIFESTS` 降低重复 OPF 解析。
- Diff 降级策略：长文本摘要避免渲染卡顿。
- 历史展示条目上限：前端仅渲染最近若干条。

## 10. 演进建议（架构层）

1. 后端拆分模块文件：`library.py` / `annotations.py` / `notebooks.py` / `assets.py`。
2. 前端拆分 ES modules，避免 6k+ 行单文件维护成本。
3. 引入迁移工具（Alembic 或轻量 SQL 版本器）。
4. 加入自动化测试与 CI（至少 API 集成 + 关键 UI 冒烟）。
5. 增加鉴权层（本地口令或 token）。

