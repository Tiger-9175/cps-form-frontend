<!--
  SVG 图标组件
  功能：通过内联SVG渲染图标，不依赖外部SVG Sprite
  图标名称通过 iconClass 属性指定，颜色继承 currentColor
--><template>
  <span
    :class="['svg-icon-inline', className]"
    :style="{ fontSize: size }"
    v-html="svgContent"
    aria-hidden="true"
  ></span>
</template>

<script>
// 图标 SVG 定义库（14x14 viewBox，颜色继承 currentColor）
const ICONS = {
  // ===== 通用 =====
  dashboard: `<svg viewBox="0 0 14 14" fill="none"><rect x="0" y="7" width="4" height="7" rx="1" fill="currentColor" opacity=".6"/><rect x="5" y="4" width="4" height="10" rx="1" fill="currentColor"/><rect x="10" y="1" width="4" height="13" rx="1" fill="currentColor" opacity=".7"/></svg>`,
  warning: `<svg viewBox="0 0 14 14" fill="none"><path d="M7 1L1 13h12L7 1z" stroke="currentColor" stroke-width="1.2" fill="none"/><line x1="7" y1="5.5" x2="7" y2="9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="7" cy="11" r=".7" fill="currentColor"/></svg>`,
  'safety-certificate': `<svg viewBox="0 0 14 14" fill="none"><path d="M7 1L2 3.5v3.8c0 2.8 1.8 5.1 5 5.7 3.2-.6 5-2.9 5-5.7V3.5L7 1z" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M5.5 7L6.5 8.5 9 5.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  api: `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="2" width="5" height="10" rx="1.5" stroke="currentColor" stroke-width="1.2"/><rect x="8" y="2" width="5" height="10" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="6" y1="7" x2="8" y2="7" stroke="currentColor" stroke-width="1.2"/></svg>`,
  database: `<svg viewBox="0 0 14 14" fill="none"><ellipse cx="7" cy="2.5" rx="5.5" ry="2" stroke="currentColor" stroke-width="1.2"/><path d="M1.5 2.5v9c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2v-9" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M1.5 7c0 1.1 2.5 2 5.5 2" stroke="currentColor" stroke-width=".8" opacity=".4"/></svg>`,
  apartment: `<svg viewBox="0 0 14 14" fill="none"><circle cx="3" cy="3" r="1.8" stroke="currentColor" stroke-width="1.2"/><circle cx="11" cy="4" r="1.8" stroke="currentColor" stroke-width="1.2"/><circle cx="7" cy="11" r="1.8" stroke="currentColor" stroke-width="1.2"/><line x1="4.5" y1="4.2" x2="9.5" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="4" y1="4.5" x2="6" y2="9.5" stroke="currentColor" stroke-width=".8"/><line x1="10" y1="5.5" x2="8" y2="9.5" stroke="currentColor" stroke-width=".8"/></svg>`,
  book: `<svg viewBox="0 0 14 14" fill="none"><path d="M2 1.5h6l4 4v7c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1v-10c0-.6.4-1 1-1z" stroke="currentColor" stroke-width="1.2"/><path d="M8 1.5v3.5h3.5" stroke="currentColor" stroke-width="1" fill="none"/><line x1="4" y1="7" x2="9" y2="7" stroke="currentColor" stroke-width=".8"/><line x1="4" y1="9" x2="9" y2="9" stroke="currentColor" stroke-width=".8"/></svg>`,
  sync: `<svg viewBox="0 0 14 14" fill="none"><path d="M2.5 7.5A4.5 4.5 0 0110.5 5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><polyline points="8.5,3 10.5,5 8.5,7" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.5 6.5A4.5 4.5 0 013.5 9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><polyline points="5.5,11 3.5,9 5.5,7" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  search: `<svg viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4" stroke="currentColor" stroke-width="1.2"/><line x1="9" y1="9" x2="12.5" y2="12.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  robot: `<svg viewBox="0 0 14 14" fill="none"><rect x="2" y="3" width="10" height="8" rx="2" stroke="currentColor" stroke-width="1.2"/><circle cx="5.5" cy="7" r="1" fill="currentColor"/><circle cx="8.5" cy="7" r="1" fill="currentColor"/><line x1="7" y1="11" x2="7" y2="13" stroke="currentColor" stroke-width="1.2"/><line x1="5" y1="13" x2="9" y2="13" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><rect x="5" y="1" width="4" height="2" rx="1" stroke="currentColor" stroke-width="1"/></svg>`,
  thunderbolt: `<svg viewBox="0 0 14 14" fill="none"><polygon points="8.5,1 3,7.5 6,7.5 5,13 11,6.5 8,6.5" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linejoin="round"/></svg>`,
  table: `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="1.5" width="12" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="1" y1="5" x2="13" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="1" y1="8.5" x2="13" y2="8.5" stroke="currentColor" stroke-width=".8"/><line x1="5" y1="5" x2="5" y2="12.5" stroke="currentColor" stroke-width=".8"/></svg>`,
  link: `<svg viewBox="0 0 14 14" fill="none"><path d="M8.5 5.5a3 3 0 010 4.24l-2 2a3 3 0 01-4.24-4.24l1-1" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M5.5 8.5a3 3 0 010-4.24l2-2a3 3 0 014.24 4.24l-1 1" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  setting: `<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="3" stroke="currentColor" stroke-width="1.2"/><path d="M7 1v1.5M7 11.5V13M1.8 3.2l1 .8M10.8 10l1 .8M1 7h1.5M11.5 7H13M1.8 10.8l1-.8M10.8 4l1-.8" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
  trophy: `<svg viewBox="0 0 14 14" fill="none"><path d="M3.5 2h7v3a3.5 3.5 0 01-7 0V2z" stroke="currentColor" stroke-width="1.2"/><path d="M3.5 2h-1.2c-.7 0-1.3.6-1.3 1.3v.4c0 .7.6 1.3 1.3 1.3h1.2" stroke="currentColor" stroke-width="1" fill="none"/><path d="M10.5 2h1.2c.7 0 1.3.6 1.3 1.3v.4c0 .7-.6 1.3-1.3 1.3h-1.2" stroke="currentColor" stroke-width="1" fill="none"/><rect x="5" y="9" width="4" height="3" rx=".5" stroke="currentColor" stroke-width="1"/><line x1="7" y1="5" x2="7" y2="9" stroke="currentColor" stroke-width="1"/></svg>`,
  folder: `<svg viewBox="0 0 14 14" fill="none"><path d="M1.5 2.5h3.8l1.7 1.5H12.5v7.5c0 .6-.4 1-1 1H2.5c-.6 0-1-.4-1-1V3.5c0-.6.4-1 1-1z" stroke="currentColor" stroke-width="1.2"/></svg>`,
  home: `<svg viewBox="0 0 14 14" fill="none"><path d="M1.5 6L7 1.5l5.5 4.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.5 6v5.5c0 .5.4 1 1 1h2v-3.5h3v3.5h2c.6 0 1-.4 1-1V6" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>`,
  global: `<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.2"/><ellipse cx="7" cy="7" rx="2.5" ry="5.5" stroke="currentColor" stroke-width=".8"/><line x1="1.5" y1="7" x2="12.5" y2="7" stroke="currentColor" stroke-width=".8"/></svg>`,
  bell: `<svg viewBox="0 0 14 14" fill="none"><path d="M3.5 5.5a3.5 3.5 0 017 0v2.5c0 .8.3 1.5.7 2H2.8c.4-.5.7-1.2.7-2V5.5z" stroke="currentColor" stroke-width="1.2"/><path d="M5.5 12a1.5 1.5 0 003 0" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
  lock: `<svg viewBox="0 0 14 14" fill="none"><rect x="2.5" y="5.5" width="9" height="7" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M4.5 5.5V4a2.5 2.5 0 015 0v1.5" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="7" cy="9" r="1" fill="currentColor"/></svg>`,
  edit: `<svg viewBox="0 0 14 14" fill="none"><path d="M2 10.5V12h1.5l7.37-7.37-1.5-1.5L2 10.5z" fill="currentColor" opacity=".85"/><path d="M12.13 3.37a.5.5 0 000-.7l-.8-.8a.5.5 0 00-.7 0L9.5 3l1.5 1.5 1.13-1.13z" fill="currentColor" opacity=".85"/></svg>`,
  tool: `<svg viewBox="0 0 14 14" fill="none"><path d="M5.5 3.5h-3a1 1 0 00-1 1v7a1 1 0 001 1h7a1 1 0 001-1v-3" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="10" cy="3.5" r="2.2" stroke="currentColor" stroke-width="1.2"/></svg>`,
  history: `<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.2"/><polyline points="7,3.5 7,7 9.5,9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M1.5 3v3h3" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  'bar-chart': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="8" width="3" height="5" rx=".8" fill="currentColor" opacity=".5"/><rect x="5.5" y="5" width="3" height="8" rx=".8" fill="currentColor" opacity=".7"/><rect x="10" y="2" width="3" height="11" rx=".8" fill="currentColor"/></svg>`,
  'file-text': `<svg viewBox="0 0 14 14" fill="none"><path d="M3.5 1h5l3.5 3.5v7.5c0 .6-.4 1-1 1H4.5c-.6 0-1-.4-1-1V2c0-.6.4-1 1-1z" stroke="currentColor" stroke-width="1.2"/><path d="M8.5 1v3.5H12" stroke="currentColor" stroke-width="1" fill="none"/><line x1="5" y1="7" x2="9" y2="7" stroke="currentColor" stroke-width=".8"/><line x1="5" y1="9" x2="9" y2="9" stroke="currentColor" stroke-width=".8"/><line x1="5" y1="11" x2="7" y2="11" stroke="currentColor" stroke-width=".8"/></svg>`,
  delete: `<svg viewBox="0 0 14 14" fill="none"><path d="M2.5 3.5h9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M5 3V2.5a.5.5 0 01.5-.5h3a.5.5 0 01.5.5V3" stroke="currentColor" stroke-width="1" fill="none"/><path d="M3 3.5l.7 8.3c0 .6.5 1.2 1.1 1.2h4.4c.6 0 1.1-.6 1.1-1.2L11 3.5" stroke="currentColor" stroke-width="1.2"/></svg>`,
  'eye-invisible': `<svg viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M5.5 5.5a3 3 0 013.5 3.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M1.5 7S3.5 3 7 3s5.5 4 5.5 4-.8 1.5-2 2.7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  eye: `<svg viewBox="0 0 14 14" fill="none"><path d="M1.5 7S3.5 3 7 3s5.5 4 5.5 4-.8 1.5-2 2.7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="7" cy="7" r="2" stroke="currentColor" stroke-width="1.2"/></svg>`,
  audit: `<svg viewBox="0 0 14 14" fill="none"><rect x="2" y="1.5" width="10" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M5 6.5l1.5 1.5L9 5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  alert: `<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.2"/><line x1="7" y1="4" x2="7" y2="8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="7" cy="10.5" r=".7" fill="currentColor"/></svg>`,
  control: `<svg viewBox="0 0 14 14" fill="none"><rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke="currentColor" stroke-width="1.2"/><line x1="1.5" y1="5" x2="12.5" y2="5" stroke="currentColor" stroke-width=".8"/><circle cx="4.5" cy="8.5" r="1" fill="currentColor"/><circle cx="9.5" cy="8.5" r="1" fill="currentColor"/></svg>`,
  rise: `<svg viewBox="0 0 14 14" fill="none"><polyline points="2,9 5.5,5.5 8,8 12,3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline points="9.5,3 12,3 12,5.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><line x1="2" y1="12" x2="12" y2="12" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
  'deployment-unit': `<svg viewBox="0 0 14 14" fill="none"><rect x="2" y="1" width="4" height="5" rx="1" stroke="currentColor" stroke-width="1.2"/><rect x="8" y="1" width="4" height="5" rx="1" stroke="currentColor" stroke-width="1.2"/><rect x="5" y="8" width="4" height="5" rx="1" stroke="currentColor" stroke-width="1.2"/><line x1="4" y1="3.5" x2="8" y2="3.5" stroke="currentColor" stroke-width=".8"/><line x1="7" y1="6" x2="7" y2="8" stroke="currentColor" stroke-width=".8"/></svg>`,
  branch: `<svg viewBox="0 0 14 14" fill="none"><circle cx="4" cy="3" r="1.5" stroke="currentColor" stroke-width="1.2"/><circle cx="10" cy="7" r="1.5" stroke="currentColor" stroke-width="1.2"/><circle cx="4" cy="11" r="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M4 4.5v5" stroke="currentColor" stroke-width="1"/><path d="M4 7h8.5" stroke="currentColor" stroke-width="1"/></svg>`,
  upload: `<svg viewBox="0 0 14 14" fill="none"><path d="M7 10V2.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><polyline points="4.5,5 7,2.5 9.5,5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M2 8.5V11c0 .6.4 1 1 1h8c.6 0 1-.4 1-1V8.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  reload: `<svg viewBox="0 0 14 14" fill="none"><path d="M1.5 3.5v3h3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M12.5 10.5v-3h-3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M2.5 7.5A5 5 0 0112 5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M11.5 6.5A5 5 0 012 9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  monitor: `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="1.5" width="12" height="8" rx="1" stroke="currentColor" stroke-width="1.2"/><path d="M4.5 12.5h5" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><line x1="7" y1="9.5" x2="7" y2="12.5" stroke="currentColor" stroke-width="1"/></svg>`,
  bug: `<svg viewBox="0 0 14 14" fill="none"><ellipse cx="7" cy="5.5" rx="3.5" ry="4" stroke="currentColor" stroke-width="1.2"/><path d="M3 3.5L1.5 2M11 3.5L12.5 2" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><line x1="3.5" y1="7" x2="1" y2="7" stroke="currentColor" stroke-width=".8" stroke-linecap="round"/><line x1="10.5" y1="7" x2="13" y2="7" stroke="currentColor" stroke-width=".8" stroke-linecap="round"/><line x1="5" y1="9.5" x2="3" y2="12.5" stroke="currentColor" stroke-width=".8" stroke-linecap="round"/><line x1="9" y1="9.5" x2="11" y2="12.5" stroke="currentColor" stroke-width=".8" stroke-linecap="round"/><line x1="7" y1="9.5" x2="7" y2="12.5" stroke="currentColor" stroke-width=".8" stroke-linecap="round"/></svg>`,
  calendar: `<svg viewBox="0 0 14 14" fill="none"><rect x="1.5" y="2.5" width="11" height="10" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="1.5" y1="6" x2="12.5" y2="6" stroke="currentColor" stroke-width=".8"/><line x1="4" y1="1" x2="4" y2="4" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><line x1="10" y1="1" x2="10" y2="4" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
  star: `<svg viewBox="0 0 14 14" fill="none"><polygon points="7,1 8.8,5.3 13.5,5.8 9.9,8.9 10.9,13.5 7,11.2 3.1,13.5 4.1,8.9 .5,5.8 5.2,5.3" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linejoin="round"/></svg>`,
  key: `<svg viewBox="0 0 14 14" fill="none"><circle cx="5" cy="7" r="2.5" stroke="currentColor" stroke-width="1.2"/><path d="M7 7h5.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M11 5.5v3" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
  message: `<svg viewBox="0 0 14 14" fill="none"><path d="M1.5 4.5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H5l-2.5 2V4.5z" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>`,
  notification: `<svg viewBox="0 0 14 14" fill="none"><path d="M3.5 5.5a3.5 3.5 0 017 0v2.5c0 .8.3 1.5.7 2H2.8c.4-.5.7-1.2.7-2V5.5z" stroke="currentColor" stroke-width="1.2"/><path d="M5.5 12a1.5 1.5 0 003 0" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><circle cx="11" cy="3" r="2" fill="#EF4444" stroke="#fff" stroke-width=".8"/></svg>`,
  // ===== V5.1 新增菜单图标 =====
  // 标签字典 — 多标签
  tags: `<svg viewBox="0 0 14 14" fill="none"><path d="M6 1.5L1 6.5l5 5L13 4.5V1.5H6z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="none"/><path d="M2 7l5 5" stroke="currentColor" stroke-width=".8" opacity=".5"/><circle cx="10" cy="4" r="1" fill="currentColor"/></svg>`,
  // 资产分类目录 — 集群树
  cluster: `<svg viewBox="0 0 14 14" fill="none"><rect x="4.5" y="1" width="5" height="3.5" rx="1" stroke="currentColor" stroke-width="1.2"/><rect x="1" y="9" width="5" height="3.5" rx="1" stroke="currentColor" stroke-width="1.2"/><rect x="8" y="9" width="5" height="3.5" rx="1" stroke="currentColor" stroke-width="1.2"/><line x1="7" y1="4.5" x2="3.5" y2="9" stroke="currentColor" stroke-width=".8"/><line x1="7" y1="4.5" x2="10.5" y2="9" stroke="currentColor" stroke-width=".8"/></svg>`,
  // 数仓分层 — 积木/建筑
  build: `<svg viewBox="0 0 14 14" fill="none"><rect x="1.5" y="7" width="3" height="5.5" rx=".5" stroke="currentColor" stroke-width="1.2"/><rect x="5.5" y="4" width="3" height="8.5" rx=".5" stroke="currentColor" stroke-width="1.2"/><rect x="9.5" y="1" width="3" height="11.5" rx=".5" stroke="currentColor" stroke-width="1.2"/><line x1="2.5" y1="9" x2="3.5" y2="9" stroke="currentColor" stroke-width=".8"/><line x1="6.5" y1="6" x2="7.5" y2="6" stroke="currentColor" stroke-width=".8"/><line x1="10.5" y1="3" x2="11.5" y2="3" stroke="currentColor" stroke-width=".8"/></svg>`,
  // 分级打标 — 单标签
  tag: `<svg viewBox="0 0 14 14" fill="none"><path d="M7.5 1L1 7.5 6.5 13 13 6.5V1H7.5z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="none"/><circle cx="10" cy="4" r="1.2" fill="currentColor"/></svg>`,
  // 权属登记 — 团队/多人
  team: `<svg viewBox="0 0 14 14" fill="none"><circle cx="4.5" cy="4" r="2" stroke="currentColor" stroke-width="1.2"/><circle cx="9.5" cy="4" r="2" stroke="currentColor" stroke-width="1.2"/><path d="M1 12c0-2 1.5-3.5 3.5-3.5S8 10 8 12" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M6 12c0-2 1.5-3.5 3.5-3.5S13 10 13 12" stroke="currentColor" stroke-width="1.2" fill="none" opacity=".6"/></svg>`,
  // 资产目录(业务端) — 书架/目录
  catalog: `<svg viewBox="0 0 14 14" fill="none"><rect x="1.5" y="1.5" width="11" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="7" y1="1.5" x2="7" y2="12.5" stroke="currentColor" stroke-width="1"/><line x1="1.5" y1="5" x2="12.5" y2="5" stroke="currentColor" stroke-width=".8" opacity=".5"/><line x1="1.5" y1="9" x2="12.5" y2="9" stroke="currentColor" stroke-width=".8" opacity=".5"/></svg>`,
  // 术语审核 — 字典/词典
  dictionary: `<svg viewBox="0 0 14 14" fill="none"><path d="M2 2h4.5a1.5 1.5 0 011.5 1.5v8a1.5 1.5 0 00-1.5-1.5H2V2z" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M12 2H7.5A1.5 1.5 0 006 3.5v8a1.5 1.5 0 011.5-1.5H12V2z" stroke="currentColor" stroke-width="1.2" fill="none"/><line x1="3.5" y1="5" x2="6" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="3.5" y1="7" x2="6" y2="7" stroke="currentColor" stroke-width=".8"/><line x1="8" y1="5" x2="10.5" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="8" y1="7" x2="10.5" y2="7" stroke="currentColor" stroke-width=".8"/></svg>`,
  // 画像指标 — 仪表/雷达
  radar: `<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.2"/><circle cx="7" cy="7" r="2.5" stroke="currentColor" stroke-width=".8" opacity=".5"/><circle cx="7" cy="7" r="1" fill="currentColor"/><line x1="7" y1="7" x2="11" y2="4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  // 标准导入 — 文档+箭头
  'file-import': `<svg viewBox="0 0 14 14" fill="none"><path d="M3.5 1h5l3.5 3.5v7.5c0 .6-.4 1-1 1H4.5c-.6 0-1-.4-1-1V2c0-.6.4-1 1-1z" stroke="currentColor" stroke-width="1.2"/><path d="M8.5 1v3.5H12" stroke="currentColor" stroke-width="1" fill="none"/><path d="M7 7v4M5 9l2-2 2 2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  // 智能诊断 — 听诊器
  stethoscope: `<svg viewBox="0 0 14 14" fill="none"><path d="M4 1v3a3 3 0 006 0V1" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M4 1H2.5M8 1H9.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M7 7v2a3 3 0 003 3 3 3 0 003-3v-1" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="13" cy="5" r="1.2" stroke="currentColor" stroke-width="1.2"/></svg>`,
  // 工作台 — 桌面/工作区
  workspace: `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="2" width="12" height="8" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="1" y1="5" x2="13" y2="5" stroke="currentColor" stroke-width=".8" opacity=".5"/><rect x="3.5" y="6.5" width="3" height="2" rx=".3" fill="currentColor" opacity=".6"/><line x1="3" y1="11.5" x2="11" y2="11.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><line x1="7" y1="10" x2="7" y2="11.5" stroke="currentColor" stroke-width="1"/></svg>`,
  // 收藏 — 五角星填充
  'star-fill': `<svg viewBox="0 0 14 14" fill="none"><polygon points="7,1 8.8,5.3 13.5,5.8 9.9,8.9 10.9,13.5 7,11.2 3.1,13.5 4.1,8.9 .5,5.8 5.2,5.3" fill="currentColor"/></svg>`,
  // API市场 — 商店/货架
  shop: `<svg viewBox="0 0 14 14" fill="none"><path d="M1.5 4h11l-.8 8.5c0 .6-.5 1-1 1H3.3c-.6 0-1-.4-1-1L1.5 4z" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M4 4V2.5a1.5 1.5 0 013 0V4" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M7 4V2.5a1.5 1.5 0 013 0V4" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>`,
  // 订阅 — 信号广播
  broadcast: `<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="1.5" fill="currentColor"/><path d="M4 4a4 4 0 000 6" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M10 4a4 4 0 010 6" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M2 2a7 7 0 000 10" stroke="currentColor" stroke-width="1" fill="none" opacity=".5"/><path d="M12 2a7 7 0 010 10" stroke="currentColor" stroke-width="1" fill="none" opacity=".5"/></svg>`,
  // 消息 — 对话气泡
  chat: `<svg viewBox="0 0 14 14" fill="none"><path d="M1.5 3a1.5 1.5 0 011.5-1.5h8A1.5 1.5 0 0112.5 3v5a1.5 1.5 0 01-1.5 1.5H5L2.5 12V3z" stroke="currentColor" stroke-width="1.2" fill="none"/><line x1="4" y1="5" x2="9" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="4" y1="7" x2="7" y2="7" stroke="currentColor" stroke-width=".8"/></svg>`,
  // 变更通知 — 闪电通知
  'change-feed': `<svg viewBox="0 0 14 14" fill="none"><path d="M3.5 5.5a3.5 3.5 0 016.5-1.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" fill="none"/><polygon points="9,5 6,8 8,8 7,12 10,8 8,8" fill="currentColor"/></svg>`,
  // 质量预警 — 质量警告
  'quality-alert': `<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.2"/><path d="M5 5l4 4M9 5l-4 4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  // 权限申请 — 申请表
  'perm-apply': `<svg viewBox="0 0 14 14" fill="none"><rect x="2" y="1.5" width="10" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="4" y1="5" x2="10" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="4" y1="7" x2="10" y2="7" stroke="currentColor" stroke-width=".8"/><line x1="4" y1="9" x2="8" y2="9" stroke="currentColor" stroke-width=".8"/><rect x="9" y="9.5" width="3" height="3" rx=".5" fill="currentColor" opacity=".7"/></svg>`,
  // 我的权限 — 钥匙+盾
  'my-perm': `<svg viewBox="0 0 14 14" fill="none"><path d="M7 1L2 3.5v3.8c0 2.8 1.8 5.1 5 5.7 3.2-.6 5-2.9 5-5.7V3.5L7 1z" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="5.5" cy="7" r="1.2" stroke="currentColor" stroke-width="1"/><path d="M6.5 7H9" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
  // 使用统计 — 柱状图+人
  'usage-stats': `<svg viewBox="0 0 14 14" fill="none"><circle cx="4" cy="4" r="1.8" stroke="currentColor" stroke-width="1.2"/><rect x="9" y="6" width="3" height="6" rx=".5" fill="currentColor" opacity=".6"/><rect x="5.5" y="6" width="3" height="6" rx=".5" fill="currentColor" opacity=".8"/><path d="M1 12c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>`,
  // 快捷入口 — 闪电网格
  'quick-grid': `<svg viewBox="0 0 14 14" fill="none"><rect x="1.5" y="1.5" width="4" height="4" rx="1" stroke="currentColor" stroke-width="1.2"/><rect x="8.5" y="1.5" width="4" height="4" rx="1" stroke="currentColor" stroke-width="1.2"/><rect x="1.5" y="8.5" width="4" height="4" rx="1" stroke="currentColor" stroke-width="1.2"/><polygon points="10.5,8 8.5,11 10,11 9.5,13 12,10 10.5,10" fill="currentColor"/></svg>`,
  // 字段血缘 — 字段连接
  'field-link': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="2" width="4" height="3" rx=".5" stroke="currentColor" stroke-width="1.2"/><rect x="9" y="9" width="4" height="3" rx=".5" stroke="currentColor" stroke-width="1.2"/><path d="M5 3.5h2a2 2 0 012 2v3.5" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="7" cy="7" r=".8" fill="currentColor"/></svg>`,
  // 全局搜索 — 大搜索
  'global-search': `<svg viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.5" stroke="currentColor" stroke-width="1.2"/><line x1="9.5" y1="9.5" x2="12.5" y2="12.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><line x1="3.5" y1="6" x2="8.5" y2="6" stroke="currentColor" stroke-width=".8" opacity=".5"/><line x1="6" y1="3.5" x2="6" y2="8.5" stroke="currentColor" stroke-width=".8" opacity=".5"/></svg>`,
  // 表详情 — 表+信息
  'table-info': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="1.5" width="12" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="1" y1="5" x2="13" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="1" y1="8.5" x2="13" y2="8.5" stroke="currentColor" stroke-width=".8"/><line x1="5" y1="5" x2="5" y2="12.5" stroke="currentColor" stroke-width=".8"/><circle cx="3" cy="3.2" r=".6" fill="currentColor"/><circle cx="7" cy="3.2" r=".6" fill="currentColor"/></svg>`,
  // 数据预览 — 眼睛+表格
  'eye-table': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="2" width="12" height="10" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="1" y1="5.5" x2="13" y2="5.5" stroke="currentColor" stroke-width=".8"/><ellipse cx="7" cy="9" rx="3.5" ry="1.8" stroke="currentColor" stroke-width="1" fill="none"/><circle cx="7" cy="9" r="1" fill="currentColor"/></svg>`,
  // 数据元管理 — 表格+字段编号（数字圆点 + 字段行）
  'field-number': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="1.5" width="12" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="1" y1="5" x2="13" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="5" y1="5" x2="5" y2="12.5" stroke="currentColor" stroke-width=".8"/><circle cx="3" cy="3.2" r=".55" fill="currentColor"/><circle cx="3" cy="7" r=".55" fill="currentColor"/><circle cx="3" cy="9.8" r=".55" fill="currentColor"/><line x1="6.8" y1="8" x2="9.5" y2="8" stroke="currentColor" stroke-width=".8" stroke-linecap="round"/><line x1="6.8" y1="10.3" x2="9.5" y2="10.3" stroke="currentColor" stroke-width=".8" stroke-linecap="round"/></svg>`,
  // 智能问答 — 对话+机器人
  'smart-chat': `<svg viewBox="0 0 14 14" fill="none"><path d="M1.5 3a1.5 1.5 0 011.5-1.5h8A1.5 1.5 0 0112.5 3v5a1.5 1.5 0 01-1.5 1.5H5L2.5 12V3z" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="5" cy="5.5" r=".8" fill="currentColor"/><circle cx="9" cy="5.5" r=".8" fill="currentColor"/><line x1="7" y1="1.5" x2="7" y2="0" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
  // 查询历史 — 时钟+文档
  'history-doc': `<svg viewBox="0 0 14 14" fill="none"><path d="M3 1.5h5l3 3v7c0 .6-.4 1-1 1H4c-.6 0-1-.4-1-1v-9c0-.6.4-1 1-1z" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="8" cy="8" r="2.2" stroke="currentColor" stroke-width="1"/><polyline points="8,7 8,8 9,8.5" stroke="currentColor" stroke-width=".8" stroke-linecap="round" fill="none"/></svg>`,
  // 我的Key — 钥匙串
  'key-chain': `<svg viewBox="0 0 14 14" fill="none"><circle cx="4" cy="7" r="2.5" stroke="currentColor" stroke-width="1.2"/><path d="M6 7h6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M10 7v2M12 7v2" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><circle cx="4" cy="7" r=".8" fill="currentColor"/></svg>`,
  // 我的申请 — 文档+笔
  'my-request': `<svg viewBox="0 0 14 14" fill="none"><path d="M2.5 1.5h6l3 3v7c0 .6-.4 1-1 1H3.5c-.6 0-1-.4-1-1v-9c0-.6.4-1 1-1z" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M8.5 1.5v3h3" stroke="currentColor" stroke-width="1" fill="none"/><path d="M5 8l3-3 1.5 1.5L6.5 9.5 5 10V8z" fill="currentColor" opacity=".7"/></svg>`,
  // 审查历史 — 文档+时钟
  'review-history': `<svg viewBox="0 0 14 14" fill="none"><path d="M3 1.5h5l3 3v7c0 .6-.4 1-1 1H4c-.6 0-1-.4-1-1v-9c0-.6.4-1 1-1z" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="9.5" cy="9.5" r="2.5" stroke="currentColor" stroke-width="1"/><polyline points="9.5,8 9.5,9.5 10.5,10" stroke="currentColor" stroke-width=".8" stroke-linecap="round" fill="none"/></svg>`,
  // 数据量趋势 — 折线上升
  'trend-up': `<svg viewBox="0 0 14 14" fill="none"><polyline points="1,11 4,8 6,10 9,5 13,2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline points="10,2 13,2 13,5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="4" cy="8" r=".8" fill="currentColor"/><circle cx="9" cy="5" r=".8" fill="currentColor"/></svg>`,
  // 废弃表 — 表+叉
  'table-废弃': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="1.5" width="12" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="1" y1="5" x2="13" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="4" y1="8" x2="10" y2="11" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><line x1="10" y1="8" x2="4" y2="11" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  // API构建器 — 工具+API
  'api-builder': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="3" width="5" height="8" rx="1" stroke="currentColor" stroke-width="1.2"/><rect x="8" y="3" width="5" height="8" rx="1" stroke="currentColor" stroke-width="1.2"/><line x1="6" y1="7" x2="8" y2="7" stroke="currentColor" stroke-width="1.2"/><circle cx="3.5" cy="6" r=".8" fill="currentColor"/><circle cx="10.5" cy="6" r=".8" fill="currentColor"/><line x1="2.5" y1="9" x2="4.5" y2="9" stroke="currentColor" stroke-width=".6"/><line x1="9.5" y1="9" x2="11.5" y2="9" stroke="currentColor" stroke-width=".6"/></svg>`,
  // API管理 — 控制面板+API
  'api-manage': `<svg viewBox="0 0 14 14" fill="none"><rect x="1.5" y="1.5" width="11" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="1.5" y1="5" x2="12.5" y2="5" stroke="currentColor" stroke-width=".8"/><circle cx="4" cy="3.2" r=".6" fill="currentColor"/><circle cx="6" cy="3.2" r=".6" fill="currentColor"/><rect x="3" y="7" width="3" height="4" rx=".3" fill="currentColor" opacity=".6"/><rect x="8" y="7" width="3" height="4" rx=".3" fill="currentColor" opacity=".4"/></svg>`,
  // 服务监控 — 监控+服务器
  'service-monitor': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="2" width="12" height="7" rx="1" stroke="currentColor" stroke-width="1.2"/><line x1="3" y1="4.5" x2="6" y2="4.5" stroke="currentColor" stroke-width=".8"/><circle cx="10" cy="4.5" r=".8" fill="currentColor"/><path d="M4 12h6" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><line x1="7" y1="9" x2="7" y2="12" stroke="currentColor" stroke-width="1"/></svg>`,
  // SOP标准作业流程 — 流程链
  'sop-flow': `<svg viewBox="0 0 14 14" fill="none"><circle cx="2.5" cy="3" r="1.5" stroke="currentColor" stroke-width="1.2"/><rect x="6" y="1.5" width="3" height="3" rx=".5" stroke="currentColor" stroke-width="1.2"/><polygon points="12,3 13,4 12,5 11,4" fill="currentColor"/><path d="M4 3h2M9 3h2" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><rect x="1.5" y="9" width="3" height="3" rx=".5" stroke="currentColor" stroke-width="1.2"/><circle cx="9.5" cy="10.5" r="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M4.5 10.5h3.5" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><path d="M3 6v3M11 5v4.5" stroke="currentColor" stroke-width=".8" opacity=".5"/></svg>`,
  // 建模平台 — 表设计蓝图
  'model-design': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="1.5" width="12" height="11" rx="1" stroke="currentColor" stroke-width="1.2"/><rect x="3" y="4" width="3.5" height="2.5" rx=".4" stroke="currentColor" stroke-width=".8" fill="currentColor" opacity=".15"/><rect x="7.5" y="4" width="3.5" height="2.5" rx=".4" stroke="currentColor" stroke-width=".8" fill="currentColor" opacity=".15"/><rect x="3" y="8" width="3.5" height="2.5" rx=".4" stroke="currentColor" stroke-width=".8" fill="currentColor" opacity=".15"/><rect x="7.5" y="8" width="3.5" height="2.5" rx=".4" stroke="currentColor" stroke-width=".8" fill="currentColor" opacity=".15"/><path d="M5 2.5v1M9 2.5v1" stroke="currentColor" stroke-width=".7" stroke-linecap="round"/></svg>`,

  // ===== 补充缺失的菜单图标 =====
  // 质量治理 — 安全盾牌+对勾
  'safety': `<svg viewBox="0 0 14 14" fill="none"><path d="M7 1L2 3.5v3.8c0 2.8 1.8 5.1 5 5.7 3.2-.6 5-2.9 5-5.7V3.5L7 1z" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M5 7l1.5 1.5L9 5.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  // 数据画像 — 人像轮廓
  'profile': `<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="4.5" r="3.2" stroke="currentColor" stroke-width="1.2"/><path d="M2 12.5c0-3 2.2-5 5-5s5 2 5 5" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>`,
  // 血缘分析 — 分享/分叉箭头
  'share-alt': `<svg viewBox="0 0 14 14" fill="none"><circle cx="3" cy="7" r="2" stroke="currentColor" stroke-width="1.2"/><circle cx="11" cy="3" r="2" stroke="currentColor" stroke-width="1.2"/><circle cx="11" cy="11" r="2" stroke="currentColor" stroke-width="1.2"/><path d="M4.5 6L9.5 4M4.5 8l5 3" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
  // 业务看板 — 仪表盘+柱状图
  'chart-dashboard': `<svg viewBox="0 0 14 14" fill="none"><rect x="1" y="8" width="2.5" height="5" rx=".6" fill="currentColor" opacity=".45"/><rect x="4.3" y="5.5" width="2.5" height="7.5" rx=".6" fill="currentColor" opacity=".65"/><rect x="7.6" y="3" width="2.5" height="10" rx=".6" fill="currentColor" opacity=".85"/><rect x="10.9" y="6" width="2.5" height="7" rx=".6" fill="currentColor"/><path d="M5.7 5L3.6 3.4" stroke="currentColor" stroke-width=".7" stroke-linecap="round"/></svg>`,
  // 提需求 — 表单/剪贴板
  'form': `<svg viewBox="0 0 14 14" fill="none"><rect x="2.5" y="1.5" width="9" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="5" y1="5" x2="9" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="5" y1="7" x2="9" y2="7" stroke="currentColor" stroke-width=".8"/><line x1="5" y1="9" x2="8" y2="9" stroke="currentColor" stroke-width=".8"/><path d="M5 1.5v.8a.7.7 0 00.7.7h2.6a.7.7 0 00.7-.7v-.8" stroke="currentColor" stroke-width=".8" fill="none"/></svg>`,
}

export default {
  name: 'SvgIcon',
  props: {
    iconClass: {
      type: String,
      required: true
    },
    className: {
      type: String,
      default: ''
    },
    size: {
      type: String,
      default: '1em'
    }
  },
  computed: {
    svgContent() {
      return ICONS[this.iconClass] || ''
    }
  }
}
</script>

<style scoped>
.svg-icon-inline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1em;
  height: 1em;
  vertical-align: -0.15em;
  color: inherit;
  overflow: hidden;
  flex-shrink: 0;
}

.svg-icon-inline ::v-deep svg {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
