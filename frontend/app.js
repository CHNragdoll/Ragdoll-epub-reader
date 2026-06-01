let currentBookId = "";
const APP_BUILD = "20260601ig18";
const ENABLE_LEGACY_TABLE_EDGE_UI = true;
let currentContentId = "";
let manifest = null;
let currentChapterIndex = 0;
let currentSourceType = "book";
let currentSourceId = "";
let currentNotebookId = null;
let cachedNotebooks = [];
let notebookSaveTimer = null;
let notebookSaving = false;
let notebookSavePending = false;
let notebookSaveTask = null;
let notebookDirty = false;
let notebookMarkdownCache = "";
let notebookContentJsonCache = null;
let notebookLastSavedMarkdown = "";
let notebookLastSavedContentJsonText = "null";
let notebookSanitizeRepairPending = false;
const NOTEBOOK_VIEW_MODE_KEY = "epub_notebook_view_mode";
const NOTEBOOK_VIEW_MODE_SET = new Set(["source", "render", "split"]);
const NOTEBOOK_LINE_NUMBERS_KEY = "epub_notebook_line_numbers";
const NOTEBOOK_PARAGRAPH_INDENT_KEY = "epub_notebook_paragraph_indent";
const NOTEBOOK_PARAGRAPH_INDENT_SET = new Set(["auto", "zh", "en", "none"]);
const NOTEBOOK_LOCAL_DRAFT_KEY_PREFIX = "epub_notebook_local_draft_";
let notebookViewMode = "split";
let notebookLineNumbersVisible = true;
let notebookParagraphIndentMode = "auto";
let notebookEditorInstance = null;
let tiptapAssetsPromise = null;
let tiptapModules = null;
let toastUiAssetsPromise = null;
let toastUiCtor = null;
let highlightAssetsPromise = null;
let highlightJs = null;
let katexAssetsPromise = null;
let katexRenderToString = null;
let notebookMarkRenderTimer = null;
let notebookLocalDraftTimer = null;
let historyLineNumbersVisible = false;
let annotations = [];
let annotationCursor = 0;
let activeAnnotationId = null;
const commentStore = new Map();
let sidebarMode = "page";
let tocOpened = false;
const tocFolderOpen = new Set();
let tocMode = "structured";
let pendingStructuredTocTarget = null;
const NOTEBOOK_CODE_LANG_TOKENS = ["plaintext", "python", "javascript", "typescript", "java", "c", "cpp", "bash", "json", "html", "css", "sql", "markdown", "yaml"];

const libraryShell = document.getElementById("libraryShell");
const readerHeader = document.getElementById("readerHeader");
const readerMain = document.getElementById("readerMain");
const libraryGrid = document.getElementById("libraryGrid");
const libraryBookCount = document.getElementById("libraryBookCount");
const libraryRootBtn = document.getElementById("libraryRootBtn");
const libraryRootMeta = document.getElementById("libraryRootMeta");
const libraryImportBtn = document.getElementById("libraryImportBtn");
const libraryImportDirBtn = document.getElementById("libraryImportDirBtn");
const librarySearchInput = document.getElementById("librarySearchInput");
const importFileInput = document.getElementById("importFileInput");
const importDirInput = document.getElementById("importDirInput");
const coverFileInput = document.getElementById("coverFileInput");
const selectionMenu = document.getElementById("selectionMenu");
const categoryContextMenu = document.getElementById("categoryContextMenu");
const bookContextMenu = document.getElementById("bookContextMenu");
const libraryShelfTabBtn = document.getElementById("libraryShelfTabBtn");
const librarySettingsTabBtn = document.getElementById("librarySettingsTabBtn");
const backToLibraryBtn = document.getElementById("backToLibraryBtn");
const addCategoryBtn = document.getElementById("addCategoryBtn");
const libraryCategoryList = document.getElementById("libraryCategoryList");
const mainLayout = document.getElementById("readerMain");
const tocPanel = document.getElementById("tocPanel");
const tocTree = document.getElementById("tocTree");
const tocToggleBtn = document.getElementById("tocToggleBtn");
const tocStructuredBtn = document.getElementById("tocStructuredBtn");
const tocFileBtn = document.getElementById("tocFileBtn");
const tocExpandAllBtn = document.getElementById("tocExpandAllBtn");
const tocCollapseAllBtn = document.getElementById("tocCollapseAllBtn");
const quickOpenBtn = document.getElementById("quickOpenBtn");
const librarySelect = document.getElementById("librarySelect");
const openSelectedBookBtn = document.getElementById("openSelectedBookBtn");
const chapterSelect = document.getElementById("chapterSelect");
const notebookSelect = document.getElementById("notebookSelect");
const newNotebookBtn = document.getElementById("newNotebookBtn");
const editNotebookBtn = document.getElementById("editNotebookBtn");
const deleteNotebookBtn = document.getElementById("deleteNotebookBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const addNoteBtn = document.getElementById("addNoteBtn");
const pageHistoryBtn = document.getElementById("pageHistoryBtn");
const refreshBtn = document.getElementById("refreshBtn");
const fontSizeRange = document.getElementById("fontSizeRange");
const fontSizeNumber = document.getElementById("fontSizeNumber");
const lineHeightRange = document.getElementById("lineHeightRange");
const lineHeightNumber = document.getElementById("lineHeightNumber");
const paraSpacingRange = document.getElementById("paraSpacingRange");
const paraSpacingNumber = document.getElementById("paraSpacingNumber");
const highlightColorInput = document.getElementById("highlightColorInput");
const highlightHexInput = document.getElementById("highlightHexInput");
const highlightCInput = document.getElementById("highlightCInput");
const highlightMInput = document.getElementById("highlightMInput");
const highlightYInput = document.getElementById("highlightYInput");
const highlightKInput = document.getElementById("highlightKInput");
const resetReaderLayoutBtn = document.getElementById("resetReaderLayoutBtn");
const statusBar = document.getElementById("statusBar");
const viewer = document.getElementById("viewer");
const notebookHost = document.getElementById("notebookHost");
const annotationTitle = document.getElementById("annotationTitle");
const annotationList = document.getElementById("annotationList");
const historySection = document.getElementById("historySection");
const historyTitle = document.getElementById("historyTitle");
const historyList = document.getElementById("historyList");
const updatesSubTabs = document.getElementById("updatesSubTabs");
const singleNoteTabBtn = document.getElementById("singleNoteTabBtn");
const allPageNotesTabBtn = document.getElementById("allPageNotesTabBtn");
const pageNoteFocus = document.getElementById("pageNoteFocus");
const pageNoteListPanel = document.getElementById("pageNoteListPanel");
const pageNoteList = document.getElementById("pageNoteList");
const deleteAllPageNotesBtn = document.getElementById("deleteAllPageNotesBtn");
const expandAllHistoryBtn = document.getElementById("expandAllHistoryBtn");
const collapseAllHistoryBtn = document.getElementById("collapseAllHistoryBtn");
const updatesTabBtn = document.getElementById("updatesTabBtn");
const analysisTabBtn = document.getElementById("analysisTabBtn");
const allNotesBtn = document.getElementById("allNotesBtn");
const notePrevBtn = document.getElementById("notePrevBtn");
const noteNextBtn = document.getElementById("noteNextBtn");
const notePagerText = document.getElementById("notePagerText");
const commentModal = document.getElementById("commentModal");
const closeCommentModalBtn = document.getElementById("closeCommentModalBtn");
const commentTargetMeta = document.getElementById("commentTargetMeta");
const commentList = document.getElementById("commentList");
const commentInput = document.getElementById("commentInput");
const sendCommentBtn = document.getElementById("sendCommentBtn");
const noteEditorModal = document.getElementById("noteEditorModal");
const noteEditorTitle = document.getElementById("noteEditorTitle");
const noteEditorInput = document.getElementById("noteEditorInput");
const saveNoteEditorBtn = document.getElementById("saveNoteEditorBtn");
const closeNoteEditorModalBtn = document.getElementById("closeNoteEditorModalBtn");
const profileModal = document.getElementById("profileModal");
const closeProfileModalBtn = document.getElementById("closeProfileModalBtn");
const profileNameInput = document.getElementById("profileNameInput");
const profileSectionAccountBtn = document.getElementById("profileSectionAccountBtn");
const profileSectionRecordBtn = document.getElementById("profileSectionRecordBtn");
const profileSectionAccount = document.getElementById("profileSectionAccount");
const profileSectionRecord = document.getElementById("profileSectionRecord");
const profileAvatarModeSelect = document.getElementById("profileAvatarModeSelect");
const profileAvatarInput = document.getElementById("profileAvatarInput");
const profileAvatarUrlInput = document.getElementById("profileAvatarUrlInput");
const profileAvatarFileInput = document.getElementById("profileAvatarFileInput");
const profileAvatarFileHint = document.getElementById("profileAvatarFileHint");
const profileAvatarEmojiRow = document.getElementById("profileAvatarEmojiRow");
const profileAvatarUrlRow = document.getElementById("profileAvatarUrlRow");
const profileAvatarFileRow = document.getElementById("profileAvatarFileRow");
const saveProfileBtn = document.getElementById("saveProfileBtn");
const recordBookSelect = document.getElementById("recordBookSelect");
const refreshRecordBtn = document.getElementById("refreshRecordBtn");
const recordViewer = document.getElementById("recordViewer");
let cachedLibraryBooks = [];
let libraryCategories = [];
let activeCategory = "全部";
let contextCategoryName = "";
let activeOpenToken = 0;
let suppressChapterSelectChange = false;
let pendingRestoreRatio = null;
let progressSaveTimer = null;
let bookCategoryMap = {};
let draggingBookId = "";
let selectedBookIds = new Set();
let lastSelectedBookId = "";
let isLassoSelecting = false;
let lassoBoxEl = null;
let lassoStartX = 0;
let lassoStartY = 0;
let dragPreviewEl = null;
let lassoBaseSelection = new Set();
let suppressGridClickOnce = false;
let lassoArmed = false;
let contextBookId = "";
let bookMetaOverrides = {};
let pendingCoverBookId = "";
let textMenuRange = null;
let textMenuQuote = "";
let textMenuDoc = null;
let textMenuSource = "reader";
let textMenuTextareaTarget = null;
let textFormatHistoryStore = null;
let updatesSubMode = "single";
let activePopupDoc = null;
let activePopupAnchorMark = null;
let suppressPopupAutoCloseUntil = 0;
let openFilePickerCount = 0;
let userProfile = { display_name: "Ragdoll", avatar_type: "emoji", avatar_value: "🐱", updated_at: "" };
let pendingAvatarFileDataUrl = "";
let pendingNoteEditorSave = null;
let activeSettingsSection = "account";
const DEFAULT_READER_STYLE_PREFS = {
  fontSize: 18,
  lineHeight: 1.7,
  paraSpacing: 0.9,
  highlightColor: "#ffe58f",
};
let readerStylePrefs = { ...DEFAULT_READER_STYLE_PREFS };

// Compatibility guard for stale/broken cached scripts that may reference EmptyRanges.
if (typeof window !== "undefined" && typeof window.EmptyRanges === "undefined") {
  window.EmptyRanges = () => {
    // no-op
  };
}

function setStatus(text, isError = false) {
  statusBar.textContent = text;
  statusBar.style.color = isError ? "#b42318" : "#786a5b";
}

function setNotebookModeUI(enabled) {
  if (!readerMain) return;
  readerMain.classList.toggle("notebook-mode", !!enabled);
  if (viewer) viewer.classList.toggle("hidden", !!enabled);
  if (notebookHost) notebookHost.classList.toggle("hidden", !enabled);
  if (tocPanel) tocPanel.classList.toggle("hidden", !tocOpened);
  if (addNoteBtn) addNoteBtn.disabled = false;
  if (refreshBtn) refreshBtn.disabled = false;
  if (prevBtn) prevBtn.disabled = false;
  if (nextBtn) nextBtn.disabled = false;
  if (chapterSelect) chapterSelect.disabled = false;
}

function getNotebookEditorElement() {
  return notebookHost ? notebookHost.querySelector("#notebook-tiptap-root") : null;
}

function focusNotebookEditor() {
  if (!notebookEditorInstance) return false;
  try {
    if (typeof notebookEditorInstance.focus === "function") notebookEditorInstance.focus();
    return true;
  } catch (_) {
    return false;
  }
}

function ensureTiptapAssets() {
  if (tiptapModules && typeof tiptapModules.Editor === "function") {
    return Promise.resolve(tiptapModules);
  }
  if (tiptapAssetsPromise) return tiptapAssetsPromise;
  tiptapAssetsPromise = import(`/assets/vendor/tiptap/tiptap.bundle.js?v=${APP_BUILD}`)
    .then((mod) => {
      const EditorCtor = mod?.Editor;
      const StarterKit = mod?.StarterKit;
      const Underline = mod?.Underline;
      const Highlight = mod?.Highlight;
      const Placeholder = mod?.Placeholder;
      const Link = mod?.Link;
      const Image = mod?.Image;
      const TaskList = mod?.TaskList;
      const TaskItem = mod?.TaskItem;
      const Table = mod?.Table;
      const TableRow = mod?.TableRow;
      const TableCell = mod?.TableCell;
      const TableHeader = mod?.TableHeader;
      const TextAlign = mod?.TextAlign;
      const TextStyle = mod?.TextStyle;
      const Color = mod?.Color;
      const FontFamily = mod?.FontFamily;
      const Subscript = mod?.Subscript;
      const Superscript = mod?.Superscript;
      const Typography = mod?.Typography;
      const CharacterCount = mod?.CharacterCount;
      const Focus = mod?.Focus;
      const FontSize = mod?.FontSize;
      const CodeBlockLowlight = mod?.CodeBlockLowlight;
      const InlineMath = mod?.InlineMath;
      const BlockMath = mod?.BlockMath;
      const NbVideo = mod?.NbVideo;
      const NbYoutube = mod?.NbYoutube;
      const lowlight = mod?.lowlight;
      if (
        typeof EditorCtor !== "function"
        || !StarterKit
        || !Underline
        || !Highlight
        || !Placeholder
        || !Link
        || !Image
        || !TaskList
        || !TaskItem
        || !Table
        || !TableRow
        || !TableCell
        || !TableHeader
        || !TextAlign
        || !TextStyle
        || !Color
        || !FontFamily
        || !Subscript
        || !Superscript
        || !Typography
        || !CharacterCount
        || !Focus
        || !FontSize
      ) {
        throw new Error("TipTap 模块加载不完整");
      }
      tiptapModules = {
        Editor: EditorCtor,
        StarterKit,
        Underline,
        Highlight,
        Placeholder,
        Link,
        Image,
        TaskList,
        TaskItem,
        Table,
        TableRow,
        TableCell,
        TableHeader,
        TextAlign,
        TextStyle,
        Color,
        FontFamily,
        Subscript,
        Superscript,
        Typography,
        CharacterCount,
        Focus,
        FontSize,
        CodeBlockLowlight: CodeBlockLowlight || null,
        InlineMath: InlineMath || null,
        BlockMath: BlockMath || null,
        NbVideo: NbVideo || null,
        NbYoutube: NbYoutube || null,
        NbEmbed: mod?.NbEmbed || null,
        lowlight: lowlight || null,
      };
      return tiptapModules;
    })
    .catch((err) => {
      tiptapAssetsPromise = null;
      throw err;
    });
  return tiptapAssetsPromise;
}

function ensureHighlightJsAssets() {
  if (highlightJs && typeof highlightJs.highlightElement === "function") {
    return Promise.resolve(highlightJs);
  }
  if (highlightAssetsPromise) return highlightAssetsPromise;
  highlightAssetsPromise = import(`/assets/vendor/highlightjs/highlight.bundle.js?v=${APP_BUILD}`)
    .then((mod) => {
      const hljs = mod?.hljs || mod?.default || null;
      if (!hljs || typeof hljs.highlightElement !== "function") {
        throw new Error("highlight.js 模块加载不完整");
      }
      highlightJs = hljs;
      return highlightJs;
    })
    .catch((err) => {
      highlightAssetsPromise = null;
      throw err;
    });
  return highlightAssetsPromise;
}

function ensureKatexAssets() {
  if (typeof katexRenderToString === "function") {
    return Promise.resolve(katexRenderToString);
  }
  if (katexAssetsPromise) return katexAssetsPromise;
  katexAssetsPromise = new Promise((resolve, reject) => {
    const cssId = "nb-katex-style";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = `/assets/vendor/vditor/dist/js/katex/katex.min.css?v=${APP_BUILD}`;
      document.head.appendChild(link);
    }
    const done = () => {
      const katex = window.katex || null;
      if (!katex || typeof katex.renderToString !== "function") {
        reject(new Error("KaTeX 加载失败"));
        return;
      }
      katexRenderToString = katex.renderToString.bind(katex);
      resolve(katexRenderToString);
    };
    if (window.katex && typeof window.katex.renderToString === "function") {
      done();
      return;
    }
    const scriptId = "nb-katex-script";
    const existing = document.getElementById(scriptId);
    if (existing) {
      existing.addEventListener("load", done, { once: true });
      existing.addEventListener("error", () => reject(new Error("KaTeX 脚本加载失败")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = scriptId;
    script.src = `/assets/vendor/vditor/dist/js/katex/katex.min.js?v=${APP_BUILD}`;
    script.defer = true;
    script.onload = done;
    script.onerror = () => reject(new Error("KaTeX 脚本加载失败"));
    document.head.appendChild(script);
  }).catch((err) => {
    katexAssetsPromise = null;
    throw err;
  });
  return katexAssetsPromise;
}

function getNotebookViewMode() {
  return NOTEBOOK_VIEW_MODE_SET.has(notebookViewMode) ? notebookViewMode : "split";
}

function loadNotebookViewMode() {
  try {
    const raw = String(window.localStorage.getItem(NOTEBOOK_VIEW_MODE_KEY) || "").trim();
    if (NOTEBOOK_VIEW_MODE_SET.has(raw)) notebookViewMode = raw;
    const lineRaw = String(window.localStorage.getItem(NOTEBOOK_LINE_NUMBERS_KEY) || "").trim();
    if (lineRaw === "0" || lineRaw === "1") notebookLineNumbersVisible = lineRaw === "1";
    const indentRaw = String(window.localStorage.getItem(NOTEBOOK_PARAGRAPH_INDENT_KEY) || "").trim().toLowerCase();
    if (NOTEBOOK_PARAGRAPH_INDENT_SET.has(indentRaw)) notebookParagraphIndentMode = indentRaw;
  } catch (_) {
    // ignore
  }
}

function saveNotebookViewMode(mode) {
  if (!NOTEBOOK_VIEW_MODE_SET.has(mode)) return;
  notebookViewMode = mode;
  try {
    window.localStorage.setItem(NOTEBOOK_VIEW_MODE_KEY, mode);
  } catch (_) {
    // ignore
  }
}

function saveNotebookLineNumbers(enabled) {
  notebookLineNumbersVisible = !!enabled;
  try {
    window.localStorage.setItem(NOTEBOOK_LINE_NUMBERS_KEY, notebookLineNumbersVisible ? "1" : "0");
  } catch (_) {
    // ignore
  }
}

function saveNotebookParagraphIndentMode(mode) {
  const m = String(mode || "").trim().toLowerCase();
  if (!NOTEBOOK_PARAGRAPH_INDENT_SET.has(m)) return;
  notebookParagraphIndentMode = m;
  try {
    window.localStorage.setItem(NOTEBOOK_PARAGRAPH_INDENT_KEY, m);
  } catch (_) {
    // ignore
  }
}

function scheduleNotebookMarkRender(delay = 80) {
  if (notebookMarkRenderTimer) {
    window.clearTimeout(notebookMarkRenderTimer);
  }
  notebookMarkRenderTimer = window.setTimeout(() => {
    notebookMarkRenderTimer = null;
    renderNotebookAnnotationMarks();
  }, Math.max(0, Number(delay) || 0));
}

function renderNotebookInlineMarkdown(text) {
  const raw = String(text || "");
  const htmlTagTokens = [];
  const withTokens = raw.replace(/<\/?(mark|u|strong|em|code|br)\b[^>]*>/gi, (m) => {
    const token = `__NB_HTML_TOKEN_${htmlTagTokens.length}__`;
    htmlTagTokens.push(m);
    return token;
  });
  const codeTokens = [];
  const withCodeTokens = withTokens.replace(/`([^`]+)`/g, (_, code) => {
    const token = `__NB_CODE_TOKEN_${codeTokens.length}__`;
    codeTokens.push(String(code || ""));
    return token;
  });
  let html = escapeHtml(withCodeTokens);
  html = html.replace(/(^|[^\\$])\$(?!\$)([^$\n]+?)\$(?!\$)/g, (_, prefix, tex) => {
    const math = String(tex || "").trim();
    if (!math) return `${prefix}$${tex}$`;
    const safeTex = escapeHtml(math);
    return `${prefix}<span class="nb-math-inline" data-nb-math-inline="${safeTex}" contenteditable="false">$${safeTex}$</span>`;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => {
    const safe = safeUrl(url);
    return safe ? `<img src="${escapeHtml(safe)}" alt="${escapeHtml(alt || "")}" />` : `![${escapeHtml(alt || "")}](${escapeHtml(url || "")})`;
  });
  html = html.replace(/\[YouTube(?::([^\]]*))?\]\(([^)\s]+)\)/gi, (_, title, url) => {
    const safe = safeUrl(url);
    if (!safe || !isYouTubeUrl(safe)) return `[YouTube${title ? `:${escapeHtml(title)}` : ""}](${escapeHtml(url || "")})`;
    const embed = getYouTubeEmbedUrl(safe);
    if (!embed) return `[YouTube${title ? `:${escapeHtml(title)}` : ""}](${escapeHtml(url || "")})`;
    return `<div data-youtube-video=""><iframe src="${escapeHtml(embed)}" width="640" height="360" allowfullscreen="true"></iframe></div>`;
  });
  html = html.replace(/\[嵌入:([^\]]+)\]\(([^)\s]+)\)/g, (_, provider, url) => {
    const spec = getGenericEmbedSpec(url);
    if (!spec) return `[嵌入:${escapeHtml(String(provider || "embed"))}](${escapeHtml(url || "")})`;
    return `<div data-nb-embed="1" data-provider="${escapeHtml(spec.provider)}" data-url="${escapeHtml(spec.url)}" data-src="${escapeHtml(spec.src)}"><iframe src="${escapeHtml(spec.src)}" width="${Number(spec.width || 640)}" height="${Number(spec.height || 360)}" allowfullscreen="true"></iframe></div>`;
  });
  html = html.replace(/\[视频:([^\]]*)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const safe = safeUrl(url);
    const title = String(label || "视频").trim() || "视频";
    return safe
      ? `<video class="nb-video" data-nb-video="1" data-label="${escapeHtml(title)}" title="${escapeHtml(title)}" controls="controls" preload="metadata" src="${escapeHtml(safe)}"><source src="${escapeHtml(safe)}" /></video>`
      : `[视频:${escapeHtml(title)}](${escapeHtml(url || "")})`;
  });
  html = html.replace(/\[文件:([^\]]*)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const safe = safeUrl(url);
    const title = String(label || "下载文件").trim() || "下载文件";
    return safe
      ? `<a href="${escapeHtml(safe)}" target="_blank" rel="noreferrer noopener">📎 ${escapeHtml(title)}</a>`
      : `[文件:${escapeHtml(title)}](${escapeHtml(url || "")})`;
  });
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const safe = safeUrl(url);
    return safe
      ? `<a href="${escapeHtml(safe)}" target="_blank" rel="noreferrer noopener">${escapeHtml(label || safe)}</a>`
      : `[${escapeHtml(label || "")}](${escapeHtml(url || "")})`;
  });
  html = html.replace(/__NB_CODE_TOKEN_(\d+)__/g, (_, idx) => {
    const code = String(codeTokens[Number(idx)] || "");
    return `<code>${escapeHtml(code)}</code>`;
  });
  html = html.replace(/__NB_HTML_TOKEN_(\d+)__/g, (_, idx) => htmlTagTokens[Number(idx)] || "");
  return html;
}

function isYouTubeUrl(raw) {
  try {
    const u = new URL(String(raw || "").trim());
    const h = String(u.hostname || "").toLowerCase();
    return h.includes("youtube.com") || h.includes("youtu.be") || h.includes("youtube-nocookie.com");
  } catch (_) {
    return false;
  }
}

function getYouTubeVideoId(raw) {
  try {
    const u = new URL(String(raw || "").trim());
    const h = String(u.hostname || "").toLowerCase();
    if (h.includes("youtu.be")) {
      const id = String(u.pathname || "").split("/").filter(Boolean)[0] || "";
      return id.trim();
    }
    if (h.includes("youtube.com") || h.includes("youtube-nocookie.com")) {
      const byV = String(u.searchParams.get("v") || "").trim();
      if (byV) return byV;
      const seg = String(u.pathname || "").split("/").filter(Boolean);
      const embedIdx = seg.indexOf("embed");
      if (embedIdx >= 0 && seg[embedIdx + 1]) return String(seg[embedIdx + 1]).trim();
      const vIdx = seg.indexOf("v");
      if (vIdx >= 0 && seg[vIdx + 1]) return String(seg[vIdx + 1]).trim();
    }
  } catch (_) {
    return "";
  }
  return "";
}

function getYouTubeWatchUrl(raw) {
  const id = getYouTubeVideoId(raw);
  if (!id) return String(raw || "").trim();
  return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
}

function getYouTubeEmbedUrl(raw) {
  const id = getYouTubeVideoId(raw);
  if (!id) return "";
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=1`;
}

function getGenericEmbedSpec(raw) {
  const safe = safeUrl(raw);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    const host = String(u.hostname || "").toLowerCase();
    if (host.includes("vimeo.com")) {
      const seg = String(u.pathname || "").split("/").filter(Boolean);
      const id = seg.find((x) => /^\d+$/.test(x)) || "";
      if (!id) return null;
      return {
        provider: "vimeo",
        url: safe,
        src: `https://player.vimeo.com/video/${encodeURIComponent(id)}`,
        title: "Vimeo",
        width: 640,
        height: 360,
      };
    }
    if (host.includes("bilibili.com")) {
      const seg = String(u.pathname || "").split("/").filter(Boolean);
      const videoIdx = seg.indexOf("video");
      const bid = videoIdx >= 0 && seg[videoIdx + 1] ? String(seg[videoIdx + 1]) : "";
      if (!bid) return null;
      const bvid = /^bv/i.test(bid) ? bid : "";
      const aid = /^av/i.test(bid) ? bid.slice(2) : "";
      const page = Number.parseInt(String(u.searchParams.get("p") || "1"), 10) || 1;
      const query = bvid
        ? `bvid=${encodeURIComponent(bvid)}&page=${page}`
        : `aid=${encodeURIComponent(aid)}&page=${page}`;
      return {
        provider: "bilibili",
        url: safe,
        src: `https://player.bilibili.com/player.html?${query}&high_quality=1&as_wide=1`,
        title: "Bilibili",
        width: 640,
        height: 360,
      };
    }
  } catch (_) {
    return null;
  }
  return null;
}

function renderNotebookMathElement(tex, displayMode = false) {
  const raw = String(tex || "").trim();
  if (!raw) return "";
  const attrName = displayMode ? "data-nb-math-block" : "data-nb-math-inline";
  const cls = displayMode ? "nb-math-block" : "nb-math-inline";
  const source = displayMode ? `$$\n${raw}\n$$` : `$${raw}$`;
  return `<${displayMode ? "div" : "span"} class="${cls}" ${attrName}="${escapeHtml(raw)}" contenteditable="false">${escapeHtml(source)}</${displayMode ? "div" : "span"}>`;
}

function renderNotebookMathInRoot(rootEl) {
  if (!rootEl) return;
  if (typeof katexRenderToString !== "function") return;
  const nodes = rootEl.querySelectorAll("[data-nb-math-inline], [data-nb-math-block]");
  nodes.forEach((el) => {
    if (el.getAttribute("data-nb-source-open") === "1") return;
    const isBlock = el.hasAttribute("data-nb-math-block");
    const tex = String(el.getAttribute(isBlock ? "data-nb-math-block" : "data-nb-math-inline") || "").trim();
    if (!tex) return;
    try {
      const html = katexRenderToString(tex, {
        throwOnError: false,
        displayMode: isBlock,
      });
      el.innerHTML = html;
    } catch (_) {
      el.textContent = isBlock ? `$$\n${tex}\n$$` : `$${tex}$`;
    }
  });
}

function normalizeCodeLanguage(raw) {
  const v = String(raw || "").trim().toLowerCase();
  if (!v) return "";
  const map = {
    py: "python",
    js: "javascript",
    ts: "typescript",
    shell: "bash",
    sh: "bash",
    zsh: "bash",
    cxx: "cpp",
    "c++": "cpp",
    yml: "yaml",
    md: "markdown",
    htm: "html",
    xhtml: "html",
  };
  return map[v] || v;
}

function formatCodeLanguageLabel(raw) {
  const lang = normalizeCodeLanguage(raw || "") || "plaintext";
  const labels = {
    plaintext: "Plain Text",
    javascript: "JavaScript",
    typescript: "TypeScript",
    python: "Python",
    java: "Java",
    c: "C",
    cpp: "C++",
    bash: "Bash",
    json: "JSON",
    html: "HTML",
    css: "CSS",
    sql: "SQL",
    markdown: "Markdown",
    yaml: "YAML",
  };
  return labels[lang] || (lang.charAt(0).toUpperCase() + lang.slice(1));
}

function isHtmlPreviewLanguage(raw) {
  const v = normalizeCodeLanguage(raw || "");
  if (v === "html") return true;
  const loose = String(raw || "").trim().toLowerCase();
  return loose === "htm" || loose === "markup" || loose === "xml" || loose === "xhtml";
}

function looksLikeHtmlSnippet(raw) {
  const s = String(raw || "").trim();
  if (!s) return false;
  if (/<\/?[a-z][\w:-]*(\s[^>]*)?>/i.test(s)) return true;
  if (/&lt;\/?[a-z][\w:-]*(\s[^&]*)&gt;/i.test(s)) return true;
  if (/<!doctype\s+html/i.test(s)) return true;
  if (s.includes("<") && s.includes(">") && (s.includes("</") || s.includes("/>"))) return true;
  return false;
}

function normalizeHtmlPreviewMarkup(raw) {
  const src = String(raw || "");
  if (!src.trim()) return '<div class="nb-html-preview-empty">(空)</div>';
  const maybeEntityEncoded = /&lt;\/?[a-z][\w:-]*(\s[^&]*)&gt;/i.test(src) && !/<\/?[a-z][\w:-]*(\s[^>]*)?>/i.test(src);
  const normalizedSrc = maybeEntityEncoded
    ? src
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, "\"")
      .replace(/&#39;/gi, "'")
      .replace(/&amp;/gi, "&")
    : src;
  try {
    if (/<html[\s>]/i.test(normalizedSrc) || /<!doctype/i.test(normalizedSrc)) {
      const doc = new DOMParser().parseFromString(normalizedSrc, "text/html");
      const body = doc?.body;
      return body ? body.innerHTML : normalizedSrc;
    }
  } catch (_) {
    // ignore parse fallback
  }
  return normalizedSrc;
}

function readCodeLanguageFromElement(codeEl) {
  if (!codeEl || codeEl.nodeType !== Node.ELEMENT_NODE) return "";
  const byData = normalizeCodeLanguage(codeEl.getAttribute("data-language") || codeEl.getAttribute("data-lang") || "");
  if (byData) return byData;
  const classes = String(codeEl.className || "").split(/\s+/).filter(Boolean);
  const langCls = classes.find((x) => x.startsWith("language-"));
  if (langCls) return normalizeCodeLanguage(langCls.slice("language-".length));
  return "";
}

function isNotebookLanguageOptionGibberish(compactLine) {
  const c = String(compactLine || "").toLowerCase();
  if (!c || c.length < 20) return false;
  const alphaOnly = c.replace(/[^a-z]/g, "");
  if (!alphaOnly || alphaOnly.length < 20) return false;
  let hits = 0;
  NOTEBOOK_CODE_LANG_TOKENS.forEach((token) => {
    if (alphaOnly.includes(token)) hits += 1;
  });
  return hits >= 6;
}

function normalizeNotebookContentJson(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  try {
    return JSON.parse(JSON.stringify(raw));
  } catch (_) {
    return null;
  }
}

function getNotebookContentJsonText(raw) {
  const normalized = normalizeNotebookContentJson(raw);
  try {
    return JSON.stringify(normalized || null);
  } catch (_) {
    return "null";
  }
}

function getNotebookLocalDraftKey(notebookId) {
  return `${NOTEBOOK_LOCAL_DRAFT_KEY_PREFIX}${String(notebookId || "").trim()}`;
}

function saveNotebookLocalDraft(notebookId, markdown, contentJson) {
  const id = String(notebookId || "").trim();
  if (!id) return;
  try {
    const payload = {
      markdown: String(markdown || ""),
      content_json: normalizeNotebookContentJson(contentJson),
      saved_at: Date.now(),
    };
    window.localStorage.setItem(getNotebookLocalDraftKey(id), JSON.stringify(payload));
  } catch (_) {
    // ignore local draft failure
  }
}

function clearNotebookLocalDraft(notebookId) {
  const id = String(notebookId || "").trim();
  if (!id) return;
  try {
    window.localStorage.removeItem(getNotebookLocalDraftKey(id));
  } catch (_) {
    // ignore
  }
}

function loadNotebookLocalDraft(notebookId) {
  const id = String(notebookId || "").trim();
  if (!id) return null;
  try {
    const raw = window.localStorage.getItem(getNotebookLocalDraftKey(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return {
      markdown: String(parsed.markdown || ""),
      content_json: normalizeNotebookContentJson(parsed.content_json),
      saved_at: Number(parsed.saved_at) || 0,
    };
  } catch (_) {
    return null;
  }
}

function renderNotebookMarkdownHtml(markdownText) {
  const src = String(markdownText || "").replace(/\r\n?/g, "\n");
  const lines = src.split("\n");
  const hasClosingMathFenceAfter = (startIdx) => {
    for (let i = startIdx + 1; i < lines.length; i += 1) {
      if (/^\s*\$\$\s*$/.test(lines[i])) return true;
    }
    return false;
  };
  const out = [];
  let inCode = false;
  let codeBuffer = [];
  let codeLang = "";
  let inMathBlock = false;
  let mathBuffer = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      out.push("</ul>");
      inUl = false;
    }
    if (inOl) {
      out.push("</ol>");
      inOl = false;
    }
  };
  const flushCode = () => {
    if (!inCode) return;
    const cls = codeLang ? ` class="language-${escapeHtml(codeLang)}"` : "";
    const data = codeLang ? ` data-language="${escapeHtml(codeLang)}"` : "";
    out.push(`<pre><code${cls}${data}>${escapeHtml(codeBuffer.join("\n"))}</code></pre>`);
    codeBuffer = [];
    codeLang = "";
    inCode = false;
  };
  const flushMath = () => {
    if (!inMathBlock) return;
    out.push(renderNotebookMathElement(mathBuffer.join("\n"), true));
    mathBuffer = [];
    inMathBlock = false;
  };

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const line = lines[lineIdx];
    const fence = line.match(/^```([^\s`]*)\s*$/);
    if (fence) {
      if (inCode) {
        flushCode();
      } else {
        flushMath();
        closeLists();
        inCode = true;
        codeLang = normalizeCodeLanguage(fence[1] || "");
      }
      continue;
    }
    if (inCode) {
      codeBuffer.push(line);
      continue;
    }
    const blockMathFence = line.match(/^\s*\$\$\s*$/);
    if (blockMathFence) {
      if (inMathBlock) {
        flushMath();
      } else {
        if (!hasClosingMathFenceAfter(lineIdx)) {
          closeLists();
          out.push(`<p>${renderNotebookInlineMarkdown(line)}</p>`);
          continue;
        }
        closeLists();
        inMathBlock = true;
      }
      continue;
    }
    if (inMathBlock) {
      mathBuffer.push(line);
      continue;
    }
    const singleLineBlockMath = line.match(/^\s*\$\$\s*(.+?)\s*\$\$\s*$/);
    if (singleLineBlockMath) {
      closeLists();
      out.push(renderNotebookMathElement(singleLineBlockMath[1], true));
      continue;
    }

    if (!line.trim()) {
      closeLists();
      out.push("<div class=\"nb-empty\"></div>");
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      closeLists();
      const level = Math.min(6, heading[1].length);
      out.push(`<h${level}>${renderNotebookInlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }

    const ul = line.match(/^\s*[-*+]\s+(.+)$/);
    if (ul) {
      if (inOl) {
        out.push("</ol>");
        inOl = false;
      }
      if (!inUl) {
        out.push("<ul>");
        inUl = true;
      }
      out.push(`<li>${renderNotebookInlineMarkdown(ul[1])}</li>`);
      continue;
    }

    const ol = line.match(/^\s*\d+\.\s+(.+)$/);
    if (ol) {
      if (inUl) {
        out.push("</ul>");
        inUl = false;
      }
      if (!inOl) {
        out.push("<ol>");
        inOl = true;
      }
      out.push(`<li>${renderNotebookInlineMarkdown(ol[1])}</li>`);
      continue;
    }

    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) {
      closeLists();
      out.push(`<blockquote>${renderNotebookInlineMarkdown(quote[1] || "")}</blockquote>`);
      continue;
    }

    closeLists();
    out.push(`<p>${renderNotebookInlineMarkdown(line)}</p>`);
  }

  flushCode();
  flushMath();
  closeLists();
  return out.join("\n");
}

function getSelectionTextOffset(rootEl) {
  const sel = window.getSelection ? window.getSelection() : null;
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!rootEl.contains(range.startContainer)) return null;
  const pre = range.cloneRange();
  pre.selectNodeContents(rootEl);
  pre.setEnd(range.startContainer, range.startOffset);
  const start = pre.toString().length;
  const len = range.toString().length;
  return { start, end: start + len };
}

function restoreSelectionTextOffset(rootEl, saved) {
  if (!rootEl || !saved || typeof saved.start !== "number") return;
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
  let node = null;
  let acc = 0;
  let startNode = null;
  let startOffset = 0;
  let endNode = null;
  let endOffset = 0;
  const endTarget = typeof saved.end === "number" ? saved.end : saved.start;

  while ((node = walker.nextNode())) {
    const text = node.nodeValue || "";
    const next = acc + text.length;
    if (!startNode && saved.start <= next) {
      startNode = node;
      startOffset = Math.max(0, saved.start - acc);
    }
    if (!endNode && endTarget <= next) {
      endNode = node;
      endOffset = Math.max(0, endTarget - acc);
      break;
    }
    acc = next;
  }

  if (!startNode) {
    rootEl.focus();
    return;
  }
  if (!endNode) {
    endNode = startNode;
    endOffset = startOffset;
  }
  const sel = window.getSelection ? window.getSelection() : null;
  if (!sel) return;
  const range = document.createRange();
  range.setStart(startNode, Math.min(startOffset, (startNode.nodeValue || "").length));
  range.setEnd(endNode, Math.min(endOffset, (endNode.nodeValue || "").length));
  sel.removeAllRanges();
  sel.addRange(range);
}

function notebookElementToMarkdown(rootEl) {
  if (!rootEl) return "";
  const clone = rootEl.cloneNode(true);
  clone.querySelectorAll("style, script, .nb-code-head, .nb-code-float-toolbar, .nb-code-overlay-layer").forEach((x) => x.remove());
  let out = Array.from(clone.childNodes).map((n) => htmlElementToMarkdown(n, { loose: true })).join("");
  out = sanitizeNotebookMarkdownGarbage(out);
  out = out.replace(/\n{3,}/g, "\n\n").trim();
  return out ? `${out}\n` : "";
}

function sanitizeNotebookMarkdownGarbage(rawMarkdown) {
  const src = String(rawMarkdown || "");
  const lines = src.split("\n");
  const languageLabels = new Set(["plaintext", "plain text", "python", "javascript", "typescript", "java", "c", "c++", "cpp", "bash", "json", "html", "css", "sql", "markdown", "yaml"]);
  const compactLabels = new Set(Array.from(languageLabels).map((x) => x.replace(/\s+/g, "")));
  const compactLines = lines.map((line) => String(line || "").trim().toLowerCase().replace(/\s+/g, ""));

  const isHeaderNoise = (idx) => {
    const t = String(lines[idx] || "").trim();
    const compact = compactLines[idx];
    if (!t) return false;
    if (t === "</>" || t === "⧉") return true;
    if (isNotebookLanguageOptionGibberish(compact)) return true;

    if (!compactLabels.has(compact)) return false;
    let prev = "";
    for (let i = idx - 1; i >= 0; i -= 1) {
      if (compactLines[i]) {
        prev = compactLines[i];
        break;
      }
    }
    let next = "";
    for (let i = idx + 1; i < compactLines.length; i += 1) {
      if (compactLines[i]) {
        next = compactLines[i];
        break;
      }
    }
    const nearNoise = [prev, next].some((x) => x === "</>" || x === "⧉" || compactLabels.has(x) || isNotebookLanguageOptionGibberish(x));
    return nearNoise;
  };

  return lines
    .filter((_, idx) => !isHeaderNoise(idx))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
}

function ensureStyleLink(id, href) {
  const existing = document.getElementById(id);
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => resolve(link);
    link.onerror = () => reject(new Error(`加载样式失败: ${href}`));
    document.head.appendChild(link);
  });
}

function ensureScript(src) {
  return new Promise((resolve, reject) => {
    const found = Array.from(document.querySelectorAll("script[src]")).find((s) => s.src && s.src.includes(src));
    if (found) {
      if (found.dataset.loaded === "1") {
        resolve(found);
        return;
      }
      found.addEventListener("load", () => resolve(found), { once: true });
      found.addEventListener("error", () => reject(new Error(`加载脚本失败: ${src}`)), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = "1";
      resolve(script);
    };
    script.onerror = () => reject(new Error(`加载脚本失败: ${src}`));
    document.head.appendChild(script);
  });
}

async function ensureToastUiAssets() {
  if (toastUiCtor) return toastUiCtor;
  if (!toastUiAssetsPromise) {
    toastUiAssetsPromise = (async () => {
      await ensureStyleLink("toastui-codemirror-css", `/assets/vendor/toastui/codemirror.css?v=${APP_BUILD}`);
      await ensureStyleLink("toastui-editor-css", `/assets/vendor/toastui/toastui-editor.css?v=${APP_BUILD}`);
      await ensureScript(`/assets/vendor/toastui/codemirror.js?v=${APP_BUILD}`);
      await ensureScript(`/assets/vendor/toastui/codemirror-markdown.js?v=${APP_BUILD}`);
      await ensureScript(`/assets/vendor/toastui/codemirror-xml.js?v=${APP_BUILD}`);
      await ensureScript(`/assets/vendor/toastui/codemirror-meta.js?v=${APP_BUILD}`);
      await ensureScript(`/assets/vendor/toastui/toastui-editor.js?v=${APP_BUILD}`);
      const ctor = window.toastui && window.toastui.Editor ? window.toastui.Editor : null;
      if (!ctor) throw new Error("Toast UI Editor 未就绪");
      toastUiCtor = ctor;
      return ctor;
    })().catch((err) => {
      toastUiAssetsPromise = null;
      throw err;
    });
  }
  return toastUiAssetsPromise;
}

async function mountNotebookEditorToast(markdownText) {
  if (!notebookHost) return;
  const raw = String(markdownText || "").replace(/\r\n?/g, "\n").trimEnd();
  const sanitized = sanitizeNotebookMarkdownGarbage(raw);
  notebookMarkdownCache = sanitized;
  notebookContentJsonCache = null;
  notebookLastSavedMarkdown = notebookMarkdownCache;
  notebookLastSavedContentJsonText = "null";
  notebookSanitizeRepairPending = sanitized !== raw;
  notebookHost.innerHTML = `
<div class="notebook-live-layout notebook-live-layout-toast">
  <div id="notebook-toast-root" class="notebook-toast-root"></div>
  <div class="notebook-toast-meta">
    <span id="notebook-char-count" class="note-meta nb-char-count">0 字</span>
  </div>
</div>`;

  const ToastEditor = await ensureToastUiAssets();
  const root = notebookHost.querySelector("#notebook-toast-root");
  const charCountEl = notebookHost.querySelector("#notebook-char-count");
  if (!root) throw new Error("ToastUI 容器缺失");
  const editor = new ToastEditor({
    el: root,
    initialValue: notebookMarkdownCache,
    initialEditType: "wysiwyg",
    height: "100%",
    usageStatistics: false,
  });

  const updateCharCount = () => {
    const text = String(editor.getMarkdown() || "").replace(/\s+/g, "");
    if (charCountEl) charCountEl.textContent = `${text.length} 字`;
  };
  editor.on("change", () => {
    notebookMarkdownCache = sanitizeNotebookMarkdownGarbage(String(editor.getMarkdown() || ""));
    notebookContentJsonCache = null;
    scheduleNotebookAutosave();
    updateCharCount();
    try {
      saveNotebookLocalDraft(currentNotebookId, notebookMarkdownCache, null);
    } catch (_) {
      // ignore
    }
  });
  updateCharCount();

  notebookEditorInstance = {
    focus() {
      try {
        editor.focus();
      } catch (_) {
        // ignore
      }
    },
    destroy() {
      try {
        editor.destroy();
      } catch (_) {
        // ignore
      }
    },
    getValue() {
      return sanitizeNotebookMarkdownGarbage(String(editor.getMarkdown() || ""));
    },
    getJson() {
      return null;
    },
    setValue(val) {
      const next = sanitizeNotebookMarkdownGarbage(String(val || ""));
      notebookMarkdownCache = next;
      editor.setMarkdown(next, false);
      updateCharCount();
    },
    format() {
      return false;
    },
  };
}

async function mountNotebookEditor(markdownText, contentJson = null) {
  if (!notebookHost) return;
  const raw = String(markdownText || "").replace(/\r\n?/g, "\n").trimEnd();
  const sanitized = sanitizeNotebookMarkdownGarbage(raw);
  notebookMarkdownCache = sanitized;
  notebookContentJsonCache = normalizeNotebookContentJson(contentJson);
  notebookLastSavedMarkdown = notebookMarkdownCache;
  notebookLastSavedContentJsonText = getNotebookContentJsonText(notebookContentJsonCache);
  notebookSanitizeRepairPending = sanitized !== raw;
  notebookHost.innerHTML = `
<div class="notebook-live-layout notebook-live-layout-tiptap">
  <div class="notebook-notion-toolbar">
    <select data-nb-control="fontFamily" title="字体">
      <option value="">默认字体</option>
      <option value="PingFang SC">苹方</option>
      <option value="Noto Serif CJK SC">思源宋体</option>
      <option value="Microsoft YaHei">微软雅黑</option>
      <option value="Georgia">Georgia</option>
      <option value="Times New Roman">Times</option>
    </select>
    <select data-nb-control="fontSize" title="字号">
      <option value="">默认字号</option>
      <option value="14px">14</option>
      <option value="16px">16</option>
      <option value="18px">18</option>
      <option value="20px">20</option>
      <option value="24px">24</option>
      <option value="28px">28</option>
    </select>
    <input data-nb-control="textColor" type="color" value="#2e2f2b" title="文字颜色" />
    <button type="button" data-nb-cmd="bold"><b>B</b></button>
    <button type="button" data-nb-cmd="italic"><i>I</i></button>
    <button type="button" data-nb-cmd="underline"><u>U</u></button>
    <button type="button" data-nb-cmd="subscript">X₂</button>
    <button type="button" data-nb-cmd="superscript">X²</button>
    <button type="button" data-nb-cmd="highlight">高亮</button>
    <button type="button" data-nb-cmd="h1">H1</button>
    <button type="button" data-nb-cmd="h2">H2</button>
    <button type="button" data-nb-cmd="bullet">无序</button>
    <button type="button" data-nb-cmd="taskList">任务</button>
    <button type="button" data-nb-cmd="ordered">有序</button>
    <button type="button" data-nb-cmd="quote">引用</button>
    <button type="button" data-nb-cmd="codeBlock">代码块</button>
    <button type="button" data-nb-cmd="insertImage">图片</button>
    <button type="button" data-nb-cmd="insertVideo">视频</button>
    <button type="button" data-nb-cmd="insertYoutube">YouTube</button>
    <button type="button" data-nb-cmd="insertEmbed">Embed</button>
    <button type="button" data-nb-cmd="insertFile">文件</button>
    <select data-nb-control="paragraphIndent" title="正文首行缩进">
      <option value="auto">首行缩进：自动</option>
      <option value="zh">首行缩进：中文</option>
      <option value="en">首行缩进：英文</option>
      <option value="none">首行缩进：无</option>
    </select>
    <button type="button" data-nb-cmd="table">表格</button>
    <button type="button" data-nb-cmd="alignLeft">左</button>
    <button type="button" data-nb-cmd="alignCenter">中</button>
    <button type="button" data-nb-cmd="alignRight">右</button>
    <button type="button" data-nb-cmd="toggleToc">目录</button>
    <span id="notebook-char-count" class="note-meta nb-char-count">0 字</span>
    <span id="notebook-build-badge" class="note-meta nb-build-badge">Build ${APP_BUILD}</span>
  </div>
  <div id="notebook-workspace" class="notebook-tiptap-workspace notion-like">
    <aside id="notebook-toc-panel" class="nb-toc-panel">
      <div class="nb-toc-title">大纲</div>
      <ul id="notebook-toc-list" class="nb-toc-list"></ul>
    </aside>
    <div class="notebook-editor-main">
      <div id="notebook-tiptap-root" class="notebook-tiptap-root notion-like-root"></div>
    </div>
  </div>
  <div id="notebook-bubble-menu" class="nb-bubble-menu hidden">
    <button type="button" data-nb-bubble="bold"><b>B</b></button>
    <button type="button" data-nb-bubble="italic"><i>I</i></button>
    <button type="button" data-nb-bubble="underline"><u>U</u></button>
    <button type="button" data-nb-bubble="highlight">高亮</button>
    <button type="button" data-nb-bubble="link">链接</button>
  </div>
  <div id="notebook-slash-menu" class="nb-slash-menu hidden"></div>
</div>`;

  const {
    Editor, StarterKit, Underline, Highlight, Placeholder, Link, Image,
    TaskList, TaskItem, Table, TableRow, TableCell, TableHeader,
    TextAlign, TextStyle, Color, FontFamily, Subscript, Superscript,
    Typography, CharacterCount, Focus, FontSize, CodeBlockLowlight, lowlight,
    InlineMath, BlockMath, NbVideo, NbYoutube, NbEmbed,
  } = await ensureTiptapAssets();

  const root = notebookHost.querySelector("#notebook-tiptap-root");
  const toolbarButtons = Array.from(notebookHost.querySelectorAll("[data-nb-cmd]"));
  const fontFamilySelect = notebookHost.querySelector('[data-nb-control="fontFamily"]');
  const fontSizeSelect = notebookHost.querySelector('[data-nb-control="fontSize"]');
  const textColorInput = notebookHost.querySelector('[data-nb-control="textColor"]');
  const paragraphIndentSelect = notebookHost.querySelector('[data-nb-control="paragraphIndent"]');
  const codeLangSelect = notebookHost.querySelector('[data-nb-control="codeLang"]');
  const charCountEl = notebookHost.querySelector("#notebook-char-count");
  const notebookBuildBadge = notebookHost.querySelector("#notebook-build-badge");
  const tocPanel = notebookHost.querySelector("#notebook-toc-panel");
  const tocListEl = notebookHost.querySelector("#notebook-toc-list");
  const notebookWorkspace = notebookHost.querySelector("#notebook-workspace");
  const bubbleMenu = notebookHost.querySelector("#notebook-bubble-menu");
  const slashMenu = notebookHost.querySelector("#notebook-slash-menu");
  const codeFloatToolbar = document.createElement("div");
  codeFloatToolbar.className = "nb-code-float-toolbar hidden";
  codeFloatToolbar.setAttribute("contenteditable", "false");
  codeFloatToolbar.innerHTML = `
    <button type="button" class="nb-code-float-lang-trigger" title="代码语言">
      <span class="nb-code-float-icon">&lt;/&gt;</span>
      <span class="nb-code-float-label">Plain Text</span>
    </button>
    <select class="nb-code-float-lang" aria-label="代码语言"></select>
    <button type="button" class="nb-code-float-copy" title="复制">⧉</button>
  `;
  notebookHost.appendChild(codeFloatToolbar);
  const codeFloatLangTrigger = codeFloatToolbar.querySelector(".nb-code-float-lang-trigger");
  const codeFloatLangLabel = codeFloatToolbar.querySelector(".nb-code-float-label");
  const codeFloatLangSelect = codeFloatToolbar.querySelector(".nb-code-float-lang");
  const codeFloatCopyBtn = codeFloatToolbar.querySelector(".nb-code-float-copy");
  const tableRowAddBtn = document.createElement("button");
  tableRowAddBtn.type = "button";
  tableRowAddBtn.className = "nb-table-edge-add nb-table-edge-add-row hidden";
  tableRowAddBtn.setAttribute("data-nb-table-action", "addRow");
  tableRowAddBtn.setAttribute("contenteditable", "false");
  tableRowAddBtn.title = "添加行";
  tableRowAddBtn.textContent = "+";
  notebookHost.appendChild(tableRowAddBtn);
  const tableColAddBtn = document.createElement("button");
  tableColAddBtn.type = "button";
  tableColAddBtn.className = "nb-table-edge-add nb-table-edge-add-col hidden";
  tableColAddBtn.setAttribute("data-nb-table-action", "addCol");
  tableColAddBtn.setAttribute("contenteditable", "false");
  tableColAddBtn.title = "添加列";
  tableColAddBtn.textContent = "+";
  notebookHost.appendChild(tableColAddBtn);
  const layout = notebookHost.querySelector(".notebook-live-layout");
  if (!root) throw new Error("笔记编辑器容器缺失");
  if (typeof Editor !== "function") throw new Error("TipTap 构造器不可用");
  if (!bubbleMenu || !slashMenu || !tocPanel || !tocListEl || !notebookWorkspace) throw new Error("浮动菜单容器缺失");
  const setTocOpen = (open) => {
    notebookWorkspace.classList.toggle("toc-open", !!open);
  };
  const codeLanguageOptions = ["plaintext", "python", "javascript", "typescript", "java", "c", "cpp", "bash", "json", "html", "css", "sql", "markdown"];
  if (codeFloatLangSelect) {
    codeFloatLangSelect.innerHTML = codeLanguageOptions
      .map((x) => `<option value="${escapeHtml(x)}">${escapeHtml(x === "plaintext" ? "Plain Text" : x)}</option>`)
      .join("");
  }
  let updateCodeFloatToolbar = () => {};
  let hideCodeFloatToolbar = () => {
    codeFloatToolbar.classList.add("hidden");
  };
  let updateTableFloatToolbar = () => {};
  let hideTableFloatToolbar = () => {
    tableRowAddBtn.classList.add("hidden");
    tableColAddBtn.classList.add("hidden");
  };
  const insertNotebookSnippet = (snippet) => {
    const text = String(snippet || "").trim();
    if (!text) return false;
    return editor.chain().focus().insertContent(text).run();
  };
  const insertNotebookLink = (label, url, prefix = "") => {
    const href = String(url || "").trim();
    if (!href) return false;
    const shown = String(label || href).trim() || href;
    const text = prefix ? `${prefix}${shown}` : shown;
    return editor
      .chain()
      .focus()
      .insertContent([{ type: "text", text, marks: [{ type: "link", attrs: { href } }] }])
      .run();
  };
  const insertNotebookImageByUrl = (url, alt = "图片") => {
    const src = String(url || "").trim();
    if (!src) return false;
    return editor.chain().focus().setImage({ src, alt: String(alt || "图片") }).run();
  };
  const insertNotebookVideoByUrl = (url, title = "视频") => {
    const src = String(url || "").trim();
    if (!src) return false;
    if (NbVideo) {
      return editor.chain().focus().insertContent({ type: "nbVideo", attrs: { src, title: String(title || "视频") } }).run();
    }
    return insertNotebookLink(String(title || "视频"), src, "视频:");
  };
  const insertNotebookYoutubeByUrl = (url) => {
    const src = String(url || "").trim();
    if (!src) return false;
    const watchUrl = getYouTubeWatchUrl(src);
    const embedUrl = getYouTubeEmbedUrl(watchUrl);
    if (NbYoutube && embedUrl) {
      return editor.chain().focus().insertContent({
        type: "nbYoutube",
        attrs: { src: embedUrl, width: 640, height: 360 },
      }).run();
    }
    return insertNotebookLink("YouTube", watchUrl, "YouTube:");
  };
  const insertNotebookEmbedByUrl = (url) => {
    const spec = getGenericEmbedSpec(url);
    if (!spec) return false;
    if (NbEmbed) {
      return editor.chain().focus().insertContent({
        type: "nbEmbed",
        attrs: {
          provider: spec.provider,
          src: spec.src,
          url: spec.url,
          title: spec.title || spec.provider,
          width: spec.width || 640,
          height: spec.height || 360,
        },
      }).run();
    }
    return insertNotebookLink(spec.title || spec.provider, spec.url, "嵌入:");
  };
  const uploadNotebookAssetByFile = async (file) => {
    if (!(file instanceof File)) return false;
    const uploaded = await uploadRichAsset(file);
    const name = String(file.name || "文件").trim();
    const lowerType = String(file.type || "").toLowerCase();
    if (lowerType.startsWith("image/")) {
      const alt = name.includes(".") ? name.slice(0, name.lastIndexOf(".")) : name;
      const ok = insertNotebookImageByUrl(uploaded.url, alt || "图片");
      if (ok) scheduleNotebookAutosave();
      return ok;
    }
    if (lowerType.startsWith("video/")) {
      const ok = insertNotebookVideoByUrl(uploaded.url, name || "视频");
      if (ok) scheduleNotebookAutosave();
      return ok;
    }
    const ok = insertNotebookLink(name || "下载文件", uploaded.url, "文件:");
    if (ok) scheduleNotebookAutosave();
    return ok;
  };
  const insertNotebookAsset = async (kind) => {
    if (kind === "image") {
      const alt = (window.prompt("图片说明", "图片") || "").trim() || "图片";
      const local = await pickLocalFile(root?.ownerDocument, "image/*");
      if (!local) return false;
      const uploaded = await uploadRichAsset(local);
      const ok = insertNotebookImageByUrl(uploaded.url, alt);
      if (ok) scheduleNotebookAutosave();
      return ok;
    }
    if (kind === "video") {
      const title = (window.prompt("视频标题", "视频") || "").trim() || "视频";
      const local = await pickLocalFile(root?.ownerDocument, "video/*");
      if (!local) return false;
      const uploaded = await uploadRichAsset(local);
      const ok = insertNotebookVideoByUrl(uploaded.url, title);
      if (ok) scheduleNotebookAutosave();
      return ok;
    }
    if (kind === "file") {
      const local = await pickLocalFile(root?.ownerDocument, "*/*");
      if (!local) return false;
      const uploaded = await uploadRichAsset(local);
      const label = (window.prompt("文件显示名", local.name || "下载文件") || "").trim() || local.name || "下载文件";
      const ok = insertNotebookLink(label, uploaded.url, "文件:");
      if (ok) scheduleNotebookAutosave();
      return ok;
    }
    if (kind === "youtube") {
      const url = (window.prompt("YouTube 链接", "https://www.youtube.com/watch?v=") || "").trim();
      if (!url) return false;
      if (!isYouTubeUrl(url)) {
        setStatus("无效的 YouTube 链接", true);
        return false;
      }
      const ok = insertNotebookYoutubeByUrl(url);
      if (ok) scheduleNotebookAutosave();
      else setStatus("YouTube 插入失败", true);
      return ok;
    }
    if (kind === "embed") {
      const url = (window.prompt("嵌入链接（Bilibili / Vimeo）", "https://") || "").trim();
      if (!url) return false;
      const ok = insertNotebookEmbedByUrl(url);
      if (!ok) {
        setStatus("暂不支持该链接自动嵌入，已插入原链接", false);
        return insertNotebookLink(url, url);
      }
      scheduleNotebookAutosave();
      return true;
    }
    const snippet = await buildRichSnippet(kind, root);
    if (!snippet) return false;
    const ok = insertNotebookSnippet(snippet);
    if (ok) scheduleNotebookAutosave();
    return ok;
  };
  let tableEdgeAnchorEl = null;
  let tableEdgeCellEl = null;
  let tableEdgeCellRect = null;
  let tableEdgePointerOverTable = false;
  let tableEdgeHoveringControls = false;
  let tableEdgeHideTimer = null;
  let notebookMathTimer = null;
  let notebookLatexSyncTimer = null;
  let notebookLatexSyncing = false;
  const scheduleNotebookMathRender = (delay = 40) => {
    if (notebookMathTimer) window.clearTimeout(notebookMathTimer);
    notebookMathTimer = window.setTimeout(() => {
      notebookMathTimer = null;
      renderNotebookMathInRoot(root.querySelector(".ProseMirror") || root);
    }, Math.max(0, Number(delay) || 0));
  };
  ensureKatexAssets()
    .then(() => {
      scheduleNotebookMathRender(0);
    })
    .catch(() => {
      // no-op: fallback to raw LaTeX source when KaTeX unavailable
    });
  const countRenderableLatexInMarkdown = (markdown) => {
    const src = String(markdown || "").replace(/\r\n?/g, "\n");
    const lines = src.split("\n");
    let inCode = false;
    let inMath = false;
    let mathBlockCount = 0;
    let inlineCount = 0;
    for (let i = 0; i < lines.length; i += 1) {
      const line = String(lines[i] || "");
      const fence = line.match(/^```([^\s`]*)\s*$/);
      if (fence) {
        inCode = !inCode;
        continue;
      }
      if (inCode) continue;
      const singleLineMath = line.match(/^\s*\$\$\s*.+?\s*\$\$\s*$/);
      if (singleLineMath) {
        mathBlockCount += 1;
        continue;
      }
      if (/^\s*\$\$\s*$/.test(line)) {
        if (inMath) {
          mathBlockCount += 1;
          inMath = false;
        } else {
          inMath = true;
        }
        continue;
      }
      if (inMath) continue;
      const m = line.match(/(^|[^\\$])\$(?!\$)[^$\n]+\$(?!\$)/g);
      inlineCount += m ? m.length : 0;
    }
    return inlineCount + mathBlockCount;
  };
  const getRenderedMathNodeCount = () => {
    const pm = root.querySelector(".ProseMirror");
    if (!pm) return 0;
    return pm.querySelectorAll("[data-nb-math-inline], [data-nb-math-block]").length;
  };
  const bindNotebookMathSourceToggle = () => {
    const pm = root.querySelector(".ProseMirror");
    if (!pm || pm.dataset.nbMathSourceBound === "1") return;
    pm.dataset.nbMathSourceBound = "1";
    pm.addEventListener("dblclick", (event) => {
      const target = event.target instanceof Element ? event.target.closest("[data-nb-math-inline], [data-nb-math-block]") : null;
      if (!target) return;
      event.preventDefault();
      event.stopPropagation();
      const isBlock = target.hasAttribute("data-nb-math-block");
      const tex = String(target.getAttribute(isBlock ? "data-nb-math-block" : "data-nb-math-inline") || "").trim();
      if (!tex) return;
      const opened = target.getAttribute("data-nb-source-open") === "1";
      if (opened) {
        target.removeAttribute("data-nb-source-open");
        if (typeof katexRenderToString === "function") {
          try {
            target.innerHTML = katexRenderToString(tex, { throwOnError: false, displayMode: isBlock });
          } catch (_) {
            target.textContent = isBlock ? `$$\n${tex}\n$$` : `$${tex}$`;
          }
        } else {
          target.textContent = isBlock ? `$$\n${tex}\n$$` : `$${tex}$`;
        }
      } else {
        target.setAttribute("data-nb-source-open", "1");
        target.textContent = isBlock ? `$$\n${tex}\n$$` : `$${tex}$`;
      }
    });
  };
  const scheduleNotebookLatexSync = (delay = 120) => {
    if (notebookLatexSyncTimer) window.clearTimeout(notebookLatexSyncTimer);
    notebookLatexSyncTimer = window.setTimeout(() => {
      notebookLatexSyncTimer = null;
      if (notebookLatexSyncing) return;
      const pmBefore = root.querySelector(".ProseMirror");
      const savedOffset = pmBefore ? getSelectionTextOffset(pmBefore) : null;
      const latest = sanitizeNotebookMarkdownGarbage(notebookElementToMarkdown(root));
      const latexCount = countRenderableLatexInMarkdown(latest);
      if (latexCount <= 0) return;
      const renderedCount = getRenderedMathNodeCount();
      if (renderedCount >= latexCount) return;
      notebookMarkdownCache = latest;
      notebookLatexSyncing = true;
      try {
        editor.commands.setContent(renderNotebookMarkdownHtml(latest), false);
      } finally {
        notebookLatexSyncing = false;
      }
      const pmAfter = root.querySelector(".ProseMirror");
      if (pmAfter && savedOffset) {
        restoreSelectionTextOffset(pmAfter, savedOffset);
      }
      bindNotebookMathSourceToggle();
      scheduleNotebookMathRender(0);
      scheduleNotebookMarkRender(10);
    }, Math.max(0, Number(delay) || 0));
  };
  let selectedCodeLanguage = "plaintext";
  const resolveParagraphIndent = (text, mode) => {
    const t = String(text || "").trim();
    const m = String(mode || notebookParagraphIndentMode || "auto").toLowerCase();
    if (m === "none") return "";
    if (m === "zh") return "2em";
    if (m === "en") return "4ch";
    const first = t.charAt(0);
    if (/[\u4E00-\u9FFF\u3400-\u4DBF\uF900-\uFAFF]/.test(first)) return "2em";
    if (/[A-Za-z0-9]/.test(first)) return "4ch";
    if (/[\u3040-\u30FF\uAC00-\uD7AF]/.test(first)) return "2em";
    return t.replace(/[\u4E00-\u9FFF\u3400-\u4DBF\uF900-\uFAFF]/g, "").length < t.length ? "2em" : "4ch";
  };
  let notebookIndentTimer = null;
  const applyNotebookParagraphIndent = () => {
    const pm = root.querySelector(".ProseMirror");
    if (!pm) return;
    const mode = NOTEBOOK_PARAGRAPH_INDENT_SET.has(notebookParagraphIndentMode) ? notebookParagraphIndentMode : "auto";
    pm.setAttribute("data-nb-indent-mode", mode);
    pm.querySelectorAll("p").forEach((p) => {
      if (!(p instanceof HTMLElement)) return;
      if (p.closest("li, blockquote, td, th, pre, .nb-code-node")) return;
      const align = String(
        p.style?.textAlign
        || p.getAttribute("data-text-align")
        || ""
      ).trim().toLowerCase();
      // Paragraph alignment has higher priority than first-line indent.
      if (align && align !== "left" && align !== "start") {
        p.setAttribute("data-nb-no-indent", "1");
        p.removeAttribute("data-nb-indent");
        return;
      }
      p.removeAttribute("data-nb-no-indent");
      const text = String(p.textContent || "").trim();
      if (!text) {
        p.removeAttribute("data-nb-indent");
        return;
      }
      const indent = resolveParagraphIndent(text, mode);
      if (mode === "auto") {
        p.setAttribute("data-nb-indent", indent === "2em" ? "zh" : "en");
      } else {
        p.removeAttribute("data-nb-indent");
      }
    });
  };
  const scheduleNotebookParagraphIndent = (delay = 0) => {
    if (notebookIndentTimer) window.clearTimeout(notebookIndentTimer);
    notebookIndentTimer = window.setTimeout(() => {
      notebookIndentTimer = null;
      window.requestAnimationFrame(() => applyNotebookParagraphIndent());
      window.setTimeout(() => applyNotebookParagraphIndent(), 80);
    }, Math.max(0, Number(delay) || 0));
  };
  const getSelectedCodeLanguage = () => {
    const raw = codeLangSelect ? String(codeLangSelect.value || "").trim() : "";
    const normalized = normalizeCodeLanguage(raw || selectedCodeLanguage || "");
    return normalized || "plaintext";
  };
  const collectCodeBlockLanguages = (node, out) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "codeBlock") {
      out.push(normalizeCodeLanguage(node?.attrs?.language || ""));
    }
    const children = Array.isArray(node.content) ? node.content : [];
    children.forEach((child) => collectCodeBlockLanguages(child, out));
  };
  const forceSetCodeLanguage = (language) => {
    const lang = normalizeCodeLanguage(language || "") || "plaintext";
    // Path A: already in code block -> update attrs directly.
    if (editor.isActive("codeBlock")) {
      const ok = editor.chain().focus().updateAttributes("codeBlock", { language: lang }).run();
      if (ok) return true;
    }
    // Path B: convert current block to code block with attrs.
    {
      const ok = editor.chain().focus().setCodeBlock({ language: lang }).run();
      if (ok) return true;
    }
    // Path C: last resort toggle + update.
    {
      const ok = editor.chain().focus().toggleCodeBlock().run();
      if (ok && editor.isActive("codeBlock")) {
        return editor.chain().focus().updateAttributes("codeBlock", { language: lang }).run();
      }
    }
    // Final read-back check for certainty.
    const applied = normalizeCodeLanguage(String(editor.getAttributes("codeBlock")?.language || ""));
    return applied === lang;
  };
  const applyCodeLanguageToCurrentBlock = () => {
    const lang = getSelectedCodeLanguage();
    forceSetCodeLanguage(lang);
  };
  const applyAlignCurrentBlock = (align) => {
    const a = String(align || "").toLowerCase();
    if (!a) return false;
    const from = Number(editor?.state?.selection?.from || 0);
    if (from > 0) {
      const ok = editor.chain().focus().setTextSelection(from).setTextAlign(a).run();
      if (ok) return true;
    }
    return editor.chain().focus().setTextAlign(a).run();
  };
  const scheduleNotebookLocalDraftSave = (delay = 220) => {
    if (!currentNotebookId) return;
    if (notebookLocalDraftTimer) window.clearTimeout(notebookLocalDraftTimer);
    notebookLocalDraftTimer = window.setTimeout(() => {
      notebookLocalDraftTimer = null;
      const md = notebookMarkdownCache || "";
      const json = notebookContentJsonCache;
      saveNotebookLocalDraft(currentNotebookId, md, json);
    }, Math.max(0, Number(delay) || 0));
  };

  const NotebookCodeBlock = (CodeBlockLowlight && lowlight)
    ? CodeBlockLowlight.extend({
      addNodeView() {
        const extEditor = this.editor;
        const optionHtml = codeLanguageOptions
          .map((x) => `<option value="${escapeHtml(x)}">${escapeHtml(x === "plaintext" ? "Plain Text" : x)}</option>`)
          .join("");
        return ({ node, getPos }) => {
          let currentNode = node;
          const dom = document.createElement("div");
          dom.className = "nb-code-node";
          const head = document.createElement("div");
          head.className = "nb-code-head";
          head.setAttribute("contenteditable", "false");
          head.innerHTML = `
<label class="nb-code-head-lang-btn" title="代码语言">
  <span class="nb-code-head-icon">&lt;/&gt;</span>
  <span class="nb-code-head-lang-label"></span>
  <select class="nb-code-head-lang-select" aria-label="代码语言" title="代码语言">${optionHtml}</select>
</label>
<button type="button" class="nb-code-head-copy-btn" title="复制">⧉</button>`;
          const pre = document.createElement("pre");
          pre.className = "nb-code-pre";
          const code = document.createElement("code");
          code.className = "hljs";
          pre.appendChild(code);
          const htmlPreview = document.createElement("div");
          htmlPreview.className = "nb-code-html-preview hidden";
          htmlPreview.setAttribute("contenteditable", "false");
          htmlPreview.innerHTML = `
<div class="nb-code-html-preview-head">
  <span>HTML 预览</span>
  <button type="button" class="nb-code-html-toggle-btn">显示源码</button>
</div>
<div class="nb-code-html-preview-body"></div>`;
          const htmlPreviewBody = htmlPreview.querySelector(".nb-code-html-preview-body");
          const htmlToggleBtn = htmlPreview.querySelector(".nb-code-html-toggle-btn");
          dom.appendChild(head);
          dom.appendChild(pre);
          dom.appendChild(htmlPreview);

          const labelEl = head.querySelector(".nb-code-head-lang-label");
          const selectEl = head.querySelector(".nb-code-head-lang-select");
          const copyBtn = head.querySelector(".nb-code-head-copy-btn");
          let htmlPreviewTimer = null;
          let htmlObserver = null;
          let currentLang = normalizeCodeLanguage(currentNode?.attrs?.language || "") || "plaintext";
          let lastHtmlPreviewSource = "";
          let htmlSourceVisible = false;

          const updateHtmlToggleState = () => {
            if (!htmlToggleBtn) return;
            htmlToggleBtn.textContent = htmlSourceVisible ? "隐藏源码" : "显示源码";
          };

          const refreshHtmlPreview = () => {
            if (!htmlPreviewBody) return;
            const raw = String(pre.textContent || code.textContent || "");
            const fromSelect = normalizeCodeLanguage(selectEl?.value || "");
            const fromLabel = normalizeCodeLanguage(labelEl?.textContent || "");
            const labelText = String(labelEl?.textContent || "").toLowerCase();
            const headText = String(head?.textContent || "").toLowerCase();
            const forceByHead = /htm|html|markup|xml/.test(labelText) || /htm|html|markup|xml/.test(headText);
            const forceByRaw = raw.includes("<") && raw.includes(">") && (raw.includes("</") || raw.includes("/>"));
            const forceByAngle = raw.includes("<") || raw.includes("&lt;");
            const shouldPreview = isHtmlPreviewLanguage(currentLang)
              || isHtmlPreviewLanguage(fromSelect)
              || isHtmlPreviewLanguage(fromLabel)
              || forceByHead
              || forceByRaw
              || forceByAngle
              || looksLikeHtmlSnippet(raw);
            if (!shouldPreview) {
              htmlSourceVisible = false;
              updateHtmlToggleState();
              pre.classList.remove("nb-code-pre-hidden");
              htmlPreview.style.display = "none";
              htmlPreview.classList.add("hidden");
              return;
            }
            if (htmlSourceVisible) pre.classList.remove("nb-code-pre-hidden");
            else pre.classList.add("nb-code-pre-hidden");
            htmlPreview.style.display = "block";
            htmlPreview.classList.remove("hidden");
            if (raw === lastHtmlPreviewSource && htmlPreviewBody.innerHTML) return;
            lastHtmlPreviewSource = raw;
            htmlPreviewBody.innerHTML = normalizeHtmlPreviewMarkup(raw);
          };

          const scheduleHtmlPreview = (delay = 100) => {
            if (htmlPreviewTimer) window.clearTimeout(htmlPreviewTimer);
            htmlPreviewTimer = window.setTimeout(() => {
              htmlPreviewTimer = null;
              refreshHtmlPreview();
            }, Math.max(0, Number(delay) || 0));
          };

          const applyLangUi = (raw) => {
            const lang = normalizeCodeLanguage(String(raw || "")) || "plaintext";
            currentLang = lang;
            if (labelEl) labelEl.textContent = formatCodeLanguageLabel(lang);
            if (selectEl) selectEl.value = codeLanguageOptions.includes(lang) ? lang : "plaintext";
            code.classList.forEach((x) => {
              if (x.startsWith("language-")) code.classList.remove(x);
            });
            if (lang && lang !== "plaintext") code.classList.add(`language-${lang}`);
            if (!isHtmlPreviewLanguage(lang)) lastHtmlPreviewSource = "";
            scheduleHtmlPreview(0);
          };
          applyLangUi(currentNode?.attrs?.language || "");
          if (htmlPreviewBody) {
            htmlObserver = new MutationObserver(() => scheduleHtmlPreview(120));
            htmlObserver.observe(code, { childList: true, characterData: true, subtree: true });
          }
          updateHtmlToggleState();
          if (htmlToggleBtn) {
            htmlToggleBtn.addEventListener("mousedown", (e) => e.preventDefault());
            htmlToggleBtn.addEventListener("click", (e) => {
              e.preventDefault();
              e.stopPropagation();
              htmlSourceVisible = !htmlSourceVisible;
              updateHtmlToggleState();
              if (htmlSourceVisible) pre.classList.remove("nb-code-pre-hidden");
              else pre.classList.add("nb-code-pre-hidden");
            });
          }

          if (selectEl) {
            selectEl.addEventListener("change", (e) => {
              const nextLang = normalizeCodeLanguage(String(e.target.value || "")) || "plaintext";
              selectedCodeLanguage = nextLang;
              if (codeLangSelect) codeLangSelect.value = nextLang;
              let ok = false;
              const pos = typeof getPos === "function" ? getPos() : null;
              if (typeof pos === "number") {
                ok = extEditor.chain().focus().setTextSelection(pos + 1).updateAttributes("codeBlock", { language: nextLang }).run();
              }
              if (!ok) ok = forceSetCodeLanguage(nextLang);
              setStatus(ok ? `代码类型已设置：${nextLang}` : "代码类型设置失败，请重试", !ok);
              applyLangUi(nextLang);
            });
          }
          if (copyBtn) {
            copyBtn.addEventListener("mousedown", (e) => e.preventDefault());
            copyBtn.addEventListener("click", async (e) => {
              e.preventDefault();
              e.stopPropagation();
              const codeText = String(code.textContent || "");
              try {
                await navigator.clipboard.writeText(codeText);
                setStatus("代码已复制");
              } catch (_) {
                setStatus("复制失败，请手动复制", true);
              }
            });
          }

          return {
            dom,
            contentDOM: code,
            ignoreMutation: (mutation) => {
              const target = mutation?.target;
              if (!(target instanceof Node)) return true;
              // Let ProseMirror track only contentDOM changes; ignore toolbar/preview DOM mutations.
              if (code.contains(target)) return false;
              return true;
            },
            update: (updatedNode) => {
              if (!updatedNode || updatedNode.type.name !== currentNode.type.name) return false;
              currentNode = updatedNode;
              applyLangUi(currentNode?.attrs?.language || "");
              scheduleHtmlPreview(30);
              return true;
            },
            destroy: () => {
              if (htmlPreviewTimer) {
                window.clearTimeout(htmlPreviewTimer);
                htmlPreviewTimer = null;
              }
              if (htmlObserver) {
                try {
                  htmlObserver.disconnect();
                } catch (_) {
                  // ignore
                }
                htmlObserver = null;
              }
            },
          };
        };
      },
    }).configure({ lowlight })
    : null;

  const slashItems = [
    { key: "text", group: "基础", icon: "¶", label: "正文", run: () => editor.chain().focus().setParagraph().run() },
    { key: "h1", group: "基础", icon: "H1", label: "标题 1", run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { key: "h2", group: "基础", icon: "H2", label: "标题 2", run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { key: "bullet", group: "列表", icon: "•", label: "无序列表", run: () => editor.chain().focus().toggleBulletList().run() },
    { key: "task", group: "列表", icon: "☑", label: "任务列表", run: () => editor.chain().focus().toggleTaskList().run() },
    { key: "ordered", group: "列表", icon: "1.", label: "有序列表", run: () => editor.chain().focus().toggleOrderedList().run() },
    { key: "quote", group: "基础", icon: "❝", label: "引用", run: () => editor.chain().focus().toggleBlockquote().run() },
    {
      key: "code",
      group: "基础",
      icon: "</>",
      label: "代码块",
      run: () => {
        const selectedLang = getSelectedCodeLanguage();
        forceSetCodeLanguage(selectedLang);
      },
    },
    { key: "table", group: "结构", icon: "▦", label: "插入表格", run: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
    { key: "left", group: "排版", icon: "≡", label: "左对齐", run: () => applyAlignCurrentBlock("left") },
    { key: "center", group: "排版", icon: "≣", label: "居中对齐", run: () => applyAlignCurrentBlock("center") },
    { key: "right", group: "排版", icon: "☰", label: "右对齐", run: () => applyAlignCurrentBlock("right") },
    { key: "image", group: "媒体", icon: "🖼", label: "插入图片", run: () => { void execToolbarCommand("insertImage"); } },
    { key: "video", group: "媒体", icon: "▶", label: "插入视频", run: () => { void execToolbarCommand("insertVideo"); } },
    { key: "youtube", group: "媒体", icon: "YT", label: "插入 YouTube", run: () => { void execToolbarCommand("insertYoutube"); } },
    { key: "embed", group: "媒体", icon: "↗", label: "插入 Embed", run: () => { void execToolbarCommand("insertEmbed"); } },
    { key: "file", group: "媒体", icon: "📎", label: "插入文件", run: () => { void execToolbarCommand("insertFile"); } },
    { key: "hr", group: "结构", icon: "—", label: "分割线", run: () => editor.chain().focus().setHorizontalRule().run() },
  ];
  const NB_SLASH_RECENT_KEY = "epub_notebook_slash_recent";
  let slashRecent = [];
  try {
    const raw = JSON.parse(String(window.localStorage.getItem(NB_SLASH_RECENT_KEY) || "[]"));
    if (Array.isArray(raw)) slashRecent = raw.map((x) => String(x || "")).filter(Boolean).slice(0, 8);
  } catch (_) {}
  let slashFilteredKeys = [];
  let slashActiveIndex = 0;

  const hideBubbleMenu = () => {
    bubbleMenu.classList.add("hidden");
  };
  const hideSlashMenu = () => {
    slashMenu.classList.add("hidden");
    slashMenu.innerHTML = "";
    slashFilteredKeys = [];
    slashActiveIndex = 0;
  };
  const placeFixedMenu = (el, left, top) => {
    const mw = el.offsetWidth || 220;
    const mh = el.offsetHeight || 40;
    const clampedLeft = Math.min(Math.max(8, left), window.innerWidth - mw - 8);
    const clampedTop = Math.min(Math.max(8, top), window.innerHeight - mh - 8);
    el.style.left = `${clampedLeft}px`;
    el.style.top = `${clampedTop}px`;
  };

  const deleteSlashTrigger = () => {
    const { state } = editor;
    if (!state.selection.empty) return false;
    const { $from } = state.selection;
    const before = String($from.parent.textContent || "").slice(0, $from.parentOffset);
    const m = before.match(/(?:^|\s)\/([a-z0-9-]*)$/i);
    if (!m) return false;
    const slashIdx = before.lastIndexOf("/");
    if (slashIdx < 0) return false;
    const from = state.selection.from - (before.length - slashIdx);
    editor.chain().focus().deleteRange({ from, to: state.selection.from }).run();
    return true;
  };

  const runSlashCommand = (key) => {
    deleteSlashTrigger();
    const item = slashItems.find((x) => x.key === key);
    if (item) item.run();
    slashRecent = [key, ...slashRecent.filter((x) => x !== key)].slice(0, 8);
    try {
      window.localStorage.setItem(NB_SLASH_RECENT_KEY, JSON.stringify(slashRecent));
    } catch (_) {}
    if (key === "hr") {
      editor.chain().focus().createParagraphNear().run();
    }
    window.requestAnimationFrame(() => {
      editor.chain().focus().run();
    });
    hideSlashMenu();
  };


  const updateBubbleMenu = () => {
    const { from, to, empty } = editor.state.selection;
    if (empty || !editor.isFocused) {
      hideBubbleMenu();
      return;
    }
    const a = editor.view.coordsAtPos(from);
    const b = editor.view.coordsAtPos(to);
    const left = (a.left + b.left) / 2 - (bubbleMenu.offsetWidth || 220) / 2;
    const top = Math.min(a.top, b.top) - 52;
    bubbleMenu.classList.remove("hidden");
    placeFixedMenu(bubbleMenu, left, top);
  };

  const updateSlashMenu = () => {
    const { state, view } = editor;
    if (!state.selection.empty || !editor.isFocused) {
      hideSlashMenu();
      return;
    }
    const { $from } = state.selection;
    const before = String($from.parent.textContent || "").slice(0, $from.parentOffset);
    const m = before.match(/(?:^|\s)\/([a-z0-9-]*)$/i);
    if (!m) {
      hideSlashMenu();
      return;
    }
    const query = String(m[1] || "").toLowerCase();
    const filtered = slashItems.filter((x) => !query || x.key.includes(query) || x.label.includes(query));
    if (filtered.length === 0) {
      hideSlashMenu();
      return;
    }
    const recents = slashRecent
      .map((k) => filtered.find((x) => x.key === k))
      .filter(Boolean);
    const groupedMap = new Map();
    filtered.forEach((x) => {
      if (!groupedMap.has(x.group)) groupedMap.set(x.group, []);
      groupedMap.get(x.group).push(x);
    });
    const ordered = [];
    if (recents.length) {
      ordered.push({ heading: "最近使用", items: recents });
    }
    Array.from(groupedMap.entries()).forEach(([heading, items]) => {
      ordered.push({ heading, items });
    });
    slashFilteredKeys = ordered.flatMap((g) => g.items.map((x) => x.key));
    slashActiveIndex = 0;
    const highlightPart = (label, q) => {
      const raw = String(label || "");
      if (!q) return escapeHtml(raw);
      const i = raw.toLowerCase().indexOf(q.toLowerCase());
      if (i < 0) return escapeHtml(raw);
      const a = escapeHtml(raw.slice(0, i));
      const b = escapeHtml(raw.slice(i, i + q.length));
      const c = escapeHtml(raw.slice(i + q.length));
      return `${a}<mark>${b}</mark>${c}`;
    };
    let idx = 0;
    slashMenu.innerHTML = ordered
      .map((group) => `
<div class="nb-slash-group">
  <div class="nb-slash-group-title">${escapeHtml(group.heading || "")}</div>
  ${group.items.map((x) => {
    const html = `
<button type="button" data-nb-slash="${escapeHtml(x.key)}" ${idx === 0 ? 'class="active"' : ""}>
  <span class="nb-slash-icon">${escapeHtml(x.icon || "")}</span>
  <span class="nb-slash-label">${highlightPart(x.label, query)}</span>
</button>`;
    idx += 1;
    return html;
  }).join("")}
</div>`)
      .join("");
    slashMenu.classList.remove("hidden");
    const c = view.coordsAtPos(state.selection.from);
    placeFixedMenu(slashMenu, c.left, c.bottom + 8);
  };

  const updateFloatingMenus = () => {
    updateBubbleMenu();
    updateSlashMenu();
  };
  const syncCodeBlockDecorations = () => {};

  const syncEditorIndicators = () => {
    if (charCountEl) {
      const count = Number(editor.storage?.characterCount?.characters?.() || 0);
      charCountEl.textContent = `${count} 字`;
    }
    if (fontFamilySelect) {
      const ff = String(editor.getAttributes("textStyle")?.fontFamily || "");
      fontFamilySelect.value = ff || "";
    }
    if (fontSizeSelect) {
      const fs = String(editor.getAttributes("textStyle")?.fontSize || "");
      fontSizeSelect.value = fs || "";
    }
    if (textColorInput) {
      const c = String(editor.getAttributes("textStyle")?.color || "").trim();
      if (/^#[0-9a-fA-F]{6}$/.test(c)) textColorInput.value = c.toLowerCase();
    }
    if (paragraphIndentSelect) {
      paragraphIndentSelect.value = NOTEBOOK_PARAGRAPH_INDENT_SET.has(notebookParagraphIndentMode) ? notebookParagraphIndentMode : "auto";
    }
    if (codeLangSelect) {
      const codeLang = normalizeCodeLanguage(String(editor.getAttributes("codeBlock")?.language || ""));
      if (codeLang) {
        selectedCodeLanguage = codeLang;
        codeLangSelect.value = codeLang;
      } else if (!editor.isFocused && !editor.isActive("codeBlock")) {
        codeLangSelect.value = selectedCodeLanguage || "plaintext";
      }
    }
  };

  const syncToc = () => {
    const pm = root.querySelector(".ProseMirror");
    if (!pm || !tocListEl) return;
    const headings = Array.from(pm.querySelectorAll("h1,h2,h3,h4,h5,h6"));
    if (headings.length === 0) {
      tocListEl.innerHTML = `<li class="note-meta">暂无标题</li>`;
      return;
    }
    tocListEl.innerHTML = headings.map((h, idx) => {
      if (!h.id) h.id = `nb-toc-${idx}-${Math.random().toString(36).slice(2, 7)}`;
      const lv = Number.parseInt(h.tagName.slice(1), 10) || 1;
      const text = String(h.textContent || "").trim() || `标题 ${idx + 1}`;
      return `<li><button type="button" data-nb-toc-id="${escapeHtml(h.id)}" style="padding-left:${(lv - 1) * 12}px">${escapeHtml(text)}</button></li>`;
    }).join("");
  };
  const editorExtensions = [
    StarterKit.configure({ codeBlock: !NotebookCodeBlock }),
    TextStyle,
    FontSize,
    FontFamily,
    Color,
    Underline,
    Subscript,
    Superscript,
    Highlight.configure({ multicolor: false }),
    Typography,
    Focus.configure({ className: "is-focused", mode: "all" }),
    Link.configure({
      openOnClick: false,
      autolink: true,
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Table.configure({
      resizable: true,
      borderColor: "#e4e4e2",
      minColumnSize: 80,
      resizeHandleStyle: {
        background: "#d8d8d6",
        width: "8px",
        height: "8px",
        border: "1px solid #ffffff",
        boxShadow: "0 0 0 1px rgba(212, 212, 210, 0.9)",
      },
    }),
    TableRow,
    TableHeader,
    TableCell,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    CharacterCount,
    Placeholder.configure({
      placeholder: "输入 / 可以开始像 Notion 一样写作（当前实现基础命令版）",
    }),
    Image.configure({
      inline: false,
      allowBase64: true,
      HTMLAttributes: { class: "nb-image" },
    }),
  ];
  if (InlineMath) editorExtensions.push(InlineMath);
  if (BlockMath) editorExtensions.push(BlockMath);
  if (NbVideo) editorExtensions.push(NbVideo);
  if (NbYoutube) editorExtensions.push(NbYoutube);
  if (NbEmbed) editorExtensions.push(NbEmbed);
  if (NotebookCodeBlock) {
    editorExtensions.push(NotebookCodeBlock);
  }

  const initialEditorContent = notebookContentJsonCache || renderNotebookMarkdownHtml(notebookMarkdownCache);
  const editor = new Editor({
    element: root,
    extensions: editorExtensions,
    content: initialEditorContent,
    editorProps: {
      attributes: {
        class: "notebook-prosemirror notion-like-editor",
      },
      handleKeyDown: (_view, event) => {
        const slashOpen = !slashMenu.classList.contains("hidden");
        if (!slashOpen && event.key === "Enter" && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
          const state = editor.state;
          const { $from } = state.selection;
          const nodeType = String($from?.parent?.type?.name || "");
          const nodeAlign = String($from?.parent?.attrs?.textAlign || "").trim().toLowerCase();
          const insideSpecial = (() => {
            for (let d = $from.depth; d >= 0; d -= 1) {
              const n = String($from.node(d)?.type?.name || "");
              if (n === "listItem" || n === "bulletList" || n === "orderedList" || n === "blockquote" || n === "tableCell" || n === "tableHeader") {
                return true;
              }
            }
            return false;
          })();
          if (nodeType === "paragraph" && nodeAlign && nodeAlign !== "left" && !insideSpecial) {
            event.preventDefault();
            const ok = editor.chain().focus().splitBlock().setTextAlign("left").run();
            if (ok) {
              scheduleNotebookParagraphIndent(0);
              scheduleNotebookAutosave();
            }
            return ok;
          }
        }
        if (!slashOpen) return false;
        if (event.key === "Enter") {
          event.preventDefault();
          const key = slashFilteredKeys[slashActiveIndex] || slashFilteredKeys[0];
          if (key) runSlashCommand(key);
          return true;
        }
        if (event.key === "ArrowDown") {
          event.preventDefault();
          if (slashFilteredKeys.length > 0) slashActiveIndex = Math.min(slashFilteredKeys.length - 1, slashActiveIndex + 1);
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          if (slashFilteredKeys.length > 0) slashActiveIndex = Math.max(0, slashActiveIndex - 1);
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          const buttons = Array.from(slashMenu.querySelectorAll("button[data-nb-slash]"));
          buttons.forEach((btn, idx) => {
            btn.classList.toggle("active", idx === slashActiveIndex);
          });
          return true;
        }
        if (event.key === "Escape") {
          hideSlashMenu();
          return true;
        }
        return false;
      },
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files || []).filter((f) => f instanceof File && f.size > 0);
        if (files.length === 0) {
          const text = String(event.clipboardData?.getData("text/plain") || "").trim();
          if (!text) return false;
          event.preventDefault();
          event.stopPropagation();
          let ok = false;
          if (isYouTubeUrl(text)) ok = insertNotebookYoutubeByUrl(text);
          else ok = insertNotebookEmbedByUrl(text);
          if (!ok) {
            const linked = insertNotebookLink(text, text);
            if (!linked) setStatus("链接解析失败", true);
            ok = linked;
          }
          if (ok) scheduleNotebookAutosave();
          return true;
        }
        event.preventDefault();
        event.stopPropagation();
        void (async () => {
          for (const file of files) {
            try {
              const ok = await uploadNotebookAssetByFile(file);
              if (!ok) {
                setStatus("插入失败：无法写入笔记内容", true);
                break;
              }
            } catch (err) {
              setStatus(`插入失败：${err?.message || err}`, true);
              break;
            }
          }
        })();
        return true;
      },
      handleDrop: (_view, event) => {
        const files = Array.from(event.dataTransfer?.files || []).filter((f) => f instanceof File && f.size > 0);
        if (files.length === 0) return false;
        event.preventDefault();
        event.stopPropagation();
        void (async () => {
          for (const file of files) {
            try {
              const ok = await uploadNotebookAssetByFile(file);
              if (!ok) {
                setStatus("插入失败：无法写入笔记内容", true);
                break;
              }
            } catch (err) {
              setStatus(`插入失败：${err?.message || err}`, true);
              break;
            }
          }
        })();
        return true;
      },
    },
    onUpdate: () => {
      const markdown = sanitizeNotebookMarkdownGarbage(notebookElementToMarkdown(root));
      notebookMarkdownCache = markdown;
      try {
        notebookContentJsonCache = normalizeNotebookContentJson(editor.getJSON());
      } catch (_) {
        // ignore
      }
      scheduleNotebookAutosave();
      scheduleNotebookMarkRender(90);
      scheduleNotebookMathRender(40);
      scheduleNotebookLatexSync(120);
      updateFloatingMenus();
      syncEditorIndicators();
      syncToc();
      scheduleNotebookParagraphIndent(0);
      syncCodeBlockDecorations();
      updateCodeFloatToolbar();
      updateTableFloatToolbar();
      scheduleHtmlPreviewFallback(60);
      scheduleNotebookLocalDraftSave(200);
    },
    onSelectionUpdate: () => {
      updateFloatingMenus();
      syncEditorIndicators();
      updateCodeFloatToolbar();
      updateTableFloatToolbar();
    },
    onFocus: () => {
      updateFloatingMenus();
      syncEditorIndicators();
      syncToc();
      applyNotebookParagraphIndent();
      syncCodeBlockDecorations();
      scheduleNotebookMathRender(20);
      updateCodeFloatToolbar();
      updateTableFloatToolbar();
      scheduleHtmlPreviewFallback(30);
    },
    onBlur: () => {
      window.setTimeout(() => {
        if (!editor.isFocused) {
          syncCodeBlockDecorations();
          hideBubbleMenu();
          hideSlashMenu();
          hideCodeFloatToolbar();
          hideTableFloatToolbar();
        }
      }, 120);
    },
  });

  const pushMarkdownToEditor = (markdown) => {
    const next = sanitizeNotebookMarkdownGarbage(String(markdown || ""));
    notebookMarkdownCache = next;
    notebookContentJsonCache = null;
    editor.commands.setContent(renderNotebookMarkdownHtml(next), false);
    bindNotebookMathSourceToggle();
    scheduleNotebookMathRender(20);
    scheduleNotebookParagraphIndent(0);
    scheduleNotebookMarkRender(50);
  };

  const execToolbarCommand = async (cmd) => {
    const chain = editor.chain().focus();
    if (cmd === "bold") chain.toggleBold().run();
    if (cmd === "italic") chain.toggleItalic().run();
    if (cmd === "underline") chain.toggleUnderline().run();
    if (cmd === "subscript") chain.toggleSubscript().run();
    if (cmd === "superscript") chain.toggleSuperscript().run();
    if (cmd === "highlight") chain.toggleHighlight().run();
    if (cmd === "h1") chain.toggleHeading({ level: 1 }).run();
    if (cmd === "h2") chain.toggleHeading({ level: 2 }).run();
    if (cmd === "bullet") chain.toggleBulletList().run();
    if (cmd === "taskList") chain.toggleTaskList().run();
    if (cmd === "ordered") chain.toggleOrderedList().run();
    if (cmd === "quote") chain.toggleBlockquote().run();
    if (cmd === "codeBlock") {
      const selectedLang = getSelectedCodeLanguage();
      forceSetCodeLanguage(selectedLang);
    }
    if (cmd === "insertImage") await insertNotebookAsset("image");
    if (cmd === "insertVideo") await insertNotebookAsset("video");
    if (cmd === "insertYoutube") await insertNotebookAsset("youtube");
    if (cmd === "insertEmbed") await insertNotebookAsset("embed");
    if (cmd === "insertFile") await insertNotebookAsset("file");
    if (cmd === "table") chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
    if (cmd === "alignLeft") applyAlignCurrentBlock("left");
    if (cmd === "alignCenter") applyAlignCurrentBlock("center");
    if (cmd === "alignRight") applyAlignCurrentBlock("right");
    if (cmd === "toggleToc") setTocOpen(!notebookWorkspace.classList.contains("toc-open"));
    if (cmd !== "toggleToc") scheduleNotebookAutosave();
  };

  toolbarButtons.forEach((btn) => {
    btn.addEventListener("mousedown", (event) => event.preventDefault());
    btn.addEventListener("click", () => {
      void execToolbarCommand(String(btn.dataset.nbCmd || ""));
    });
  });

  if (fontFamilySelect) {
    fontFamilySelect.addEventListener("change", () => {
      const val = String(fontFamilySelect.value || "").trim();
      const chain = editor.chain().focus();
      if (!val) chain.unsetFontFamily().run();
      else chain.setFontFamily(val).run();
      syncEditorIndicators();
      scheduleNotebookAutosave();
    });
  }
  if (fontSizeSelect) {
    fontSizeSelect.addEventListener("change", () => {
      const val = String(fontSizeSelect.value || "").trim();
      const chain = editor.chain().focus();
      if (!val) chain.unsetFontSize().run();
      else chain.setFontSize(val).run();
      syncEditorIndicators();
      scheduleNotebookAutosave();
    });
  }
  if (textColorInput) {
    textColorInput.addEventListener("input", () => {
      const val = String(textColorInput.value || "").trim();
      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
        editor.chain().focus().setColor(val.toLowerCase()).run();
      }
      syncEditorIndicators();
      scheduleNotebookAutosave();
    });
  }
  if (paragraphIndentSelect) {
    paragraphIndentSelect.value = NOTEBOOK_PARAGRAPH_INDENT_SET.has(notebookParagraphIndentMode) ? notebookParagraphIndentMode : "auto";
    paragraphIndentSelect.addEventListener("change", () => {
      const nextMode = String(paragraphIndentSelect.value || "auto").trim().toLowerCase();
      saveNotebookParagraphIndentMode(NOTEBOOK_PARAGRAPH_INDENT_SET.has(nextMode) ? nextMode : "auto");
      scheduleNotebookParagraphIndent(0);
    });
  }
  if (codeLangSelect) {
    codeLangSelect.addEventListener("change", () => {
      selectedCodeLanguage = normalizeCodeLanguage(String(codeLangSelect.value || "").trim()) || "plaintext";
      codeLangSelect.value = selectedCodeLanguage;
      const ok = forceSetCodeLanguage(selectedCodeLanguage);
      setStatus(ok ? `代码类型已设置：${selectedCodeLanguage}` : "代码类型设置失败，请先光标放在代码块中重试", !ok);
      syncCodeBlockDecorations();
      syncEditorIndicators();
      scheduleNotebookAutosave();
    });
  }

  tocListEl.addEventListener("click", (event) => {
    const btn = event.target && event.target.closest ? event.target.closest("[data-nb-toc-id]") : null;
    if (!btn) return;
    const id = String(btn.dataset.nbTocId || "");
    if (!id) return;
    const heading = root.querySelector(`#${CSS.escape(id)}`);
    if (!heading) return;
    heading.scrollIntoView({ block: "center", behavior: "smooth" });
    try {
      const pos = editor.view.posAtDOM(heading, 0);
      if (Number.isFinite(pos)) editor.chain().focus().setTextSelection(pos).run();
    } catch (_) {
      editor.chain().focus().run();
    }
  });

  bubbleMenu.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  bubbleMenu.addEventListener("click", (event) => {
    const target = event.target && event.target.closest ? event.target.closest("[data-nb-bubble]") : null;
    if (!target) return;
    const cmd = String(target.dataset.nbBubble || "");
    if (cmd === "link") {
      const href = window.prompt("输入链接 URL", "https://");
      if (!href) return;
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    } else {
      execToolbarCommand(cmd);
    }
    updateFloatingMenus();
  });
  const getActiveCodeBlockInfo = () => {
    const { $from } = editor.state.selection;
    for (let d = $from.depth; d >= 1; d -= 1) {
      const n = $from.node(d);
      if (n && n.type && n.type.name === "codeBlock") {
        const pos = $from.before(d);
        const dom = editor.view.nodeDOM(pos);
        if (dom instanceof HTMLElement) {
          return { pos, node: n, dom };
        }
      }
    }
    return null;
  };
  updateCodeFloatToolbar = () => {
    if (!editor || !editor.isFocused) {
      hideCodeFloatToolbar();
      return;
    }
    const info = getActiveCodeBlockInfo();
    if (!info || !(info.dom instanceof HTMLElement)) {
      hideCodeFloatToolbar();
      return;
    }
    const rect = info.dom.getBoundingClientRect();
    const lang = normalizeCodeLanguage(String(info.node?.attrs?.language || "")) || "plaintext";
    if (codeFloatLangSelect) codeFloatLangSelect.value = lang;
    if (codeFloatLangLabel) codeFloatLangLabel.textContent = lang === "plaintext" ? "Plain Text" : lang;
    codeFloatToolbar.classList.remove("hidden");
    const top = Math.max(8, Math.round(rect.top - (codeFloatToolbar.offsetHeight || 34) - 8));
    const left = Math.max(8, Math.round(rect.right - (codeFloatToolbar.offsetWidth || 220)));
    codeFloatToolbar.style.top = `${top}px`;
    codeFloatToolbar.style.left = `${left}px`;
  };
  hideCodeFloatToolbar = () => {
    codeFloatToolbar.classList.add("hidden");
  };
  if (codeFloatLangSelect) {
    codeFloatLangSelect.addEventListener("mousedown", (e) => e.stopPropagation());
    codeFloatLangSelect.addEventListener("click", (e) => e.stopPropagation());
    codeFloatLangSelect.addEventListener("change", () => {
      const nextLang = normalizeCodeLanguage(String(codeFloatLangSelect.value || "")) || "plaintext";
      selectedCodeLanguage = nextLang;
      if (codeLangSelect) codeLangSelect.value = nextLang;
      const info = getActiveCodeBlockInfo();
      let ok = false;
      if (info) {
        ok = editor.chain().focus().setTextSelection(info.pos + 1).updateAttributes("codeBlock", { language: nextLang }).run();
      }
      if (!ok) ok = forceSetCodeLanguage(nextLang);
      setStatus(ok ? `代码类型已设置：${nextLang}` : "代码类型设置失败，请重试", !ok);
      syncCodeBlockDecorations();
      syncEditorIndicators();
      updateCodeFloatToolbar();
    });
  }
  if (codeFloatLangTrigger && codeFloatLangSelect) {
    codeFloatLangTrigger.addEventListener("mousedown", (e) => e.preventDefault());
    codeFloatLangTrigger.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        if (typeof codeFloatLangSelect.showPicker === "function") codeFloatLangSelect.showPicker();
        else codeFloatLangSelect.click();
      } catch (_) {
        codeFloatLangSelect.focus();
        codeFloatLangSelect.click();
      }
    });
  }
  if (codeFloatCopyBtn) {
    codeFloatCopyBtn.addEventListener("mousedown", (e) => e.preventDefault());
    codeFloatCopyBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const info = getActiveCodeBlockInfo();
      if (!info) return;
      const codeText = String(info.node?.textContent || "");
      try {
        await navigator.clipboard.writeText(codeText);
        setStatus("代码已复制");
      } catch (_) {
        setStatus("复制失败，请手动复制", true);
      }
    });
  }

  const runTableAction = (action) => {
    if (tableEdgeCellEl) {
      try {
        const pos = editor.view.posAtDOM(tableEdgeCellEl, 0);
        if (Number.isFinite(pos)) {
          editor.chain().focus().setTextSelection(pos + 1).run();
        }
      } catch (_) {
        // ignore: fallback to current selection
      }
    }
    const chain = editor.chain().focus();
    let ok = false;
    if (action === "addRow") ok = chain.addRowAfter().run();
    if (action === "addCol") ok = chain.addColumnAfter().run();
    if (!ok) {
      setStatus("请先把光标放到表格里", true);
      return;
    }
    scheduleNotebookAutosave();
    updateTableFloatToolbar();
  };

  const onTableAddMouseDown = (e) => e.preventDefault();
  const onTableAddClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const btn = e.currentTarget;
    runTableAction(String(btn.dataset.nbTableAction || ""));
  };
  const onTableAddEnter = () => {
    tableEdgeHoveringControls = true;
    if (tableEdgeHideTimer) {
      window.clearTimeout(tableEdgeHideTimer);
      tableEdgeHideTimer = null;
    }
    updateTableFloatToolbar();
  };
  const onTableAddLeave = () => {
    tableEdgeHoveringControls = false;
    if (tableEdgeHideTimer) window.clearTimeout(tableEdgeHideTimer);
    tableEdgeHideTimer = window.setTimeout(() => {
      tableEdgeHideTimer = null;
      updateTableFloatToolbar();
    }, 360);
  };
  tableRowAddBtn.addEventListener("mousedown", onTableAddMouseDown);
  tableColAddBtn.addEventListener("mousedown", onTableAddMouseDown);
  tableRowAddBtn.addEventListener("click", onTableAddClick);
  tableColAddBtn.addEventListener("click", onTableAddClick);
  tableRowAddBtn.addEventListener("mouseenter", onTableAddEnter);
  tableRowAddBtn.addEventListener("mouseleave", onTableAddLeave);
  tableColAddBtn.addEventListener("mouseenter", onTableAddEnter);
  tableColAddBtn.addEventListener("mouseleave", onTableAddLeave);

  updateTableFloatToolbar = () => {
    if (!ENABLE_LEGACY_TABLE_EDGE_UI) {
      hideTableFloatToolbar();
      return;
    }
    if (!editor) {
      hideTableFloatToolbar();
      return;
    }
    if (!tableEdgePointerOverTable && !tableEdgeHoveringControls) {
      tableEdgeAnchorEl = null;
      tableEdgeCellEl = null;
      tableEdgeCellRect = null;
      hideTableFloatToolbar();
      return;
    }
    const tableEl = tableEdgeAnchorEl;
    if (!tableEl) {
      hideTableFloatToolbar();
      return;
    }
    const rect = tableEl.getBoundingClientRect();
    const ref = tableEdgeCellRect || rect;
    const rowTop = ref.bottom + 8;
    const rowLeft = ref.left + (ref.width / 2);
    const colTop = ref.top + (ref.height / 2);
    const colLeft = ref.right + 8;
    tableRowAddBtn.style.top = `${Math.max(8, Math.round(rowTop))}px`;
    tableRowAddBtn.style.left = `${Math.max(8, Math.round(rowLeft))}px`;
    tableColAddBtn.style.top = `${Math.max(8, Math.round(colTop))}px`;
    tableColAddBtn.style.left = `${Math.max(8, Math.round(colLeft))}px`;
    tableRowAddBtn.classList.remove("hidden");
    tableColAddBtn.classList.remove("hidden");
  };

  slashMenu.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  slashMenu.addEventListener("click", (event) => {
    const target = event.target && event.target.closest ? event.target.closest("[data-nb-slash]") : null;
    if (!target) return;
    runSlashCommand(String(target.dataset.nbSlash || ""));
    updateFloatingMenus();
  });


  const onNotebookScroll = () => {
    updateFloatingMenus();
    updateCodeFloatToolbar();
    updateTableFloatToolbar();
  };
  const onNotebookResize = () => {
    updateFloatingMenus();
    updateCodeFloatToolbar();
    updateTableFloatToolbar();
    scheduleNotebookParagraphIndent(0);
  };
  const onNotebookInput = () => {
    scheduleNotebookParagraphIndent(0);
  };
  const onNotebookMouseMove = (event) => {
    const cell = event.target instanceof Element ? event.target.closest("td,th") : null;
    const table = cell && cell.closest ? cell.closest("table") : null;
    tableEdgePointerOverTable = !!table;
    if (table) {
      tableEdgeAnchorEl = table;
      tableEdgeCellEl = cell;
      tableEdgeCellRect = cell ? cell.getBoundingClientRect() : null;
      if (tableEdgeHideTimer) {
        window.clearTimeout(tableEdgeHideTimer);
        tableEdgeHideTimer = null;
      }
    }
    updateTableFloatToolbar();
  };
  const onNotebookMouseLeave = () => {
    tableEdgePointerOverTable = false;
    tableEdgeCellEl = null;
    if (tableEdgeHideTimer) window.clearTimeout(tableEdgeHideTimer);
    tableEdgeHideTimer = window.setTimeout(() => {
      tableEdgeHideTimer = null;
      updateTableFloatToolbar();
    }, 360);
  };
  let htmlPreviewFallbackTimer = null;
  let htmlPreviewFallbackObserver = null;
  let htmlPreviewFallbackInterval = null;
  const applyHtmlPreviewFallback = () => {
    const codeEls = Array.from(root.querySelectorAll("pre > code"));
    codeEls.forEach((codeEl) => {
      if (!(codeEl instanceof HTMLElement)) return;
      const pre = codeEl.closest("pre");
      if (!pre) return;
      const raw = String(pre.textContent || codeEl.textContent || "");
      const langFromCode = readCodeLanguageFromElement(codeEl);
      const langFromHead = normalizeCodeLanguage(
        pre.parentElement?.querySelector?.(".nb-code-head-lang-label")?.textContent || "",
      );
      const lang = langFromCode || langFromHead || "";
      const labelText = String(pre.parentElement?.querySelector?.(".nb-code-head-lang-label")?.textContent || "").toLowerCase();
      const headText = String(pre.parentElement?.querySelector?.(".nb-code-head")?.textContent || "").toLowerCase();
      const forceByHead = /htm|html|markup|xml/.test(labelText) || /htm|html|markup|xml/.test(headText);
      const forceByRaw = raw.includes("<") && raw.includes(">") && (raw.includes("</") || raw.includes("/>"));
      const forceByAngle = raw.includes("<") || raw.includes("&lt;");
      const shouldPreview = isHtmlPreviewLanguage(lang) || forceByHead || forceByRaw || forceByAngle || looksLikeHtmlSnippet(raw);

      let preview = pre.nextElementSibling;
      if (!(preview instanceof HTMLElement) || !preview.classList.contains("nb-code-html-preview")) {
        preview = null;
      }
      if (!preview && shouldPreview) {
        preview = document.createElement("div");
        preview.className = "nb-code-html-preview";
        preview.dataset.fallback = "1";
        preview.setAttribute("contenteditable", "false");
        preview.innerHTML = `
<div class="nb-code-html-preview-head">
  <span>HTML 预览</span>
  <button type="button" class="nb-code-html-toggle-btn">显示源码</button>
</div>
<div class="nb-code-html-preview-body"></div>`;
        pre.insertAdjacentElement("afterend", preview);
      }
      if (!preview) return;
      if (!shouldPreview) {
        preview.dataset.sourceVisible = "0";
        pre.classList.remove("nb-code-pre-hidden");
        preview.style.display = "none";
        preview.classList.add("hidden");
        return;
      }
      const sourceVisible = preview.dataset.sourceVisible === "1";
      if (sourceVisible) pre.classList.remove("nb-code-pre-hidden");
      else pre.classList.add("nb-code-pre-hidden");
      preview.style.display = "block";
      const toggleBtn = preview.querySelector(".nb-code-html-toggle-btn");
      if (toggleBtn instanceof HTMLButtonElement) {
        toggleBtn.textContent = sourceVisible ? "隐藏源码" : "显示源码";
        if (toggleBtn.dataset.bound !== "1") {
          toggleBtn.dataset.bound = "1";
          toggleBtn.addEventListener("mousedown", (e) => e.preventDefault());
          toggleBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const next = preview.dataset.sourceVisible === "1" ? "0" : "1";
            preview.dataset.sourceVisible = next;
            toggleBtn.textContent = next === "1" ? "隐藏源码" : "显示源码";
            if (next === "1") pre.classList.remove("nb-code-pre-hidden");
            else pre.classList.add("nb-code-pre-hidden");
          });
        }
      }
      const body = preview.querySelector(".nb-code-html-preview-body");
      if (!(body instanceof HTMLElement)) return;
      const last = String(preview.dataset.lastHtml || "");
      if (last !== raw) {
        preview.dataset.lastHtml = raw;
        body.innerHTML = normalizeHtmlPreviewMarkup(raw);
      }
      preview.classList.remove("hidden");
    });
  };
  const scheduleHtmlPreviewFallback = (delay = 80) => {
    if (htmlPreviewFallbackTimer) window.clearTimeout(htmlPreviewFallbackTimer);
    htmlPreviewFallbackTimer = window.setTimeout(() => {
      htmlPreviewFallbackTimer = null;
      applyHtmlPreviewFallback();
    }, Math.max(0, Number(delay) || 0));
  };
  window.addEventListener("resize", onNotebookResize);
  notebookWorkspace.addEventListener("scroll", onNotebookScroll, { passive: true });
  root.addEventListener("input", onNotebookInput);
  root.addEventListener("keyup", onNotebookInput);
  root.addEventListener("compositionend", onNotebookInput);
  root.addEventListener("mousemove", onNotebookMouseMove);
  root.addEventListener("mouseleave", onNotebookMouseLeave);
  htmlPreviewFallbackObserver = new MutationObserver(() => scheduleHtmlPreviewFallback(120));
  htmlPreviewFallbackObserver.observe(root, { childList: true, characterData: true, subtree: true });
  scheduleHtmlPreviewFallback(0);
  htmlPreviewFallbackInterval = window.setInterval(() => {
    applyHtmlPreviewFallback();
  }, 1000);

  notebookEditorInstance = {
    focus() {
      editor.commands.focus();
    },
    destroy() {
      window.removeEventListener("resize", onNotebookResize);
      notebookWorkspace.removeEventListener("scroll", onNotebookScroll);
      root.removeEventListener("input", onNotebookInput);
      root.removeEventListener("keyup", onNotebookInput);
      root.removeEventListener("compositionend", onNotebookInput);
      root.removeEventListener("mousemove", onNotebookMouseMove);
      root.removeEventListener("mouseleave", onNotebookMouseLeave);
      if (htmlPreviewFallbackTimer) {
        window.clearTimeout(htmlPreviewFallbackTimer);
        htmlPreviewFallbackTimer = null;
      }
      if (htmlPreviewFallbackObserver) {
        try {
          htmlPreviewFallbackObserver.disconnect();
        } catch (_) {
          // ignore
        }
        htmlPreviewFallbackObserver = null;
      }
      if (htmlPreviewFallbackInterval) {
        window.clearInterval(htmlPreviewFallbackInterval);
        htmlPreviewFallbackInterval = null;
      }
      if (notebookMathTimer) {
        window.clearTimeout(notebookMathTimer);
        notebookMathTimer = null;
      }
      if (notebookIndentTimer) {
        window.clearTimeout(notebookIndentTimer);
        notebookIndentTimer = null;
      }
      if (notebookLatexSyncTimer) {
        window.clearTimeout(notebookLatexSyncTimer);
        notebookLatexSyncTimer = null;
      }
      if (editor && typeof editor.destroy === "function") editor.destroy();
      if (tableEdgeHideTimer) {
        window.clearTimeout(tableEdgeHideTimer);
        tableEdgeHideTimer = null;
      }
      hideTableFloatToolbar();
    },
    getValue() {
      return notebookElementToMarkdown(root);
    },
    getJson() {
      try {
        return normalizeNotebookContentJson(editor.getJSON());
      } catch (_) {
        return null;
      }
    },
    setValue(val) {
      pushMarkdownToEditor(String(val || ""));
    },
    format(action) {
      if (action === "bold") return editor.chain().focus().toggleBold().run();
      if (action === "italic") return editor.chain().focus().toggleItalic().run();
      if (action === "underline") return editor.chain().focus().toggleUnderline().run();
      return false;
    },
  };

  if (!notebookContentJsonCache) {
    pushMarkdownToEditor(notebookMarkdownCache);
  } else {
    scheduleNotebookMathRender(20);
    scheduleNotebookParagraphIndent(0);
    scheduleNotebookMarkRender(50);
  }
  bindNotebookMathSourceToggle();
  syncEditorIndicators();
  syncToc();
  syncCodeBlockDecorations();
  updateCodeFloatToolbar();
  updateTableFloatToolbar();
  setTocOpen(false);
  // Some browsers compute editor width late when the notebook pane is just mounted.
  // Trigger a layout pass so it matches the state after manual TOC toggle.
  requestAnimationFrame(() => {
    const wasOpen = notebookWorkspace.classList.contains("toc-open");
    setTocOpen(!wasOpen);
    requestAnimationFrame(() => {
      setTocOpen(wasOpen);
      window.dispatchEvent(new Event("resize"));
    });
  });
  notebookViewMode = "notion";
  if (layout) layout.dataset.mode = "notion";
  bindNotebookSelectionMenu();
  scheduleNotebookMarkRender(40);
  setTimeout(() => {
    if (notebookEditorInstance) notebookEditorInstance.focus();
  }, 0);
  if (notebookSanitizeRepairPending && currentSourceType === "notebook" && currentNotebookId) {
    setTimeout(() => {
      if (notebookSanitizeRepairPending) {
        saveNotebookMarkdownNow(true).catch(() => {});
      }
    }, 220);
  }
}

function normalizeHighlightColor(color) {
  let c = String(color || "").trim();
  if (/^#[0-9a-fA-F]{3}$/.test(c)) {
    c = `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toLowerCase();
  return "#ffe58f";
}

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v) || 0));
}

function clamp100(v) {
  return Math.max(0, Math.min(100, Number(v) || 0));
}

function hexToRgb(hex) {
  const h = normalizeHighlightColor(hex);
  return {
    r: Number.parseInt(h.slice(1, 3), 16),
    g: Number.parseInt(h.slice(3, 5), 16),
    b: Number.parseInt(h.slice(5, 7), 16),
  };
}

function rgbToHex(r, g, b) {
  const to2 = (n) => Math.max(0, Math.min(255, Math.round(Number(n) || 0))).toString(16).padStart(2, "0");
  return `#${to2(r)}${to2(g)}${to2(b)}`;
}

function rgbToCmyk(r, g, b) {
  const rr = clamp01((Number(r) || 0) / 255);
  const gg = clamp01((Number(g) || 0) / 255);
  const bb = clamp01((Number(b) || 0) / 255);
  const k = 1 - Math.max(rr, gg, bb);
  if (k >= 0.9999) return { c: 0, m: 0, y: 0, k: 100 };
  const c = ((1 - rr - k) / (1 - k)) * 100;
  const m = ((1 - gg - k) / (1 - k)) * 100;
  const y = ((1 - bb - k) / (1 - k)) * 100;
  return {
    c: Math.round(clamp100(c)),
    m: Math.round(clamp100(m)),
    y: Math.round(clamp100(y)),
    k: Math.round(clamp100(k * 100)),
  };
}

function cmykToHex(c, m, y, k) {
  const cc = clamp100(c) / 100;
  const mm = clamp100(m) / 100;
  const yy = clamp100(y) / 100;
  const kk = clamp100(k) / 100;
  const r = 255 * (1 - cc) * (1 - kk);
  const g = 255 * (1 - mm) * (1 - kk);
  const b = 255 * (1 - yy) * (1 - kk);
  return rgbToHex(r, g, b);
}

function loadReaderStylePrefs() {
  try {
    const raw = window.localStorage.getItem("epub_reader_style_prefs");
    const obj = raw ? JSON.parse(raw) : {};
    if (obj && typeof obj === "object") {
      readerStylePrefs = {
        fontSize: Math.max(12, Math.min(34, Number(obj.fontSize) || DEFAULT_READER_STYLE_PREFS.fontSize)),
        lineHeight: Math.max(1.2, Math.min(2.4, Number(obj.lineHeight) || DEFAULT_READER_STYLE_PREFS.lineHeight)),
        paraSpacing: Math.max(0, Math.min(2.4, Number(obj.paraSpacing) || DEFAULT_READER_STYLE_PREFS.paraSpacing)),
        highlightColor: normalizeHighlightColor(obj.highlightColor),
      };
    }
  } catch (_) {
    // ignore
  }
}

function saveReaderStylePrefs() {
  window.localStorage.setItem("epub_reader_style_prefs", JSON.stringify(readerStylePrefs));
}

function syncReaderStyleControls() {
  if (fontSizeRange) fontSizeRange.value = String(readerStylePrefs.fontSize);
  if (fontSizeNumber) fontSizeNumber.value = String(readerStylePrefs.fontSize);
  if (lineHeightRange) lineHeightRange.value = String(readerStylePrefs.lineHeight);
  if (lineHeightNumber) lineHeightNumber.value = String(readerStylePrefs.lineHeight);
  if (paraSpacingRange) paraSpacingRange.value = String(readerStylePrefs.paraSpacing);
  if (paraSpacingNumber) paraSpacingNumber.value = String(readerStylePrefs.paraSpacing);
  const color = normalizeHighlightColor(readerStylePrefs.highlightColor);
  if (highlightColorInput) highlightColorInput.value = color;
  if (highlightHexInput) highlightHexInput.value = color;
  const rgb = hexToRgb(color);
  const cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);
  if (highlightCInput) highlightCInput.value = String(cmyk.c);
  if (highlightMInput) highlightMInput.value = String(cmyk.m);
  if (highlightYInput) highlightYInput.value = String(cmyk.y);
  if (highlightKInput) highlightKInput.value = String(cmyk.k);
}

function applyReaderTypography(doc) {
  if (!doc) return;
  const styleId = "reader-typography-style";
  let style = doc.getElementById(styleId);
  if (!style) {
    style = doc.createElement("style");
    style.id = styleId;
    doc.head.appendChild(style);
  }
  const fs = Number(readerStylePrefs.fontSize) || 18;
  const lh = Number(readerStylePrefs.lineHeight) || 1.7;
  const ps = Number(readerStylePrefs.paraSpacing) || 0.9;
  style.textContent = `
    html, body {
      font-size: ${fs}px !important;
      line-height: ${lh} !important;
    }
    p {
      margin-top: 0 !important;
      margin-bottom: ${ps}em !important;
      line-height: ${lh} !important;
    }
  `;
}

function resetReaderLayoutToDefault() {
  updateReaderStylePrefs({ ...DEFAULT_READER_STYLE_PREFS });
  setStatus("阅读布局已恢复默认");
}

function applyReaderStylesToViewer() {
  const doc = viewer?.contentDocument;
  if (!doc) return;
  applyReaderTypography(doc);
  renderAnnotationMarks();
}

function updateReaderStylePrefs(patch) {
  readerStylePrefs = {
    ...readerStylePrefs,
    ...patch,
    highlightColor: normalizeHighlightColor((patch && patch.highlightColor) || readerStylePrefs.highlightColor),
  };
  syncReaderStyleControls();
  saveReaderStylePrefs();
  applyReaderStylesToViewer();
}

function bindReaderStyleControls() {
  if (fontSizeRange) {
    fontSizeRange.addEventListener("input", () => {
      updateReaderStylePrefs({
        fontSize: Math.max(12, Math.min(34, Number(fontSizeRange.value) || 18)),
      });
    });
  }
  if (fontSizeNumber) {
    fontSizeNumber.addEventListener("change", () => {
      updateReaderStylePrefs({
        fontSize: Math.max(12, Math.min(34, Number(fontSizeNumber.value) || DEFAULT_READER_STYLE_PREFS.fontSize)),
      });
    });
  }
  if (lineHeightRange) {
    lineHeightRange.addEventListener("input", () => {
      updateReaderStylePrefs({
        lineHeight: Math.max(1.2, Math.min(2.4, Number(lineHeightRange.value) || 1.7)),
      });
    });
  }
  if (lineHeightNumber) {
    lineHeightNumber.addEventListener("change", () => {
      updateReaderStylePrefs({
        lineHeight: Math.max(1.2, Math.min(2.4, Number(lineHeightNumber.value) || DEFAULT_READER_STYLE_PREFS.lineHeight)),
      });
    });
  }
  if (paraSpacingRange) {
    paraSpacingRange.addEventListener("input", () => {
      updateReaderStylePrefs({
        paraSpacing: Math.max(0, Math.min(2.4, Number(paraSpacingRange.value) || 0.9)),
      });
    });
  }
  if (paraSpacingNumber) {
    paraSpacingNumber.addEventListener("change", () => {
      updateReaderStylePrefs({
        paraSpacing: Math.max(0, Math.min(2.4, Number(paraSpacingNumber.value) || DEFAULT_READER_STYLE_PREFS.paraSpacing)),
      });
    });
  }
  if (highlightColorInput) {
    highlightColorInput.addEventListener("input", () => {
      updateReaderStylePrefs({
        highlightColor: normalizeHighlightColor(highlightColorInput.value),
      });
    });
  }
  if (highlightHexInput) {
    highlightHexInput.addEventListener("change", () => {
      updateReaderStylePrefs({
        highlightColor: normalizeHighlightColor(highlightHexInput.value),
      });
    });
  }
  const updateFromCmyk = () => {
    updateReaderStylePrefs({
      highlightColor: cmykToHex(
        highlightCInput ? highlightCInput.value : 0,
        highlightMInput ? highlightMInput.value : 0,
        highlightYInput ? highlightYInput.value : 0,
        highlightKInput ? highlightKInput.value : 0
      ),
    });
  };
  if (highlightCInput) highlightCInput.addEventListener("change", updateFromCmyk);
  if (highlightMInput) highlightMInput.addEventListener("change", updateFromCmyk);
  if (highlightYInput) highlightYInput.addEventListener("change", updateFromCmyk);
  if (highlightKInput) highlightKInput.addEventListener("change", updateFromCmyk);
  if (resetReaderLayoutBtn) {
    resetReaderLayoutBtn.addEventListener("click", () => {
      resetReaderLayoutToDefault();
    });
  }
}

function formatTime(isoTime) {
  const dt = new Date(isoTime);
  if (Number.isNaN(dt.getTime())) return isoTime;
  return dt.toLocaleString("zh-CN", { hour12: false });
}

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  const isHttp = raw.startsWith("http://") || raw.startsWith("https://");
  if (isHttp) {
    try {
      const u = new URL(raw);
      if (u.protocol === "http:" || u.protocol === "https:") return raw;
      return "";
    } catch (_) {
      return "";
    }
  }
  if (
    raw.startsWith("/api/uploads/")
    || raw.startsWith("/api/assets/")
    || raw.startsWith("/assets/")
    || raw.startsWith("data:image/")
    || raw.startsWith("data:video/")
    || raw.startsWith("data:application/")
  ) return raw;
  return "";
}

function richTextToPlain(text) {
  return String(text || "")
    .replace(/!\[[^\]]*\]\(([^)\s]+)\)/g, "[图片]")
    .replace(/\[视频:([^\]]*)\]\(([^)\s]+)\)/g, (_, label) => `[视频:${label || "未命名"}]`)
    .replace(/\[文件:([^\]]*)\]\(([^)\s]+)\)/g, (_, label) => `[文件:${label || "下载"}]`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1");
}

function renderRichTextHtml(text) {
  const src = String(text || "");
  const tokenRe = /!\[([^\]]*)\]\(\s*([^)]+?)\s*\)|\[视频:([^\]]*)\]\(\s*([^)]+?)\s*\)|\[文件:([^\]]*)\]\(\s*([^)]+?)\s*\)|\[([^\]]+)\]\(\s*([^)]+?)\s*\)/g;
  let out = "";
  let last = 0;
  for (;;) {
    const m = tokenRe.exec(src);
    if (!m) break;
    const chunk = src.slice(last, m.index);
    out += escapeHtml(chunk);
    if (m[1] !== undefined) {
      const alt = escapeHtml(m[1] || "");
      const u = safeUrl(m[2]);
      out += u ? `<img class="rich-img" src="${escapeHtml(u)}" alt="${alt}" loading="lazy" />` : escapeHtml(m[0]);
    } else if (m[3] !== undefined) {
      const label = escapeHtml(m[3] || "视频");
      const u = safeUrl(m[4]);
      out += u
        ? `<video class="rich-video" controls="controls" preload="metadata" title="${label}"><source src="${escapeHtml(u)}" /></video>`
        : escapeHtml(m[0]);
    } else if (m[5] !== undefined) {
      const label = escapeHtml(m[5] || "下载文件");
      const u = safeUrl(m[6]);
      out += u ? `<a class="rich-link rich-file" href="${escapeHtml(u)}" target="_blank" rel="noreferrer noopener">📎 ${label}</a>` : escapeHtml(m[0]);
    } else {
      const label = escapeHtml(m[7] || m[8] || "");
      const u = safeUrl(m[8]);
      out += u ? `<a class="rich-link" href="${escapeHtml(u)}" target="_blank" rel="noreferrer noopener">${label}</a>` : escapeHtml(m[0]);
    }
    last = tokenRe.lastIndex;
  }
  out += escapeHtml(src.slice(last));
  return out.replace(/\n/g, "<br/>");
}

function renderRichTextInto(el, text) {
  if (!el) return;
  try {
    el.innerHTML = renderRichTextHtml(text);
  } catch (err) {
    el.textContent = richTextToPlain(text);
    setStatus(`富文本渲染失败：${err?.message || err}`, true);
  }
}

function insertAtCursor(inputEl, text) {
  if (!inputEl) return;
  const start = inputEl.selectionStart ?? inputEl.value.length;
  const end = inputEl.selectionEnd ?? inputEl.value.length;
  const before = inputEl.value.slice(0, start);
  const after = inputEl.value.slice(end);
  inputEl.value = `${before}${text}${after}`;
  const pos = start + text.length;
  inputEl.focus();
  if (typeof inputEl.setSelectionRange === "function") inputEl.setSelectionRange(pos, pos);
}

async function uploadRichAsset(file) {
  const form = new FormData();
  form.append("file", file, file.name || "asset.bin");
  if (currentBookId) {
    form.append("book_id", currentBookId);
  }
  const res = await fetch("/api/uploads/asset", {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`上传失败 ${res.status}: ${text}`);
  }
  return res.json();
}

function fileMatchesAccept(file, accept) {
  const rule = String(accept || "").trim().toLowerCase();
  if (!rule || rule === "*" || rule === "*/*") return true;
  if (!file) return false;
  const mime = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".")) : "";
  const imageExts = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg", ".heic", ".heif"]);
  const videoExts = new Set([".mp4", ".mov", ".m4v", ".webm", ".ogg", ".ogv", ".mkv", ".avi"]);
  if (rule.endsWith("/*")) {
    const prefix = rule.slice(0, -1);
    if (mime.startsWith(prefix)) return true;
    if (rule === "image/*" && imageExts.has(ext)) return true;
    if (rule === "video/*" && videoExts.has(ext)) return true;
    return false;
  }
  if (rule.startsWith(".")) return name.endsWith(rule);
  return mime === rule;
}

function pickLocalFile(ownerDocument, accept) {
  return new Promise((resolve) => {
    const doc = document;
    const input = doc.createElement("input");
    input.type = "file";
    input.className = "asset-upload-picker";
    input.style.display = "none";
    doc.body.appendChild(input);
    openFilePickerCount += 1;
    let done = false;
    const finish = (file) => {
      if (done) return;
      done = true;
      openFilePickerCount = Math.max(0, openFilePickerCount - 1);
      input.remove();
      resolve(file || null);
    };
    input.addEventListener("change", () => {
      const selected = input.files?.[0] || null;
      if (selected && !fileMatchesAccept(selected, accept)) {
        setStatus(`文件类型不匹配，需要：${accept}`, true);
        finish(null);
        return;
      }
      finish(selected);
    });
    input.addEventListener("cancel", () => finish(null));
    beginTransientPopupGuard(2200);
    setTimeout(() => {
      if (!done) finish(null);
    }, 60000);
    input.click();
  });
}

async function buildRichSnippet(kind, inputEl) {
  if (kind === "link") {
    const label = (window.prompt("链接文字", "打开链接") || "").trim() || "打开链接";
    const url = (window.prompt("链接 URL", "https://") || "").trim();
    return url ? `[${label}](${url})` : "";
  }
  if (kind === "image") {
    const alt = (window.prompt("图片说明", "图片") || "").trim() || "图片";
    const local = await pickLocalFile(inputEl?.ownerDocument, "image/*");
    if (local) {
      const uploaded = await uploadRichAsset(local);
      return `![${alt}](${uploaded.url})`;
    }
    return "";
  }
  if (kind === "video") {
    const label = (window.prompt("视频标题", "视频") || "").trim() || "视频";
    const local = await pickLocalFile(inputEl?.ownerDocument, "video/*");
    if (local) {
      const uploaded = await uploadRichAsset(local);
      return `[视频:${label}](${uploaded.url})`;
    }
    return "";
  }
  if (kind === "file") {
    const local = await pickLocalFile(inputEl?.ownerDocument, "*/*");
    if (local) {
      const uploaded = await uploadRichAsset(local);
      const label = (window.prompt("文件显示名", local.name || "下载文件") || "").trim() || local.name || "下载文件";
      return `[文件:${label}](${uploaded.url})`;
    }
    return "";
  }
  return "";
}

function bindRichToolbar(toolbarEl, inputEl) {
  if (!toolbarEl || !inputEl || toolbarEl.dataset.bound) return;
  toolbarEl.addEventListener("click", async (event) => {
    event.preventDefault();
    event.stopPropagation();
    beginTransientPopupGuard(1400);
    const target = eventTargetElement(event.target);
    const btn = target ? target.closest("button[data-rich-insert]") : null;
    if (!btn) return;
    const kind = String(btn.dataset.richInsert || "");
    try {
      const snippet = await buildRichSnippet(kind, inputEl);
      if (!snippet) return;
      insertAtCursor(inputEl, snippet);
    } catch (err) {
      setStatus(`插入失败：${err.message || err}`, true);
    }
  });
  toolbarEl.dataset.bound = "1";
}

function openNoteEditorModal(title, initialValue, onSave) {
  if (!noteEditorModal || !noteEditorInput || !saveNoteEditorBtn) {
    const fallback = window.prompt(title, initialValue || "");
    if (fallback === null) return;
    onSave(String(fallback || ""));
    return;
  }
  if (noteEditorTitle) noteEditorTitle.textContent = title;
  noteEditorInput.value = String(initialValue || "");
  pendingNoteEditorSave = onSave;
  noteEditorModal.classList.remove("hidden");
  noteEditorInput.focus();
}

function getProfileDisplayName() {
  return String(userProfile?.display_name || "").trim() || "Ragdoll";
}

function getProfileAvatar() {
  return String(userProfile?.avatar_value || "").trim() || "🐱";
}

function getProfileAvatarType() {
  const t = String(userProfile?.avatar_type || "").trim().toLowerCase();
  return t === "url" ? "url" : "emoji";
}

function renderAvatarContent(value, type) {
  const clean = String(value || "").trim();
  if (type === "url" && clean) {
    return `<img src="${escapeHtml(clean)}" alt="avatar" loading="lazy" />`;
  }
  return `<span class="avatar-text">${escapeHtml(clean || "🐱")}</span>`;
}

function renderProfileAvatarHtml(extraClass = "") {
  const cls = extraClass ? `avatar ${extraClass}` : "avatar";
  return `<span class="${cls}">${renderAvatarContent(getProfileAvatar(), getProfileAvatarType())}</span>`;
}

function updateProfileFormMode() {
  const mode = String(profileAvatarModeSelect?.value || "emoji");
  if (profileAvatarEmojiRow) profileAvatarEmojiRow.classList.toggle("hidden", mode !== "emoji");
  if (profileAvatarUrlRow) profileAvatarUrlRow.classList.toggle("hidden", mode !== "url");
  if (profileAvatarFileRow) profileAvatarFileRow.classList.toggle("hidden", mode !== "file");
}

function setLibraryTopTab(activeKey) {
  if (libraryShelfTabBtn) libraryShelfTabBtn.classList.toggle("active", activeKey === "shelf");
  if (librarySettingsTabBtn) librarySettingsTabBtn.classList.toggle("active", activeKey === "settings");
}

function eventTargetElement(target) {
  if (target && target.nodeType === 1) return target;
  if (target && target.parentElement && target.parentElement.nodeType === 1) return target.parentElement;
  return null;
}

function beginTransientPopupGuard(ms = 1800) {
  suppressPopupAutoCloseUntil = Math.max(suppressPopupAutoCloseUntil, Date.now() + ms);
}

function shouldIgnorePopupAutoClose() {
  return openFilePickerCount > 0 || Date.now() < suppressPopupAutoCloseUntil;
}

function eventInSelectionMenu(event, doc) {
  try {
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    for (const node of path) {
      if (node instanceof Element && node.id === "selectionMenu") return true;
    }
  } catch (_) {
    // ignore
  }
  const target = eventTargetElement(event.target);
  return !!(target && target.closest("#selectionMenu"));
}

function hideSelectionMenu() {
  if (!selectionMenu) return;
  selectionMenu.classList.add("hidden");
  textMenuRange = null;
  textMenuQuote = "";
  textMenuDoc = null;
  textMenuSource = "reader";
  textMenuTextareaTarget = null;
}

function getNotebookSelectionPayload() {
  if (!notebookHost || currentSourceType !== "notebook") return null;
  const active = document.activeElement;
  if (active instanceof HTMLTextAreaElement && notebookHost.contains(active)) {
    const start = active.selectionStart || 0;
    const end = active.selectionEnd || 0;
    if (end <= start) return null;
    const text = String(active.value || "").slice(start, end).trim();
    if (!text) return null;
    return { text, source: "notebook-textarea", textarea: active, range: null };
  }
  const sel = window.getSelection ? window.getSelection() : null;
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const text = String(sel.toString() || "").trim();
  if (!text) return null;
  const node = range.commonAncestorContainer;
  if (!notebookHost.contains(node)) return null;
  return { text, source: "notebook-dom", textarea: null, range: range.cloneRange() };
}

function applyNotebookFormatFromMenu(action, source, textareaTarget) {
  if (source === "notebook-dom") {
    if (notebookEditorInstance && typeof notebookEditorInstance.format === "function") {
      const ok = notebookEditorInstance.format(action);
      if (ok) {
        setTimeout(() => {
          const markdown = getNotebookMarkdownSnapshot();
          notebookMarkdownCache = markdown;
          scheduleNotebookAutosave();
        }, 0);
        return;
      }
    }
    applyInlineFormatFromMenu(document, action);
    setTimeout(() => {
      const markdown = getNotebookMarkdownSnapshot();
      notebookMarkdownCache = markdown;
      scheduleNotebookAutosave();
    }, 0);
    return;
  }
  if (source !== "notebook-textarea" || !textareaTarget) {
    setStatus("当前模式无法直接应用该格式", true);
    return;
  }
  const textarea = textareaTarget;
  const start = textarea.selectionStart || 0;
  const end = textarea.selectionEnd || 0;
  if (end <= start) return;
  const raw = String(textarea.value || "");
  const selected = raw.slice(start, end);
  const marker = action === "bold" ? "**" : action === "italic" ? "*" : "<u>";
  const tail = action === "underline" ? "</u>" : marker;
  const next = `${raw.slice(0, start)}${marker}${selected}${tail}${raw.slice(end)}`;
  textarea.value = next;
  const cursorEnd = start + marker.length + selected.length + tail.length;
  textarea.selectionStart = cursorEnd;
  textarea.selectionEnd = cursorEnd;
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  textarea.focus();
}

function findQuoteRangeByCollapsed(text, quote) {
  const src = String(text || "");
  const target = String(quote || "").trim();
  if (!src || !target) return null;

  const collapseWithMap = (input) => {
    const raw = String(input || "");
    let out = "";
    const startMap = [];
    const endMap = [];
    let i = 0;
    while (i < raw.length) {
      if (/\s/.test(raw[i])) {
        const s = i;
        while (i < raw.length && /\s/.test(raw[i])) i += 1;
        out += " ";
        startMap.push(s);
        endMap.push(i);
      } else {
        out += raw[i];
        startMap.push(i);
        endMap.push(i + 1);
        i += 1;
      }
    }
    return { out, startMap, endMap };
  };

  const a = collapseWithMap(src);
  const b = collapseWithMap(target);
  const idx = a.out.indexOf(b.out);
  if (idx < 0) return null;
  const endPos = idx + b.out.length - 1;
  if (endPos < idx) return null;
  const start = a.startMap[idx];
  const end = a.endMap[endPos];
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { start, end };
}

function highlightNotebookQuoteInEditor(quote, source = "notebook-dom", textareaTarget = null) {
  if (currentSourceType !== "notebook") return false;
  const q = String(quote || "").trim();
  if (!q) return false;

  const wrapText = (raw, start, end) => {
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return raw;
    const before = raw.slice(0, start);
    const selected = raw.slice(start, end);
    const after = raw.slice(end);
    if (before.endsWith("==") && after.startsWith("==")) return raw;
    return `${before}==${selected}==${after}`;
  };

  if (source === "notebook-textarea" && textareaTarget instanceof HTMLTextAreaElement) {
    const raw = String(textareaTarget.value || "");
    let start = textareaTarget.selectionStart || 0;
    let end = textareaTarget.selectionEnd || 0;
    if (end <= start || String(raw.slice(start, end)).trim() !== q) {
      const found = findQuoteRangeByCollapsed(raw, q);
      if (found) {
        start = found.start;
        end = found.end;
      }
    }
    const next = wrapText(raw, start, end);
    if (next !== raw) {
      textareaTarget.value = next;
      textareaTarget.dispatchEvent(new Event("input", { bubbles: true }));
      notebookMarkdownCache = next;
      scheduleNotebookAutosave();
      return true;
    }
  }

  const markdown = getNotebookMarkdownSnapshot();
  if (!markdown) return false;
  const found = findQuoteRangeByCollapsed(markdown, q);
  if (!found) return false;
  const wrapped = wrapText(markdown, found.start, found.end);
  if (wrapped === markdown) return false;
  notebookMarkdownCache = wrapped;
  if (notebookEditorInstance && typeof notebookEditorInstance.setValue === "function") {
    notebookEditorInstance.setValue(wrapped);
  }
  scheduleNotebookAutosave();
  return true;
}

function bindNotebookSelectionMenu() {
  if (!notebookHost || notebookHost.dataset.selectionMenuBound === "1") return;
  notebookHost.addEventListener("contextmenu", (event) => {
    if (currentSourceType !== "notebook") return;
    const payload = getNotebookSelectionPayload();
    if (!payload) {
      hideSelectionMenu();
      return;
    }
    event.preventDefault();
    textMenuQuote = payload.text;
    textMenuSource = payload.source;
    textMenuDoc = document;
    textMenuRange = payload.range;
    textMenuTextareaTarget = payload.textarea;

    selectionMenu.classList.remove("hidden");
    const mw = selectionMenu.offsetWidth || 280;
    const mh = selectionMenu.offsetHeight || 44;
    const left = Math.min(event.clientX, window.innerWidth - mw - 8);
    let top = event.clientY + 10;
    if (top + mh > window.innerHeight - 8) top = event.clientY - mh - 10;
    top = Math.max(8, top);
    selectionMenu.style.left = `${Math.max(8, left)}px`;
    selectionMenu.style.top = `${top}px`;
  });
  notebookHost.addEventListener("click", () => {
    hideSelectionMenu();
  });
  notebookHost.dataset.selectionMenuBound = "1";
}

function fieldLabel(field) {
  const map = {
    book_id: "书籍",
    source_type: "来源类型",
    source_id: "来源ID",
    cfi_range: "定位",
    quote: "摘录",
    note: "评注",
    comment_added: "评论新增",
    comment_deleted: "评论删除",
    comment_edited: "评论内容",
    comment_edited_from: "评论内容",
    comment_edited_to: "评论内容",
    deleted_at: "删除评注",
    notebook_name: "笔记本名称",
    notebook_markdown: "笔记内容",
  };
  return map[field] || field;
}

function currentAnnotationSourceType() {
  return currentSourceType === "notebook" ? "notebook" : "book";
}

function currentAnnotationSourceId() {
  if (currentAnnotationSourceType() === "notebook") {
    return currentNotebookId ? String(currentNotebookId) : "";
  }
  return currentBookId || "";
}

function currentSourceStoreKey() {
  const st = currentAnnotationSourceType();
  const sid = currentAnnotationSourceId();
  return `${st}:${sid}`;
}

function normalizeFields(fields) {
  const set = new Set();
  (fields || []).forEach((f) => {
    if (f === "comment_edited_from" || f === "comment_edited_to") {
      set.add("comment_edited");
      return;
    }
    set.add(f);
  });
  return Array.from(set);
}

function isNotebookHistoryRow(row) {
  const fields = Array.isArray(row?.changed_fields) ? row.changed_fields : [];
  if (fields.some((f) => f === "notebook_markdown" || f === "notebook_name")) return true;
  const q = String(row?.quote || "");
  return q.startsWith("笔记本：");
}

function markdownEscapeText(text) {
  return String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/([`*_{}\[\]()#+\-.!>])/g, "\\$1");
}

function htmlElementToMarkdown(node, options = {}) {
  const loose = !!options.loose;
  if (!node) return "";
  if (node.nodeType === Node.TEXT_NODE) {
    return loose ? String(node.nodeValue || "") : markdownEscapeText(node.nodeValue || "");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return "";
  }
  const el = node;
  const tag = String(el.tagName || "").toLowerCase();
  if (el.hasAttribute("data-nb-math-inline")) {
    const tex = String(el.getAttribute("data-nb-math-inline") || "").trim();
    return tex ? `$${tex}$` : "";
  }
  if (el.hasAttribute("data-nb-math-block")) {
    const tex = String(el.getAttribute("data-nb-math-block") || "").trim();
    return tex ? `\n$$\n${tex}\n$$\n` : "";
  }
  const children = () => Array.from(el.childNodes).map((n) => htmlElementToMarkdown(n, options)).join("");
  if (tag === "br") return "\n";
  if (tag === "strong" || tag === "b") return `**${children()}**`;
  if (tag === "em" || tag === "i") return `*${children()}*`;
  if (tag === "mark") return `<mark>${children()}</mark>`;
  if (tag === "u") return `<u>${children()}</u>`;
  if (tag === "code") return `\`${(el.textContent || "").replace(/`/g, "\\`")}\``;
  if (tag === "img") {
    const src = String(el.getAttribute("src") || "").trim();
    const alt = String(el.getAttribute("alt") || "").trim();
    if (!src) return "";
    return `![${alt}](${src})`;
  }
  if (tag === "div" && el.hasAttribute("data-youtube-video")) {
    const iframe = el.querySelector("iframe");
    const src = String(iframe?.getAttribute("src") || "").trim();
    if (!src) return "";
    return `[YouTube](${getYouTubeWatchUrl(src)})`;
  }
  if (tag === "div" && el.hasAttribute("data-nb-embed")) {
    const provider = String(el.getAttribute("data-provider") || "embed").trim() || "embed";
    const rawUrl = String(el.getAttribute("data-url") || "").trim();
    const iframe = el.querySelector("iframe");
    const src = String(iframe?.getAttribute("src") || el.getAttribute("data-src") || "").trim();
    const url = rawUrl || src;
    if (!url) return "";
    return `[嵌入:${provider}](${url})`;
  }
  if (tag === "video") {
    const src = String(
      el.getAttribute("src")
      || el.getAttribute("data-src")
      || el.querySelector("source")?.getAttribute("src")
      || ""
    ).trim();
    if (!src) return "";
    const label = String(el.getAttribute("data-label") || el.getAttribute("title") || "视频").trim() || "视频";
    return `[视频:${label}](${src})`;
  }
  if (tag === "a") {
    const href = String(el.getAttribute("href") || "").trim();
    const text = children() || (loose ? href : markdownEscapeText(href));
    if (!href) return text;
    if (text.startsWith("📎 ")) return `[文件:${text.slice(2).trim() || "下载文件"}](${href})`;
    return `[${text}](${href})`;
  }
  if (tag === "pre") {
    const codeEl = el.querySelector("code");
    const lang = normalizeCodeLanguage(readCodeLanguageFromElement(codeEl));
    const code = (el.textContent || "").replace(/\n+$/, "");
    const fence = lang ? `\`\`\`${lang}` : "```";
    return `\n${fence}\n${code}\n\`\`\`\n`;
  }
  if (/^h[1-6]$/.test(tag)) {
    const level = Number.parseInt(tag.slice(1), 10);
    const body = children().trim();
    return `${"#".repeat(level)} ${body}\n\n`;
  }
  if (tag === "li") {
    const parentTag = String(el.parentElement?.tagName || "").toLowerCase();
    const body = Array.from(el.childNodes)
      .map((n) => htmlElementToMarkdown(n, options))
      .join("")
      .replace(/\n{2,}$/g, "\n")
      .trim();
    if (parentTag === "ol") {
      const siblings = Array.from(el.parentElement?.children || []).filter((x) => String(x.tagName || "").toLowerCase() === "li");
      const idx = Math.max(1, siblings.indexOf(el) + 1);
      return `${idx}. ${body}\n`;
    }
    return `- ${body}\n`;
  }
  if (tag === "ul" || tag === "ol") {
    const rows = Array.from(el.children)
      .filter((x) => String(x.tagName || "").toLowerCase() === "li")
      .map((li) => htmlElementToMarkdown(li, options))
      .join("");
    return `${rows}\n`;
  }
  if (tag === "p" || tag === "div") {
    const body = children().trim();
    if (!body) return "\n\n";
    return `${body}\n\n`;
  }
  return children();
}

function notebookDocToMarkdown(doc) {
  if (!doc || !doc.body) return "";
  const clone = doc.body.cloneNode(true);
  clone.querySelectorAll("#note-popup, style, script").forEach((x) => x.remove());
  clone.querySelectorAll("span.note-mark").forEach((span) => {
    const parent = span.parentNode;
    if (!parent) return;
    parent.replaceChild(doc.createTextNode(span.textContent || ""), span);
    parent.normalize();
  });
  let out = Array.from(clone.childNodes).map((n) => htmlElementToMarkdown(n)).join("");
  out = out.replace(/\n{3,}/g, "\n\n").trim();
  return out ? `${out}\n` : "";
}

function getNotebookMarkdownSnapshot() {
  if (notebookEditorInstance && typeof notebookEditorInstance.getValue === "function") {
    try {
      notebookMarkdownCache = sanitizeNotebookMarkdownGarbage(String(notebookEditorInstance.getValue() || ""));
      return notebookMarkdownCache;
    } catch (_) {
      // ignore
    }
  }
  if (currentSourceType === "notebook") {
    return notebookMarkdownCache || "";
  }
  const doc = viewer?.contentDocument;
  if (!doc) return notebookMarkdownCache || "";
  const markdown = sanitizeNotebookMarkdownGarbage(notebookDocToMarkdown(doc));
  notebookMarkdownCache = markdown;
  return markdown;
}

function getNotebookContentJsonSnapshot() {
  if (notebookEditorInstance && typeof notebookEditorInstance.getJson === "function") {
    try {
      notebookContentJsonCache = normalizeNotebookContentJson(notebookEditorInstance.getJson());
      return notebookContentJsonCache;
    } catch (_) {
      // ignore
    }
  }
  return normalizeNotebookContentJson(notebookContentJsonCache);
}

function teardownNotebookEditor() {
  if (notebookSaveTimer) {
    clearTimeout(notebookSaveTimer);
    notebookSaveTimer = null;
  }
  if (notebookEditorInstance && typeof notebookEditorInstance.destroy === "function") {
    try {
      notebookEditorInstance.destroy();
    } catch (_) {
      // ignore
    }
  }
  notebookEditorInstance = null;
  if (notebookLocalDraftTimer) {
    window.clearTimeout(notebookLocalDraftTimer);
    notebookLocalDraftTimer = null;
  }
  notebookContentJsonCache = null;
  notebookSavePending = false;
  notebookSaveTask = null;
  notebookLastSavedMarkdown = "";
  notebookLastSavedContentJsonText = "null";
  if (notebookHost) notebookHost.innerHTML = "";
  setNotebookModeUI(false);
}

async function saveNotebookMarkdownNow(force = false) {
  const markdown = sanitizeNotebookMarkdownGarbage(getNotebookMarkdownSnapshot());
  const contentJson = getNotebookContentJsonSnapshot();
  const contentJsonText = getNotebookContentJsonText(contentJson);
  const hasChanged = markdown !== notebookLastSavedMarkdown || contentJsonText !== notebookLastSavedContentJsonText;
  if (currentSourceType !== "notebook" || !currentNotebookId) return;
  if (notebookSaving) {
    if (force || notebookDirty || hasChanged) notebookSavePending = true;
    if (force && notebookSaveTask) {
      await notebookSaveTask;
    }
    return;
  }
  if (!force && !notebookDirty && !hasChanged) return;
  notebookSaving = true;
  notebookSaveTask = (async () => {
    try {
      const updated = await updateNotebook(currentNotebookId, {
        markdown,
        content_json: contentJson,
      });
      const idx = cachedNotebooks.findIndex((x) => String(x.id) === String(currentNotebookId));
      if (idx >= 0) cachedNotebooks[idx] = updated;
      notebookMarkdownCache = sanitizeNotebookMarkdownGarbage(String(updated?.markdown || markdown || ""));
      notebookContentJsonCache = normalizeNotebookContentJson(updated?.content_json || contentJson);
      notebookLastSavedMarkdown = notebookMarkdownCache;
      notebookLastSavedContentJsonText = getNotebookContentJsonText(notebookContentJsonCache);
      notebookDirty = false;
      notebookSanitizeRepairPending = false;
      clearNotebookLocalDraft(currentNotebookId);
    } catch (err) {
      setStatus(`笔记本保存失败：${err.message || err}`, true);
    } finally {
      notebookSaving = false;
      const needFlush = notebookSavePending;
      notebookSavePending = false;
      if (needFlush) {
        await saveNotebookMarkdownNow(true);
      }
    }
  })();
  await notebookSaveTask;
  if (notebookSaveTask && !notebookSaving) {
    notebookSaveTask = null;
  }
}

function scheduleNotebookAutosave() {
  if (currentSourceType !== "notebook" || !currentNotebookId) return;
  notebookDirty = true;
  if (notebookSaveTimer) clearTimeout(notebookSaveTimer);
  notebookSaveTimer = setTimeout(() => {
    saveNotebookMarkdownNow(false).catch(() => {});
  }, 600);
}

function enableNotebookInlineEditor(doc) {
  if (!doc || !doc.body || currentSourceType !== "notebook") return;

  const styleId = "typora-inline-editor-style";
  let style = doc.getElementById(styleId);
  if (!style) {
    style = doc.createElement("style");
    style.id = styleId;
    style.textContent = `
      body {
        margin: 0 auto;
        max-width: 860px;
        min-height: calc(100vh - 56px);
        padding: 34px 40px 96px;
        background: #fcfcfa;
        color: #2f2f2f;
        font-family: "PingFang SC", "Noto Serif CJK SC", "Source Han Serif SC", serif;
        font-size: 18px;
        line-height: 1.85;
        caret-color: #1b66c9;
      }
      body:focus { outline: none; }
      h1, h2, h3, h4, h5, h6 { line-height: 1.34; margin: 1.02em 0 0.34em; letter-spacing: .01em; }
      h1 { font-size: 2.08em; font-weight: 800; }
      h2 { font-size: 1.62em; font-weight: 760; }
      h3 { font-size: 1.34em; font-weight: 700; }
      p { margin: 0 0 .9em; }
      p:empty::before { content: "\\00a0"; color: transparent; }
      blockquote {
        margin: .7em 0;
        padding: .2em 0 .2em .95em;
        border-left: 3px solid #d9d9d4;
        color: #666;
        background: #f6f6f4;
      }
      ul, ol { margin: .28em 0 1em 1.3em; padding: 0; }
      li { margin: .18em 0; }
      pre {
        margin: .85em 0;
        padding: .86em .95em;
        border: 1px solid #e5e5e0;
        border-radius: 10px;
        background: #f5f6f8;
        overflow: auto;
      }
      pre code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .92em; }
    `;
    doc.head.appendChild(style);
  }

  const setCaret = (el, atStart = false) => {
    const sel = doc.getSelection ? doc.getSelection() : null;
    if (!sel) return;
    const r = doc.createRange();
    r.selectNodeContents(el);
    r.collapse(!!atStart);
    sel.removeAllRanges();
    sel.addRange(r);
  };

  const blockFromNode = (node) => {
    let anchor = node;
    if (anchor?.nodeType === Node.TEXT_NODE) anchor = anchor.parentElement;
    return anchor instanceof Element ? anchor.closest("p, div, h1, h2, h3, h4, h5, h6") : null;
  };

  const ensureParagraph = () => {
    if (!doc.body.firstChild) {
      const p = doc.createElement("p");
      p.innerHTML = "<br/>";
      doc.body.appendChild(p);
    }
  };

  const appendParagraphAfter = (el) => {
    const p = doc.createElement("p");
    p.innerHTML = "<br/>";
    if (el && el.parentNode) {
      if (el.nextSibling) el.parentNode.insertBefore(p, el.nextSibling);
      else el.parentNode.appendChild(p);
    } else {
      doc.body.appendChild(p);
    }
    setCaret(p, true);
  };

  const replaceBlock = (from, to) => {
    from.replaceWith(to);
    return to;
  };

  const transformByMarkdown = (block, allowMarkerOnly = false) => {
    if (!block || !doc.body.contains(block)) return null;
    if (block.closest("#note-popup")) return null;
    const text = String(block.textContent || "").replace(/\u00a0/g, " ").trim();
    if (!text) return null;

    const heading = text.match(/^(#{1,6})(?:\s+(.+))?$/);
    if (heading) {
      const lv = Math.min(6, heading[1].length);
      const content = String(heading[2] || "").trim();
      if (content || allowMarkerOnly) {
        const h = doc.createElement(`h${lv}`);
        if (content) h.textContent = content;
        else h.innerHTML = "<br/>";
        return replaceBlock(block, h);
      }
    }

    const quote = text.match(/^>\s*(.*)$/);
    if (quote && (quote[1] || allowMarkerOnly)) {
      const bq = doc.createElement("blockquote");
      bq.innerHTML = String(quote[1] || "").trim() || "<br/>";
      return replaceBlock(block, bq);
    }

    const ulm = text.match(/^[-*+]\s+(.+)$/);
    if (ulm) {
      const ul = doc.createElement("ul");
      const li = doc.createElement("li");
      li.textContent = String(ulm[1] || "").trim();
      ul.appendChild(li);
      block.replaceWith(ul);
      setCaret(li, false);
      return ul;
    }

    const olm = text.match(/^(\d+)\.\s+(.+)$/);
    if (olm) {
      const ol = doc.createElement("ol");
      const li = doc.createElement("li");
      li.textContent = String(olm[2] || "").trim();
      ol.appendChild(li);
      block.replaceWith(ol);
      setCaret(li, false);
      return ol;
    }

    const fence = text.match(/^```([^\s`]*)$/);
    if (fence) {
      const pre = doc.createElement("pre");
      const code = doc.createElement("code");
      code.innerHTML = "<br/>";
      const lang = normalizeCodeLanguage(fence[1] || "");
      if (lang) {
        code.dataset.lang = lang;
        code.dataset.language = lang;
        code.className = `language-${lang}`;
      }
      pre.appendChild(code);
      return replaceBlock(block, pre);
    }

    return null;
  };

  doc.body.contentEditable = "true";
  doc.body.spellcheck = true;
  doc.body.dataset.notebookEditable = "1";
  ensureParagraph();

  if (!doc.body.dataset.notebookInputBound) {
    doc.body.addEventListener("input", () => {
      scheduleNotebookAutosave();
    });

    doc.body.addEventListener("keydown", (event) => {
      const sel = doc.getSelection ? doc.getSelection() : null;
      if (!sel || !sel.isCollapsed || sel.rangeCount === 0) return;
      const block = blockFromNode(sel.getRangeAt(0).startContainer);
      if (!block) return;

      if (event.key === " ") {
        const raw = String(block.textContent || "").replace(/\u00a0/g, " ").trim();
        if (/^(#{1,6}|>|[-*+]|\d+\.|```[^\s`]*)$/.test(raw)) {
          event.preventDefault();
          const converted = transformByMarkdown(block, true);
          if (converted) {
            setCaret(converted, true);
            scheduleNotebookAutosave();
          }
        }
        return;
      }

      if (event.key === "Enter") {
        const tag = String(block.tagName || "").toLowerCase();
        if (/^h[1-6]$/.test(tag) || tag === "blockquote" || tag === "pre") {
          event.preventDefault();
          appendParagraphAfter(block);
          scheduleNotebookAutosave();
          return;
        }
        const converted = transformByMarkdown(block, false);
        if (converted) {
          event.preventDefault();
          appendParagraphAfter(converted);
          scheduleNotebookAutosave();
        }
      }
    });

    doc.body.dataset.notebookInputBound = "1";
  }
}

function loadTextFormatHistoryStore() {
  if (textFormatHistoryStore) return textFormatHistoryStore;
  try {
    const raw = window.localStorage.getItem("epub_text_format_history");
    const obj = raw ? JSON.parse(raw) : {};
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      textFormatHistoryStore = obj;
      return textFormatHistoryStore;
    }
  } catch (_) {
    // ignore
  }
  textFormatHistoryStore = {};
  return textFormatHistoryStore;
}

function saveTextFormatHistoryStore() {
  if (!textFormatHistoryStore) return;
  window.localStorage.setItem("epub_text_format_history", JSON.stringify(textFormatHistoryStore));
}

function addTextFormatHistory(action, text) {
  if (!currentBookId) return;
  const locator = currentChapterLocator();
  const sourceKey = currentSourceStoreKey();
  const store = loadTextFormatHistoryStore();
  if (!store[currentBookId]) store[currentBookId] = {};
  if (!store[currentBookId][sourceKey] || typeof store[currentBookId][sourceKey] !== "object") {
    store[currentBookId][sourceKey] = {};
  }
  if (!Array.isArray(store[currentBookId][sourceKey][locator])) store[currentBookId][sourceKey][locator] = [];
  const content = String(text || "").trim();
  const row = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    action,
    text: content.slice(0, 120),
    changed_at: new Date().toISOString(),
  };
  store[currentBookId][sourceKey][locator].push(row);
  if (store[currentBookId][sourceKey][locator].length > 300) {
    store[currentBookId][sourceKey][locator] = store[currentBookId][sourceKey][locator].slice(-300);
  }
  saveTextFormatHistoryStore();
}

function getTextFormatHistory(bookId, locator) {
  const store = loadTextFormatHistoryStore();
  const byBook = store[bookId];
  if (!byBook || typeof byBook !== "object") return [];
  const bySource = byBook[currentSourceStoreKey()];
  if (!bySource || typeof bySource !== "object") return [];
  const list = bySource[locator];
  if (!Array.isArray(list)) return [];
  return list;
}

window.addEventListener("error", (event) => {
  setStatus(`前端错误：${event.message}`, true);
});

window.addEventListener("unhandledrejection", (event) => {
  const msg = event.reason?.message || String(event.reason || "unknown");
  setStatus(`前端异常：${msg}`, true);
});

async function api(path, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers = {};
  if (options.body) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(path, {
      ...options,
      headers: { ...headers, ...(options.headers || {}) },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  return null;
}

async function listLibraryBooks() {
  return api("/api/library/books");
}

async function updateLibraryBook(bookId, payload) {
  return api(`/api/library/books/${encodeURIComponent(bookId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

async function deleteLibraryBook(bookId) {
  return api(`/api/library/books/${encodeURIComponent(bookId)}`, {
    method: "DELETE",
  });
}

async function revealLibraryBook(bookId) {
  return api(`/api/library/books/${encodeURIComponent(bookId)}/reveal`, {
    method: "POST",
  });
}

async function getLibraryBookRecord(bookId) {
  return api(`/api/library/books/${encodeURIComponent(bookId)}/record`);
}

async function getLibraryConfig() {
  return api("/api/library/config");
}

async function setLibraryConfig(libraryDir) {
  return api("/api/library/config", {
    method: "POST",
    body: JSON.stringify({ library_dir: libraryDir }),
  });
}

async function getProfile() {
  return api("/api/profile");
}

async function saveProfile(payload) {
  return api("/api/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

async function importLibraryBook(path) {
  return api("/api/library/import", {
    method: "POST",
    body: JSON.stringify({ path }),
  });
}

async function openBookById(bookId) {
  return api("/api/books/open", {
    method: "POST",
    body: JSON.stringify({ book_id: bookId }),
  });
}

async function listNotebooks(bookId) {
  return api(`/api/notebooks?book_id=${encodeURIComponent(bookId)}`);
}

async function createNotebook(payload) {
  return api("/api/notebooks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

async function updateNotebook(notebookId, payload) {
  return api(`/api/notebooks/${encodeURIComponent(notebookId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

async function deleteNotebookById(notebookId) {
  return api(`/api/notebooks/${encodeURIComponent(notebookId)}`, {
    method: "DELETE",
  });
}

async function getNotebookManifest(notebookId) {
  return api(`/api/notebooks/${encodeURIComponent(notebookId)}/manifest`);
}

async function loadReadingProgress(bookId) {
  return api(`/api/books/${encodeURIComponent(bookId)}/progress`);
}

async function saveReadingProgress(bookId, chapterIndex, scrollRatio = null) {
  const ratio = scrollRatio === null ? getViewerScrollRatio() : Math.max(0, Math.min(Number(scrollRatio) || 0, 1));
  return api(`/api/books/${encodeURIComponent(bookId)}/progress`, {
    method: "PUT",
    body: JSON.stringify({ chapter_index: chapterIndex, scroll_ratio: ratio }),
  });
}

function getViewerScrollRatio() {
  try {
    const doc = viewer.contentDocument;
    if (!doc) return 0;
    const scroller = doc.scrollingElement || doc.documentElement || doc.body;
    if (!scroller) return 0;
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    if (max <= 0) return 0;
    return Math.max(0, Math.min(scroller.scrollTop / max, 1));
  } catch (_) {
    return 0;
  }
}

function applyViewerScrollRatio(ratio) {
  try {
    const doc = viewer.contentDocument;
    if (!doc) return;
    const scroller = doc.scrollingElement || doc.documentElement || doc.body;
    if (!scroller) return;
    const r = Math.max(0, Math.min(Number(ratio) || 0, 1));
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    scroller.scrollTop = Math.round(max * r);
  } catch (_) {
    // ignore restore error
  }
}

function scheduleSaveProgress() {
  if (!currentBookId || currentSourceType !== "book" || !manifest || !manifest.chapters || manifest.chapters.length === 0) return;
  if (progressSaveTimer) clearTimeout(progressSaveTimer);
  progressSaveTimer = setTimeout(async () => {
    try {
      await saveReadingProgress(currentBookId, currentChapterIndex);
    } catch (_) {
      // ignore save failure
    }
  }, 280);
}

function normalizeRelPath(path) {
  const raw = String(path || "").replaceAll("\\", "/");
  const out = [];
  raw.split("/").forEach((part) => {
    if (!part || part === ".") return;
    if (part === "..") {
      if (out.length > 0) out.pop();
      return;
    }
    out.push(part);
  });
  return out.join("/");
}

function parseResourceRelFromUrl(urlStr) {
  const marker = `/api/books/${encodeURIComponent(currentContentId)}/resource/`;
  const i = String(urlStr || "").indexOf(marker);
  if (i < 0) return "";
  const relPart = String(urlStr).slice(i + marker.length).split("#")[0];
  return normalizeRelPath(decodeURIComponent(relPart || ""));
}

function chapterIndexByPath(path) {
  const target = normalizeRelPath(path || "");
  if (!target || !manifest?.chapters) return -1;
  const found = manifest.chapters.find((ch) => normalizeRelPath(ch.path || "") === target);
  return found ? found.index : -1;
}

function bindViewerInternalLinkNavigation(doc) {
  if (!doc || !doc.documentElement || doc.documentElement.dataset.internalNavBound === "1") return;
  doc.addEventListener("click", async (event) => {
    const target = eventTargetElement(event.target);
    if (!target) return;
    const link = target.closest("a[href]");
    if (!link) return;
    if (target.closest("#note-popup")) return;

    const href = String(link.getAttribute("href") || "").trim();
    if (!href) return;
    if (/^(javascript:|mailto:|tel:)/i.test(href)) return;
    if (/^https?:\/\//i.test(href)) return;

    let nextUrl;
    try {
      nextUrl = new URL(href, doc.baseURI);
    } catch (_) {
      return;
    }
    const rel = parseResourceRelFromUrl(nextUrl.toString());
    const frag = decodeURIComponent(String(nextUrl.hash || "").replace(/^#/, ""));
    if (!rel) return;
    const idx = chapterIndexByPath(rel);
    if (idx < 0) return;

    event.preventDefault();
    event.stopPropagation();

    if (idx === currentChapterIndex) {
      if (frag) {
        scrollToStructuredFragment(frag);
      }
      return;
    }
    pendingStructuredTocTarget = { title: "", fragment: frag || "" };
    await displayChapter(idx);
  }, true);
  doc.documentElement.dataset.internalNavBound = "1";
}

async function importLibraryByFileBlob(file) {
  const form = new FormData();
  form.append("file", file, file.name || "upload.epub");
  const res = await fetch("/api/library/import-file", { method: "POST", body: form });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

async function importLibraryByDirectoryFiles(files) {
  const list = Array.from(files || []);
  if (list.length === 0) throw new Error("未选择目录文件");
  const form = new FormData();
  let folderName = "imported-folder";
  list.forEach((f, idx) => {
    const rel = f.webkitRelativePath || f.name;
    if (idx === 0 && f.webkitRelativePath && f.webkitRelativePath.includes("/")) {
      folderName = f.webkitRelativePath.split("/")[0] || folderName;
    }
    form.append("files", f, rel);
  });
  form.append("folder_name", folderName);
  const res = await fetch("/api/library/import-folder", { method: "POST", body: form });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

function showLibraryShell() {
  libraryShell.classList.remove("hidden");
  readerHeader.classList.add("hidden");
  readerMain.classList.add("hidden");
  setLibraryTopTab("shelf");
}

function showReaderShell() {
  libraryShell.classList.add("hidden");
  readerHeader.classList.remove("hidden");
  readerMain.classList.remove("hidden");
}

async function loadProfileConfig() {
  try {
    const profile = await getProfile();
    if (profile && typeof profile === "object") {
      userProfile = {
        display_name: String(profile.display_name || "Ragdoll").trim() || "Ragdoll",
        avatar_type: String(profile.avatar_type || "emoji").trim().toLowerCase() === "url" ? "url" : "emoji",
        avatar_value: String(profile.avatar_value || "🐱").trim() || "🐱",
        updated_at: String(profile.updated_at || ""),
      };
    }
  } catch (_) {
    // keep defaults
  }
}

function setActiveSettingsSection(section) {
  activeSettingsSection = section === "record" ? "record" : "account";
  if (profileSectionAccountBtn) profileSectionAccountBtn.classList.toggle("active", activeSettingsSection === "account");
  if (profileSectionRecordBtn) profileSectionRecordBtn.classList.toggle("active", activeSettingsSection === "record");
  if (profileSectionAccount) profileSectionAccount.classList.toggle("hidden", activeSettingsSection !== "account");
  if (profileSectionRecord) profileSectionRecord.classList.toggle("hidden", activeSettingsSection !== "record");
}

function formatBookRecordText(record) {
  if (!record || typeof record !== "object") return "无记录";
  const assets = Array.isArray(record.assets) ? record.assets : [];
  const head = [
    `书籍ID: ${record.book_id || ""}`,
    `书名: ${record.title || record.display_name || ""}`,
    `作者: ${record.author || ""}`,
    `原始导入路径: ${record.source_path || ""}`,
    `书籍目录: ${record.library_book_dir || ""}`,
    `EPUB路径: ${record.library_epub_path || ""}`,
    `内容目录: ${record.content_dir || ""}`,
    `record.js: ${record.record_js_path || ""}`,
    `更新时间: ${formatTime(record.updated_at || "")}`,
  ];
  const assetRows = assets.map((a, idx) => (
    `${idx + 1}. ${a.original_name || a.stored_name || ""}\n`
    + `   hash: ${a.sha1 || ""}\n`
    + `   type: ${a.media_type || ""}\n`
    + `   stored: ${a.storage_path || ""}`
  ));
  return `${head.join("\n")}\n\n附件(${assets.length}):\n${assetRows.join("\n\n") || "无"}`;
}

function fillRecordBookSelect() {
  if (!recordBookSelect) return;
  recordBookSelect.innerHTML = "";
  const list = Array.isArray(cachedLibraryBooks) ? cachedLibraryBooks : [];
  if (list.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "暂无图书";
    recordBookSelect.appendChild(opt);
    return;
  }
  list.forEach((b) => {
    const opt = document.createElement("option");
    opt.value = String(b.book_id || "");
    opt.textContent = String(b.title || b.display_name || b.book_id || "未命名书籍");
    if (currentBookId && String(currentBookId) === String(b.book_id)) opt.selected = true;
    recordBookSelect.appendChild(opt);
  });
}

async function loadAndRenderBookRecord() {
  if (!recordViewer || !recordBookSelect) return;
  const bookId = String(recordBookSelect.value || "").trim();
  if (!bookId) {
    recordViewer.textContent = "请选择图书查看 record.js 内容";
    return;
  }
  recordViewer.textContent = "正在加载记录...";
  try {
    const record = await getLibraryBookRecord(bookId);
    recordViewer.textContent = formatBookRecordText(record);
  } catch (err) {
    recordViewer.textContent = `加载记录失败：${err?.message || err}`;
  }
}

async function openProfileModal() {
  if (!profileModal) return;
  setLibraryTopTab("settings");
  setActiveSettingsSection(activeSettingsSection || "account");
  if (profileNameInput) profileNameInput.value = getProfileDisplayName();
  const currentType = getProfileAvatarType();
  pendingAvatarFileDataUrl = "";
  if (profileAvatarModeSelect) profileAvatarModeSelect.value = currentType;
  if (profileAvatarInput) profileAvatarInput.value = currentType === "emoji" ? getProfileAvatar() : "";
  if (profileAvatarUrlInput) profileAvatarUrlInput.value = currentType === "url" ? getProfileAvatar() : "";
  if (profileAvatarFileInput) profileAvatarFileInput.value = "";
  if (profileAvatarFileHint) profileAvatarFileHint.textContent = "";
  updateProfileFormMode();
  fillRecordBookSelect();
  if (activeSettingsSection === "record") {
    await loadAndRenderBookRecord();
  } else if (recordViewer) {
    recordViewer.textContent = "请选择图书查看 record.js 内容";
  }
  profileModal.classList.remove("hidden");
}

function closeProfileModal() {
  if (!profileModal) return;
  profileModal.classList.add("hidden");
  setLibraryTopTab("shelf");
}

function colorFromBookId(bookId) {
  let hash = 0;
  const text = String(bookId || "");
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }
  const hue = Math.abs(hash) % 360;
  return `linear-gradient(145deg, hsl(${hue}, 68%, 46%), hsl(${(hue + 30) % 360}, 65%, 36%))`;
}

function loadCategories() {
  try {
    const raw = window.localStorage.getItem("epub_categories");
    const rows = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(rows)) return ["全部"];
    const uniq = Array.from(new Set(rows.map((x) => String(x || "").trim()).filter(Boolean)));
    return ["全部", ...uniq.filter((x) => x !== "全部")];
  } catch (_) {
    return ["全部"];
  }
}

function saveCategories() {
  const rows = libraryCategories.filter((x) => x && x !== "全部");
  window.localStorage.setItem("epub_categories", JSON.stringify(rows));
}

function loadBookCategoryMap() {
  try {
    const raw = window.localStorage.getItem("epub_book_category_map");
    const obj = raw ? JSON.parse(raw) : {};
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
    return obj;
  } catch (_) {
    return {};
  }
}

function saveBookCategoryMap() {
  window.localStorage.setItem("epub_book_category_map", JSON.stringify(bookCategoryMap || {}));
}

function loadBookMetaOverrides() {
  try {
    const raw = window.localStorage.getItem("epub_book_meta_overrides");
    const obj = raw ? JSON.parse(raw) : {};
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
    return obj;
  } catch (_) {
    return {};
  }
}

function saveBookMetaOverrides() {
  window.localStorage.setItem("epub_book_meta_overrides", JSON.stringify(bookMetaOverrides || {}));
}

function getBookMetaView(book) {
  const override = bookMetaOverrides?.[book.book_id] || {};
  const title = String(override.title || book.title || book.display_name || "未命名书籍");
  const author = String(override.author || book.author || "").trim();
  const coverUrl = String(override.cover_url || book.cover_url || "").trim();
  return { title, author, coverUrl };
}

function removeBookLocalMeta(bookId) {
  if (!bookId) return;
  if (bookMetaOverrides && Object.prototype.hasOwnProperty.call(bookMetaOverrides, bookId)) {
    delete bookMetaOverrides[bookId];
    saveBookMetaOverrides();
  }
}

function getBookById(bookId) {
  return (cachedLibraryBooks || []).find((b) => b.book_id === bookId) || null;
}

function getBookCategory(bookId) {
  const val = bookCategoryMap?.[bookId];
  if (!val || !libraryCategories.includes(val)) return "全部";
  return val;
}

function setBookCategory(bookId, category) {
  if (!bookId) return;
  if (!category || category === "全部") {
    delete bookCategoryMap[bookId];
  } else {
    bookCategoryMap[bookId] = category;
  }
  saveBookCategoryMap();
}

function getVisibleBookCards() {
  return Array.from(libraryGrid.querySelectorAll(".book-card"));
}

function getVisibleBookIdOrder() {
  return getVisibleBookCards().map((card) => card.dataset.bookId || "").filter(Boolean);
}

function applySelectionStyles() {
  libraryGrid.querySelectorAll(".book-card").forEach((card) => {
    const id = card.dataset.bookId || "";
    const selected = !!id && selectedBookIds.has(id);
    card.classList.toggle("selected", selected);
    card.draggable = selected;
  });
}

function selectOnly(bookId) {
  selectedBookIds.clear();
  if (bookId) {
    selectedBookIds.add(bookId);
    lastSelectedBookId = bookId;
  }
  applySelectionStyles();
}

function toggleSelect(bookId) {
  if (!bookId) return;
  if (selectedBookIds.has(bookId)) selectedBookIds.delete(bookId);
  else selectedBookIds.add(bookId);
  lastSelectedBookId = bookId;
  applySelectionStyles();
}

function selectRangeTo(bookId) {
  const order = getVisibleBookIdOrder();
  if (!bookId || order.length === 0) return;
  const end = order.indexOf(bookId);
  if (end < 0) return;
  const startId = lastSelectedBookId && order.includes(lastSelectedBookId) ? lastSelectedBookId : bookId;
  const start = order.indexOf(startId);
  const [a, b] = start <= end ? [start, end] : [end, start];
  for (let i = a; i <= b; i += 1) {
    selectedBookIds.add(order[i]);
  }
  lastSelectedBookId = bookId;
  applySelectionStyles();
}

function makeDragPreview(count) {
  const el = document.createElement("div");
  el.style.position = "fixed";
  el.style.left = "-9999px";
  el.style.top = "-9999px";
  el.style.width = "86px";
  el.style.height = "116px";
  el.style.pointerEvents = "none";

  const c1 = document.createElement("div");
  c1.style.position = "absolute";
  c1.style.inset = "0";
  c1.style.borderRadius = "8px";
  c1.style.background = "linear-gradient(145deg,#2397cb,#176fa9)";
  c1.style.border = "1px solid rgba(0,0,0,0.15)";
  c1.style.boxShadow = "0 8px 20px rgba(0,0,0,0.25)";

  const c2 = document.createElement("div");
  c2.style.position = "absolute";
  c2.style.left = "7px";
  c2.style.top = "7px";
  c2.style.right = "-7px";
  c2.style.bottom = "-7px";
  c2.style.borderRadius = "8px";
  c2.style.background = "linear-gradient(145deg,#2db0e5,#2a7fc9)";
  c2.style.opacity = "0.8";
  c2.style.border = "1px solid rgba(0,0,0,0.12)";

  const badge = document.createElement("div");
  badge.textContent = `${count} 本`;
  badge.style.position = "absolute";
  badge.style.right = "-10px";
  badge.style.top = "-10px";
  badge.style.padding = "3px 8px";
  badge.style.borderRadius = "999px";
  badge.style.background = "#111";
  badge.style.color = "#fff";
  badge.style.fontSize = "12px";
  badge.style.fontWeight = "700";

  el.appendChild(c2);
  el.appendChild(c1);
  el.appendChild(badge);
  document.body.appendChild(el);
  return el;
}

function hideCategoryContextMenu() {
  categoryContextMenu.classList.add("hidden");
  contextCategoryName = "";
}

function hideBookContextMenu() {
  bookContextMenu.classList.add("hidden");
  contextBookId = "";
}

function showCategoryContextMenu(name, x, y) {
  contextCategoryName = name;
  categoryContextMenu.classList.remove("hidden");
  const menuWidth = 140;
  const menuHeight = 96;
  const left = Math.min(x, window.innerWidth - menuWidth - 8);
  const top = Math.min(y, window.innerHeight - menuHeight - 8);
  categoryContextMenu.style.left = `${Math.max(8, left)}px`;
  categoryContextMenu.style.top = `${Math.max(8, top)}px`;
}

function showBookContextMenu(bookId, x, y) {
  const book = getBookById(bookId);
  if (!book) return;
  contextBookId = bookId;
  const view = getBookMetaView(book);
  const targets = selectedBookIds.has(bookId) ? Array.from(selectedBookIds) : [bookId];
  const multi = targets.length > 1;

  const categoryButtons = libraryCategories
    .filter((name) => name !== "全部")
    .map((name) => `<button type="button" data-action="move" data-category="${escapeHtml(name)}">${escapeHtml(name)}</button>`)
    .join("");

  bookContextMenu.innerHTML = `
    <div class="context-title">${escapeHtml(view.title)}${multi ? `（${targets.length}本）` : ""}</div>
    <button type="button" data-action="rename">重命名</button>
    <button type="button" data-action="author">作者编辑</button>
    <button type="button" data-action="cover">封面更改</button>
    <div class="context-sep"></div>
    <div class="context-submenu-wrap">
      <button type="button" class="with-submenu">添加到</button>
      <div class="context-submenu">
        <button type="button" data-action="move" data-category="全部">未分类</button>
        ${categoryButtons || '<div class="context-title">暂无分类</div>'}
      </div>
    </div>
    <div class="context-sep"></div>
    <button type="button" data-action="reveal">在 Finder 中显示</button>
    <button type="button" data-action="delete" class="danger">删除</button>
  `;
  bookContextMenu.classList.remove("hidden");
  const menuWidth = bookContextMenu.offsetWidth || 230;
  const menuHeight = bookContextMenu.offsetHeight || 320;
  const left = Math.min(x, window.innerWidth - menuWidth - 8);
  const top = Math.min(y, window.innerHeight - menuHeight - 8);
  bookContextMenu.style.left = `${Math.max(8, left)}px`;
  bookContextMenu.style.top = `${Math.max(8, top)}px`;
}

function renderCategoryList() {
  libraryCategoryList.innerHTML = "";
  libraryCategories.forEach((name) => {
    const li = document.createElement("li");
    li.textContent = name;
    if (name === activeCategory) li.classList.add("active");
    li.dataset.category = name;
    libraryCategoryList.appendChild(li);
  });
}

function renderLibraryGrid(books) {
  const keyword = (librarySearchInput.value || "").trim().toLowerCase();
  const filtered = (books || [])
    .filter((b) => {
      const view = getBookMetaView(b);
      const title = String(view.title || "");
      const author = String(view.author || "");
      return title.toLowerCase().includes(keyword) || author.toLowerCase().includes(keyword);
    })
    .filter((b) => {
      if (activeCategory === "全部") return true;
      return getBookCategory(b.book_id) === activeCategory;
    });
  libraryBookCount.textContent = `共${filtered.length}本`;
  libraryGrid.innerHTML = "";
  if (filtered.length === 0) {
    libraryGrid.innerHTML = '<div class="note-meta">书库为空，点击右上角“导入书籍”。</div>';
    return;
  }
  filtered.forEach((book) => {
    const view = getBookMetaView(book);
    const card = document.createElement("article");
    card.className = "book-card";
    card.dataset.bookId = book.book_id;
    card.draggable = selectedBookIds.has(book.book_id);
    const title = view.title;
    const author = view.author;
    const prefix = title.slice(0, 2);
    const coverUrl = view.coverUrl;
    const coverHtml = coverUrl
      ? `<img class="book-cover-image" src="${coverUrl}" alt="${title}" loading="lazy" />`
      : `<div class="book-cover" style="background:${colorFromBookId(book.book_id)}">${prefix}</div>`;
    card.innerHTML = `
      ${coverHtml}
      <div class="book-title">${title}</div>
      <div class="book-meta">分类：${getBookCategory(book.book_id)}</div>
      <div class="book-meta">${author || "未知作者"}</div>
      <div class="book-meta">更新：${formatTime(book.updated_at)}</div>
    `;
    const img = card.querySelector(".book-cover-image");
    if (img) {
      img.addEventListener("error", () => {
        img.outerHTML = `<div class="book-cover" style="background:${colorFromBookId(book.book_id)}">${prefix}</div>`;
      });
    }
    libraryGrid.appendChild(card);
  });
  applySelectionStyles();
}

async function refreshLibraryView() {
  const cfg = await getLibraryConfig();
  libraryRootMeta.textContent = `当前书库目录：${cfg.library_dir}`;
  const books = await listLibraryBooks();
  cachedLibraryBooks = books || [];
  if (!bookCategoryMap || Object.keys(bookCategoryMap).length === 0) {
    bookCategoryMap = loadBookCategoryMap();
  }
  if (libraryCategories.length === 0) {
    libraryCategories = loadCategories();
    if (!libraryCategories.includes(activeCategory)) {
      activeCategory = "全部";
    }
  }
  if (!bookMetaOverrides || Object.keys(bookMetaOverrides).length === 0) {
    bookMetaOverrides = loadBookMetaOverrides();
  }
  renderCategoryList();
  fillLibrarySelect(cachedLibraryBooks);
  renderLibraryGrid(cachedLibraryBooks);
}

function fillLibrarySelect(books) {
  librarySelect.innerHTML = "";
  if (!books || books.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "书库为空，请先导入";
    librarySelect.appendChild(opt);
    return;
  }
  books.forEach((book) => {
    const opt = document.createElement("option");
    opt.value = book.book_id;
    opt.textContent = book.title || book.display_name;
    if (book.book_id === currentBookId) opt.selected = true;
    librarySelect.appendChild(opt);
  });
}

function fillNotebookSelect() {
  if (!notebookSelect) return;
  notebookSelect.innerHTML = "";
  const epubOpt = document.createElement("option");
  epubOpt.value = "__book__";
  epubOpt.textContent = "EPUB 正文";
  if (currentSourceType !== "notebook") epubOpt.selected = true;
  notebookSelect.appendChild(epubOpt);
  cachedNotebooks.forEach((nb) => {
    const opt = document.createElement("option");
    opt.value = String(nb.id);
    opt.textContent = `📝 ${nb.name}`;
    if (currentSourceType === "notebook" && String(currentNotebookId) === String(nb.id)) {
      opt.selected = true;
    }
    notebookSelect.appendChild(opt);
  });
  const hasNotebook = currentSourceType === "notebook" && !!currentNotebookId;
  if (editNotebookBtn) editNotebookBtn.disabled = !hasNotebook;
  if (deleteNotebookBtn) deleteNotebookBtn.disabled = !hasNotebook;
}

async function refreshNotebookList(keepSelection = true) {
  if (!currentBookId) {
    cachedNotebooks = [];
    fillNotebookSelect();
    return;
  }
  const rows = await listNotebooks(currentBookId).catch(() => []);
  cachedNotebooks = Array.isArray(rows) ? rows : [];
  if (
    keepSelection
    && currentSourceType === "notebook"
    && currentNotebookId
    && !cachedNotebooks.some((x) => String(x.id) === String(currentNotebookId))
  ) {
    currentNotebookId = null;
    currentSourceType = "book";
    currentSourceId = currentBookId;
  }
  fillNotebookSelect();
}

async function openNotebookView(notebookId) {
  if (currentSourceType === "notebook" && currentNotebookId) {
    await saveNotebookMarkdownNow(true);
  }
  const nb = cachedNotebooks.find((x) => String(x.id) === String(notebookId));
  if (!nb) throw new Error("笔记本不存在");
  manifest = await getNotebookManifest(notebookId);
  currentContentId = `notebook-${notebookId}`;
  currentSourceType = "notebook";
  currentNotebookId = Number.parseInt(String(notebookId), 10);
  currentSourceId = String(notebookId);
  tocFolderOpen.clear();
  suppressChapterSelectChange = true;
  try {
    chapterSelect.innerHTML = "";
    manifest.chapters.forEach((ch) => {
      const opt = document.createElement("option");
      opt.value = String(ch.index);
      opt.textContent = `${ch.index + 1}. ${ch.title}`;
      chapterSelect.appendChild(opt);
    });
    currentChapterIndex = 0;
    renderToc();
    await displayChapter(0, { persistProgress: false });
    await loadAnnotations();
  } finally {
    suppressChapterSelectChange = false;
    fillNotebookSelect();
  }
}

async function switchToBookSource(options = {}) {
  const skipNotebookSave = !!(options && options.skipNotebookSave);
  if (currentSourceType === "notebook" && currentNotebookId) {
    if (!skipNotebookSave) {
      await saveNotebookMarkdownNow(true);
    }
    teardownNotebookEditor();
  }
  if (!currentBookId) return;
  currentContentId = currentBookId;
  currentSourceType = "book";
  currentNotebookId = null;
  currentSourceId = currentBookId;
  manifest = await api(`/api/books/${currentBookId}/manifest`);
  tocFolderOpen.clear();
  suppressChapterSelectChange = true;
  try {
    chapterSelect.innerHTML = "";
    manifest.chapters.forEach((ch) => {
      const opt = document.createElement("option");
      opt.value = String(ch.index);
      opt.textContent = `${ch.index + 1}. ${ch.title}`;
      chapterSelect.appendChild(opt);
    });
    currentChapterIndex = 0;
    try {
      const progress = await loadReadingProgress(currentBookId);
      if (progress && Number.isFinite(progress.chapter_index)) {
        currentChapterIndex = Math.max(0, Math.min(progress.chapter_index, Math.max(0, manifest.chapters.length - 1)));
      }
      pendingRestoreRatio = progress && Number.isFinite(progress.scroll_ratio) ? progress.scroll_ratio : 0;
    } catch (_) {
      pendingRestoreRatio = 0;
    }
    renderToc();
    await displayChapter(currentChapterIndex, { persistProgress: false });
    await loadAnnotations();
  } finally {
    suppressChapterSelectChange = false;
    fillNotebookSelect();
  }
}

function setTocOpened(opened) {
  if (currentSourceType === "notebook") {
    tocOpened = false;
    tocPanel.classList.add("hidden");
    mainLayout.classList.remove("toc-open");
    tocToggleBtn.textContent = "目录";
    return;
  }
  tocOpened = opened;
  tocPanel.classList.toggle("hidden", !opened);
  mainLayout.classList.toggle("toc-open", opened);
  tocToggleBtn.textContent = opened ? "收起目录" : "目录";
}

function updateTocModeButtons() {
  tocStructuredBtn.classList.toggle("active", tocMode === "structured");
  tocFileBtn.classList.toggle("active", tocMode === "file");
}

function setTocMode(mode) {
  tocMode = mode === "file" ? "file" : "structured";
  updateTocModeButtons();
  renderToc();
}

function setAllTocFolders(opened) {
  const detailsList = tocTree.querySelectorAll("details");
  if (detailsList.length === 0) return;
  detailsList.forEach((details) => {
    if (!(details instanceof HTMLDetailsElement)) return;
    details.open = opened;
  });
  if (opened) {
    detailsList.forEach((details) => {
      const key = details.dataset.folderKey || "";
      if (key) tocFolderOpen.add(key);
    });
    return;
  }
  tocFolderOpen.clear();
}

function buildTocTree(chapters) {
  const root = { folders: new Map(), chapters: [] };
  chapters.forEach((chapter) => {
    const parts = String(chapter.path || "").split("/").filter(Boolean);
    const dirs = parts.slice(0, -1);
    let node = root;
    const keyParts = [];
    dirs.forEach((dir) => {
      keyParts.push(dir);
      const key = keyParts.join("/");
      if (!node.folders.has(dir)) {
        node.folders.set(dir, { key, name: dir, folders: new Map(), chapters: [] });
      }
      node = node.folders.get(dir);
    });
    node.chapters.push(chapter);
  });
  return root;
}

function appendTocChapterButtons(chapters, host) {
  chapters.forEach((chapter) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toc-chapter-btn";
    btn.dataset.index = String(chapter.index);
    btn.textContent = `${chapter.index + 1}. ${chapter.title}`;
    li.appendChild(btn);
    host.appendChild(li);
  });
}

function renderFileTocNode(node, host, depth = 0) {
  const findFirstChapterIndex = (treeNode) => {
    if (!treeNode) return null;
    if (Array.isArray(treeNode.chapters) && treeNode.chapters.length > 0) {
      return treeNode.chapters[0].index;
    }
    const folders = treeNode.folders instanceof Map ? Array.from(treeNode.folders.values()) : [];
    for (let i = 0; i < folders.length; i += 1) {
      const idx = findFirstChapterIndex(folders[i]);
      if (Number.isInteger(idx)) return idx;
    }
    return null;
  };

  node.folders.forEach((folder) => {
    const li = document.createElement("li");
    li.className = "toc-folder";

    const details = document.createElement("details");
    const shouldOpen = tocFolderOpen.has(folder.key) || depth === 0;
    details.open = shouldOpen;
    details.dataset.folderKey = folder.key;
    if (shouldOpen) tocFolderOpen.add(folder.key);

    details.addEventListener("toggle", () => {
      if (details.open) tocFolderOpen.add(folder.key);
      else tocFolderOpen.delete(folder.key);
    });

    const summary = document.createElement("summary");
    summary.className = "toc-file-summary";
    const firstIdx = findFirstChapterIndex(folder);
    if (Number.isInteger(firstIdx)) {
      summary.dataset.index = String(firstIdx);
    }
    const label = document.createElement("span");
    label.className = "toc-summary-label";
    label.textContent = folder.name;
    summary.appendChild(label);
    details.appendChild(summary);

    const body = document.createElement("div");
    body.className = "toc-folder-body";
    const inner = document.createElement("ul");
    inner.className = "toc-list";
    renderFileTocNode(folder, inner, depth + 1);
    appendTocChapterButtons(folder.chapters, inner);
    body.appendChild(inner);
    details.appendChild(body);

    li.appendChild(details);
    host.appendChild(li);
  });
}

function expandFileTocToChapter(index) {
  const chapter = manifest?.chapters?.[index];
  if (!chapter) return;
  const parts = String(chapter.path || "").split("/").filter(Boolean).slice(0, -1);
  const keyParts = [];
  parts.forEach((part) => {
    keyParts.push(part);
    tocFolderOpen.add(keyParts.join("/"));
  });
}

function updateTocActiveState() {
  tocTree.querySelectorAll(".toc-chapter-btn, .toc-structured-line, .toc-structured-summary, .toc-file-summary").forEach((btn) => {
    const idx = Number.parseInt(btn.dataset.index || "", 10);
    btn.classList.toggle("active", idx === currentChapterIndex);
  });
}

function normalizeTocText(text) {
  return String(text || "")
    .replace(/\s+/g, "")
    .replace(/[^0-9a-zA-Z\u4e00-\u9fa5]+/g, "")
    .trim()
    .toLowerCase();
}

function findStructuredHeadingAnchor(doc, title) {
  if (!doc || !doc.body) return null;
  const target = normalizeTocText(title);
  if (!target) return null;
  const candidates = Array.from(doc.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,div,li,span,strong,b"));
  let best = null;
  let bestScore = -1;
  let bestLen = Number.POSITIVE_INFINITY;
  for (const el of candidates) {
    if (!(el instanceof Element)) continue;
    if (el.closest("#note-popup")) continue;
    const raw = String(el.textContent || "").trim();
    if (!raw || raw.length > 1000) continue;
    const normalized = normalizeTocText(raw);
    if (!normalized) continue;
    let score = 0;
    if (normalized === target) score = 1000;
    else if (normalized.startsWith(target) && target.length >= 3) score = 850;
    else if (target.startsWith(normalized) && normalized.length >= 3) score = 760;
    else if (normalized.includes(target) && target.length >= 3) score = 700;
    else if (target.includes(normalized) && normalized.length >= 3) score = 500;
    if (score <= 0) continue;
    if (score > bestScore || (score === bestScore && raw.length < bestLen)) {
      best = el;
      bestScore = score;
      bestLen = raw.length;
    }
  }
  if (best) return best;

  // Fallback: full text-node scan for documents where heading is embedded in long paragraph containers.
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const text = String(node.nodeValue || "").trim();
    const normalized = normalizeTocText(text);
    if (normalized && normalized.includes(target)) {
      const parent = node.parentElement;
      if (parent) {
        return parent.closest("h1,h2,h3,h4,h5,h6,p,div,li,section,article,blockquote") || parent;
      }
    }
    node = walker.nextNode();
  }
  return null;
}

function scrollToStructuredHeading(title) {
  const doc = viewer?.contentDocument;
  const anchor = findStructuredHeadingAnchor(doc, title);
  if (!anchor) return false;
  anchor.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}

function scrollToStructuredFragment(fragment) {
  const doc = viewer?.contentDocument;
  if (!doc) return false;
  const raw = String(fragment || "").trim();
  if (!raw) return false;
  let frag = raw;
  try {
    frag = decodeURIComponent(raw);
  } catch (_) {
    frag = raw;
  }
  let target = doc.getElementById(frag);
  if (!target) {
    const esc = String(frag).replaceAll("\\", "\\\\").replaceAll('"', '\\"');
    try {
      target = doc.querySelector(`[name="${esc}"]`);
    } catch (_) {
      target = null;
    }
  }
  if (!target) return false;
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}

async function openStructuredTocTarget(chapterIndex, title, fragment = "") {
  const idx = Number.isFinite(chapterIndex) ? chapterIndex : 0;
  const headingTitle = String(title || "").trim();
  const headingFragment = String(fragment || "").trim();
  if (idx !== currentChapterIndex) {
    pendingStructuredTocTarget = { title: headingTitle, fragment: headingFragment };
    await displayChapter(idx);
    return;
  }
  if (headingFragment && scrollToStructuredFragment(headingFragment)) return;
  if (headingTitle && scrollToStructuredHeading(headingTitle)) return;
  if (headingTitle) setStatus(`未在当前页定位到标题：${headingTitle}`, true);
}

function nodeContainsChapter(node, chapterIndex) {
  if (node.chapter_index === chapterIndex) return true;
  const children = node.children || [];
  for (let i = 0; i < children.length; i += 1) {
    if (nodeContainsChapter(children[i], chapterIndex)) return true;
  }
  return false;
}

function findFirstStructuredChapterIndex(node) {
  if (!node) return null;
  if (Number.isInteger(node.chapter_index)) return node.chapter_index;
  const children = node.children || [];
  for (let i = 0; i < children.length; i += 1) {
    const idx = findFirstStructuredChapterIndex(children[i]);
    if (Number.isInteger(idx)) return idx;
  }
  return null;
}

function isStructuredSelfMirrorChild(parent, child) {
  if (!parent || !child) return false;
  const pTitle = normalizeTocText(parent.title || "");
  const cTitle = normalizeTocText(child.title || "");
  if (!pTitle || !cTitle || pTitle !== cTitle) return false;
  const pIdx = Number.isInteger(parent.chapter_index) ? parent.chapter_index : null;
  const cIdx = Number.isInteger(child.chapter_index) ? child.chapter_index : null;
  if (pIdx === null || cIdx === null || pIdx !== cIdx) return false;
  const pPath = normalizeRelPath(parent.path || "");
  const cPath = normalizeRelPath(child.path || "");
  if (pPath && cPath && pPath !== cPath) return false;
  return true;
}

function renderStructuredTocNode(node, host, keyPrefix = "") {
  const childrenRaw = node.children || [];
  const children = childrenRaw.filter((child) => !isStructuredSelfMirrorChild(node, child));
  const key = `${keyPrefix}/${node.title}`.replace(/^\/+/, "");

  if (children.length > 0) {
    const li = document.createElement("li");
    li.className = "toc-folder";
    const details = document.createElement("details");
    const shouldOpen = tocFolderOpen.has(key) || nodeContainsChapter(node, currentChapterIndex);
    details.open = shouldOpen;
    details.dataset.folderKey = key;
    if (shouldOpen) tocFolderOpen.add(key);
    details.addEventListener("toggle", () => {
      if (details.open) tocFolderOpen.add(key);
      else tocFolderOpen.delete(key);
    });
    const summary = document.createElement("summary");
    summary.className = "toc-structured-summary";
    const targetIndex = Number.isInteger(node.chapter_index)
      ? node.chapter_index
      : findFirstStructuredChapterIndex(node);
    if (Number.isInteger(targetIndex)) {
      summary.dataset.index = String(targetIndex);
      summary.dataset.tocTitle = String(node.title || "");
      summary.dataset.tocFragment = String(node.fragment || "");
    }
    const label = document.createElement("span");
    label.className = "toc-summary-label";
    label.textContent = node.title;
    summary.appendChild(label);
    details.appendChild(summary);

    const body = document.createElement("div");
    body.className = "toc-folder-body";
    const inner = document.createElement("ul");
    inner.className = "toc-list";

    children.forEach((child) => renderStructuredTocNode(child, inner, key));
    body.appendChild(inner);
    details.appendChild(body);
    li.appendChild(details);
    host.appendChild(li);
    return;
  }

  const li = document.createElement("li");
  if (Number.isInteger(node.chapter_index)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toc-structured-line";
    btn.dataset.index = String(node.chapter_index);
    btn.dataset.tocTitle = String(node.title || "");
    btn.dataset.tocFragment = String(node.fragment || "");
    btn.textContent = node.title;
    li.appendChild(btn);
  } else {
    const text = document.createElement("div");
    text.className = "note-meta";
    text.textContent = node.title;
    li.appendChild(text);
  }
  host.appendChild(li);
}

function renderToc() {
  tocTree.innerHTML = "";
  tocTree.dataset.mode = tocMode;
  const chapters = manifest?.chapters || [];
  if (chapters.length === 0) {
    tocTree.innerHTML = '<div class="note-meta">暂无目录</div>';
    return;
  }

  if (tocMode === "structured" && Array.isArray(manifest?.toc_tree) && manifest.toc_tree.length > 0) {
    const ul = document.createElement("ul");
    ul.className = "toc-list";
    manifest.toc_tree.forEach((node) => renderStructuredTocNode(node, ul, ""));
    tocTree.appendChild(ul);
  } else {
    const root = buildTocTree(chapters);
    const ul = document.createElement("ul");
    ul.className = "toc-list";
    renderFileTocNode(root, ul, 0);
    appendTocChapterButtons(root.chapters, ul);
    tocTree.appendChild(ul);
  }
  updateTocActiveState();
}

async function loadComments(annotationId, force = false) {
  if (!force && commentStore.has(annotationId)) {
    return commentStore.get(annotationId) || [];
  }
  const rows = (await api(`/api/annotations/${annotationId}/comments`)) || [];
  commentStore.set(annotationId, rows);
  return rows;
}

async function createComment(annotationId, content) {
  const row = await api(`/api/annotations/${annotationId}/comments`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
  commentStore.delete(annotationId);
  return row;
}

async function updateComment(commentId, content) {
  return api(`/api/comments/${commentId}`, {
    method: "PATCH",
    body: JSON.stringify({ content }),
  });
}

async function deleteComment(commentId) {
  return api(`/api/comments/${commentId}`, { method: "DELETE" });
}

async function loadCommentHistory(commentId) {
  return api(`/api/comments/${commentId}/history`);
}

async function loadPageHistory() {
  if (!currentBookId) return [];
  const locator = currentChapterLocator();
  const st = currentAnnotationSourceType();
  const sid = currentAnnotationSourceId();
  return api(
    `/api/page-history?book_id=${encodeURIComponent(currentBookId)}&locator=${encodeURIComponent(locator)}&source_type=${encodeURIComponent(st)}&source_id=${encodeURIComponent(sid)}`
  );
}

function buildPageHistoryPreviousMap(rows) {
  const groups = new Map();
  rows
    .filter((r) => r && r.__kind === "annotation")
    .forEach((r) => {
      const kind = isNotebookHistoryRow(r) ? "nb" : "ann";
      const key = `${kind}:${String(r.annotation_id || "")}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    });
  const prevMap = new Map();
  groups.forEach((list) => {
    list.sort((a, b) => {
      const av = Number.parseInt(String(a.version_no || "0"), 10) || 0;
      const bv = Number.parseInt(String(b.version_no || "0"), 10) || 0;
      if (bv !== av) return bv - av;
      return String(b.changed_at || "").localeCompare(String(a.changed_at || ""));
    });
    for (let i = 0; i < list.length; i += 1) {
      prevMap.set(list[i], list[i + 1] || null);
    }
  });
  return prevMap;
}

function clipTextForDiffLines(text, maxLines = 120) {
  const src = String(text || "").replace(/\r\n?/g, "\n");
  const lines = src.split("\n");
  if (lines.length <= maxLines) return lines;
  const clipped = lines.slice(0, maxLines);
  clipped.push(`...（内容过长，已截断 ${lines.length - maxLines} 行）`);
  return clipped;
}

function buildDiffRows(oldText, newText) {
  const oldRaw = String(oldText || "");
  const newRaw = String(newText || "");
  const hardLimit = 12000;
  if (oldRaw.length + newRaw.length > hardLimit) {
    return [
      { type: "skip", oldNo: null, newNo: null, text: "内容过长，已切换为摘要模式" },
      { type: "del", oldNo: 1, newNo: null, text: oldRaw.slice(0, 180) || "(空)" },
      { type: "add", oldNo: null, newNo: 1, text: newRaw.slice(0, 180) || "(空)" },
    ];
  }
  const oldLines = clipTextForDiffLines(oldText);
  const newLines = clipTextForDiffLines(newText);
  const m = oldLines.length;
  const n = newLines.length;
  const rows = [];
  const maxLen = Math.max(m, n);
  for (let i = 0; i < maxLen; i += 1) {
    const oldLine = i < m ? oldLines[i] : null;
    const newLine = i < n ? newLines[i] : null;
    const oldNo = oldLine === null ? null : i + 1;
    const newNo = newLine === null ? null : i + 1;
    if (oldLine === newLine) {
      rows.push({ type: "ctx", oldNo, newNo, text: oldLine || "" });
      continue;
    }
    if (oldLine !== null) rows.push({ type: "del", oldNo, newNo: null, text: oldLine });
    if (newLine !== null) rows.push({ type: "add", oldNo: null, newNo, text: newLine });
  }

  const maxRows = 140;
  if (rows.length <= maxRows) return rows;
  const keep = Math.floor(maxRows / 2);
  const head = rows.slice(0, keep);
  const tail = rows.slice(rows.length - keep);
  const omitted = rows.length - head.length - tail.length;
  return [
    ...head,
    { type: "skip", oldNo: null, newNo: null, text: `... 中间省略 ${omitted} 行 ...` },
    ...tail,
  ];
}

function renderHistoryDiffHtml(oldText, newText) {
  const rows = buildDiffRows(oldText, newText);
  if (rows.length === 0) {
    return `<div class="history-diff-empty">无可比较内容</div>`;
  }
  return `
    <div class="history-code-diff">
      ${rows.map((row) => {
    const oldNo = row.oldNo == null ? "" : String(row.oldNo);
    const newNo = row.newNo == null ? "" : String(row.newNo);
    const klass = row.type === "add"
      ? "history-diff-row add"
      : row.type === "del"
        ? "history-diff-row del"
        : row.type === "skip"
          ? "history-diff-row skip"
          : "history-diff-row";
    const text = row.type === "skip" ? row.text : (row.text || " ");
    return `
          <div class="${klass}">
            <span class="ln old">${oldNo}</span>
            <span class="ln new">${newNo}</span>
            <span class="tx">${escapeHtml(text)}</span>
          </div>
        `;
  }).join("")}
    </div>
  `;
}

function historyBlockClass(row) {
  if (!row) return "op-update";
  if (row.__kind === "format") return "op-format";
  if (String(row.operation || "") === "create") return "op-create";
  if (String(row.operation || "") === "delete") return "op-delete";
  const fields = normalizeFields(row.changed_fields || []);
  if (fields.some((f) => f === "comment_added" || f === "comment_deleted" || f === "comment_edited")) return "op-comment";
  return "op-update";
}

function historyBlockBadgeHtml(row) {
  const klass = historyBlockClass(row);
  const labels = {
    "op-create": "新增",
    "op-delete": "删除",
    "op-update": "更新",
    "op-comment": "评论",
    "op-format": "样式",
  };
  return `<span class="history-op-badge ${klass}">${labels[klass] || "更新"}</span>`;
}

async function renderPageHistoryInline() {
  const rows = (await loadPageHistory()) || [];
  const localFormatRows = getTextFormatHistory(currentBookId, currentChapterLocator()).map((x) => ({
    __kind: "format",
    ...x,
  }));
  const merged = [
    ...rows.map((x) => ({ __kind: "annotation", ...x })),
    ...localFormatRows,
  ].sort((a, b) => String(b.changed_at || "").localeCompare(String(a.changed_at || "")));
  const mergedLimited = merged.slice(0, 80);
  const prevMap = buildPageHistoryPreviousMap(mergedLimited);
  annotationList.innerHTML = "";
  annotationList.classList.add("history-code-list");
  annotationList.classList.toggle("history-hide-line-numbers", !historyLineNumbersVisible);

  const toolbarLi = document.createElement("li");
  toolbarLi.className = "history-code-toolbar-item";
  toolbarLi.innerHTML = `
    <div class="history-code-toolbar">
      <button type="button" class="history-line-toggle-btn">${historyLineNumbersVisible ? "隐藏行号" : "显示行号"}</button>
    </div>
  `;
  const lineBtn = toolbarLi.querySelector(".history-line-toggle-btn");
  if (lineBtn) {
    lineBtn.addEventListener("click", () => {
      historyLineNumbersVisible = !historyLineNumbersVisible;
      annotationList.classList.toggle("history-hide-line-numbers", !historyLineNumbersVisible);
      lineBtn.textContent = historyLineNumbersVisible ? "隐藏行号" : "显示行号";
    });
  }
  annotationList.appendChild(toolbarLi);

  if (mergedLimited.length === 0) {
    const empty = document.createElement("li");
    empty.className = "history-code-item op-update";
    empty.textContent = "本页暂无历史";
    annotationList.appendChild(empty);
  } else {
    const opMap = { create: "创建评注", update: "更新评注", delete: "删除评注" };
    const fmtMap = { underline: "下划线", italic: "斜体", bold: "加粗" };
    const orderMap = new Map();
    let orderNo = 1;
    mergedLimited.forEach((r) => {
      if (r.__kind === "format") {
        const li = document.createElement("li");
        li.className = `history-code-item ${historyBlockClass(r)}`;
        const actionLabel = fmtMap[r.action] || "文本格式变更";
        const diffHtml = renderHistoryDiffHtml("", String(r.text || ""));
        li.innerHTML = `
          <div class="history-code-head">
            <div class="history-code-title">${historyBlockBadgeHtml(r)} ${formatTime(r.changed_at)} · 文本样式 · ${actionLabel}</div>
            <div class="history-code-sub">变更项：文本格式</div>
          </div>
          ${diffHtml}
        `;
        annotationList.appendChild(li);
        return;
      }
      if (isNotebookHistoryRow(r)) {
        const li = document.createElement("li");
        li.className = `history-code-item ${historyBlockClass(r)}`;
        const prev = prevMap.get(r) || null;
        const fields = normalizeFields(r.changed_fields || []).map((f) => fieldLabel(f)).filter(Boolean);
        const diffHtml = renderHistoryDiffHtml(prev?.note || "", r.note || "");
        li.innerHTML = `
          <div class="history-code-head">
            <div class="history-code-title">${historyBlockBadgeHtml(r)} ${formatTime(r.changed_at)} · 笔记改动 · 第${r.version_no}版 · ${opMap[r.operation] || "变更"}</div>
            <div class="history-code-sub">对象：${escapeHtml(r.quote || "笔记本")} · 变更项：${escapeHtml(fields.join("、") || "无")}</div>
          </div>
          ${diffHtml}
        `;
        annotationList.appendChild(li);
        return;
      }
      if (!orderMap.has(r.annotation_id)) {
        orderMap.set(r.annotation_id, orderNo);
        orderNo += 1;
      }
      const displayNo = orderMap.get(r.annotation_id) || 1;
      const li = document.createElement("li");
      li.className = `history-code-item ${historyBlockClass(r)}`;
      const prev = prevMap.get(r) || null;
      const fields = normalizeFields(r.changed_fields || [])
        .map((f) => fieldLabel(f))
        .filter((f) => f && f !== "书籍");
      const detail = [];
      if (r.comment_added) detail.push(`新增评论：${r.comment_added}`);
      if (r.comment_edited_from || r.comment_edited_to) detail.push(`编辑评论：${r.comment_edited_from || "(空)"} -> ${r.comment_edited_to || "(空)"}`);
      if (r.comment_deleted) detail.push(`删除评论：${r.comment_deleted}`);
      const noteDiffHtml = renderHistoryDiffHtml(prev?.note || "", r.note || "");
      li.innerHTML = `
        <div class="history-code-head">
          <div class="history-code-title">${historyBlockBadgeHtml(r)} ${formatTime(r.changed_at)} · 当页第${displayNo}条评注 · 第${r.version_no}版 · ${opMap[r.operation] || "变更"}</div>
          <div class="history-code-sub">摘录：${escapeHtml(r.quote || "(空)")} · 变更项：${escapeHtml(fields.join("、") || "无")}</div>
        </div>
        ${detail.length ? `<div class="history-code-comments">${detail.map((x) => `<div>${escapeHtml(x)}</div>`).join("")}</div>` : ""}
        ${noteDiffHtml}
      `;
      annotationList.appendChild(li);
    });
    if (merged.length > mergedLimited.length) {
      const tail = document.createElement("li");
      tail.className = "history-code-item op-update";
      tail.innerHTML = `<div class="history-code-sub">仅展示最近 ${mergedLimited.length} 条历史（共 ${merged.length} 条）</div>`;
      annotationList.appendChild(tail);
    }
  }
}

function getCurrentChapter() {
  if (!manifest || !manifest.chapters || manifest.chapters.length === 0) return null;
  return manifest.chapters[currentChapterIndex] || null;
}

function currentChapterLocator() {
  return `chapter:${currentChapterIndex}`;
}

function pageAnnotations() {
  const locator = currentChapterLocator();
  return annotations.filter((a) => a.cfi_range === locator);
}

async function warmCommentCache(annotationList) {
  const tasks = (annotationList || []).map((a) => loadComments(a.id, false).catch(() => []));
  await Promise.all(tasks);
}

function buildAnalysisTimelineRows(pageHistoryRows) {
  const rows = Array.isArray(pageHistoryRows) ? pageHistoryRows : [];
  const localFormatRows = getTextFormatHistory(currentBookId, currentChapterLocator()).map((x) => ({
    __kind: "format",
    ...x,
  }));
  return [
    ...rows.map((x) => ({ __kind: "annotation", ...x })),
    ...localFormatRows,
  ].sort((a, b) => String(b.changed_at || "").localeCompare(String(a.changed_at || "")));
}

function analysisTimelineLabel(row) {
  if (!row) return "变更";
  if (row.__kind === "format") {
    const fmtMap = { underline: "下划线", italic: "斜体", bold: "加粗" };
    return `文本样式 · ${fmtMap[row.action] || "样式变更"}`;
  }
  if (isNotebookHistoryRow(row)) {
    const fields = normalizeFields(row.changed_fields || []).map((x) => fieldLabel(x)).filter(Boolean);
    const opMapNotebook = { create: "创建笔记本", update: "更新笔记", delete: "删除笔记本" };
    return `${opMapNotebook[row.operation] || "笔记变更"}${fields.length ? ` · ${fields.join("、")}` : ""}`;
  }
  const opMap = { create: "创建评注", update: "更新评注", delete: "删除评注" };
  const fields = normalizeFields(row.changed_fields || []).map((x) => fieldLabel(x)).filter(Boolean);
  return `${opMap[row.operation] || "评注变更"}${fields.length ? ` · ${fields.join("、")}` : ""}`;
}

function buildRecentDaysSeries(rows, days = 7) {
  const dayMs = 24 * 3600 * 1000;
  const out = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * dayMs);
    out.push({ day: d, label: `${d.getMonth() + 1}/${d.getDate()}`, value: 0 });
  }
  rows.forEach((r) => {
    const ts = Date.parse(String(r.changed_at || ""));
    if (!Number.isFinite(ts)) return;
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    const idx = out.findIndex((x) => x.day.getTime() === d.getTime());
    if (idx >= 0) out[idx].value += 1;
  });
  return out;
}

function buildSparklineSvg(series, width = 360, height = 120) {
  const values = series.map((x) => Number(x.value) || 0);
  const max = Math.max(1, ...values);
  const min = 0;
  const pad = 14;
  const w = Math.max(120, width);
  const h = Math.max(80, height);
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;
  const points = values.map((v, i) => {
    const x = pad + (values.length <= 1 ? innerW / 2 : (i / (values.length - 1)) * innerW);
    const y = pad + innerH - ((v - min) / (max - min || 1)) * innerH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const area = [`${pad},${h - pad}`, ...points, `${w - pad},${h - pad}`].join(" ");
  return `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="analysis-sparkline">
      <polyline class="analysis-sparkline-grid" points="${pad},${pad} ${w - pad},${pad}" />
      <polyline class="analysis-sparkline-grid" points="${pad},${pad + innerH / 2} ${w - pad},${pad + innerH / 2}" />
      <polyline class="analysis-sparkline-grid" points="${pad},${h - pad} ${w - pad},${h - pad}" />
      <polygon class="analysis-sparkline-area" points="${area}"></polygon>
      <polyline class="analysis-sparkline-line" points="${points.join(" ")}"></polyline>
    </svg>
  `;
}

function buildOpCountRows(timelineRows) {
  const counts = {
    create: 0,
    update: 0,
    delete: 0,
    format: 0,
  };
  (timelineRows || []).forEach((r) => {
    if (r.__kind === "format") {
      counts.format += 1;
      return;
    }
    if (r.operation === "create") counts.create += 1;
    else if (r.operation === "delete") counts.delete += 1;
    else counts.update += 1;
  });
  return [
    { key: "create", label: "创建", value: counts.create },
    { key: "update", label: "更新", value: counts.update },
    { key: "delete", label: "删除", value: counts.delete },
    { key: "format", label: "样式", value: counts.format },
  ];
}

async function renderAnalysisPanel() {
  annotationList.innerHTML = "";
  const allList = Array.isArray(annotations) ? annotations : [];
  const pageList = pageAnnotations();
  const notebookMode = currentSourceType === "notebook";
  await warmCommentCache(allList);

  const allCommentCount = allList.reduce((sum, a) => sum + ((commentStore.get(a.id) || []).length), 0);
  const pageCommentCount = pageList.reduce((sum, a) => sum + ((commentStore.get(a.id) || []).length), 0);
  const nowMs = Date.now();
  const recent24hCount = allList.filter((a) => {
    const t = Date.parse(String(a.updated_at || ""));
    return Number.isFinite(t) && nowMs - t <= 24 * 3600 * 1000;
  }).length;

  const historyRows = await loadPageHistory().catch(() => []);
  const timelineRows = buildAnalysisTimelineRows(historyRows);
  const ranked = pageList
    .map((a) => ({
      annotation: a,
      comments: (commentStore.get(a.id) || []).length,
      updatedAt: Date.parse(String(a.updated_at || "")) || 0,
    }))
    .sort((a, b) => (b.comments - a.comments) || (b.updatedAt - a.updatedAt));
  const daySeries = buildRecentDaysSeries(timelineRows, 7);
  const opRows = buildOpCountRows(timelineRows);
  const notebookRows = timelineRows.filter((r) => isNotebookHistoryRow(r));
  const notebookContentRows = notebookRows.filter((r) => (r.changed_fields || []).includes("notebook_markdown"));
  const notebookNameRows = notebookRows.filter((r) => (r.changed_fields || []).includes("notebook_name"));

  const summaryLi = document.createElement("li");
  summaryLi.className = "analysis-summary";
  if (notebookMode) {
    const doc = viewer?.contentDocument;
    const wordCount = String(doc?.body?.innerText || "").trim().length;
    summaryLi.innerHTML = `
      <div class="analysis-grid">
        <div class="analysis-metric"><div class="k">笔记改动</div><div class="v">${notebookRows.length}</div></div>
        <div class="analysis-metric"><div class="k">内容改动</div><div class="v">${notebookContentRows.length}</div></div>
        <div class="analysis-metric"><div class="k">名称改动</div><div class="v">${notebookNameRows.length}</div></div>
        <div class="analysis-metric"><div class="k">文本长度</div><div class="v">${wordCount}</div></div>
        <div class="analysis-metric"><div class="k">24小时活跃</div><div class="v">${timelineRows.filter((r) => {
          const t = Date.parse(String(r.changed_at || ""));
          return Number.isFinite(t) && nowMs - t <= 24 * 3600 * 1000;
        }).length}</div></div>
        <div class="analysis-metric"><div class="k">本页变更</div><div class="v">${timelineRows.length}</div></div>
      </div>
    `;
  } else {
    summaryLi.innerHTML = `
      <div class="analysis-grid">
        <div class="analysis-metric"><div class="k">当页评注</div><div class="v">${pageList.length}</div></div>
        <div class="analysis-metric"><div class="k">全书评注</div><div class="v">${allList.length}</div></div>
        <div class="analysis-metric"><div class="k">当页评论</div><div class="v">${pageCommentCount}</div></div>
        <div class="analysis-metric"><div class="k">全书评论</div><div class="v">${allCommentCount}</div></div>
        <div class="analysis-metric"><div class="k">24小时活跃</div><div class="v">${recent24hCount}</div></div>
        <div class="analysis-metric"><div class="k">本页变更</div><div class="v">${timelineRows.length}</div></div>
      </div>
    `;
  }
  annotationList.appendChild(summaryLi);

  const chartLi = document.createElement("li");
  chartLi.className = "analysis-block";
  const opMax = Math.max(1, ...opRows.map((x) => x.value));
  const maxComments = Math.max(1, ...ranked.map((r) => r.comments), 1);
  chartLi.innerHTML = `
    <div class="analysis-title">图表</div>
    <div class="analysis-chart-wrap">
      <div class="analysis-chart-card">
        <div class="analysis-chart-title">近7天活跃趋势</div>
        ${buildSparklineSvg(daySeries, 360, 120)}
        <div class="analysis-sparkline-labels">
          ${daySeries.map((x) => `<span>${escapeHtml(x.label)}</span>`).join("")}
        </div>
      </div>
      <div class="analysis-chart-card">
        <div class="analysis-chart-title">变更类型分布</div>
        <div class="analysis-bars">
          ${opRows.map((x) => `
            <div class="analysis-bar-row">
              <span class="analysis-bar-label">${escapeHtml(x.label)}</span>
              <div class="analysis-bar-track"><div class="analysis-bar-fill analysis-bar-${x.key}" style="width:${Math.round((x.value / opMax) * 100)}%"></div></div>
              <span class="analysis-bar-value">${x.value}</span>
            </div>
          `).join("")}
        </div>
      </div>
    </div>
    <div class="analysis-chart-card">
      <div class="analysis-chart-title">当页评注评论数排行</div>
      <div class="analysis-bars">
        ${ranked.slice(0, 6).map((x, idx) => {
          const widthPct = Math.round((x.comments / maxComments) * 100);
          return `
            <div class="analysis-bar-row">
              <span class="analysis-bar-label">${idx + 1}</span>
              <div class="analysis-bar-track"><div class="analysis-bar-fill analysis-bar-rank" style="width:${widthPct}%"></div></div>
              <span class="analysis-bar-value">${x.comments}</span>
            </div>
          `;
        }).join("") || '<div class="note-meta">暂无数据</div>'}
      </div>
    </div>
  `;
  annotationList.appendChild(chartLi);

  const activeLi = document.createElement("li");
  activeLi.className = "analysis-block";
  if (notebookMode) {
    const latestNotebookRows = notebookRows.slice(0, 8).map((r, idx) => `
      <div class="analysis-row">
        <div class="analysis-row-main">${idx + 1}. ${escapeHtml((r.quote || "笔记本").slice(0, 60))}</div>
        <div class="analysis-row-meta">${escapeHtml(analysisTimelineLabel(r))} · ${escapeHtml(formatTime(r.changed_at || ""))}</div>
      </div>
    `).join("");
    activeLi.innerHTML = `<div class="analysis-title">笔记改动明细</div>${latestNotebookRows || '<div class="note-meta">暂无笔记改动</div>'}`;
  } else if (ranked.length === 0) {
    activeLi.innerHTML = `<div class="analysis-title">当页活跃评注</div><div class="note-meta">当前页面暂无评注</div>`;
  } else {
    const rowsHtml = ranked.slice(0, 8).map((x, idx) => `
      <div class="analysis-row" data-annotation-id="${x.annotation.id}">
        <div class="analysis-row-main">${idx + 1}. ${escapeHtml((x.annotation.quote || "").slice(0, 40) || "(空摘录)")}</div>
        <div class="analysis-row-meta">评论 ${x.comments} · 更新 ${escapeHtml(formatTime(x.annotation.updated_at))}</div>
        <button type="button" class="analysis-open-btn" data-annotation-id="${x.annotation.id}">查看</button>
      </div>
    `).join("");
    activeLi.innerHTML = `<div class="analysis-title">当页活跃评注</div>${rowsHtml}`;
  }
  annotationList.appendChild(activeLi);

  const timelineLi = document.createElement("li");
  timelineLi.className = "analysis-block";
  if (timelineRows.length === 0) {
    timelineLi.innerHTML = `<div class="analysis-title">当页最近变更</div><div class="note-meta">暂无变更</div>`;
  } else {
    const tHtml = timelineRows.slice(0, 12).map((r) => `
      <div class="analysis-row">
        <div class="analysis-row-main">${escapeHtml(analysisTimelineLabel(r))}</div>
        <div class="analysis-row-meta">${escapeHtml(formatTime(r.changed_at || ""))}</div>
      </div>
    `).join("");
    timelineLi.innerHTML = `<div class="analysis-title">当页最近变更</div>${tHtml}`;
  }
  annotationList.appendChild(timelineLi);

  annotationList.querySelectorAll(".analysis-open-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number.parseInt(btn.dataset.annotationId || "", 10);
      if (!id) return;
      await jumpToAnnotation(id);
    });
  });
}

function removeExistingMarks(doc) {
  const marks = doc.querySelectorAll("span.note-mark");
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    parent.replaceChild(doc.createTextNode(mark.textContent || ""), mark);
    parent.normalize();
  });
}

function removeExistingMarksInRoot(root) {
  if (!root) return;
  const marks = root.querySelectorAll("span.note-mark");
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    parent.replaceChild(mark.ownerDocument.createTextNode(mark.textContent || ""), mark);
    parent.normalize();
  });
}

function buildTextSnapshot(doc, root) {
  const nodes = [];
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let cursor = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node || !node.nodeValue) continue;
    const text = node.nodeValue;
    const len = text.length;
    if (len <= 0) continue;
    nodes.push({ node, start: cursor, end: cursor + len, text });
    cursor += len;
  }
  return { fullText: nodes.map((x) => x.text).join(""), nodes };
}

function buildAnnotationIntervals(fullText, list) {
  function collapseWs(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function buildCollapsedMap(text) {
    const src = String(text || "");
    const startMap = [];
    const endMap = [];
    let out = "";
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) {
        const s = i;
        while (i < src.length && /\s/.test(src[i])) i += 1;
        out += " ";
        startMap.push(s);
        endMap.push(i);
      } else {
        out += ch;
        startMap.push(i);
        endMap.push(i + 1);
        i += 1;
      }
    }
    return { text: out, startMap, endMap };
  }

  function collapsedIndexFromRaw(fromRaw, endMap) {
    const n = endMap.length;
    for (let i = 0; i < n; i += 1) {
      if (endMap[i] > fromRaw) return i;
    }
    return n;
  }

  const collapsedFull = buildCollapsedMap(fullText);
  const intervals = [];
  const searchCursor = new Map();
  list.forEach((a) => {
    const quote = String(a.quote || "").trim();
    if (!quote) return;
    const from = searchCursor.get(quote) || 0;
    let idx = fullText.indexOf(quote, from);
    if (idx < 0 && from > 0) idx = fullText.indexOf(quote);
    if (idx < 0) {
      const normQuote = collapseWs(quote);
      if (!normQuote) return;
      const normFrom = collapsedIndexFromRaw(from, collapsedFull.endMap);
      let normIdx = collapsedFull.text.indexOf(normQuote, normFrom);
      if (normIdx < 0 && normFrom > 0) normIdx = collapsedFull.text.indexOf(normQuote);
      if (normIdx < 0) return;
      const normEnd = normIdx + normQuote.length - 1;
      const rawStart = collapsedFull.startMap[normIdx];
      const rawEnd = collapsedFull.endMap[normEnd];
      if (!Number.isFinite(rawStart) || !Number.isFinite(rawEnd) || rawStart >= rawEnd) return;
      searchCursor.set(quote, rawEnd);
      intervals.push({
        start: rawStart,
        end: rawEnd,
        annotationId: a.id,
      });
      return;
    }
    searchCursor.set(quote, idx + Math.max(1, quote.length));
    intervals.push({
      start: idx,
      end: idx + quote.length,
      annotationId: a.id,
    });
  });
  return intervals;
}

function renderNodeIntervals(doc, info, intervals) {
  const local = [];
  intervals.forEach((it) => {
    const s = Math.max(info.start, it.start);
    const e = Math.min(info.end, it.end);
    if (s < e) {
      local.push({
        start: s - info.start,
        end: e - info.start,
        annotationId: it.annotationId,
      });
    }
  });
  if (local.length === 0) return;

  const cuts = new Set([0, info.text.length]);
  local.forEach((x) => {
    cuts.add(x.start);
    cuts.add(x.end);
  });
  const points = Array.from(cuts).sort((a, b) => a - b);
  const frag = doc.createDocumentFragment();

  for (let i = 0; i < points.length - 1; i += 1) {
    const left = points[i];
    const right = points[i + 1];
    if (right <= left) continue;
    const piece = info.text.slice(left, right);
    if (!piece) continue;
    const ids = Array.from(
      new Set(
        local
          .filter((x) => x.start < right && x.end > left)
          .map((x) => x.annotationId)
      )
    );
    if (ids.length === 0) {
      frag.appendChild(doc.createTextNode(piece));
      continue;
    }
    const span = doc.createElement("span");
    span.className = "note-mark";
    span.dataset.annotationId = String(ids[0]);
    span.dataset.annotationIds = ids.join(",");
    if (ids.length > 1) span.dataset.multi = "1";
    span.textContent = piece;
    frag.appendChild(span);
  }

  const parent = info.node.parentNode;
  if (parent) {
    parent.replaceChild(frag, info.node);
  }
}

function renderAnnotationMarks() {
  const chapter = getCurrentChapter();
  if (!chapter || !viewer.contentDocument) return;
  const doc = viewer.contentDocument;
  if (!doc.body) return;
  applyReaderTypography(doc);

  const styleId = "note-mark-style";
  let style = doc.getElementById(styleId);
  if (!style) {
    style = doc.createElement("style");
    style.id = styleId;
    doc.head.appendChild(style);
  }
  const highlightColor = normalizeHighlightColor(readerStylePrefs.highlightColor);
  style.textContent = `
    .note-mark {
      background: ${highlightColor};
      border-radius: 2px;
    }
    .note-mark a[href] {
      cursor: pointer !important;
    }
    .note-mark[data-multi="1"] {
      text-decoration-line: underline;
      text-decoration-style: solid;
      text-decoration-thickness: 2px;
      text-decoration-color: #d46b08;
      text-underline-offset: 2px;
    }
  `;

  removeExistingMarks(doc);
  const list = annotations.filter((a) => a.cfi_range === currentChapterLocator());
  const snap = buildTextSnapshot(doc, doc.body);
  if (snap.fullText && snap.nodes.length > 0 && list.length > 0) {
    const intervals = buildAnnotationIntervals(snap.fullText, list);
    snap.nodes.forEach((info) => renderNodeIntervals(doc, info, intervals));
  }
  bindMarkPopup(doc);
}

function getNotebookAnnotationRoots() {
  const editorRoot = getNotebookEditorElement();
  if (!editorRoot) return [];
  const roots = [
    editorRoot ? editorRoot.querySelector(".ProseMirror") : null,
  ].filter(Boolean);
  const dedup = [];
  const seen = new Set();
  roots.forEach((el) => {
    if (!el || seen.has(el)) return;
    seen.add(el);
    dedup.push(el);
  });
  return dedup;
}

function renderNotebookAnnotationMarks() {
  if (currentSourceType !== "notebook" || !notebookHost) return;
  const roots = getNotebookAnnotationRoots();
  if (roots.length === 0) return;
  const list = pageAnnotations();
  const highlightColor = normalizeHighlightColor(readerStylePrefs.highlightColor);
  notebookHost.style.setProperty("--notebook-highlight-color", highlightColor);

  roots.forEach((root) => {
    removeExistingMarksInRoot(root);
    const doc = root.ownerDocument;
    const snap = buildTextSnapshot(doc, root);
    if (!snap.fullText || snap.nodes.length === 0 || list.length === 0) return;
    const intervals = buildAnnotationIntervals(snap.fullText, list);
    snap.nodes.forEach((info) => renderNodeIntervals(doc, info, intervals));

    root.querySelectorAll("span.note-mark").forEach((mark) => {
      mark.style.cursor = "pointer";
      const ids = String(mark.dataset.annotationIds || mark.dataset.annotationId || "")
        .split(",")
        .map((x) => Number.parseInt(x.trim(), 10))
        .filter((x) => Number.isFinite(x));
      mark.title = ids.length > 1 ? `点击定位评注（${ids.length}条）` : "点击定位评注";
      mark.addEventListener("click", async (event) => {
        const target = eventTargetElement(event.target);
        if (target && target.closest("a[href]")) return;
        event.stopPropagation();
        const sel = window.getSelection ? window.getSelection() : null;
        if (sel && !sel.isCollapsed && String(sel.toString() || "").trim()) return;
        const id = ids[0] || Number.parseInt(mark.dataset.annotationId || "", 10);
        if (!id) return;
        await jumpToAnnotation(id);
      });
    });
  });
}

function ensurePopup(doc) {
  let popup = doc.getElementById("note-popup");
  if (popup) {
    return popup;
  }
  popup = doc.createElement("div");
  popup.id = "note-popup";
  popup.innerHTML = `
    <div class="popup-head">
      ${renderProfileAvatarHtml()}
      <div class="head-main">
        <div class="title">${escapeHtml(getProfileDisplayName())}</div>
        <div class="meta"></div>
      </div>
    </div>
    <div class="quote-card">
      <div class="quote-bar"></div>
      <div class="body"></div>
    </div>
    <div class="ref-preview-stack hidden"></div>
    <ul class="thread-list"></ul>
    <div class="rich-toolbar popup-rich-toolbar">
      <button type="button" data-rich-insert="link">链接</button>
      <button type="button" data-rich-insert="image">图片</button>
      <button type="button" data-rich-insert="video">视频</button>
      <button type="button" data-rich-insert="file">文件</button>
    </div>
    <div class="thread-input-row">
      <input type="text" class="thread-input" placeholder="添加评论..." />
      <button type="button" class="thread-send-btn">发送</button>
    </div>
    <div class="actions">
      <button type="button" class="history-btn">查看历史</button>
      <button type="button" class="close-btn">关闭</button>
    </div>
  `;
  doc.body.appendChild(popup);
  popup.querySelector(".close-btn").addEventListener("click", () => {
    popup.style.display = "none";
    activePopupAnchorMark = null;
  });
  // Ensure inner clicks never bubble to document-level auto-close handlers.
  popup.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
  });
  popup.addEventListener("click", async (event) => {
    event.stopPropagation();
    const target = eventTargetElement(event.target);
    const ref = target ? target.closest(".quote-ref") : null;
    if (!ref) return;
    event.preventDefault();
    const num = String(ref.dataset.refNum || "").trim();
    if (!num) return;
    const sourceLevel = Number.parseInt(String(ref.dataset.refLevel || "0"), 10) || 0;
    const nextLevel = sourceLevel + 1;
    const info = await resolveQuoteReference(doc, num);
    showQuoteReferencePreview(
      popup,
      `注释 [${num}]`,
      info || "未找到对应注释内容",
      nextLevel
    );
  });
  bindRichToolbar(
    popup.querySelector(".popup-rich-toolbar"),
    popup.querySelector(".thread-input")
  );
  return popup;
}

function renderRefTextHtml(text, level = 0) {
  return escapeHtml(String(text || "")).replace(
    /(?:\[(\d+)\]|〔(\d+)〕|［(\d+)］)/g,
    (_, a, b, c) => {
      const num = a || b || c || "";
      return `<button type="button" class="quote-ref" data-ref-num="${num}" data-ref-level="${level}">[${num}]</button>`;
    }
  );
}

function renderQuoteBodyWithRefs(popup, quoteText) {
  const bodyEl = popup.querySelector(".body");
  if (!bodyEl) return;
  const html = renderRefTextHtml(quoteText, 0);
  bodyEl.innerHTML = html || "(空)";
  hideQuoteReferencePreview(popup);
}

function hideQuoteReferencePreview(popup) {
  const box = popup.querySelector(".ref-preview-stack");
  if (!box) return;
  box.innerHTML = "";
  box.classList.add("hidden");
}

function showQuoteReferencePreview(popup, title, content, level = 1) {
  const box = popup.querySelector(".ref-preview-stack");
  if (!box) return;
  Array.from(box.querySelectorAll(".ref-preview-item")).forEach((el) => {
    const lv = Number.parseInt(String(el.dataset.level || "0"), 10) || 0;
    if (lv >= level) el.remove();
  });
  const item = document.createElement("div");
  item.className = "ref-preview-item";
  item.dataset.level = String(level);
  item.innerHTML = `
    <div class="ref-preview-head">${escapeHtml(title)}</div>
    <div class="ref-preview-body">${renderRefTextHtml(content || "", level)}</div>
  `;
  box.appendChild(item);
  box.classList.remove("hidden");
}

function normalizeRefToken(text) {
  const m = String(text || "").match(/\d+/);
  return m ? m[0] : "";
}

async function resolveQuoteReference(doc, refNum) {
  const num = String(refNum || "").trim();
  if (!num) return "";
  const bodyRoot = doc.body || doc.documentElement;
  const links = Array.from(bodyRoot.querySelectorAll("a[href]"));
  const matched = links.find((a) => normalizeRefToken(a.textContent) === num);
  if (!matched) return "";

  const href = String(matched.getAttribute("href") || "").trim();
  if (!href) return "";

  const extractText = (el) => {
    if (!el) return "";
    const scope = el.closest("li, p, div, section, aside") || el;
    return String(scope.textContent || "").replace(/\s+/g, " ").trim();
  };

  if (href.startsWith("#")) {
    const id = decodeURIComponent(href.slice(1));
    const target = doc.getElementById(id);
    return extractText(target);
  }

  try {
    const u = new URL(href, doc.baseURI);
    const hash = decodeURIComponent((u.hash || "").replace(/^#/, ""));
    if (!hash) return "";
    const here = new URL(doc.baseURI);
    if (u.pathname === here.pathname) {
      const target = doc.getElementById(hash);
      return extractText(target);
    }
    const res = await fetch(u.toString(), { credentials: "same-origin" });
    if (!res.ok) return "";
    const html = await res.text();
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const target = parsed.getElementById(hash);
    return extractText(target);
  } catch (_) {
    return "";
  }
  return "";
}

function applyInlineFormatFromMenu(doc, action) {
  if (!textMenuRange || textMenuRange.collapsed) return;
  const range = textMenuRange.cloneRange();
  if (range.collapsed) return;
  const selectedText = String(range.toString() || "").trim();
  const frag = range.extractContents();

  let wrapper = null;
  if (action === "underline") {
    wrapper = doc.createElement("span");
    wrapper.style.textDecoration = "underline";
    wrapper.style.textDecorationThickness = "2px";
  } else if (action === "italic") {
    wrapper = doc.createElement("em");
  } else if (action === "bold") {
    wrapper = doc.createElement("strong");
  }
  if (!wrapper) return;

  wrapper.appendChild(frag);
  range.insertNode(wrapper);
  const sel = doc.getSelection();
  if (sel) sel.removeAllRanges();
  textMenuRange = null;
  textMenuQuote = "";
  if (action === "underline" || action === "italic" || action === "bold") {
    addTextFormatHistory(action, selectedText);
  }
}

async function renderPopupThread(doc, popup, annotationId) {
  const rows = await loadComments(annotationId, true);
  const listEl = popup.querySelector(".thread-list");
  const inputEl = popup.querySelector(".thread-input");
  const sendBtn = popup.querySelector(".thread-send-btn");

  listEl.innerHTML = "";
  if (rows.length === 0) {
    const li = doc.createElement("li");
    li.className = "thread-empty";
    li.textContent = "暂无评论，直接在下方输入。";
    listEl.appendChild(li);
  } else {
    rows.forEach((row) => {
      const li = doc.createElement("li");
      li.className = "thread-item";
      const head = doc.createElement("div");
      head.className = "thread-head";
      head.innerHTML = `${renderProfileAvatarHtml("small")}<strong>${escapeHtml(getProfileDisplayName())}</strong><span>${formatTime(row.updated_at)}</span>`;
      const body = doc.createElement("div");
      body.className = "thread-body";
      try {
        body.innerHTML = renderRichTextHtml(row.content || "");
      } catch (err) {
        body.textContent = richTextToPlain(row.content || "");
        setStatus(`弹窗评论渲染失败：${err?.message || err}`, true);
      }
      li.appendChild(head);
      li.appendChild(body);
      listEl.appendChild(li);
    });
  }

  const send = async () => {
    const value = inputEl.value.trim();
    if (!value) return;
    await createComment(annotationId, value);
    inputEl.value = "";
    commentStore.delete(annotationId);
    await renderPopupThread(doc, popup, annotationId);
    await loadAnnotations();
  };

  sendBtn.onclick = send;
  inputEl.onkeydown = async (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    await send();
  };
}

function placePopupNearMark(doc, popup, mark) {
  const rect = mark.getBoundingClientRect();
  popup.style.display = "block";
  popup.style.visibility = "hidden";

  const pad = 10;
  const popupW = popup.offsetWidth || 620;
  const popupH = popup.offsetHeight || 320;
  const vw = doc.defaultView.innerWidth;
  const vh = doc.defaultView.innerHeight;

  let left = rect.left;
  let top = rect.bottom + 8;
  if (left + popupW > vw - pad) left = vw - popupW - pad;
  if (left < pad) left = pad;
  if (top + popupH > vh - pad) top = rect.top - popupH - 8;
  if (top < pad) top = pad;

  popup.style.left = `${left}px`;
  popup.style.top = `${top}px`;
  popup.style.right = "auto";
  popup.style.visibility = "visible";
}

function hideActivePopup() {
  if (!activePopupDoc) return;
  const popup = activePopupDoc.getElementById("note-popup");
  if (popup) popup.style.display = "none";
  activePopupAnchorMark = null;
}

function syncActivePopupPosition() {
  if (!activePopupDoc || !activePopupAnchorMark) return;
  if (!activePopupAnchorMark.isConnected) {
    hideActivePopup();
    return;
  }
  const rect = activePopupAnchorMark.getBoundingClientRect();
  const vw = activePopupDoc.defaultView.innerWidth;
  const vh = activePopupDoc.defaultView.innerHeight;
  const fullyOut =
    rect.bottom < 0 ||
    rect.top > vh ||
    rect.right < 0 ||
    rect.left > vw;
  if (fullyOut) {
    hideActivePopup();
    return;
  }
  const popup = activePopupDoc.getElementById("note-popup");
  if (!popup || popup.style.display === "none") return;
  placePopupNearMark(activePopupDoc, popup, activePopupAnchorMark);
}

function bindMarkPopup(doc) {
  const styleId = "note-popup-style";
  if (!doc.getElementById(styleId)) {
    const style = doc.createElement("style");
    style.id = styleId;
    style.textContent = `
      #note-popup {
        display: none;
        position: fixed;
        right: 0;
        top: 0;
        width: min(720px, 88vw);
        background: #fcfcfb;
        border: 1px solid #e4e4e0;
        border-radius: 14px;
        box-shadow: 0 10px 26px rgba(0,0,0,0.13);
        padding: 14px 14px 10px;
        z-index: 99999;
        font-size: 14px;
        line-height: 1.45;
      }
      #note-popup .hidden {
        display: none !important;
      }
      #note-popup .popup-head {
        display: flex;
        gap: 10px;
        align-items: center;
        margin-bottom: 10px;
      }
      #note-popup .avatar {
        width: 36px;
        height: 36px;
        border-radius: 999px;
        border: 1px solid #e2e2dd;
        background: #f4f4f1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        flex: 0 0 36px;
        overflow: hidden;
      }
      #note-popup .avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      #note-popup .avatar .avatar-text {
        line-height: 1;
      }
      #note-popup .avatar.small {
        width: 28px;
        height: 28px;
        font-size: 16px;
        flex: 0 0 28px;
        margin-right: 0;
      }
      #note-popup .head-main {
        min-width: 0;
      }
      #note-popup .title {
        font-size: 16px;
        font-weight: 700;
        line-height: 1.2;
        margin: 0;
      }
      #note-popup .meta {
        font-size: 12px;
        color: #9a9a93;
      }
      #note-popup .quote-card {
        display: flex;
        gap: 10px;
        align-items: flex-start;
        border: 1px solid #ecece8;
        border-radius: 10px;
        background: #fff;
        padding: 10px;
        margin-bottom: 10px;
      }
      #note-popup .quote-bar {
        width: 3px;
        border-radius: 3px;
        background: #e9c85d;
        flex: 0 0 3px;
        align-self: stretch;
      }
      #note-popup .body {
        white-space: pre-wrap;
        color: #5e5e58;
      }
      #note-popup .quote-ref {
        border: none;
        background: transparent;
        color: #2f67c9;
        cursor: pointer;
        padding: 0;
        margin: 0;
        font: inherit;
        text-decoration: underline;
        text-underline-offset: 2px;
      }
      #note-popup .quote-ref:hover {
        color: #1f52ad;
      }
      #note-popup .ref-preview-stack {
        margin: 8px 0 10px;
      }
      #note-popup .ref-preview-item {
        border: 1px solid #ecece8;
        border-radius: 10px;
        background: #fff;
        padding: 8px 10px;
        margin-bottom: 8px;
      }
      #note-popup .ref-preview-item:last-child {
        margin-bottom: 0;
      }
      #note-popup .ref-preview-head {
        font-size: 12px;
        color: #8a8a84;
        margin-bottom: 4px;
      }
      #note-popup .ref-preview-body {
        font-size: 14px;
        color: #4e4e48;
        line-height: 1.45;
        white-space: pre-wrap;
      }
      #note-popup .thread-list {
        list-style: none;
        margin: 0;
        padding: 0;
        max-height: 320px;
        overflow: auto;
      }
      #note-popup .thread-empty {
        color: #999992;
        font-size: 13px;
        padding: 6px 2px;
      }
      #note-popup .thread-item {
        position: relative;
        padding: 2px 0 2px 0;
        margin-bottom: 10px;
      }
      #note-popup .thread-item::after {
        content: "";
        position: absolute;
        left: 14px;
        width: 2px;
        background: #e8e8e4;
        border-radius: 2px;
        pointer-events: none;
      }
      #note-popup .thread-item::after {
        top: 34px;
        bottom: -8px;
      }
      #note-popup .thread-item:last-child::after {
        display: none;
      }
      #note-popup .thread-head {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 2px;
      }
      #note-popup .thread-head strong {
        font-size: 15px;
      }
      #note-popup .thread-head span {
        color: #999992;
        font-size: 12px;
      }
      #note-popup .thread-body {
        margin-left: 40px;
      }
      #note-popup .rich-link {
        color: #2563c9;
        text-decoration: underline;
      }
      #note-popup .rich-img {
        display: block;
        max-width: 100%;
        max-height: 220px;
        border-radius: 8px;
        margin: 6px 0;
      }
      #note-popup .rich-video {
        display: block;
        width: min(100%, 360px);
        max-height: 240px;
        border-radius: 8px;
        margin: 6px 0;
      }
      #note-popup .rich-file {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        color: #2d5f9f;
      }
      #note-popup .rich-toolbar {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin: 6px 0;
      }
      #note-popup .rich-toolbar button {
        padding: 4px 8px;
        font-size: 12px;
      }
      #note-popup .thread-input-row {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 8px;
        margin-top: 2px;
        padding-top: 4px;
      }
      #note-popup .thread-input {
        border: 1px solid #e2e2dd;
        border-radius: 8px;
        padding: 7px 10px;
        background: #fff;
      }
      #note-popup .actions {
        margin-top: 8px;
        display: flex;
        gap: 8px;
      }
      #note-popup button {
        background: #f4f4f1;
        color: #4b4b45;
        border: 1px solid #e0e0dc;
        border-radius: 8px;
        padding: 5px 9px;
        cursor: pointer;
      }
    `;
    doc.head.appendChild(style);
  }

  const popup = ensurePopup(doc);
  const textMenu = selectionMenu;
  if (!textMenu) return;
  if (!textMenu.dataset.bound) {
    const handleTextMenuAction = async (event) => {
      event.preventDefault();
      event.stopPropagation();
      const target = eventTargetElement(event.target);
      if (!target) return;
      const btn = target.closest("button");
      if (!btn) return;
      const action = btn.dataset.action || "";
      const pickedQuote = textMenuQuote;
      const pickedSource = textMenuSource;
      const pickedTextarea = textMenuTextareaTarget;
      try {
        hideSelectionMenu();
        if (action === "annotate") {
          await createAnnotationByQuote(pickedQuote, {
            source: pickedSource,
            textareaTarget: pickedTextarea,
          });
          return;
        }
        if (pickedSource.startsWith("notebook")) {
          applyNotebookFormatFromMenu(action, pickedSource, pickedTextarea);
        } else {
          applyInlineFormatFromMenu(textMenuDoc || doc, action);
        }
      } catch (err) {
        setStatus(`文本操作失败：${err.message || err}`, true);
      }
    };
    textMenu.addEventListener("pointerdown", handleTextMenuAction);
    textMenu.addEventListener("mousedown", handleTextMenuAction);
    textMenu.addEventListener("click", handleTextMenuAction);
    textMenu.dataset.bound = "1";
  }

  if (!doc.documentElement.dataset.selectionMenuBound) {
    doc.addEventListener("contextmenu", (event) => {
      const sel = doc.getSelection();
      const text = (sel ? sel.toString() : "").trim();
      if (!text || !sel || sel.rangeCount === 0) {
        hideSelectionMenu();
        return;
      }
      const range = sel.getRangeAt(0);
      if (range.collapsed) {
        hideSelectionMenu();
        return;
      }
      event.preventDefault();
      textMenuRange = range.cloneRange();
      textMenuQuote = text;
      textMenuDoc = doc;
      textMenuSource = "reader";
      textMenuTextareaTarget = null;
      textMenu.classList.remove("hidden");
      const frameRect = viewer.getBoundingClientRect();
      const mw = textMenu.offsetWidth || 280;
      const mh = textMenu.offsetHeight || 44;
      const rawLeft = frameRect.left + event.clientX;
      const rawTop = frameRect.top + event.clientY;
      const left = Math.min(rawLeft, window.innerWidth - mw - 8);
      let top = rawTop + 12;
      if (top + mh > window.innerHeight - 8) {
        top = rawTop - mh - 10;
      }
      top = Math.min(Math.max(8, top), window.innerHeight - mh - 8);
      textMenu.style.left = `${Math.max(8, left)}px`;
      textMenu.style.top = `${top}px`;
    });
    doc.addEventListener("click", (event) => {
      if (eventInSelectionMenu(event, doc)) return;
      hideSelectionMenu();
    });
    doc.addEventListener("scroll", () => {
      hideSelectionMenu();
      syncActivePopupPosition();
    }, { passive: true });
    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape") hideSelectionMenu();
      if (event.key === "Escape") hideActivePopup();
    });
    doc.documentElement.dataset.selectionMenuBound = "1";
  }

  const marks = doc.querySelectorAll("span.note-mark");
  marks.forEach((mark) => {
    mark.style.cursor = "pointer";
    const ids = String(mark.dataset.annotationIds || mark.dataset.annotationId || "")
      .split(",")
      .map((x) => Number.parseInt(x.trim(), 10))
      .filter((x) => Number.isFinite(x));
    mark.title = ids.length > 1 ? `点击查看评注（${ids.length}条）` : "点击查看评注";
    mark.addEventListener("click", async (event) => {
      const target = eventTargetElement(event.target);
      // Footnote links inside正文 should follow article behavior only.
      if (target && target.closest("a[href]")) {
        return;
      }
      event.stopPropagation();
      const sel = doc.getSelection ? doc.getSelection() : null;
      if (sel && !sel.isCollapsed && String(sel.toString() || "").trim()) {
        return;
      }
      const id = ids[0] || Number.parseInt(mark.dataset.annotationId || "", 10);
      const ann = annotations.find((a) => a.id === id);
      if (!ann) return;
      await loadComments(id, true);

      popup.querySelector(".avatar").innerHTML = renderAvatarContent(getProfileAvatar(), getProfileAvatarType());
      popup.querySelector(".title").textContent = getProfileDisplayName();
      popup.querySelector(".meta").textContent = formatTime(ann.updated_at);
      renderQuoteBodyWithRefs(popup, ann.quote || "(空)");
      activePopupDoc = doc;
      activePopupAnchorMark = mark;
      placePopupNearMark(doc, popup, mark);
      await renderPopupThread(doc, popup, ann.id);

      const historyBtn = popup.querySelector(".history-btn");
      historyBtn.onclick = async () => {
        await showHistory(ann.id);
        popup.style.display = "none";
        activePopupAnchorMark = null;
      };
    });
  });

  if (!doc.documentElement.dataset.popupBound) {
    doc.addEventListener("click", (event) => {
      if (shouldIgnorePopupAutoClose()) return;
      const target = eventTargetElement(event.target);
      if (target && target.closest("#note-popup")) return;
      if (eventInSelectionMenu(event, doc)) return;
      hideActivePopup();
      hideSelectionMenu();
    });
    doc.addEventListener("pointerdown", (event) => {
      if (shouldIgnorePopupAutoClose()) return;
      const target = eventTargetElement(event.target);
      if (target && target.closest("#note-popup")) return;
      if (target && target.closest("span.note-mark")) return;
      hideActivePopup();
    });
    doc.documentElement.dataset.popupBound = "1";
  }
}

async function openBookFromOpenResult(opened, openToken = activeOpenToken) {
  if (currentSourceType === "notebook" && currentNotebookId) {
    await saveNotebookMarkdownNow(true);
    teardownNotebookEditor();
  }
  if (openToken !== activeOpenToken) return;
  showReaderShell();
  currentContentId = opened.content_id;
  currentBookId = opened.book_id;
  currentSourceType = "book";
  currentSourceId = currentBookId;
  currentNotebookId = null;
  if (librarySelect) {
    librarySelect.value = currentBookId;
  }
  await refreshNotebookList(false);
  await switchToBookSource();
}

async function openBookBySelect(bookId) {
  const token = ++activeOpenToken;
  setStatus("正在打开书籍...");
  const opened = await openBookById(bookId);
  await openBookFromOpenResult(opened, token);
}

async function importAndOpenBook(path) {
  setStatus("正在导入并标准化...");
  const opened = await importLibraryBook(path);
  await openBookFromOpenResult(opened);
  const books = await listLibraryBooks();
  fillLibrarySelect(books);
}

async function importAndOpenBySelectedFile(file) {
  const token = ++activeOpenToken;
  setStatus("正在上传文件并导入...");
  const opened = await importLibraryByFileBlob(file);
  await openBookFromOpenResult(opened, token);
  await refreshLibraryView();
}

async function importAndOpenBySelectedDirectory(files) {
  const token = ++activeOpenToken;
  setStatus("正在上传目录并导入...");
  const opened = await importLibraryByDirectoryFiles(files);
  await openBookFromOpenResult(opened, token);
  await refreshLibraryView();
}

async function openInitialBook() {
  showLibraryShell();
  await refreshLibraryView();
}

async function displayChapter(index, opts = {}) {
  const persistProgress = opts.persistProgress !== false;
  if (!manifest || !manifest.chapters || manifest.chapters.length === 0) return;
  const safeIndex = Math.max(0, Math.min(index, manifest.chapters.length - 1));
  if (currentSourceType === "notebook") {
    setNotebookModeUI(true);
    currentChapterIndex = safeIndex;
    chapterSelect.value = String(safeIndex);
    const nb = cachedNotebooks.find((x) => String(x.id) === String(currentNotebookId));
    const notebookName = nb?.name || "笔记本";
    const serverMarkdown = nb?.markdown || "";
    const serverContentJson = normalizeNotebookContentJson(nb?.content_json || null);
    const localDraft = loadNotebookLocalDraft(currentNotebookId);
    const serverUpdatedAt = Number.parseInt(new Date(String(nb?.updated_at || "")).getTime(), 10) || 0;
    const shouldUseLocalDraft = !!(localDraft
      && (localDraft.saved_at >= serverUpdatedAt || !serverContentJson));
    const notebookMarkdown = shouldUseLocalDraft ? String(localDraft.markdown || "") : serverMarkdown;
    const notebookContentJson = shouldUseLocalDraft
      ? normalizeNotebookContentJson(localDraft.content_json)
      : serverContentJson;
    notebookMarkdownCache = String(notebookMarkdown || "");
    notebookContentJsonCache = notebookContentJson;
    await mountNotebookEditor(notebookMarkdownCache, notebookContentJsonCache);
    setStatus(shouldUseLocalDraft ? `已恢复本地草稿：${notebookName}` : `已打开笔记本：${notebookName}`);
    expandFileTocToChapter(safeIndex);
    renderToc();
    updateTocActiveState();
    if (!pageAnnotations().some((a) => a.id === activeAnnotationId)) {
      activeAnnotationId = null;
      annotationCursor = 0;
    }
    await renderSidebar();
    return;
  }
  const oldIndex = currentChapterIndex;
  setNotebookModeUI(false);
  if (persistProgress && currentBookId && currentSourceType === "book" && safeIndex !== oldIndex) {
    try {
      await saveReadingProgress(currentBookId, oldIndex, getViewerScrollRatio());
    } catch (_) {
      // ignore save failure
    }
  }
  currentChapterIndex = safeIndex;
  const chapter = getCurrentChapter();
  chapterSelect.value = String(safeIndex);
  viewer.src = chapter.url;
  setStatus(`已打开章节：${chapter.title}`);
  expandFileTocToChapter(safeIndex);
  renderToc();
  updateTocActiveState();

  // Switch right panel to current page context immediately.
  if (!pageAnnotations().some((a) => a.id === activeAnnotationId)) {
    activeAnnotationId = null;
    annotationCursor = 0;
  }
  await renderSidebar();
  if (persistProgress && currentBookId && currentSourceType === "book") {
    try {
      await saveReadingProgress(currentBookId, safeIndex, 0);
    } catch (_) {
      // ignore progress write failure
    }
  }
}

function selectedTextFromViewer() {
  try {
    const selection = viewer.contentWindow.getSelection();
    return selection ? selection.toString().trim() : "";
  } catch (err) {
    console.warn("read selection failed", err);
    return "";
  }
}

async function createAnnotationBySelection() {
  const quote = selectedTextFromViewer();
  await createAnnotationByQuote(quote);
}

async function createAnnotationByQuote(quoteText, opts = null) {
  const quote = String(quoteText || "").trim();
  if (!quote) {
    setStatus("请先在正文里选中一段文字", true);
    return;
  }

  const chapter = getCurrentChapter();
  const locator = `chapter:${chapter.index}`;
  openNoteEditorModal("新增评注", "", async (note) => {
    const created = await api("/api/annotations", {
      method: "POST",
      body: JSON.stringify({
        book_id: currentBookId,
        source_type: currentAnnotationSourceType(),
        source_id: currentAnnotationSourceId(),
        cfi_range: locator,
        quote,
        note,
      }),
    });

    if (note.trim()) {
      await createComment(created.id, note.trim());
    }

    setStatus("评注已保存");
    activeAnnotationId = null;
    await loadAnnotations();
  });
}

function chapterIndexFromLocator(locator) {
  if (!locator) return 0;
  const m = String(locator).match(/^chapter:(\d+)$/);
  if (!m) return 0;
  return Number.parseInt(m[1], 10) || 0;
}

function locatorLabel(locator) {
  const idx = chapterIndexFromLocator(locator);
  const chapter = manifest?.chapters?.[idx];
  if (chapter?.title) return chapter.title;
  return locator || "(未知)";
}

function resolveBookTitle(bookId) {
  const id = String(bookId || "").trim();
  if (!id) return "(空)";
  const book = getBookById(id);
  if (book) {
    const view = getBookMetaView(book);
    return view.title || book.display_name || id;
  }
  if (id === currentBookId) {
    const selected = getBookById(currentBookId);
    if (selected) {
      const view = getBookMetaView(selected);
      return view.title || selected.display_name || id;
    }
    return manifest?.display_name || id;
  }
  return id;
}

function historyValueLabel(field, value) {
  if (value === null || value === undefined || value === "") return "(空)";
  if (field === "cfi_range") return locatorLabel(String(value));
  if (field === "book_id") return resolveBookTitle(value);
  if (field === "source_type") return String(value) === "notebook" ? "笔记本" : "EPUB正文";
  if (field === "source_id") {
    if (currentAnnotationSourceType() === "notebook") {
      const nb = cachedNotebooks.find((x) => String(x.id) === String(value));
      return nb ? nb.name : `笔记本#${value}`;
    }
    return resolveBookTitle(currentBookId);
  }
  return String(value);
}

async function jumpToAnnotation(annotationId) {
  const target = annotations.find((a) => a.id === annotationId);
  if (!target) return;
  const chapterIdx = chapterIndexFromLocator(target.cfi_range);
  await displayChapter(chapterIdx);
  sidebarMode = "page";
  activeAnnotationId = annotationId;
  setActiveAnnotationById(annotationId);
  await renderSidebar();
  await showHistory(annotationId);
}

function getActiveAnnotation() {
  const pageList = pageAnnotations();
  if (pageList.length === 0) return null;
  if (activeAnnotationId !== null) {
    const found = pageList.find((a) => a.id === activeAnnotationId);
    if (found) return found;
  }
  if (annotationCursor < 0) annotationCursor = 0;
  if (annotationCursor >= pageList.length) annotationCursor = pageList.length - 1;
  return pageList[annotationCursor] || null;
}

function setActiveAnnotationById(annotationId) {
  const pageList = pageAnnotations();
  const idx = pageList.findIndex((a) => a.id === annotationId);
  if (idx >= 0) {
    annotationCursor = idx;
    activeAnnotationId = annotationId;
  }
}

async function loadAnnotations() {
  if (!currentBookId) return;
  annotations = await api(
    `/api/annotations?book_id=${encodeURIComponent(currentBookId)}&source_type=${encodeURIComponent(currentAnnotationSourceType())}&source_id=${encodeURIComponent(currentAnnotationSourceId())}`
  ) || [];
  const alive = new Set(annotations.map((a) => a.id));
  Array.from(commentStore.keys()).forEach((id) => {
    if (!alive.has(id)) commentStore.delete(id);
  });
  if (activeAnnotationId !== null) {
    setActiveAnnotationById(activeAnnotationId);
  } else {
    annotationCursor = 0;
  }
  const active = getActiveAnnotation();
  activeAnnotationId = active ? active.id : null;
  if (active) {
    await loadComments(active.id, true);
  }
  await renderSidebar();
  if (currentSourceType === "notebook") {
    renderNotebookAnnotationMarks();
  } else {
    renderAnnotationMarks();
  }
}

function setToolbarForMode() {
  const isPage = sidebarMode === "page";
  const isSinglePage = isPage && updatesSubMode === "single";
  notePrevBtn.style.display = isSinglePage ? "" : "none";
  noteNextBtn.style.display = isSinglePage ? "" : "none";
  notePagerText.style.display = isSinglePage ? "" : "none";
  if (updatesSubTabs) updatesSubTabs.style.display = isPage ? "" : "none";
  if (singleNoteTabBtn) singleNoteTabBtn.classList.toggle("active", updatesSubMode === "single");
  if (allPageNotesTabBtn) allPageNotesTabBtn.classList.toggle("active", updatesSubMode === "all");
  if (isPage) {
    if (pageNoteFocus) pageNoteFocus.style.display = updatesSubMode === "single" ? "" : "none";
    if (pageNoteListPanel) pageNoteListPanel.style.display = updatesSubMode === "all" ? "" : "none";
  } else {
    if (pageNoteFocus) pageNoteFocus.style.display = "";
    if (pageNoteListPanel) pageNoteListPanel.style.display = "none";
  }
  updatesTabBtn.classList.toggle("active", sidebarMode === "page");
  analysisTabBtn.classList.toggle("active", sidebarMode === "analysis");
  allNotesBtn.classList.toggle("active", sidebarMode === "all");
  pageHistoryBtn.classList.toggle("active", sidebarMode === "page-history");
}

function renderPageNoteList() {
  if (!pageNoteList) return;
  pageNoteList.innerHTML = "";
  const pageList = pageAnnotations();
  if (deleteAllPageNotesBtn) {
    deleteAllPageNotesBtn.disabled = pageList.length === 0;
  }
  if (pageList.length === 0) {
    pageNoteList.innerHTML = "<li>当页暂无评注</li>";
    return;
  }
  pageList.forEach((a, idx) => {
    const li = document.createElement("li");
    li.className = "page-note-all-item";
    if (a.id === activeAnnotationId) {
      li.classList.add("active");
    }
    li.innerHTML = `
      <div><strong>${idx + 1}. ${a.quote.slice(0, 56)}</strong></div>
      <div class="note-meta">评注：${richTextToPlain(a.note || "(空)").slice(0, 40)}</div>
      <div class="note-meta">更新：${formatTime(a.updated_at)}</div>
    `;
    li.addEventListener("click", async () => {
      sidebarMode = "page";
      updatesSubMode = "single";
      activeAnnotationId = a.id;
      setActiveAnnotationById(a.id);
      setToolbarForMode();
      renderCurrentAnnotation();
      renderPageNoteList();
      await showHistory(a.id);
    });
    pageNoteList.appendChild(li);
  });
}

async function deleteAllCurrentPageNotes() {
  const pageList = pageAnnotations();
  if (pageList.length === 0) {
    setStatus("当页暂无可删除评注");
    return;
  }
  const ok = window.confirm(`确认删除当页全部 ${pageList.length} 条评注？`);
  if (!ok) return;
  for (const a of pageList) {
    await api(`/api/annotations/${a.id}`, { method: "DELETE" });
    commentStore.delete(a.id);
  }
  activeAnnotationId = null;
  annotationCursor = 0;
  await loadAnnotations();
  setStatus(`已删除当页 ${pageList.length} 条评注`);
}

async function renderSidebar() {
  if (annotationList) annotationList.classList.toggle("history-code-list", sidebarMode === "page-history");
  setToolbarForMode();
  renderPageNoteList();
  if (sidebarMode === "all") {
    annotationTitle.textContent = "全书评注";
    historySection.style.display = "none";
    if (pageNoteFocus) pageNoteFocus.style.display = "";
    renderAllNotesList();
    return;
  }
  if (sidebarMode === "page-history") {
    annotationTitle.textContent = "本页历史（块卡）";
    historySection.style.display = "none";
    if (pageNoteFocus) pageNoteFocus.style.display = "";
    await renderPageHistoryInline();
    return;
  }
  if (sidebarMode === "analysis") {
    annotationTitle.textContent = "分析";
    historySection.style.display = "none";
    if (pageNoteFocus) pageNoteFocus.style.display = "";
    await renderAnalysisPanel();
    return;
  }

  if (updatesSubMode === "all") {
    return;
  }

  if (pageNoteFocus) pageNoteFocus.style.display = "";
  annotationTitle.textContent = "当页单条评注";
  historySection.style.display = "";
  historyTitle.textContent = "修改历史";
  renderCurrentAnnotation();
  const active = getActiveAnnotation();
  if (active) {
    await showHistory(active.id);
  } else {
    historyList.innerHTML = "<li>当页暂无历史</li>";
  }
}

function renderCurrentAnnotation() {
  annotationList.innerHTML = "";
  const pageList = pageAnnotations();

  if (pageList.length === 0) {
    notePagerText.textContent = "0 / 0";
    annotationList.innerHTML = "<li>当页暂无单条评注</li>";
    return;
  }

  const a = getActiveAnnotation();
  if (!a) return;
  const currentPos = pageList.findIndex((item) => item.id === a.id) + 1;
  notePagerText.textContent = `${currentPos} / ${pageList.length}`;

  const li = document.createElement("li");

  const title = document.createElement("div");
  title.textContent = `摘录：${a.quote.slice(0, 160)}`;
  li.appendChild(title);

  const note = document.createElement("div");
  note.innerHTML = `评注：`;
  const noteBody = document.createElement("div");
  renderRichTextInto(noteBody, a.note || "(空)");
  note.appendChild(noteBody);
  li.appendChild(note);

  const comments = commentStore.get(a.id) || [];
  const commentMeta = document.createElement("div");
  commentMeta.className = "note-meta";
  commentMeta.textContent = `评论数：${comments.length}`;
  li.appendChild(commentMeta);
  if (comments.length > 0) {
    const preview = document.createElement("div");
    preview.className = "note-meta";
    preview.textContent = `最新评论：${richTextToPlain(comments[comments.length - 1].content).slice(0, 50)}`;
    li.appendChild(preview);
  }
  const threadBox = document.createElement("div");
  threadBox.className = "inline-thread-box";
  li.appendChild(threadBox);
  renderInlineThread(threadBox, a.id).catch((err) => {
    threadBox.innerHTML = `<div class="note-meta">评论渲染失败：${escapeHtml(err?.message || String(err))}</div>`;
    setStatus(`评论渲染失败：${err?.message || err}`, true);
  });

  const meta = document.createElement("div");
  meta.className = "note-meta";
  meta.textContent = `定位：${locatorLabel(a.cfi_range)} | 创建：${formatTime(a.created_at)} | 更新：${formatTime(a.updated_at)}`;
  li.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "actions";

  const goBtn = document.createElement("button");
  goBtn.textContent = "定位";
  goBtn.onclick = async () => {
    await jumpToAnnotation(a.id);
  };

  const editBtn = document.createElement("button");
  editBtn.textContent = "编辑";
  editBtn.onclick = async () => {
    openNoteEditorModal("编辑评注", a.note || "", async (newNote) => {
      await api(`/api/annotations/${a.id}`, {
        method: "PATCH",
        body: JSON.stringify({ note: newNote }),
      });
      activeAnnotationId = a.id;
      await loadAnnotations();
    });
  };

  const delBtn = document.createElement("button");
  delBtn.textContent = "删除";
  delBtn.onclick = async () => {
    const ok = window.confirm("确定删除该评注？删除操作也会写入历史。");
    if (!ok) return;
    await api(`/api/annotations/${a.id}`, { method: "DELETE" });
    activeAnnotationId = null;
    await loadAnnotations();
  };

  const hisBtn = document.createElement("button");
  hisBtn.textContent = "历史";
  hisBtn.onclick = () => showHistory(a.id);

  const commentBtn = document.createElement("button");
  commentBtn.textContent = "弹窗评论";
  commentBtn.onclick = () => openCommentModal(a.id);

  actions.appendChild(goBtn);
  actions.appendChild(editBtn);
  actions.appendChild(delBtn);
  actions.appendChild(hisBtn);
  actions.appendChild(commentBtn);

  li.appendChild(actions);
  annotationList.appendChild(li);
}

async function renderInlineThread(hostEl, annotationId) {
  const rows = await loadComments(annotationId, true);
  hostEl.innerHTML = "";

  const list = document.createElement("ul");
  list.style.listStyle = "none";
  list.style.padding = "0";
  list.style.margin = "8px 0 0";
  list.style.maxHeight = "160px";
  list.style.overflow = "auto";
  rows.forEach((row) => {
    const item = document.createElement("li");
    item.style.borderLeft = "2px solid #e8e2d2";
    item.style.paddingLeft = "8px";
    item.style.marginBottom = "6px";
    const meta = document.createElement("div");
    meta.className = "note-meta";
    meta.innerHTML = `<strong>${escapeHtml(getProfileDisplayName())}</strong> ${formatTime(row.updated_at)}`;
    const body = document.createElement("div");
    renderRichTextInto(body, row.content || "");
    item.appendChild(meta);
    item.appendChild(body);
    list.appendChild(item);
  });
  if (rows.length === 0) {
    const empty = document.createElement("li");
    empty.className = "note-meta";
    empty.textContent = "暂无评论，直接在下方输入。";
    list.appendChild(empty);
  }

  const row = document.createElement("div");
  row.className = "comment-input-row";
  row.innerHTML = `
    <div class="rich-toolbar inline-rich-toolbar">
      <button type="button" data-rich-insert="link">链接</button>
      <button type="button" data-rich-insert="image">图片</button>
      <button type="button" data-rich-insert="video">视频</button>
      <button type="button" data-rich-insert="file">文件</button>
    </div>
    <input type="text" class="inline-comment-input" placeholder="继续添加评论..." />
    <button type="button" class="inline-comment-send">发送</button>
  `;

  hostEl.appendChild(list);
  hostEl.appendChild(row);

  const input = row.querySelector(".inline-comment-input");
  const sendBtn = row.querySelector(".inline-comment-send");
  bindRichToolbar(row.querySelector(".inline-rich-toolbar"), input);
  const send = async () => {
    const v = input.value.trim();
    if (!v) return;
    await createComment(annotationId, v);
    input.value = "";
    commentStore.delete(annotationId);
    await renderInlineThread(hostEl, annotationId);
    await loadAnnotations();
  };
  sendBtn.addEventListener("click", send);
  input.addEventListener("keydown", async (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    await send();
  });
}

function renderAllNotesList() {
  annotationList.innerHTML = "";
  if (annotations.length === 0) {
    annotationList.innerHTML = "<li>暂无评注</li>";
    return;
  }
  annotations.forEach((a, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <div><strong>${idx + 1}. ${a.quote.slice(0, 60)}</strong></div>
      <div class="note-meta">定位：${locatorLabel(a.cfi_range)} | 更新：${formatTime(a.updated_at)}</div>
      <div class="actions">
        <button type="button" data-id="${a.id}" class="jump-note-btn">查看这条</button>
      </div>
    `;
    annotationList.appendChild(li);
  });

  const buttons = annotationList.querySelectorAll(".jump-note-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number.parseInt(btn.dataset.id || "", 10);
      if (!id) return;
      await jumpToAnnotation(id);
    });
  });
}

async function openCommentModal(annotationId) {
  const ann = annotations.find((a) => a.id === annotationId);
  if (!ann) return;
  activeAnnotationId = annotationId;
  commentTargetMeta.textContent = `定位：${locatorLabel(ann.cfi_range)} | 摘录：${ann.quote.slice(0, 60)}`;
  commentInput.value = "";
  commentModal.classList.remove("hidden");
  await renderCommentList(annotationId);
}

async function renderCommentList(annotationId) {
  const rows = await loadComments(annotationId, true);
  commentList.innerHTML = "";
  if (rows.length === 0) {
    commentList.innerHTML = "<li>暂无评论，输入内容后点发送。</li>";
    return;
  }

  rows.forEach((c, idx) => {
    const li = document.createElement("li");
    const title = document.createElement("div");
    title.innerHTML = `<strong>#${idx + 1}</strong>`;
    const body = document.createElement("div");
    renderRichTextInto(body, c.content || "");
    const meta = document.createElement("div");
    meta.className = "note-meta";
    meta.textContent = `创建：${formatTime(c.created_at)} | 更新：${formatTime(c.updated_at)}`;
    const actions = document.createElement("div");
    actions.className = "actions";
    actions.innerHTML = `
      <button type="button" class="edit-comment-btn" data-id="${c.id}">编辑</button>
      <button type="button" class="delete-comment-btn" data-id="${c.id}">删除</button>
      <button type="button" class="history-comment-btn" data-id="${c.id}">历史</button>
    `;
    const hist = document.createElement("div");
    hist.className = "comment-history-wrap note-meta";
    hist.dataset.historyFor = String(c.id);
    hist.style.display = "none";
    li.appendChild(title);
    li.appendChild(body);
    li.appendChild(meta);
    li.appendChild(actions);
    li.appendChild(hist);
    commentList.appendChild(li);
  });

  commentList.querySelectorAll(".edit-comment-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number.parseInt(btn.dataset.id || "", 10);
      if (!id) return;
      const row = rows.find((x) => x.id === id);
      const next = window.prompt("编辑评论", row?.content || "");
      if (next === null || !next.trim()) return;
      await updateComment(id, next.trim());
      commentStore.delete(annotationId);
      await renderCommentList(annotationId);
      await loadAnnotations();
    });
  });

  commentList.querySelectorAll(".delete-comment-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number.parseInt(btn.dataset.id || "", 10);
      if (!id) return;
      if (!window.confirm("确定删除这条评论？")) return;
      await deleteComment(id);
      commentStore.delete(annotationId);
      await renderCommentList(annotationId);
      await loadAnnotations();
    });
  });

  commentList.querySelectorAll(".history-comment-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number.parseInt(btn.dataset.id || "", 10);
      if (!id) return;
      const wrap = commentList.querySelector(`[data-history-for="${id}"]`);
      if (!wrap) return;
      if (wrap.style.display !== "none") {
        wrap.style.display = "none";
        return;
      }
      const versions = await loadCommentHistory(id);
      const lines = [];
      const ordered = [...versions].sort((a, b) => a.version_no - b.version_no);
      for (let i = 0; i < ordered.length; i += 1) {
        const v = ordered[i];
        const prev = i > 0 ? ordered[i - 1] : null;
        if (v.operation === "create") {
          lines.push(
            `v${v.version_no} 创建 @ ${formatTime(v.changed_at)}<br/>内容：${v.content}`
          );
          continue;
        }
        if (v.operation === "update") {
          const oldValue = prev ? prev.content : "(空)";
          lines.push(
            `v${v.version_no} 编辑 @ ${formatTime(v.changed_at)}<br/>旧：${oldValue}<br/>新：${v.content}`
          );
          continue;
        }
        if (v.operation === "delete") {
          lines.push(
            `v${v.version_no} 删除 @ ${formatTime(v.changed_at)}<br/>删除前：${v.content}`
          );
          continue;
        }
        lines.push(`v${v.version_no} ${v.operation} @ ${formatTime(v.changed_at)}<br/>${v.content}`);
      }
      wrap.innerHTML = lines.join("<hr/>");
      wrap.style.display = "block";
    });
  });
}

async function showHistory(annotationId) {
  setActiveAnnotationById(annotationId);
  renderCurrentAnnotation();
  const history = await api(`/api/annotations/${annotationId}/history`);
  historyList.innerHTML = "";
  if (history.length === 0) {
    historyList.innerHTML = "<li>暂无历史</li>";
    return;
  }

  history.forEach((h) => {
    const li = document.createElement("li");
    li.className = "history-item";
    const opMap = { create: "创建", update: "更新", delete: "删除" };
    const currentIdx = history.findIndex((x) => x.version_no === h.version_no);
    const older = currentIdx >= 0 ? history[currentIdx + 1] : null;
    const changed = normalizeFields(h.changed_fields || []);

    const top = document.createElement("div");
    top.className = "history-top";
    top.innerHTML = `<strong>v${h.version_no}</strong> ${opMap[h.operation] || h.operation} <span class="note-meta">@ ${formatTime(h.changed_at)}</span>`;
    li.appendChild(top);

    const chips = document.createElement("div");
    chips.className = "history-chips";
    changed.forEach((field) => {
      const chip = document.createElement("span");
      chip.className = "history-chip";
      chip.textContent = fieldLabel(field);
      chips.appendChild(chip);
    });
    if (changed.length === 0) {
      const chip = document.createElement("span");
      chip.className = "history-chip";
      chip.textContent = "无字段";
      chips.appendChild(chip);
    }
    li.appendChild(chips);

    const details = document.createElement("details");
    details.className = "history-details";
    const summary = document.createElement("summary");
    summary.textContent = "查看改动详情";
    details.appendChild(summary);

    changed.forEach((field) => {
      let oldValue = older?.snapshot?.[field];
      let newValue = h.snapshot?.[field];
      if (field === "comment_edited") {
        oldValue = h.snapshot?.comment_edited_from ?? older?.snapshot?.comment_edited_to ?? older?.snapshot?.comment_added;
        newValue = h.snapshot?.comment_edited_to ?? h.snapshot?.comment_added;
      }
      const line = document.createElement("div");
      line.className = "change-line history-diff";
      line.innerHTML = `<code>${fieldLabel(field)}</code>: <span class="old">${historyValueLabel(field, oldValue)}</span> → <span class="new">${historyValueLabel(field, newValue)}</span>`;
      details.appendChild(line);
    });
    if (changed.length === 0) {
      const line = document.createElement("div");
      line.className = "change-line history-diff";
      line.textContent = "无可展示的字段变更";
      details.appendChild(line);
    }
    li.appendChild(details);

    historyList.appendChild(li);
  });
}

quickOpenBtn.addEventListener("click", async () => {
  importFileInput.value = "";
  importFileInput.click();
});

if (librarySettingsTabBtn) {
  librarySettingsTabBtn.addEventListener("click", () => {
    openProfileModal();
  });
}

if (libraryShelfTabBtn) {
  libraryShelfTabBtn.addEventListener("click", () => {
    closeProfileModal();
  });
}

libraryImportBtn.addEventListener("click", async () => {
  importFileInput.value = "";
  importFileInput.click();
});

libraryRootBtn.addEventListener("click", async () => {
  try {
    const current = await getLibraryConfig();
    const next = (window.prompt("设置书库目录（绝对路径）", current.library_dir || "/Users/apple/Documents/EPUBLibrary") || "").trim();
    if (!next) return;
    await setLibraryConfig(next);
    currentBookId = "";
    currentContentId = "";
    currentSourceType = "book";
    currentSourceId = "";
    currentNotebookId = null;
    cachedNotebooks = [];
    manifest = null;
    annotations = [];
    annotationCursor = 0;
    activeAnnotationId = null;
    await refreshLibraryView();
    showLibraryShell();
    setStatus("书库目录已切换");
  } catch (err) {
    setStatus(`切换书库目录失败：${err.message}`, true);
  }
});

libraryImportDirBtn.addEventListener("click", () => {
  importDirInput.value = "";
  importDirInput.click();
});

importFileInput.addEventListener("change", async () => {
  const file = importFileInput.files?.[0];
  if (!file) return;
  try {
    await importAndOpenBySelectedFile(file);
  } catch (err) {
    setStatus(`导入文件失败：${err.message}`, true);
  }
});

importDirInput.addEventListener("change", async () => {
  const files = importDirInput.files;
  if (!files || files.length === 0) return;
  try {
    await importAndOpenBySelectedDirectory(files);
  } catch (err) {
    setStatus(`导入目录失败：${err.message}`, true);
  }
});

librarySearchInput.addEventListener("input", () => {
  renderLibraryGrid(cachedLibraryBooks);
});

addCategoryBtn.addEventListener("click", () => {
  const name = (window.prompt("新建分类名称", "") || "").trim();
  if (!name) return;
  if (name === "全部") return;
  if (libraryCategories.includes(name)) {
    activeCategory = name;
    renderCategoryList();
    renderLibraryGrid(cachedLibraryBooks);
    return;
  }
  libraryCategories.push(name);
  saveCategories();
  activeCategory = name;
  renderCategoryList();
  renderLibraryGrid(cachedLibraryBooks);
});

libraryCategoryList.addEventListener("click", (event) => {
  hideCategoryContextMenu();
  hideBookContextMenu();
  const target = event.target;
  if (!(target instanceof Element)) return;
  const li = target.closest("li");
  if (!li) return;
  const name = li.dataset.category;
  if (!name) return;
  activeCategory = name;
  renderCategoryList();
  renderLibraryGrid(cachedLibraryBooks);
});

libraryCategoryList.addEventListener("contextmenu", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const li = target.closest("li");
  if (!li) return;
  const name = li.dataset.category || "";
  if (!name || name === "全部") return;
  event.preventDefault();
  showCategoryContextMenu(name, event.clientX, event.clientY);
  hideBookContextMenu();
});

categoryContextMenu.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const btn = target.closest("button");
  if (!btn) return;
  const action = btn.dataset.action;
  const name = contextCategoryName;
  hideCategoryContextMenu();
  if (!name) return;

  if (action === "rename") {
    const next = (window.prompt("重命名分类", name) || "").trim();
    if (!next || next === name || next === "全部") return;
    if (libraryCategories.includes(next)) {
      setStatus("分类名已存在", true);
      return;
    }
    libraryCategories = libraryCategories.map((x) => (x === name ? next : x));
    Object.keys(bookCategoryMap).forEach((bookId) => {
      if (bookCategoryMap[bookId] === name) bookCategoryMap[bookId] = next;
    });
    saveBookCategoryMap();
    if (activeCategory === name) activeCategory = next;
    saveCategories();
    renderCategoryList();
    renderLibraryGrid(cachedLibraryBooks);
    return;
  }

  if (action === "delete") {
    const ok = window.confirm(`删除分类“${name}”？`);
    if (!ok) return;
    libraryCategories = libraryCategories.filter((x) => x !== name);
    Object.keys(bookCategoryMap).forEach((bookId) => {
      if (bookCategoryMap[bookId] === name) delete bookCategoryMap[bookId];
    });
    saveBookCategoryMap();
    if (activeCategory === name) activeCategory = "全部";
    saveCategories();
    renderCategoryList();
    renderLibraryGrid(cachedLibraryBooks);
  }
});

libraryGrid.addEventListener("contextmenu", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const card = target.closest(".book-card");
  if (!card) return;
  event.preventDefault();
  hideCategoryContextMenu();
  const id = card.dataset.bookId || "";
  if (!id) return;
  if (!selectedBookIds.has(id)) {
    selectOnly(id);
  }
  showBookContextMenu(id, event.clientX, event.clientY);
});

bookContextMenu.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const btn = target.closest("button");
  if (!btn) return;
  const action = btn.dataset.action;
  const bookId = contextBookId;
  if (!bookId || !action) return;
  const book = getBookById(bookId);
  if (!book) {
    hideBookContextMenu();
    return;
  }
  const view = getBookMetaView(book);
  const targets = selectedBookIds.has(bookId) ? Array.from(selectedBookIds) : [bookId];

  try {
    if (action === "rename") {
      hideBookContextMenu();
      const next = (window.prompt("重命名图书", view.title) || "").trim();
      if (!next || next === view.title) return;
      await updateLibraryBook(bookId, { title: next });
      await refreshLibraryView();
      setStatus("图书名称已更新");
      return;
    }

    if (action === "author") {
      hideBookContextMenu();
      const next = window.prompt("编辑作者", view.author || "") ?? "";
      await updateLibraryBook(bookId, { author: next.trim() });
      await refreshLibraryView();
      setStatus("作者已更新");
      return;
    }

    if (action === "cover") {
      hideBookContextMenu();
      pendingCoverBookId = bookId;
      coverFileInput.value = "";
      coverFileInput.click();
      return;
    }

    if (action === "move") {
      const category = btn.dataset.category || "全部";
      targets.forEach((id) => setBookCategory(id, category));
      hideBookContextMenu();
      renderLibraryGrid(cachedLibraryBooks);
      setStatus(`已移动 ${targets.length} 本到分类“${category}”`);
      return;
    }

    if (action === "reveal") {
      hideBookContextMenu();
      await revealLibraryBook(bookId);
      setStatus("已在 Finder 中定位该图书");
      return;
    }

    if (action === "delete") {
      hideBookContextMenu();
      const msg = targets.length > 1 ? `删除这 ${targets.length} 本图书？` : `删除图书“${view.title}”？`;
      if (!window.confirm(msg)) return;
      for (const id of targets) {
        await deleteLibraryBook(id);
        removeBookLocalMeta(id);
        delete bookCategoryMap[id];
        selectedBookIds.delete(id);
      }
      saveBookCategoryMap();
      if (targets.includes(currentBookId)) {
        currentBookId = "";
        currentContentId = "";
        currentSourceType = "book";
        currentSourceId = "";
        currentNotebookId = null;
        cachedNotebooks = [];
        manifest = null;
        annotations = [];
        activeAnnotationId = null;
        showLibraryShell();
      }
      await refreshLibraryView();
      setStatus(`已删除 ${targets.length} 本图书`);
    }
  } catch (err) {
    setStatus(`图书操作失败：${err.message}`, true);
  }
});

document.addEventListener("click", (event) => {
  if (shouldIgnorePopupAutoClose()) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest("#categoryContextMenu")) return;
  if (target.closest("#bookContextMenu")) return;
  if (target.closest("#selectionMenu")) return;
  if (target.closest(".asset-upload-picker")) return;
  // Clicking the iframe element itself should be handled by iframe-internal
  // listeners; avoid treating it as an outside click that force-closes popup.
  if (target === viewer || target.closest("#viewer")) return;
  hideCategoryContextMenu();
  hideBookContextMenu();
  hideSelectionMenu();
  hideActivePopup();
});

window.addEventListener("resize", () => {
  if (shouldIgnorePopupAutoClose()) return;
  hideCategoryContextMenu();
  hideBookContextMenu();
  hideActivePopup();
});
window.addEventListener("scroll", () => {
  if (shouldIgnorePopupAutoClose()) return;
  hideCategoryContextMenu();
  hideBookContextMenu();
  hideActivePopup();
}, true);

coverFileInput.addEventListener("change", () => {
  const file = coverFileInput.files?.[0];
  const bookId = pendingCoverBookId;
  pendingCoverBookId = "";
  if (!file || !bookId) return;
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result || "");
    if (!dataUrl) return;
    const current = bookMetaOverrides?.[bookId] || {};
    bookMetaOverrides[bookId] = {
      ...current,
      cover_url: dataUrl,
    };
    saveBookMetaOverrides();
    renderLibraryGrid(cachedLibraryBooks);
    setStatus("封面已更新");
  };
  reader.onerror = () => {
    setStatus("封面读取失败", true);
  };
  reader.readAsDataURL(file);
});

libraryGrid.addEventListener("click", (event) => {
  if (suppressGridClickOnce) {
    suppressGridClickOnce = false;
    return;
  }
  const target = event.target;
  if (!(target instanceof Element)) return;
  const card = target.closest(".book-card");
  if (!card) {
    if (!event.shiftKey && !event.metaKey && !event.ctrlKey) {
      selectOnly("");
    }
    return;
  }
  const id = card.dataset.bookId || "";
  if (!id) return;

  if (event.shiftKey) {
    selectRangeTo(id);
    return;
  }
  if (event.metaKey || event.ctrlKey) {
    toggleSelect(id);
    return;
  }
  selectOnly(id);
});

libraryGrid.addEventListener("dblclick", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const card = target.closest(".book-card");
  if (!card) return;
  const id = card.dataset.bookId;
  if (!id) return;
  try {
    await openBookBySelect(id);
    fillLibrarySelect(cachedLibraryBooks);
  } catch (err) {
    setStatus(`打开书籍失败：${err.message}`, true);
  }
});

libraryGrid.addEventListener("dragstart", (event) => {
  if (lassoArmed || isLassoSelecting) {
    event.preventDefault();
    return;
  }
  const target = event.target;
  if (!(target instanceof Element)) return;
  const card = target.closest(".book-card");
  if (!card) return;
  const bookId = card.dataset.bookId || "";
  if (!bookId) return;
  if (!selectedBookIds.has(bookId)) {
    selectOnly(bookId);
  }
  draggingBookId = bookId;
  const selectedCount = selectedBookIds.size > 0 ? selectedBookIds.size : 1;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", bookId);
    if (selectedCount > 1) {
      if (dragPreviewEl) dragPreviewEl.remove();
      dragPreviewEl = makeDragPreview(selectedCount);
      event.dataTransfer.setDragImage(dragPreviewEl, 34, 42);
      setStatus(`正在拖动 ${selectedCount} 本图书`);
    }
  }
});

libraryGrid.addEventListener("dragend", () => {
  draggingBookId = "";
  if (dragPreviewEl) {
    dragPreviewEl.remove();
    dragPreviewEl = null;
  }
  libraryCategoryList.querySelectorAll("li").forEach((li) => li.classList.remove("drop-target"));
});

libraryCategoryList.addEventListener("dragover", (event) => {
  if (!draggingBookId) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const li = target.closest("li");
  if (!li) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  libraryCategoryList.querySelectorAll("li").forEach((x) => x.classList.remove("drop-target"));
  li.classList.add("drop-target");
});

libraryCategoryList.addEventListener("dragleave", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const li = target.closest("li");
  if (!li) return;
  li.classList.remove("drop-target");
});

libraryCategoryList.addEventListener("drop", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const li = target.closest("li");
  if (!li) return;
  event.preventDefault();
  const category = li.dataset.category || "全部";
  const dataId = event.dataTransfer ? event.dataTransfer.getData("text/plain") : "";
  const bookId = dataId || draggingBookId;
  if (!bookId && selectedBookIds.size === 0) return;
  const targets = selectedBookIds.size > 0 ? Array.from(selectedBookIds) : [bookId];
  targets.forEach((id) => setBookCategory(id, category));
  li.classList.remove("drop-target");
  renderLibraryGrid(cachedLibraryBooks);
});

libraryGrid.addEventListener("mousedown", (event) => {
  if (event.button !== 0) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (!target.closest("#libraryGrid")) return;
  const card = target.closest(".book-card");
  const cardId = card ? (card.dataset.bookId || "") : "";
  const allowNativeDrag = !!cardId && selectedBookIds.has(cardId) && !event.shiftKey;
  if (allowNativeDrag) {
    lassoArmed = false;
    isLassoSelecting = false;
    return;
  }
  event.preventDefault();
  lassoArmed = true;
  isLassoSelecting = false;
  lassoStartX = event.clientX;
  lassoStartY = event.clientY;
  lassoBaseSelection = event.shiftKey ? new Set(selectedBookIds) : new Set();
});

document.addEventListener("mousemove", (event) => {
  if (!lassoArmed) return;
  const moved = Math.hypot(event.clientX - lassoStartX, event.clientY - lassoStartY);
  if (!isLassoSelecting && moved < 6) return;
  if (!isLassoSelecting) {
    isLassoSelecting = true;
    if (!lassoBoxEl) {
      lassoBoxEl = document.createElement("div");
      lassoBoxEl.className = "selection-box";
      document.body.appendChild(lassoBoxEl);
    }
    lassoBoxEl.style.display = "block";
  }
  if (!lassoBoxEl) return;
  const x = event.clientX;
  const y = event.clientY;
  const left = Math.min(x, lassoStartX);
  const top = Math.min(y, lassoStartY);
  const width = Math.abs(x - lassoStartX);
  const height = Math.abs(y - lassoStartY);
  lassoBoxEl.style.left = `${left}px`;
  lassoBoxEl.style.top = `${top}px`;
  lassoBoxEl.style.width = `${width}px`;
  lassoBoxEl.style.height = `${height}px`;

  const right = left + width;
  const bottom = top + height;
  selectedBookIds = new Set(lassoBaseSelection);
  const cards = getVisibleBookCards();
  cards.forEach((card) => {
    const rect = card.getBoundingClientRect();
    const cx1 = rect.left;
    const cy1 = rect.top;
    const cx2 = cx1 + rect.width;
    const cy2 = cy1 + rect.height;
    const hit = !(cx2 < left || cx1 > right || cy2 < top || cy1 > bottom);
    const id = card.dataset.bookId || "";
    if (!id) return;
    if (hit) selectedBookIds.add(id);
  });
  applySelectionStyles();
});

document.addEventListener("mouseup", () => {
  lassoArmed = false;
  if (isLassoSelecting) {
    suppressGridClickOnce = true;
    isLassoSelecting = false;
    if (lassoBoxEl) lassoBoxEl.style.display = "none";
  }
  lassoBaseSelection = new Set();
});

backToLibraryBtn.addEventListener("click", async () => {
  showLibraryShell();
  await refreshLibraryView();
});

openSelectedBookBtn.addEventListener("click", async () => {
  try {
    const id = librarySelect.value;
    if (!id) return;
    await openBookBySelect(id);
  } catch (err) {
    setStatus(`打开书籍失败：${err.message}`, true);
  }
});

librarySelect.addEventListener("change", async () => {
  const id = librarySelect.value;
  if (!id || id === currentBookId) return;
  try {
    await openBookBySelect(id);
  } catch (err) {
    setStatus(`切换书籍失败：${err.message}`, true);
  }
});

if (notebookSelect) {
  notebookSelect.addEventListener("change", async () => {
    const v = String(notebookSelect.value || "__book__");
    try {
      if (v === "__book__") {
        await switchToBookSource();
        setStatus("已切换到 EPUB 正文");
        return;
      }
      await openNotebookView(v);
      const nb = cachedNotebooks.find((x) => String(x.id) === v);
      setStatus(`已切换到笔记本：${nb ? nb.name : v}`);
    } catch (err) {
      setStatus(`切换笔记本失败：${err.message}`, true);
      fillNotebookSelect();
    }
  });
}

if (newNotebookBtn) {
  newNotebookBtn.addEventListener("click", async () => {
    if (!currentBookId) return;
    const name = (window.prompt("笔记本名称", "新笔记本") || "").trim();
    if (!name) return;
    try {
      const created = await createNotebook({
        book_id: currentBookId,
        name,
        markdown: `# ${name}\n\n`,
      });
      await refreshNotebookList(false);
      await openNotebookView(created.id);
      setStatus("笔记本已创建");
    } catch (err) {
      setStatus(`创建笔记本失败：${err.message}`, true);
    }
  });
}

if (editNotebookBtn) {
  editNotebookBtn.addEventListener("click", async () => {
    if (currentSourceType !== "notebook" || !currentNotebookId) return;
    const ok = focusNotebookEditor();
    if (ok) setStatus("已进入笔记本直接编辑模式");
  });
}

if (deleteNotebookBtn) {
  deleteNotebookBtn.addEventListener("click", async () => {
    if (currentSourceType !== "notebook" || !currentNotebookId) return;
    const nb = cachedNotebooks.find((x) => String(x.id) === String(currentNotebookId));
    const name = nb ? nb.name : `#${currentNotebookId}`;
    if (!window.confirm(`确认删除笔记本“${name}”？`)) return;
    try {
      const targetId = currentNotebookId;
      await deleteNotebookById(targetId);
      await refreshNotebookList(false);
      await switchToBookSource({ skipNotebookSave: true });
      setStatus("笔记本已删除");
    } catch (err) {
      setStatus(`删除笔记本失败：${err.message}`, true);
    }
  });
}

tocToggleBtn.addEventListener("click", () => {
  setTocOpened(!tocOpened);
});

tocStructuredBtn.addEventListener("click", () => {
  setTocMode("structured");
});

tocFileBtn.addEventListener("click", () => {
  setTocMode("file");
});

tocTree.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const btn = target.closest(".toc-chapter-btn, .toc-structured-line, .toc-structured-summary, .toc-file-summary");
  if (!btn) return;
  if (btn.tagName.toLowerCase() === "summary") {
    const labelHit = target.closest(".toc-summary-label");
    if (!labelHit) return;
    event.preventDefault();
  }
  const idx = Number.parseInt(btn.dataset.index || "", 10);
  if (!Number.isFinite(idx)) return;
  if (
    tocMode === "structured"
    && (btn.classList.contains("toc-structured-line") || btn.classList.contains("toc-structured-summary"))
  ) {
    await openStructuredTocTarget(
      idx,
      btn.dataset.tocTitle || btn.textContent || "",
      btn.dataset.tocFragment || ""
    );
    return;
  }
  await displayChapter(idx);
});

tocExpandAllBtn?.addEventListener("click", () => {
  setAllTocFolders(true);
});

tocCollapseAllBtn?.addEventListener("click", () => {
  setAllTocFolders(false);
});

updatesTabBtn.addEventListener("click", async () => {
  sidebarMode = "page";
  if (!updatesSubMode) updatesSubMode = "single";
  await renderSidebar();
});

analysisTabBtn.addEventListener("click", async () => {
  sidebarMode = "analysis";
  await renderSidebar();
});

chapterSelect.addEventListener("change", async () => {
  if (currentSourceType === "notebook") return;
  if (suppressChapterSelectChange) return;
  const idx = Number.parseInt(chapterSelect.value, 10);
  if (Number.isFinite(idx)) {
    await displayChapter(idx);
  }
});

prevBtn.addEventListener("click", async () => {
  if (currentSourceType === "notebook") return;
  await displayChapter(currentChapterIndex - 1);
});

nextBtn.addEventListener("click", async () => {
  if (currentSourceType === "notebook") return;
  await displayChapter(currentChapterIndex + 1);
});

addNoteBtn.addEventListener("click", async () => {
  if (currentSourceType === "notebook") return;
  try {
    await createAnnotationBySelection();
  } catch (err) {
    setStatus(`评注失败：${err.message}`, true);
  }
});

refreshBtn.addEventListener("click", async () => {
  if (currentSourceType === "notebook") return;
  await loadAnnotations();
  setStatus("评注已刷新");
});

notePrevBtn.addEventListener("click", async () => {
  const pageList = pageAnnotations();
  if (pageList.length === 0) return;
  annotationCursor = (annotationCursor - 1 + pageList.length) % pageList.length;
  activeAnnotationId = pageList[annotationCursor].id;
  renderCurrentAnnotation();
  await showHistory(activeAnnotationId);
});

noteNextBtn.addEventListener("click", async () => {
  const pageList = pageAnnotations();
  if (pageList.length === 0) return;
  annotationCursor = (annotationCursor + 1) % pageList.length;
  activeAnnotationId = pageList[annotationCursor].id;
  renderCurrentAnnotation();
  await showHistory(activeAnnotationId);
});

allNotesBtn.addEventListener("click", () => {
  sidebarMode = "all";
  renderSidebar();
});

closeCommentModalBtn.addEventListener("click", () => {
  commentModal.classList.add("hidden");
});

commentModal.addEventListener("click", (event) => {
  if (event.target === commentModal) {
    commentModal.classList.add("hidden");
  }
});

if (closeProfileModalBtn) {
  closeProfileModalBtn.addEventListener("click", () => {
    closeProfileModal();
  });
}

if (profileModal) {
  profileModal.addEventListener("click", (event) => {
    if (event.target === profileModal) {
      closeProfileModal();
    }
  });
}

if (profileSectionAccountBtn) {
  profileSectionAccountBtn.addEventListener("click", () => {
    setActiveSettingsSection("account");
  });
}

if (profileSectionRecordBtn) {
  profileSectionRecordBtn.addEventListener("click", async () => {
    setActiveSettingsSection("record");
    fillRecordBookSelect();
    await loadAndRenderBookRecord();
  });
}

if (recordBookSelect) {
  recordBookSelect.addEventListener("change", async () => {
    await loadAndRenderBookRecord();
  });
}

if (refreshRecordBtn) {
  refreshRecordBtn.addEventListener("click", async () => {
    await loadAndRenderBookRecord();
  });
}

if (profileAvatarModeSelect) {
  profileAvatarModeSelect.addEventListener("change", () => {
    pendingAvatarFileDataUrl = "";
    if (profileAvatarFileInput) profileAvatarFileInput.value = "";
    if (profileAvatarFileHint) profileAvatarFileHint.textContent = "";
    updateProfileFormMode();
  });
}

if (profileAvatarFileInput) {
  profileAvatarFileInput.addEventListener("change", () => {
    const file = profileAvatarFileInput.files?.[0];
    pendingAvatarFileDataUrl = "";
    if (!file) {
      if (profileAvatarFileHint) profileAvatarFileHint.textContent = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingAvatarFileDataUrl = String(reader.result || "");
      if (profileAvatarFileHint) {
        profileAvatarFileHint.textContent = pendingAvatarFileDataUrl ? `已选择：${file.name}` : "";
      }
    };
    reader.onerror = () => {
      pendingAvatarFileDataUrl = "";
      if (profileAvatarFileHint) profileAvatarFileHint.textContent = "图片读取失败";
    };
    reader.readAsDataURL(file);
  });
}

if (saveProfileBtn) {
  saveProfileBtn.addEventListener("click", async () => {
    const displayName = String(profileNameInput?.value || "").trim();
    const mode = String(profileAvatarModeSelect?.value || "emoji");
    let avatarType = "emoji";
    let avatarValue = "";
    if (mode === "url") {
      avatarType = "url";
      avatarValue = String(profileAvatarUrlInput?.value || "").trim();
    } else if (mode === "file") {
      avatarType = "url";
      avatarValue = String(pendingAvatarFileDataUrl || "").trim();
    } else {
      avatarType = "emoji";
      avatarValue = String(profileAvatarInput?.value || "").trim();
    }
    if (!displayName) {
      setStatus("名称不能为空", true);
      return;
    }
    if (!avatarValue) {
      setStatus("头像不能为空", true);
      return;
    }
    try {
      const saved = await saveProfile({
        display_name: displayName,
        avatar_type: avatarType,
        avatar_value: avatarValue,
      });
      userProfile = {
        display_name: String(saved.display_name || displayName),
        avatar_type: String(saved.avatar_type || avatarType).toLowerCase() === "url" ? "url" : "emoji",
        avatar_value: String(saved.avatar_value || avatarValue),
        updated_at: String(saved.updated_at || ""),
      };
      closeProfileModal();
      setStatus("个人设置已保存");
      renderCurrentAnnotation();
      renderPageNoteList();
    } catch (err) {
      setStatus(`保存个人设置失败：${err.message}`, true);
    }
  });
}

if (commentModal) {
  bindRichToolbar(commentModal.querySelector(".rich-toolbar"), commentInput);
}

if (noteEditorModal && noteEditorInput) {
  bindRichToolbar(noteEditorModal.querySelector(".rich-toolbar"), noteEditorInput);
}

if (closeNoteEditorModalBtn) {
  closeNoteEditorModalBtn.addEventListener("click", () => {
    noteEditorModal?.classList.add("hidden");
    pendingNoteEditorSave = null;
  });
}

if (noteEditorModal) {
  noteEditorModal.addEventListener("click", (event) => {
    if (event.target === noteEditorModal) {
      noteEditorModal.classList.add("hidden");
      pendingNoteEditorSave = null;
    }
  });
}

if (saveNoteEditorBtn) {
  saveNoteEditorBtn.addEventListener("click", async () => {
    if (!pendingNoteEditorSave || !noteEditorInput) return;
    const fn = pendingNoteEditorSave;
    pendingNoteEditorSave = null;
    noteEditorModal?.classList.add("hidden");
    try {
      await fn(String(noteEditorInput.value || ""));
    } catch (err) {
      setStatus(`保存评注失败：${err.message || err}`, true);
    }
  });
}

sendCommentBtn.addEventListener("click", async () => {
  if (!activeAnnotationId) return;
  const content = commentInput.value.trim();
  if (!content) return;
  await createComment(activeAnnotationId, content);
  commentInput.value = "";
  commentStore.delete(activeAnnotationId);
  await renderCommentList(activeAnnotationId);
  await loadAnnotations();
});

commentInput.addEventListener("keydown", async (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  sendCommentBtn.click();
});

pageHistoryBtn.addEventListener("click", async () => {
  try {
    sidebarMode = "page-history";
    await renderSidebar();
  } catch (err) {
    setStatus(`读取本页历史失败：${err.message}`, true);
  }
});

if (singleNoteTabBtn) {
  singleNoteTabBtn.addEventListener("click", async () => {
    sidebarMode = "page";
    updatesSubMode = "single";
    await renderSidebar();
  });
}

if (allPageNotesTabBtn) {
  allPageNotesTabBtn.addEventListener("click", async () => {
    sidebarMode = "page";
    updatesSubMode = "all";
    await renderSidebar();
  });
}

if (deleteAllPageNotesBtn) {
  deleteAllPageNotesBtn.addEventListener("click", async () => {
    try {
      await deleteAllCurrentPageNotes();
    } catch (err) {
      setStatus(`删除当页评注失败：${err.message}`, true);
    }
  });
}

expandAllHistoryBtn.addEventListener("click", () => {
  historyList.querySelectorAll("details").forEach((d) => {
    d.open = true;
  });
});

collapseAllHistoryBtn.addEventListener("click", () => {
  historyList.querySelectorAll("details").forEach((d) => {
    d.open = false;
  });
});

window.addEventListener("beforeunload", () => {
  if (currentSourceType === "notebook" && currentNotebookId) {
    try {
      const markdown = getNotebookMarkdownSnapshot();
      const contentJson = getNotebookContentJsonSnapshot();
      saveNotebookLocalDraft(currentNotebookId, markdown, contentJson);
      fetch(`/api/notebooks/${encodeURIComponent(currentNotebookId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          markdown,
          content_json: contentJson,
        }),
        keepalive: true,
      });
    } catch (_) {
      // ignore
    }
    return;
  }
  if (!currentBookId || currentSourceType !== "book") return;
  try {
    fetch(`/api/books/${encodeURIComponent(currentBookId)}/progress`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapter_index: currentChapterIndex, scroll_ratio: getViewerScrollRatio() }),
      keepalive: true,
    });
  } catch (_) {
    // ignore
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "hidden") return;
  if (currentSourceType === "notebook") {
    try {
      saveNotebookLocalDraft(currentNotebookId, getNotebookMarkdownSnapshot(), getNotebookContentJsonSnapshot());
    } catch (_) {
      // ignore local snapshot failure
    }
    saveNotebookMarkdownNow(true).catch(() => {});
    return;
  }
  scheduleSaveProgress();
});

viewer.addEventListener("load", () => {
  const doc = viewer.contentDocument;
  if (currentSourceType === "notebook") return;
  applyReaderTypography(doc);
  renderAnnotationMarks();
  bindViewerInternalLinkNavigation(doc);
  if (pendingStructuredTocTarget) {
    const target = pendingStructuredTocTarget;
    pendingStructuredTocTarget = null;
    const attempts = [30, 140, 320, 620];
    let moved = false;
    attempts.forEach((delay, idx) => {
      setTimeout(() => {
        if (moved) return;
        const ok = (target.fragment && scrollToStructuredFragment(target.fragment))
          || (target.title && scrollToStructuredHeading(target.title));
        if (ok) {
          moved = true;
          return;
        }
        if (idx === attempts.length - 1) {
          setStatus(`未在当前页定位到标题：${target.title || target.fragment || "(未知)"}`, true);
        }
      }, delay);
    });
  }
  const ratio = pendingRestoreRatio;
  pendingRestoreRatio = null;
  if (ratio !== null && ratio > 0) {
    applyViewerScrollRatio(ratio);
    setTimeout(() => applyViewerScrollRatio(ratio), 80);
    setTimeout(() => applyViewerScrollRatio(ratio), 220);
  }
  try {
    const doc = viewer.contentDocument;
    if (doc) {
      doc.addEventListener("scroll", () => {
        scheduleSaveProgress();
      }, { passive: true });
    }
  } catch (_) {
    // ignore bind error
  }
});

(async function boot() {
  try {
    const headerTitle = document.querySelector("#readerHeader h1");
    if (headerTitle && headerTitle.dataset.buildApplied !== "1") {
      headerTitle.textContent = `Ragdoll的专属EPUB阅读器 · ${APP_BUILD}`;
      headerTitle.dataset.buildApplied = "1";
    }
    const headerSub = document.querySelector("#readerHeader p");
    if (headerSub) {
      headerSub.textContent = `文档阅读与评注审计 · Build ${APP_BUILD}`;
      headerSub.dataset.buildApplied = "1";
    }
    document.title = `Ragdoll的专属EPUB阅读器 (${APP_BUILD})`;
    setStatus(`前端已启动(${APP_BUILD})，正在读取本地书库...`);
    loadNotebookViewMode();
    loadReaderStylePrefs();
    syncReaderStyleControls();
    bindReaderStyleControls();
    await loadProfileConfig();
    await openInitialBook();
  } catch (err) {
    setStatus(`初始化失败：请先导入书籍（${err.message}）`, true);
  }
})();
  if (notebookBuildBadge) notebookBuildBadge.textContent = `Build ${APP_BUILD}`;
