<template>
  <div class="api-detail-view">
    <a-spin :spinning="loading">
      <div v-if="detail">
        <!-- 基本信息 -->
        <a-descriptions :column="2" bordered size="small" class="info-block">
          <a-descriptions-item label="接口路径">
            <code>{{ detail.apiPath }}</code>
          </a-descriptions-item>
          <a-descriptions-item label="请求方式">
            <a-tag :color="detail.apiMode === 'GET' ? 'green' : 'blue'">{{ detail.apiMode }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="所属表">{{ detail.tableName }}</a-descriptions-item>
          <a-descriptions-item label="已调用">{{ detail.totalCalls || 0 }} 次</a-descriptions-item>
          <a-descriptions-item label="发布时间">{{ detail.publishTime || '-' }}</a-descriptions-item>
          <a-descriptions-item label="更新时间">{{ detail.updateTime || '-' }}</a-descriptions-item>
        </a-descriptions>

        <!-- 描述 -->
        <div class="section" v-if="detail.description">
          <h4>功能说明</h4>
          <p>{{ detail.description }}</p>
        </div>

        <!-- 查询参数 -->
        <div class="section" v-if="queryParams.length > 0">
          <h4>查询参数</h4>
          <a-table :columns="paramColumns" :data-source="queryParams" :pagination="false" size="small" row-key="paramName" />
        </div>

        <!-- 已有 Key -->
        <div class="section" v-if="myKey">
          <a-alert type="success" show-icon>
            <template #message>
              您已申请过此 API 的 Key：
              <a-tag color="green">{{ maskKey(myKey.keyValue) }}</a-tag>
              <a-button type="link" size="small" @click="copyKey">复制</a-button>
            </template>
          </a-alert>
        </div>

        <!-- 申请 Key -->
        <div class="section apply-section" v-if="!myKey">
          <h4>申请 API Key</h4>
          <a-form layout="inline">
            <a-form-item label="申请理由">
              <a-input v-model="applyReason" placeholder="请输入用途说明（如：用户报表数据导出）" style="width: 260px" />
            </a-form-item>
            <a-form-item>
              <a-button type="primary" @click="handleApply" :loading="applying">
                立即申请
              </a-button>
            </a-form-item>
          </a-form>
        </div>

        <!-- 代码片段 -->
        <div class="section">
          <h4>调用代码片段</h4>
          <a-tabs :activeKey="activeTab" @change="onTabChange">
            <a-tab-pane v-for="(code, lang) in snippets" :key="lang" :tab="tabLabel(lang)">
              <div class="code-block">
                <pre><code>{{ code }}</code></pre>
                <a-button type="link" class="copy-btn" @click="copyCode(code)">复制代码</a-button>
              </div>
            </a-tab-pane>
          </a-tabs>
        </div>
      </div>
    </a-spin>
  </div>
</template>

<script>
import { message } from 'ant-design-vue'
import apiMarketService from '../data/apiMarketService'

export default {
  name: 'ApiDetailView',
  props: {
    api: { type: Object, default: null }
  },
  data() {
    return {
      loading: false,
      detail: null,
      applying: false,
      applyReason: '',
      activeTab: 'curl',
      myKey: null,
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
      if (this.myKey) {
        const filled = {}
        for (const [lang, code] of Object.entries(this.detail.snippets)) {
          filled[lang] = code.replace('{您的API_KEY}', this.myKey.keyValue)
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
    }
  },
  watch: {
    api: {
      immediate: true,
      handler() {
        if (this.api) this.loadDetail()
      }
    }
  },
  methods: {
    tabLabel(lang) {
      const map = { curl: 'curl', python: 'Python', javascript: 'JavaScript', java: 'Java', csharp: 'C#' }
      return map[lang] || lang
    },
    onTabChange(key) {
      this.activeTab = key
    },
    maskKey(key) {
      return key ? key.substring(0, 15) + '...' + key.substring(key.length - 8) : ''
    },
    copyKey() {
      if (this.myKey) {
        navigator.clipboard.writeText(this.myKey.keyValue)
        message.success('Key 已复制到剪贴板')
      }
    },
    copyCode(code) {
      navigator.clipboard.writeText(code)
      message.success('代码已复制到剪贴板')
    },
    async handleApply() {
      if (!this.detail) return
      this.applying = true
      try {
        const userId = localStorage.getItem('currentUserId') || 'default'
        const res = await apiMarketService.applyKey({
          apiId: this.detail.id,
          reason: this.applyReason,
          applicant: userId,
          applicantId: userId
        })
        const apiKey = res.apiKey
        if (apiKey) {
          this.myKey = { keyValue: apiKey }
          message.success('Key 申请成功！')
        } else {
          message.error('申请失败: ' + (res.message || ''))
        }
      } finally {
        this.applying = false
      }
    },
    async loadDetail() {
      if (!this.api) return
      this.loading = true
      try {
        const res = await apiMarketService.getDetail(this.api.id)
        this.detail = res.data
        try {
          const keysRes = await apiMarketService.getMyKeys()
          const keys = keysRes.data || []
          this.myKey = keys.find(k => k.apiId === this.api.id && k.status === 'ACTIVE') || null
        } catch (e) { console.error('获取我的密钥失败:', e) }
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.api-detail-view { padding: 4px 0; }
.info-block { margin-bottom: 20px; }
.info-block code { font-size: 13px; color: @error-color; }
.section { margin-bottom: 20px; }
.section h4 {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 10px;
  border-left: 3px solid @brand-primary;
  padding-left: 8px;
  color: @text-color;
}
.apply-section { background: @bg-color-light; padding: 16px; border-radius: @card-radius; }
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
  white-space: pre-wrap;
  word-break: break-all;
}
.copy-btn { position: absolute; top: 10px; right: 10px; color: #888; }
</style>
