<!--
  页面使用说明书抽屉组件（PageGuideDrawer）

  设计背景：
    为便于数据管理员快速了解各功能页面的用途、操作方式和字段含义，
    在每个核心业务页面的标题栏右侧放置"使用说明"按钮，点击后弹出本抽屉。

  使用方法：
    <PageGuideDrawer page-key="issues" />

  说明书数据来源：src/data/pageGuides.js
    每个 pageKey 对应一个结构化说明书对象：
    {
      pageTitle: '页面标题',
      purpose: '页面用途说明',
      modules: [{ name, desc }],     // 功能模块说明
      steps: [{ step, desc }],       // 操作步骤
      fields: [{ field, desc }],     // 关键字段说明
      notes: ['注意事项1', ...]       // 注意事项
    }
-->
<template>
  <span class="page-guide-wrapper">
    <!-- 触发按钮：question-circle 图标 + 文字 -->
    <a-button
      type="link"
      size="small"
      class="guide-trigger-btn"
      @click="visible = true"
    >
      <a-icon type="question-circle" />
      <span class="btn-text">使用说明</span>
    </a-button>

    <!-- 说明书抽屉 -->
    <a-drawer
      :visible="visible"
      :width="560"
      :title="null"
      placement="right"
      :body-style="{ padding: '0' }"
      @close="visible = false"
    >
      <div v-if="guide" class="guide-container">
        <!-- 抽屉头部：页面标题 + 关闭按钮 -->
        <div class="guide-header">
          <div class="header-left">
            <span class="title-bar"></span>
            <a-icon type="book" class="header-icon" />
            <span class="header-title">{{ guide.pageTitle }} · 使用说明书</span>
          </div>
          <a-icon type="close" class="close-btn" @click="visible = false" />
        </div>

        <!-- 内容区域：可滚动 -->
        <div class="guide-body">
          <!-- 1. 页面用途 -->
          <section class="guide-section">
            <h3 class="section-title">
              <a-icon type="info-circle" class="section-icon" />页面用途
            </h3>
            <p class="section-text">{{ guide.purpose }}</p>
          </section>

          <!-- 2. 功能模块 -->
          <section v-if="guide.modules && guide.modules.length" class="guide-section">
            <h3 class="section-title">
              <a-icon type="appstore" class="section-icon" />功能模块
            </h3>
            <a-descriptions size="small" :column="1" bordered>
              <a-descriptions-item
                v-for="(mod, idx) in guide.modules"
                :key="idx"
                :label="mod.name"
              >
                {{ mod.desc }}
              </a-descriptions-item>
            </a-descriptions>
          </section>

          <!-- 3. 操作步骤 -->
          <section v-if="guide.steps && guide.steps.length" class="guide-section">
            <h3 class="section-title">
              <a-icon type="ordered-list" class="section-icon" />操作步骤
            </h3>
            <a-steps
              :current="guide.steps.length"
              direction="vertical"
              size="small"
            >
              <a-step
                v-for="(s, idx) in guide.steps"
                :key="idx"
                :title="`步骤 ${idx + 1}`"
                :description="s.desc"
              />
            </a-steps>
          </section>

          <!-- 4. 关键字段说明 -->
          <section v-if="guide.fields && guide.fields.length" class="guide-section">
            <h3 class="section-title">
              <a-icon type="table" class="section-icon" />关键字段说明
            </h3>
            <vxe-table
              :data="guide.fields"
              border
              stripe
              size="small"
              max-height="240"
              show-overflow="title"
              :row-config="{ isHover: true }"
            >
              <vxe-column field="field" title="字段名" width="140" show-overflow="title" />
              <vxe-column field="desc" title="说明" min-width="280" show-overflow="title" />
            </vxe-table>
          </section>

          <!-- 5. 注意事项 -->
          <section v-if="guide.notes && guide.notes.length" class="guide-section">
            <h3 class="section-title">
              <a-icon type="warning" class="section-icon" />注意事项
            </h3>
            <a-alert
              v-for="(note, idx) in guide.notes"
              :key="idx"
              type="warning"
              show-icon
              style="margin-bottom: 8px;"
            >
              <span slot="message">{{ note }}</span>
            </a-alert>
          </section>
        </div>

        <!-- 抽屉底部 -->
        <div class="guide-footer">
          <span class="footer-text">航枢数据治理平台 · 操作说明</span>
          <a-button size="small" @click="visible = false">关闭</a-button>
        </div>
      </div>

      <!-- 未找到说明书数据时的兜底 -->
      <div v-else class="guide-empty">
        <a-empty description="暂无使用说明" />
      </div>
    </a-drawer>
  </span>
</template>

<script>
import { pageGuides } from '@projectPages/avicit/form/dataGovernance/data/pageGuides'

export default {
  name: 'PageGuideDrawer',
  props: {
    // 页面标识，对应 pageGuides.js 中的 key
    pageKey: {
      type: String,
      required: true
    }
  },
  data() {
    return {
      visible: false
    }
  },
  computed: {
    /**
     * 获取当前页面的说明书数据
     */
    guide() {
      return pageGuides[this.pageKey] || null
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.page-guide-wrapper {
  display: inline-block;
}

/* 触发按钮样式 */
.guide-trigger-btn {
  padding: 0 8px;
  font-size: @font-size-body;
  color: @text-color-secondary;

  &:hover {
    color: @brand-primary;
  }

  .btn-text {
    margin-left: 2px;
  }
}

/* 抽屉容器 */
.guide-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

/* 抽屉头部 */
.guide-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: @space-lg @space-xl;
  background: @bg-color-light;
  border-bottom: 1px solid @border-color;

  .header-left {
    display: flex;
    align-items: center;
  }

  .title-bar {
    display: inline-block;
    width: 4px;
    height: 18px;
    background: @brand-primary;
    border-radius: 2px;
    margin-right: @space-sm;
  }

  .header-icon {
    color: @brand-primary;
    font-size: @font-size-h3;
    margin-right: @space-sm;
  }

  .header-title {
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @text-color;
  }

  .close-btn {
    color: @text-color-muted;
    cursor: pointer;
    font-size: @font-size-h3;
    transition: color 0.2s;

    &:hover {
      color: @text-color;
    }
  }
}

/* 内容区域：可滚动 */
.guide-body {
  flex: 1;
  overflow-y: auto;
  padding: @space-lg @space-xl;
}

/* 各章节 */
.guide-section {
  margin-bottom: @space-xl;

  .section-title {
    display: flex;
    align-items: center;
    font-size: @font-size-h3;
    font-weight: @font-weight-semibold;
    color: @text-color;
    margin-bottom: @space-md;
    padding-bottom: @space-sm;
    border-bottom: 1px solid @border-color-split;
  }

  .section-icon {
    color: @brand-primary;
    margin-right: @space-sm;
    font-size: @font-size-h3;
  }

  .section-text {
    font-size: @font-size-body;
    color: @text-color-secondary;
    line-height: @line-height-body;
    margin: 0;
  }
}

/* vxe-table 表头样式穿透 */
.guide-section ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.guide-section ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

/* 空状态 */
.guide-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

/* 抽屉底部 */
.guide-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: @space-md @space-xl;
  background: @bg-color-light;
  border-top: 1px solid @border-color;

  .footer-text {
    font-size: @font-size-sm;
    color: @text-color-muted;
  }
}
</style>
