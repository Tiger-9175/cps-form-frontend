/**
 * 航枢（HangShu）图表颜色常量模块
 * 与 styles/variables.less 中的图表调色板保持严格一致
 * 用于 graph-config.js 等纯 JS 模块中替代硬编码颜色值
 */
const CHART_COLORS = {
  // 品牌主色及衍生
  primary: '#2563EB',            // 对应 @chart-primary / @brand-primary
  primaryLight: 'rgba(37, 99, 235, 0.3)',   // 面积图半透明
  primaryFade: 'rgba(37, 99, 235, 0.05)',   // 面积图极浅
  primaryMid: 'rgba(37, 99, 235, 0.15)',    // 面积图中等透明度

  // 语义色
  success: '#059669',            // 对应 @chart-success / @success-color （军绿）
  warning: '#F59E0B',            // 对应 @chart-warning / @warning-color （琥珀）
  danger: '#EF4444',             // 对应 @chart-danger / @error-color （暖红）
  purple: '#8B5CF6',             // 对应 @chart-purple / @accent-purple
  cyan: '#06B6D4',               // 对应 @chart-cyan / @accent-cyan

  // 文本色
  textPrimary: '#1E293B',        // 对应 @chart-text / @text-color（Slate-800）
  textSecondary: '#475569',      // 对应 @chart-text-secondary / @text-color-secondary（Slate-600）
  textMuted: '#64748B',          // 对应 @chart-text-muted / @text-color-muted（Slate-500）

  // 图表专用语义色（与 Ant Design 旧色对比）
  // #faad14 → @chart-warning, #52c41a → @chart-success, #ff4d4f → @chart-danger

  /**
   * 获取分类色盘（用于饼图/柱状图多系列）
   * @returns {string[]} 品牌统一的分类色盘
   */
  getPalette() {
    return [
      this.primary,
      this.success,
      this.warning,
      this.danger,
      this.purple,
      this.cyan
    ]
  }
}

export default CHART_COLORS
