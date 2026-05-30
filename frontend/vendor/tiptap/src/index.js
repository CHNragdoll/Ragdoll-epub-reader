import { Editor, Extension, Node as TiptapNode, mergeAttributes } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Highlight from '@tiptap/extension-highlight'
import Placeholder from '@tiptap/extension-placeholder'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import {
  TablePlus as Table,
  TableRowPlus as TableRow,
  TableCellPlus as TableCell,
  TableHeaderPlus as TableHeader,
} from 'tiptap-table-plus'
import TextAlign from '@tiptap/extension-text-align'
import TextStyle from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import FontFamily from '@tiptap/extension-font-family'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import Typography from '@tiptap/extension-typography'
import CharacterCount from '@tiptap/extension-character-count'
import Focus from '@tiptap/extension-focus'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { lowlight } from 'lowlight'

const FontSize = Extension.create({
  name: 'fontSize',
  addOptions() {
    return { types: ['textStyle'] }
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: element => element.style.fontSize?.replace(/['"]/g, ''),
            renderHTML: attributes => {
              if (!attributes.fontSize) return {}
              return { style: `font-size: ${attributes.fontSize}` }
            },
          },
        },
      },
    ]
  },
  addCommands() {
    return {
      setFontSize:
        fontSize =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize }).run(),
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    }
  },
})

const InlineMath = TiptapNode.create({
  name: 'inlineMath',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      tex: {
        default: '',
        parseHTML: element => String(element.getAttribute('data-nb-math-inline') || '').trim(),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'span[data-nb-math-inline]' }]
  },
  renderHTML({ node, HTMLAttributes }) {
    const tex = String(node?.attrs?.tex || '').trim()
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        class: 'nb-math-inline',
        'data-nb-math-inline': tex,
        contenteditable: 'false',
      }),
      `$${tex}$`,
    ]
  },
  renderText({ node }) {
    const tex = String(node?.attrs?.tex || '').trim()
    return `$${tex}$`
  },
})

const BlockMath = TiptapNode.create({
  name: 'blockMath',
  group: 'block',
  atom: true,
  selectable: true,
  code: true,
  addAttributes() {
    return {
      tex: {
        default: '',
        parseHTML: element => String(element.getAttribute('data-nb-math-block') || '').trim(),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'div[data-nb-math-block]' }]
  },
  renderHTML({ node, HTMLAttributes }) {
    const tex = String(node?.attrs?.tex || '').trim()
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        class: 'nb-math-block',
        'data-nb-math-block': tex,
        contenteditable: 'false',
      }),
      `$$\n${tex}\n$$`,
    ]
  },
  renderText({ node }) {
    const tex = String(node?.attrs?.tex || '').trim()
    return `$$\n${tex}\n$$`
  },
})

const NbVideo = TiptapNode.create({
  name: 'nbVideo',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      src: {
        default: '',
        parseHTML: element => String(
          element.getAttribute('src')
          || element.getAttribute('data-src')
          || element.querySelector('source')?.getAttribute('src')
          || ''
        ).trim(),
      },
      title: {
        default: '',
        parseHTML: element => String(
          element.getAttribute('data-label')
          || element.getAttribute('title')
          || ''
        ).trim(),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'video[data-nb-video]' }]
  },
  renderHTML({ node, HTMLAttributes }) {
    const src = String(node?.attrs?.src || '').trim()
    const title = String(node?.attrs?.title || '').trim()
    return [
      'video',
      mergeAttributes(HTMLAttributes, {
        class: 'nb-video',
        'data-nb-video': '1',
        'data-label': title,
        title: title || '视频',
        controls: 'controls',
        preload: 'metadata',
        src,
      }),
      ['source', { src }],
    ]
  },
  renderText({ node }) {
    const src = String(node?.attrs?.src || '').trim()
    const title = String(node?.attrs?.title || '').trim() || '视频'
    return src ? `[视频:${title}](${src})` : ''
  },
})

const NbYoutube = TiptapNode.create({
  name: 'nbYoutube',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      src: {
        default: '',
        parseHTML: element => String(
          element.getAttribute('data-src')
          || element.getAttribute('src')
          || element.querySelector('iframe')?.getAttribute('src')
          || ''
        ).trim(),
      },
      width: {
        default: 640,
        parseHTML: element => Number.parseInt(String(
          element.querySelector('iframe')?.getAttribute('width')
          || element.getAttribute('data-width')
          || 640
        ), 10) || 640,
      },
      height: {
        default: 360,
        parseHTML: element => Number.parseInt(String(
          element.querySelector('iframe')?.getAttribute('height')
          || element.getAttribute('data-height')
          || 360
        ), 10) || 360,
      },
    }
  },
  parseHTML() {
    return [{ tag: 'div[data-youtube-video]' }]
  },
  renderHTML({ node, HTMLAttributes }) {
    const src = String(node?.attrs?.src || '').trim()
    const width = Number(node?.attrs?.width || 640) || 640
    const height = Number(node?.attrs?.height || 360) || 360
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-youtube-video': '',
        'data-src': src,
        'data-width': String(width),
        'data-height': String(height),
      }),
      [
        'iframe',
        {
          src,
          width,
          height,
          allowfullscreen: 'true',
          frameborder: '0',
        },
      ],
    ]
  },
  renderText({ node }) {
    const src = String(node?.attrs?.src || '').trim()
    return src ? `[YouTube](${src})` : ''
  },
})

const NbEmbed = TiptapNode.create({
  name: 'nbEmbed',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      provider: {
        default: '',
        parseHTML: element => String(element.getAttribute('data-provider') || '').trim(),
      },
      src: {
        default: '',
        parseHTML: element => String(element.getAttribute('data-src') || '').trim(),
      },
      url: {
        default: '',
        parseHTML: element => String(element.getAttribute('data-url') || '').trim(),
      },
      title: {
        default: '',
        parseHTML: element => String(element.getAttribute('data-title') || '').trim(),
      },
      width: {
        default: 640,
        parseHTML: element => Number.parseInt(String(element.getAttribute('data-width') || 640), 10) || 640,
      },
      height: {
        default: 360,
        parseHTML: element => Number.parseInt(String(element.getAttribute('data-height') || 360), 10) || 360,
      },
    }
  },
  parseHTML() {
    return [{ tag: 'div[data-nb-embed]' }]
  },
  renderHTML({ node, HTMLAttributes }) {
    const provider = String(node?.attrs?.provider || '').trim()
    const src = String(node?.attrs?.src || '').trim()
    const url = String(node?.attrs?.url || '').trim()
    const title = String(node?.attrs?.title || '').trim()
    const width = Number(node?.attrs?.width || 640) || 640
    const height = Number(node?.attrs?.height || 360) || 360
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-nb-embed': '1',
        'data-provider': provider,
        'data-src': src,
        'data-url': url,
        'data-title': title,
        'data-width': String(width),
        'data-height': String(height),
      }),
      [
        'iframe',
        {
          src,
          width,
          height,
          allowfullscreen: 'true',
          frameborder: '0',
        },
      ],
    ]
  },
  renderText({ node }) {
    const provider = String(node?.attrs?.provider || '').trim() || 'embed'
    const url = String(node?.attrs?.url || node?.attrs?.src || '').trim()
    return url ? `[嵌入:${provider}](${url})` : ''
  },
})

export {
  Editor,
  FontSize,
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
  CodeBlockLowlight,
  InlineMath,
  BlockMath,
  NbVideo,
  NbYoutube,
  NbEmbed,
  lowlight,
}
