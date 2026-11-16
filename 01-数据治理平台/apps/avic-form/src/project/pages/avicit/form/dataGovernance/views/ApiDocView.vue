<template>
  <div class="api-doc-view">
    <a-spin :spinning="loading">
      <div v-if="detail">
        <!-- API 信息 -->
        <a-descriptions :column="2" bordered size="small" class="info-block">
          <a-descriptions-item label="接口名称">{{ detail.apiName }}</a-descriptions-item>
          <a-descriptions-item label="请求方式">
            <a-tag :color="detail.apiMode === 'GET' ? 'green' : 'blue'">{{ detail.apiMode }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="路径">
            <code>/api/data/v1/{{ detail.apiPath }}</code>
          </a-descriptions-item>
          <a-descriptions-item label="所属表">{{ detail.tableName }}</a-descriptions-item>
          <a-descriptions-item label="对调上限">{{ rateLimit || 100 }} 次/分钟</a-descriptions-item>
          <a-descriptions-item label="发布日期">{{ detail.publishTime || '-' }}</a-descriptions-item>
        </a-descriptions>

        <!-- 描述 -->
        <div class="section" v-if="detail.description">
          <h4>功能说明</h4>
          <p>{{ detail.description }}</p>
        </div>

        <!-- 您的 Key -->
        <div class="section" v-if="apiKey">
          <h4>您的 API Key</h4>
          <a-input-group compact style="max-width: 500px">
            <a-input :value="apiKey" readonly style="font-family: monospace" />
            <a-button type="primary" @click="copyKey">
              <a-icon type="copy" /> 复制 Key
            </a-button>
          </a-input-group>
          <p class="hint">将此 Key 放入请求头 <code>X-Api-Key</code> 即可调用接口。</p>
        </div>

        <!-- 查询参数 -->
        <div class="section" v-if="queryParams.length > 0">
          <h4>查询参数</h4>
          <a-table :columns="paramColumns" :data-source="queryParams" :pagination="false" size="small" row-key="paramName" />
        </div>

        <!-- 代码片段 -->
        <div class="section">
          <h4>代码示例（Key 已内置，直接复制运行）</h4>
          <a-tabs :activeKey="activeTab" @change="onTabChange">
            <a-tab-pane v-for="(code, lang) in snippets" :key="lang" :tab="tabLabel(lang)">
              <div class="code-block">
                <pre><code>{{ code }}</code></pre>
                <a-button type="link" class="copy-btn" @click="copyCode(code)">复制代码</a-button>
              </div>
            </a-tab-pane>
          </a-tabs>
        </div>

        <!-- 响应示例 -->
        <div class="section">
          <h4>响应格式</h4>
          <div class="code-block">
            <pre><code>{{ responseExample }}</code></pre>
          </div>
        </div>
      </div>
    </a-spin>
  </div>
</template>

<script>
import { message } from 'ant-design-vue'
import apiMarketService from '../data/apiMarketService'

export default {
  name: 'ApiDocView',
  props: {
    apiId: { type: [Number, String], default: null },
    apiKey: { type: String, default: null }
  },
  data() {
    return {
      loading: false,
      detail: null,
      activeTab: 'curl',
      rateLimit: 100,
      paramColumns: [
        { title: '参数名', dataIndex: 'paramName', key: 'paramName' },
        { title: '列名', dataIndex: 'columnName', key: 'columnName' },
        { title: '类型', dataIndex: 'paramType', key: 'paramType' },
        { title: '操作符', dataIndex: 'operator', key: 'operator' },
        { title: '必填', dataIndex: 'required', key: 'required' }
      ]
    }
  },
  computed: {
    snippets() {
      if (!this.detail || !this.detail.snippets) return {}
      if (this.apiKey) {
        const filled = {}
        for (const [lang, code] of Object.entries(this.detail.snippets)) {
          filled[lang] = code.replace('{您的API_KEY}', this.apiKey)
        }
        return filled
      }
      return this.detail.snippets || {}
    },
    queryParams() {
      if (!this.detail || !this.detail.queryParams) return []
      try {
        return typeof this.detail.queryParams === 'string'
          ? JSON.parse(this.detail.queryParams) : this.detail.queryParams
      } catch (e) { return [] }
    },
    responseExample() {
      if (!this.detail || !this.detail.selectedColumns) return '{}'
      try {
        const cols = typeof this.detail.selectedColumns === 'string'
          ? JSON.parse(this.detail.selectedColumns) : (this.detail.selectedColumns || [])
        const example = {}
        cols.forEach(c => {
          const name = c.columnAlias || c.columnName
          example[name] = '示例值'
        })
        return JSON.stringify({ success: true, data: [example], total: 1, pageNum: 1 }, null, 2)
      } catch (e) { return '{}' }
    }
  },
  mounted() {
    this.loadDoc()
  },
  methods: {
    tabLabel(lang) {
      const map = { curl: 'curl', python: 'Python', javascript: 'JavaScript', java: 'Java', csharp: 'C#' }
      return map[lang] || lang
    },
    onTabChange(key) {
      this.activeTab = key
    },
    copyKey() {
      if (this.apiKey) {
        navigator.clipboard.writeText(this.apiKey)
        message.success('Key 已复制到剪贴板')
      }
    },
    copyCode(code) {
      navigator.clipboard.writeText(code)
      message.success('代码已复制到剪贴板')
    },
    async loadDoc() {
      if (!this.apiId) return
      this.loading = true
      try {
        const res = await apiMarketService.getDetail(this.apiId)
        this.detail = res.data
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.api-doc-view { padding: 4px 0; }
.info-block { margin-bottom: 20px; }
.info-block code { font-size: 13px; color: @error-color; }
.section { margin-bottom: 24px; }
.section h4 {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 12px;
  border-left: 3px solid @brand-primary;
  padding-left: 8px;
  color: @text-color;
}
.hint { color: @text-color-muted; margin-top: 8px; font-size: 12px; }
.hint code { background: @bg-color-light; padding: 1px 6px; border-radius: 4px; }
.code-block {
  position: relative;
  background: #1e1e1e;
  border-radius: @card-radius;
  padding: 16px;
}
.code-block pre { margin: 0; overflow-x: auto; }
.code-block code {
  color: #d4d4d4;
  font-size: 13px;
  line-height: 1.7;
  font-family: Consolas, Monaco, monospace;
  white-space: pre;
}
.copy-btn { position: absolute; top: 10px; right: 10px; color: #888 !important; }
</style>
