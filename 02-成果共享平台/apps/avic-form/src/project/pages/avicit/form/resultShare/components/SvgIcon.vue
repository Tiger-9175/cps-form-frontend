<!--
  SvgIcon —— 图标组件（薄封装）
  数据治理前端使用 vite-plugin-svg-icons 加载自定义 SVG 雪碧图；本平台未引入该插件，
  因此这里把「图标名」映射到 ant-design-vue 1.7.8 内置的 a-icon 类型，保证壳内
  菜单 / 面包屑 / 分组标题的图标可渲染且无依赖缺失。
  用法：<svg-icon icon-class="folder" class-name="menu-icon" />
-->
<template>
  <a-icon :type="resolved" :class="className" />
</template>

<script>
// 图标名 → antdv 1.7.8 内置图标类型
const ICON_MAP = {
  dashboard: 'dashboard',
  folder: 'folder-open',
  search: 'search',
  'unordered-list': 'unordered-list',
  'file-search': 'file-search',
  apartment: 'apartment',
  setting: 'setting',
  database: 'database',
  book: 'book',
  history: 'history',
  gold: 'gold',
  home: 'home',
  file: 'file',
  'file-text': 'file-text',
  tags: 'tags',
  tool: 'tool',
  warning: 'warning',
  'safety-certificate': 'safety-certificate',
  'share-alt': 'share-alt',
  profile: 'profile',
  reload: 'reload',
  plus: 'plus',
  edit: 'edit',
  delete: 'delete',
  download: 'download',
  eye: 'eye',
  paperclip: 'paper-clip',
  cluster: 'cluster',
  'ordered-list': 'ordered-list'
}

export default {
  name: 'SvgIcon',
  props: {
    iconClass: { type: String, default: '' },
    className: { type: String, default: '' }
  },
  computed: {
    resolved() {
      return ICON_MAP[this.iconClass] || 'appstore'
    }
  }
}
</script>
