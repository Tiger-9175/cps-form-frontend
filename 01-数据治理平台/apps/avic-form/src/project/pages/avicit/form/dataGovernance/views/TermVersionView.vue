<!--
  版本历史（TM-05）+ 生命周期（TM-06）
  功能：术语选择器 + 版本时间线 + 版本对比Diff弹窗
-->
<template>
  <div class="term-version-view">
    <a-card :bordered="false" size="small">
      <!-- 术语选择器 -->
      <a-row style="margin-bottom: 16px;">
        <a-col :span="8">
          <a-select
            v-model="selectedTermId"
            placeholder="请搜索并选择术语"
            show-search
            :filter-option="filterTermOption"
            style="width: 100%;"
            @change="onTermChange"
          >
            <a-select-option v-for="term in termOptions" :key="term.id" :value="term.id">
              {{ term.termName }} ({{ term.termCode }})
            </a-select-option>
          </a-select>
        </a-col>
      </a-row>

      <!-- 版本时间线 -->
      <template v-if="versionList.length > 0">
        <a-timeline>
          <a-timeline-item
            v-for="(ver, idx) in versionList"
            :key="ver.id"
            :color="idx === 0 ? 'green' : 'blue'"
          >
            <div class="version-item">
              <div class="version-header">
                <a-tag :color="idx === 0 ? 'green' : 'blue'">v{{ ver.version }}</a-tag>
                <span class="version-date">{{ ver.changeDate }}</span>
                <span class="version-author">变更人: {{ ver.changer }}</span>
                <a-tag :color="getStatusColor(ver.status)" style="margin-left: 8px;">
                  {{ getStatusLabel(ver.status) }}
                </a-tag>
              </div>
              <div class="version-desc">{{ ver.changeDesc }}</div>
              <div class="version-action">
                <a-button v-if="idx < versionList.length - 1" type="link" size="small" @click="showDiffModal(ver, versionList[idx + 1])">
                  对比上一版本
                </a-button>
              </div>
            </div>
          </a-timeline-item>
        </a-timeline>
      </template>
      <template v-else>
        <div style="text-align: center; padding: 60px 0; color: #999;">
          {{ selectedTermId ? '该术语暂无版本记录' : '请先选择一个术语' }}
        </div>
      </template>
    </a-card>

    <!-- Diff对比弹窗 -->
    <a-modal
      title="版本对比"
      :visible="diffVisible"
      width="900px"
      @cancel="diffVisible = false"
      :footer="null"
    >
      <a-row :gutter="16">
        <a-col :span="12">
          <div class="diff-panel">
            <div class="diff-panel-title">
              旧版本 v{{ diffOld ? diffOld.version : '-' }}
              <span style="font-size: 12px; color: #999;">{{ diffOld ? diffOld.changeDate : '' }}</span>
            </div>
            <div class="diff-content">
              <div v-for="(val, key) in diffOld" :key="'old-' + key" class="diff-line"
                :class="{ 'diff-changed': isDiff(key) }">
                <span class="diff-label">{{ key }}:</span>
                <span>{{ val }}</span>
              </div>
            </div>
          </div>
        </a-col>
        <a-col :span="12">
          <div class="diff-panel">
            <div class="diff-panel-title">
              新版本 v{{ diffNew ? diffNew.version : '-' }}
              <span style="font-size: 12px; color: #999;">{{ diffNew ? diffNew.changeDate : '' }}</span>
            </div>
            <div class="diff-content">
              <div v-for="(val, key) in diffNew" :key="'new-' + key" class="diff-line"
                :class="{ 'diff-changed': isDiff(key) }">
                <span class="diff-label">{{ key }}:</span>
                <span>{{ val }}</span>
              </div>
            </div>
          </div>
        </a-col>
      </a-row>
    </a-modal>
  </div>
</template>

<script>

export default {
  name: 'TermVersionView',
  data() {
    return {
      selectedTermId: undefined,
      termOptions: [],
      allVersionData: {}, // { termId: [version records] }
      versionList: [],
      // Diff
      diffVisible: false,
      diffOld: null,
      diffNew: null
    }
  },
  mounted() {
  },
  activated() {
  },
  methods: {
    filterTermOption(input, option) {
      return option.componentOptions.children[0].text.toLowerCase().indexOf(input.toLowerCase()) >= 0
    },
    onTermChange(termId) {
      this.versionList = (this.allVersionData[termId] || []).map(function(v) { return Object.assign({}, v) })
    },
    getStatusColor(status) {
      var map = { 'PUBLISHED': 'green', 'PENDING': 'orange', 'REJECTED': 'red', 'DRAFT': 'default' }
      return map[status] || 'default'
    },
    getStatusLabel(status) {
      var map = { 'PUBLISHED': '已发布', 'PENDING': '待审核', 'REJECTED': '已驳回', 'DRAFT': '草稿' }
      return map[status] || status
    },
    showDiffModal(verNew, verOld) {
      this.diffOld = {
        '术语编码': verOld.termCode || '-',
        '术语名称': verOld.termName || '-',
        '英文名称': verOld.enName || '-',
        '定义说明': verOld.definition || '-',
        '业务规则': verOld.businessRules || '-',
        '变更人': verOld.changer || '-',
        '变更说明': verOld.changeDesc || '-'
      }
      this.diffNew = {
        '术语编码': verNew.termCode || '-',
        '术语名称': verNew.termName || '-',
        '英文名称': verNew.enName || '-',
        '定义说明': verNew.definition || '-',
        '业务规则': verNew.businessRules || '-',
        '变更人': verNew.changer || '-',
        '变更说明': verNew.changeDesc || '-'
      }
      this.diffVisible = true
    },
    isDiff(key) {
      if (!this.diffOld || !this.diffNew) return false
      return String(this.diffOld[key] || '') !== String(this.diffNew[key] || '')
    }
  }
}
</script>

<style scoped>
.term-version-view {
  padding: 0;
}
.version-item {
  padding: 4px 0;
}
.version-header {
  margin-bottom: 4px;
}
.version-date {
  margin-left: 12px;
  color: #999;
  font-size: 13px;
}
.version-author {
  margin-left: 8px;
  color: #666;
  font-size: 13px;
}
.version-desc {
  margin-top: 6px;
  color: #333;
  line-height: 1.5;
}
.version-action {
  margin-top: 4px;
}
.diff-panel {
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  overflow: hidden;
}
.diff-panel-title {
  background: #fafafa;
  padding: 8px 12px;
  font-weight: 600;
  border-bottom: 1px solid #e8e8e8;
}
.diff-content {
  padding: 12px;
}
.diff-line {
  padding: 4px 0;
  font-size: 13px;
}
.diff-line.diff-changed {
  background: #fff7e6;
  padding: 4px 6px;
  border-radius: 2px;
}
.diff-label {
  font-weight: 500;
  margin-right: 8px;
  color: #666;
}
</style>
