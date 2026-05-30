# EPUB Reader 全量说明（保姆级）

这是一个本地运行的 EPUB 阅读系统：你可以导书、阅读、做评注、写评论、管理笔记本，并且所有关键修改都有历史版本可追溯。

本文目标：即使你第一次看这个项目，也能按步骤跑起来，并理解核心算法和数学模型。

最后更新：2026-03-16（代码基线：`backend/main.py` + `frontend/app.js`）

## 1. 一句话理解项目

- 这是一个单体 Web 应用，不分“前端服务”和“后端服务”。
- 一个 FastAPI 进程同时做三件事：
  - 提供 REST API
  - 提供前端页面 `/`
  - 提供静态资源 `/assets`
- 数据保存在本地：SQLite + JSON 索引 + 文件系统目录。

## 2. 你能做什么

- 导入 EPUB（本地路径 / 上传文件 / 上传目录）
- 维护书架（改书名、改作者、删除、显示文件位置）
- 阅读章节（目录跳转、上下章）
- 自动保存阅读进度（章节号 + 滚动比例）
- 创建评注、编辑评注、删除评注
- 对评注写评论并追踪评论历史
- 创建书籍笔记本（Markdown + 富文本 JSON）
- 上传图片/文件/视频链接到评论或评注，后端按 SHA1 去重
- 查看“本页历史”和“分析面板”

## 3. 技术栈（含版本）

### 3.1 后端

- Python `3.10+`
- FastAPI `0.118.0`
- Uvicorn `0.37.0`
- Pydantic `2.11.9`
- SQLite（标准库 `sqlite3`）
- 标准库关键模块
  - `zipfile`: EPUB 解包与重打包
  - `xml.etree.ElementTree`: 解析 OPF/NCX
  - `hashlib`: 内容 SHA1
  - `pathlib`: 路径安全处理

### 3.2 前端

- 原生 `HTML/CSS/JavaScript`（无 React/Vue）
- vendor 依赖（本地静态文件）
  - Tiptap（笔记编辑）
  - ToastUI（编辑模式支持）
  - highlight.js（代码高亮）
  - KaTeX（数学公式渲染）

### 3.3 存储

- 结构化数据：`reader.db`
- 书库索引：`<library_root>/index.json`
- 配置：`.books/library_config.json`
- 每本书目录：`<library_root>/books/<book_id>/`
- 共享附件：`<library_root>/assets_shared/`

## 4. 系统全景流程图

```mermaid
flowchart TD
  U["用户"] --> FE["前端 index.html + app.js"]
  FE --> API["FastAPI backend/main.py"]
  API --> DB["SQLite reader.db"]
  API --> IDX["index.json"]
  API --> LIB["books/<book_id>"]
  API --> AS["assets_shared"]
  FE --> LS["localStorage"]
```

## 5. 快速启动（从 0 到可用）

### 5.1 安装并启动

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8004
```

打开：`http://127.0.0.1:8004`

健康检查：

```bash
curl http://127.0.0.1:8004/health
```

返回应为：

```json
{"status":"ok"}
```

### 5.2 你第一次使用时建议这样做

1. 先点“书库目录”，设置一个稳定目录（比如 `~/Documents/EPUBLibrary`）。
2. 导入一本 EPUB 文件。
3. 打开书并切换几章，观察进度自动保存。
4. 在正文选中一段文字，添加评注。
5. 给评注加评论，再编辑评论。
6. 打开“本页历史”，确认版本链在工作。
7. 新建一个笔记本并输入内容，等待自动保存。

## 6. 数据目录结构（非常重要）

```text
<project-root>/
├── backend/main.py
├── frontend/
├── .books/
│   └── library_config.json
├── reader.db
└── books/ (示例目录)

<library_root>/
├── index.json
├── books/
│   └── <book_id>/
│       ├── book.epub
│       ├── content/
│       ├── assets/
│       └── record.js
└── assets_shared/
```

说明：

- `index.json` 是书架列表的“主索引”。
- `book.epub` + `content/` 是“原包 + 解包内容”并存，便于下载和资源读取。
- `record.js` 提供书籍记录快照，便于前端读取当前状态。

## 7. 核心算法（含伪代码 + 复杂度）

### 7.1 导入去重与 `book_id` 复用算法

后端函数：`register_book_blob()`

目标：

- 同一本书重复导入时不要生成新 ID。
- 删除后重导时尽量复用旧 ID，恢复历史关联。

决策优先级（从高到低）：

1. 按 `source_path` 命中当前索引
2. 按 `content_hash(SHA1)` 命中当前索引
3. 按 `content_hash` 命中历史 `book_identity`（已删记录）
4. 按历史 `source_path` 命中最近删除书
5. 按历史 `title` 命中最近删除书
6. 都不命中则生成新 UUID

伪代码：

```text
if existing_by_source:
  reuse existing.book_id
elif existing_by_hash_in_active:
  reuse existing.book_id
elif existing_by_hash_in_history:
  reuse historical.book_id
elif deleted_by_source:
  reuse deleted.book_id
elif deleted_by_title:
  reuse deleted.book_id
else:
  book_id = uuid4()
```

复杂度：

- 索引扫描约 `O(N)`
- 数据库查询约 `O(log N)`（索引命中）
- 总体导入核心决策可视作 `O(N)`（`N` 为书库条目数）

### 7.2 EPUB 标准化算法

相关函数：`is_epub_archive()`、`extract_epub_from_zip()`、`normalize_zip_to_epub()`

支持输入：

- 标准 EPUB
- 外层 ZIP 包着 EPUB
- 带顶层目录包裹的 EPUB 结构
- 本地 EPUB 目录（含 `mimetype` 和 `META-INF/container.xml`）

关键标准化策略：

- 若检测到“顶层包裹目录”，会去掉最外层目录重打包。
- `mimetype` 必须优先写入且无压缩（`ZIP_STORED`），其余资源压缩。

### 7.3 章节与目录树构建算法

后端函数：`build_book_manifest()`

步骤：

1. 读取 `META-INF/container.xml` 找到 OPF。
2. 从 OPF 读取 `manifest` 与 `spine`。
3. 读取 NCX（如果存在）构建结构目录树 `toc_tree`。
4. 从 `spine` 线性生成 `chapters`。
5. 用 `rel_to_idx` 把 TOC 节点映射到章节 index。

复杂度：

- `manifest`/`spine`/`navPoint` 全遍历，约 `O(M + S + T)`
  - `M`: manifest 项数
  - `S`: spine 项数
  - `T`: navPoint 节点数

### 7.4 评注文本区间映射算法（前端高亮）

前端函数：`buildAnnotationIntervals(fullText, list)`

难点：

- 原文有换行、多个空格、制表符等，评注 quote 可能不完全一致。

算法：

1. 先做“原文直接匹配” `indexOf(quote)`。
2. 若失败，走“空白折叠匹配”：
  - 将连续空白归一成单空格
  - 建立折叠后索引到原始索引的映射 `startMap/endMap`
  - 在折叠文本中搜索，再映射回原文区间
3. 记录 `[start, end)` 区间，渲染 `span.note-mark`

复杂度：

- 直接匹配阶段最坏近似 `O(K * L)`
- 折叠匹配阶段近似 `O(L)` 建图 + 搜索
- `K` 为评注数，`L` 为章节文本长度

### 7.5 页面历史 Diff 算法

前端函数：`buildDiffRows(oldText, newText)`

特点：

- 不是 LCS/Myers 最优 diff，而是“按行同位比较”的轻量算法。
- 超长内容触发摘要模式，避免页面卡顿。

策略：

- 若 `old.len + new.len > 12000`，直接摘要。
- 正常模式逐行比较，输出 `ctx/add/del`。
- 总行数超过阈值时，保留头尾并折叠中间。

复杂度：`O(max(m, n))`（`m,n` 为行数）

### 7.6 阅读进度数学模型

后端存储字段：`chapter_index`, `scroll_ratio`

滚动比例定义：

```text
maxScroll = scrollHeight - clientHeight
scroll_ratio = clamp(scrollTop / maxScroll, 0, 1)
```

其中 `clamp(x,0,1)=max(0,min(1,x))`。

这使进度和视口高度解耦，换屏幕也能恢复大致位置。

### 7.7 色彩数学模型（RGB 与 CMYK）

前端函数：`rgbToCmyk()`、`cmykToHex()`

归一化：

```text
R' = R/255, G' = G/255, B' = B/255
K = 1 - max(R',G',B')
if K≈1: C=M=Y=0
else:
C = (1 - R' - K) / (1 - K)
M = (1 - G' - K) / (1 - K)
Y = (1 - B' - K) / (1 - K)
```

反算：

```text
R = 255*(1-C)*(1-K)
G = 255*(1-M)*(1-K)
B = 255*(1-Y)*(1-K)
```

前端显示时把 `C/M/Y/K` 转成 `0~100` 百分比整数。

### 7.8 分析面板时间序列模型

函数：`buildRecentDaysSeries()`、`buildSparklineSvg()`

模型：

- 按天桶化（day bucket）统计最近 N 天变更次数。
- 折线图纵坐标归一化：

```text
y = pad + innerH - ((v - min) / (max - min)) * innerH
```

## 8. 核心业务流程图

### 8.1 导入一本书

```mermaid
sequenceDiagram
  participant U as 用户
  participant FE as 前端
  participant BE as 后端
  participant FS as 文件系统
  participant DB as SQLite

  U->>FE: 选择 EPUB / 目录
  FE->>BE: POST /api/library/import-*
  BE->>BE: 标准化 + 解析 OPF/NCX + 计算 SHA1
  BE->>BE: 选择或复用 book_id
  BE->>FS: 写 book.epub + content + record.js
  BE->>DB: 写 identity/storage
  BE-->>FE: 返回 OpenBookOut
  FE->>BE: GET /api/books/{id}/manifest
  BE-->>FE: chapters + toc_tree
```

### 8.2 创建评注并写审计

```mermaid
sequenceDiagram
  participant FE as 前端
  participant BE as 后端
  participant DB as SQLite

  FE->>BE: POST /api/annotations
  BE->>DB: INSERT annotations
  BE->>DB: INSERT annotation_versions(create)
  BE-->>FE: AnnotationOut
```

### 8.3 评论编辑触发双写历史

```mermaid
sequenceDiagram
  participant FE as 前端
  participant BE as 后端
  participant DB as SQLite

  FE->>BE: PATCH /api/comments/{id}
  BE->>DB: UPDATE annotation_comments
  BE->>DB: INSERT annotation_comment_versions(update)
  BE->>DB: INSERT annotation_versions(update + comment_edited_*)
  BE-->>FE: CommentOut
```

### 8.4 笔记本自动保存（防并发覆盖）

```mermaid
flowchart TD
  A["用户输入"] --> B["scheduleNotebookAutosave(600ms)"]
  B --> C{"当前正在保存?"}
  C -- 否 --> D["saveNotebookMarkdownNow"]
  C -- 是 --> E["notebookSavePending=true"]
  D --> F["PATCH /api/notebooks/{id}"]
  F --> G{"保存期间又有修改?"}
  G -- 否 --> H["结束"]
  G -- 是 --> D
```

## 9. 数据库表（作用说明）

- `annotations`：评注当前态（含软删除字段）
- `annotation_versions`：评注版本快照
- `annotation_comments`：评论当前态
- `annotation_comment_versions`：评论版本快照
- `notebooks`：笔记本当前态（软删除）
- `notebook_versions`：笔记本版本快照
- `reading_progress`：每本书阅读位置
- `book_identity`：内容 hash 与 book_id 映射
- `user_profile`：用户昵称与头像
- `library_book_storage`：book_id 与物理路径映射
- `uploaded_assets`：附件去重主表
- `uploaded_asset_refs`：附件引用关系

## 10. 稳定性与安全边界

- 路径穿越防护：`normalize_rel_path()` + `resolve()` + base 前缀检查。
- 静态资源禁缓存：`/` 与 `/assets/` 响应头强制 no-cache。
- CORS 当前全开放（便于本地开发）。
- 鉴权：当前没有用户鉴权，默认可信本地环境。

## 11. 常见问题（FAQ）

### Q1：导入后看不到书？

按顺序检查：

1. `GET /health` 是否正常。
2. `index.json` 是否有记录。
3. `<library_root>/books/<book_id>/book.epub` 与 `content/` 是否存在。

### Q2：为什么有时会复用旧 `book_id`？

为了保留历史评注与进度。系统会优先尝试把“同一本书”对齐到旧 ID。

### Q3：评论/评注历史为什么很多条？

因为每次创建、编辑、删除都会写版本表，目的是完整审计，不是仅保留最新值。

### Q4：为什么本页历史里的 diff 不是 Git 那种最优？

项目优先前端实时性能，当前采用轻量行比较算法，长文本会自动摘要。

## 12. 文档导航

- 接口细节看 [README_API.md](./README_API.md)
- 架构深挖看 [README_ARCH.md](./README_ARCH.md)
- 开发落地看 [README_DEV.md](./README_DEV.md)
