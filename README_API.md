# API 参考（超详细）

Base URL：`http://127.0.0.1:8004`

最后更新：2026-03-16（严格对齐 `backend/main.py`）

## 1. 使用约定

- 大多数接口返回 JSON。
- 上传接口使用 `multipart/form-data`。
- 失败时使用 FastAPI 标准错误结构：

```json
{
  "detail": "错误说明"
}
```

- 前端 `api()` 默认超时 6 秒（可按调用覆盖）。

## 2. 数据模型（字段级说明）

### 2.1 OpenBookOut

```json
{
  "content_id": "string",
  "content_url": "/api/books/{book_id}/content",
  "book_id": "string",
  "display_name": "string"
}
```

### 2.2 LibraryBookOut

```json
{
  "book_id": "string",
  "display_name": "string",
  "title": "string|null",
  "author": "string|null",
  "cover_path": "string|null",
  "cover_url": "string|null",
  "source_path": "string",
  "normalized_epub_path": "string",
  "added_at": "ISO8601",
  "updated_at": "ISO8601",
  "last_opened_at": "ISO8601|null"
}
```

### 2.3 AnnotationOut

```json
{
  "id": 1,
  "book_id": "string",
  "source_type": "book|notebook",
  "source_id": "string",
  "cfi_range": "chapter:3",
  "quote": "摘录文本",
  "note": "评注正文",
  "created_at": "ISO8601",
  "updated_at": "ISO8601"
}
```

### 2.4 AnnotationVersionOut

```json
{
  "id": 1,
  "annotation_id": 1,
  "version_no": 3,
  "operation": "create|update|delete",
  "changed_fields": ["note"],
  "snapshot": {},
  "changed_at": "ISO8601"
}
```

### 2.5 CommentOut / CommentVersionOut

```json
{
  "id": 1,
  "annotation_id": 1,
  "content": "评论文本",
  "created_at": "ISO8601",
  "updated_at": "ISO8601"
}
```

```json
{
  "id": 1,
  "comment_id": 1,
  "version_no": 2,
  "operation": "create|update|delete",
  "content": "评论文本",
  "changed_at": "ISO8601"
}
```

### 2.6 NotebookOut

```json
{
  "id": 12,
  "book_id": "string",
  "name": "笔记本名称",
  "markdown": "# 标题",
  "content_json": {},
  "created_at": "ISO8601",
  "updated_at": "ISO8601"
}
```

### 2.7 BookManifestOut

```json
{
  "content_id": "string",
  "display_name": "string",
  "chapters": [
    {
      "index": 0,
      "title": "章节标题",
      "path": "OEBPS/ch1.xhtml",
      "url": "/api/books/{id}/resource/OEBPS/ch1.xhtml"
    }
  ],
  "toc_tree": [
    {
      "title": "目录节点",
      "path": "OEBPS/ch1.xhtml",
      "fragment": "id001",
      "chapter_index": 0,
      "children": []
    }
  ]
}
```

### 2.8 ReadingProgressOut

```json
{
  "book_id": "string",
  "chapter_index": 7,
  "scroll_ratio": 0.42,
  "updated_at": "ISO8601"
}
```

### 2.9 UploadAssetOut

```json
{
  "name": "sha1.ext",
  "url": "/api/assets/sha1.ext",
  "media_type": "image/png"
}
```

### 2.10 PageHistoryItemOut

```json
{
  "changed_at": "ISO8601",
  "annotation_id": 12,
  "version_no": 8,
  "operation": "create|update|delete",
  "changed_fields": ["note"],
  "quote": "摘录",
  "note": "笔记",
  "comment_added": null,
  "comment_edited_from": null,
  "comment_edited_to": null,
  "comment_deleted": null
}
```

## 3. 接口目录（总表）

### 3.1 系统

- `GET /health`
- `GET /`

### 3.2 书库配置与用户

- `GET /api/library/config`
- `POST /api/library/config`
- `GET /api/profile`
- `PUT /api/profile`

### 3.3 书籍管理

- `GET /api/library/books`
- `PATCH /api/library/books/{book_id}`
- `GET /api/library/books/{book_id}/record`
- `DELETE /api/library/books/{book_id}`
- `POST /api/library/books/{book_id}/reveal`

### 3.4 导入与打开

- `POST /api/library/import`
- `POST /api/library/import-file`
- `POST /api/library/import-folder`
- `POST /api/books/open`
- `POST /api/books/open-local`

### 3.5 笔记本

- `GET /api/notebooks`
- `POST /api/notebooks`
- `PATCH /api/notebooks/{notebook_id}`
- `DELETE /api/notebooks/{notebook_id}`
- `GET /api/notebooks/{notebook_id}/manifest`
- `GET /api/notebooks/{notebook_id}/content`

### 3.6 阅读进度与资源

- `GET /api/books/{book_id}/progress`
- `PUT /api/books/{book_id}/progress`
- `GET /api/books/{content_id}/content`
- `GET /api/books/{content_id}/manifest`
- `GET /api/books/{content_id}/resource/{resource_path}`
- `GET /api/uploads/{file_name}`
- `GET /api/assets/{file_name}`

### 3.7 评注、评论与历史

- `GET /api/annotations`
- `POST /api/annotations`
- `PATCH /api/annotations/{annotation_id}`
- `DELETE /api/annotations/{annotation_id}`
- `GET /api/annotations/{annotation_id}/history`
- `GET /api/annotations/{annotation_id}/comments`
- `POST /api/annotations/{annotation_id}/comments`
- `PATCH /api/comments/{comment_id}`
- `DELETE /api/comments/{comment_id}`
- `GET /api/comments/{comment_id}/history`
- `GET /api/page-history`

## 4. 详细接口说明（逐组）

### 4.1 系统

#### `GET /health`

用途：服务健康检查。

响应：

```json
{"status":"ok"}
```

#### `GET /`

用途：返回前端页面 `frontend/index.html`。

响应类型：`text/html`

### 4.2 书库配置与用户

#### `GET /api/library/config`

返回：

```json
{"library_dir":"/absolute/path"}
```

#### `POST /api/library/config`

请求：

```json
{"library_dir":"/absolute/path"}
```

行为：

- 创建目录
- 创建 `books/` 和 `assets_shared/`
- 清空并预热 manifest 缓存

#### `GET /api/profile`

返回当前用户资料：

- `display_name`
- `avatar_type`（`emoji|url`）
- `avatar_value`
- `updated_at`

#### `PUT /api/profile`

请求：

```json
{
  "display_name": "Alice",
  "avatar_type": "emoji",
  "avatar_value": "🐱"
}
```

校验：

- `display_name` 必填
- `avatar_type` 只能是 `emoji` 或 `url`
- `avatar_type=url` 时，`avatar_value` 必须是 `http://`、`https://` 或 `data:image/`

### 4.3 书籍管理

#### `GET /api/library/books`

返回：`LibraryBookOut[]`

说明：

- 会尝试补齐缺失元数据（如 title/cover）。
- 会补齐 `content_hash` 并更新 identity 映射。

#### `PATCH /api/library/books/{book_id}`

请求（可选字段）：

```json
{
  "title": "新标题",
  "author": "作者"
}
```

行为：

- 标题会走唯一化算法（可能自动变 `xxx-1`）
- 同步刷新 `record.js`

#### `GET /api/library/books/{book_id}/record`

返回 `BookRecordOut`，含：

- 物理目录路径
- `record_js_path`
- 关联附件列表 `assets`

#### `DELETE /api/library/books/{book_id}`

行为：

- 删除索引记录
- 删除新布局和兼容旧布局的文件
- 删除阅读进度

返回：

```json
{"status":"deleted"}
```

#### `POST /api/library/books/{book_id}/reveal`

用途：在 macOS Finder 中定位书籍文件。

返回：

```json
{"status":"ok","path":"/abs/path/book.epub"}
```

### 4.4 导入与打开

#### `POST /api/library/import`

请求：

```json
{"path":"/abs/path/to/book.epub"}
```

返回：`OpenBookOut`

#### `POST /api/library/import-file`

`multipart/form-data`

字段：

- `file`: EPUB 或 ZIP

返回：`OpenBookOut`

#### `POST /api/library/import-folder`

`multipart/form-data`

字段：

- `files`: 目录下文件集合
- `folder_name`: 可选

返回：`OpenBookOut`

#### `POST /api/books/open`

请求：

```json
{"book_id":"<book_id>"}
```

返回：`OpenBookOut`

#### `POST /api/books/open-local`

Query：`path` 可选。

- 不传则默认打开 `books/mao.epub`

返回：`OpenBookOut`

### 4.5 附件上传与读取

#### `POST /api/uploads/asset`

`multipart/form-data`

字段：

- `file`: 必填
- `book_id`: 可选（用于建立引用）

行为：

- 按 SHA1 去重
- 文件名存为 `sha1 + suffix`
- 写 `uploaded_assets` + `uploaded_asset_refs`
- 如果传 `book_id`，会刷新对应 `record.js`

#### `GET /api/assets/{file_name}`

用途：读取附件（优先查 DB 的真实路径）。

#### `GET /api/uploads/{file_name}`

用途：历史兼容路由。

### 4.6 笔记本

#### `GET /api/notebooks?book_id=...`

返回该书所有未删除笔记本，按 `updated_at desc`。

#### `POST /api/notebooks`

请求：

```json
{
  "book_id": "<book_id>",
  "name": "学习笔记",
  "markdown": "# 标题",
  "content_json": {}
}
```

行为：

- 写 `notebooks`
- 写 `notebook_versions(create)`

#### `PATCH /api/notebooks/{notebook_id}`

可更新：`name`、`markdown`、`content_json`

行为：写 `notebook_versions(update)`

#### `DELETE /api/notebooks/{notebook_id}`

行为：软删除 + 写 `notebook_versions(delete)`

#### `GET /api/notebooks/{notebook_id}/manifest`

返回一个“单章节 Manifest”，用于复用阅读器渲染通道。

#### `GET /api/notebooks/{notebook_id}/content`

返回将 Markdown 转换后的 HTML 文档。

### 4.7 阅读进度与书籍资源

#### `GET /api/books/{book_id}/progress`

若无记录，返回默认：

```json
{
  "book_id": "<book_id>",
  "chapter_index": 0,
  "scroll_ratio": 0.0,
  "updated_at": "ISO8601"
}
```

#### `PUT /api/books/{book_id}/progress`

请求：

```json
{
  "chapter_index": 8,
  "scroll_ratio": 0.36
}
```

约束：

- `chapter_index` 自动 clamp 到合法范围
- `scroll_ratio` clamp 到 `[0,1]`

#### `GET /api/books/{content_id}/content`

返回 EPUB 文件下载（`application/epub+zip`）。

#### `GET /api/books/{content_id}/manifest`

返回章节列表和目录树。

#### `GET /api/books/{content_id}/resource/{resource_path}`

返回章节或资源文件。

安全检查：

- 规范化相对路径
- `resolve()` 后必须仍在书籍 content 根目录下

### 4.8 评注、评论与历史

#### `GET /api/annotations`

Query：

- `book_id`（必填）
- `source_type`（可选，默认 `book`）
- `source_id`（可选，默认 `book_id`）

#### `POST /api/annotations`

请求：

```json
{
  "book_id": "<book_id>",
  "source_type": "book",
  "source_id": "<book_id>",
  "cfi_range": "chapter:2",
  "quote": "被选中的文本",
  "note": "我的评注"
}
```

行为：

- 写 `annotations`
- 写 `annotation_versions(create)`

#### `PATCH /api/annotations/{annotation_id}`

可更新：`cfi_range`、`quote`、`note`

行为：

- 仅记录变化字段
- 写 `annotation_versions(update)`

#### `DELETE /api/annotations/{annotation_id}`

行为：

- 软删除 `annotations`
- 删除关联评论当前态
- 写 `annotation_versions(delete)`

#### `GET /api/annotations/{annotation_id}/history`

返回该评注全部版本（降序）。

#### `GET /api/annotations/{annotation_id}/comments`

返回该评注评论列表（创建时间升序）。

#### `POST /api/annotations/{annotation_id}/comments`

请求：

```json
{"content":"评论内容"}
```

行为：

- 写 `annotation_comments`
- 写 `annotation_comment_versions(create)`
- 同步写一条 `annotation_versions(update)` 标记 `comment_added`

#### `PATCH /api/comments/{comment_id}`

请求：

```json
{"content":"新评论"}
```

行为：

- 更新评论
- 写 `annotation_comment_versions(update)`
- 写 `annotation_versions(update)`（`comment_edited_from/to`）

#### `DELETE /api/comments/{comment_id}`

行为：

- 写 `annotation_comment_versions(delete)`
- 删除评论当前态
- 写 `annotation_versions(update)`（`comment_deleted`）

#### `GET /api/comments/{comment_id}/history`

返回评论版本历史。

#### `GET /api/page-history`

Query：

- `book_id`（必填）
- `locator`（必填，前端当前为 `chapter:{index}`）
- `source_type`（可选）
- `source_id`（可选）

行为：

- 聚合评注版本
- notebook 场景额外聚合 `notebook_versions`
- 按 `changed_at` 降序返回

## 5. 常见 cURL 清单

### 5.1 导入本地书

```bash
curl -X POST http://127.0.0.1:8004/api/library/import \
  -H 'Content-Type: application/json' \
  -d '{"path":"/Users/you/Downloads/book.epub"}'
```

### 5.2 打开指定书

```bash
curl -X POST http://127.0.0.1:8004/api/books/open \
  -H 'Content-Type: application/json' \
  -d '{"book_id":"<book_id>"}'
```

### 5.3 创建评注

```bash
curl -X POST http://127.0.0.1:8004/api/annotations \
  -H 'Content-Type: application/json' \
  -d '{
    "book_id":"<book_id>",
    "source_type":"book",
    "source_id":"<book_id>",
    "cfi_range":"chapter:1",
    "quote":"示例文本",
    "note":"我的评注"
  }'
```

### 5.4 评注加评论

```bash
curl -X POST http://127.0.0.1:8004/api/annotations/1/comments \
  -H 'Content-Type: application/json' \
  -d '{"content":"补充说明"}'
```

### 5.5 更新阅读进度

```bash
curl -X PUT http://127.0.0.1:8004/api/books/<book_id>/progress \
  -H 'Content-Type: application/json' \
  -d '{"chapter_index":3,"scroll_ratio":0.42}'
```

### 5.6 上传附件

```bash
curl -X POST http://127.0.0.1:8004/api/uploads/asset \
  -F "book_id=<book_id>" \
  -F "file=@/path/to/image.png"
```

## 6. 错误码速查（常见）

- `400 Bad Request`
  - EPUB 非法结构
  - 上传空文件
  - 路径非法
  - 参数校验失败
- `404 Not Found`
  - 书不存在
  - 资源不存在
  - 评注/评论/笔记本不存在
- `500 Internal Server Error`
  - 少数不可恢复异常（如 profile 丢失等）

## 7. 与前端调用的映射

前端 `frontend/app.js` 中已封装 API 方法，例如：

- `listLibraryBooks()` -> `GET /api/library/books`
- `openBookById()` -> `POST /api/books/open`
- `saveReadingProgress()` -> `PUT /api/books/{book_id}/progress`
- `loadPageHistory()` -> `GET /api/page-history`
- `createComment()/updateComment()/deleteComment()` -> 评论相关接口

