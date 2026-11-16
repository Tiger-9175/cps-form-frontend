<template>
  <div class="setting-page">
    <!-- 数据来源状态 -->
    <div class="engine-banner" :class="mockEnabled ? 'engine-off' : 'engine-on'">
      <div class="engine-info">
        <span class="engine-ico">{{ mockEnabled ? '⚡' : '🔗' }}</span>
        <div>
          <div class="engine-title">
            指标数据来源：{{ mockEnabled ? '本机样例数据' : '内网指标平台' }}
          </div>
          <div class="engine-desc">
            {{ mockEnabled
              ? '当前为 local 联调模式，3 条样例指标指向 /api/form/chatbi-mock；上线前需替换为真实指标平台地址并关闭 mock。'
              : '指标字典中的 ENDPOINT 指向真实指标平台，问答只走指标 API 单一数据通路。' }}
          </div>
        </div>
      </div>
      <span class="engine-badge">{{ mockEnabled ? 'DEMO' : 'LIVE' }}</span>
    </div>

    <!-- 指标平台接入方式（只读说明） -->
    <div class="set-card">
      <div class="set-card-head">
        <span class="set-card-title">指标平台接入方式</span>
        <span class="set-card-sub">API 只读接入，不直连数据库</span>
      </div>
      <div class="api-note">
        <p><b>ChatBI 不直接连接指标平台数据库</b>，也不共享数据库账号；只通过指标平台对外暴露的 HTTP API 取数。</p>
        <ul>
          <li>每个指标在「指标字典」登记一个 <code>ENDPOINT</code>（支持 <code>{month}</code> 占位符）。</li>
          <li>提问命中指标后，由 cps-form 后端发起 API 请求，浏览器不直接访问指标平台。</li>
          <li>返回 JSON 自动归一化为列/行（信封、二维表、记录数组、单值等形态），再做字段映射与图表推荐。</li>
          <li>出站请求受超时、主机白名单、响应体大小上限约束；全部为只读查询，不写入指标平台。</li>
        </ul>
      </div>
    </div>

    <!-- 指标平台参数 -->
    <div class="set-card">
      <div class="set-card-head">
        <span class="set-card-title">指标平台参数</span>
        <span class="set-card-sub">保存后热生效（超时需重启）</span>
      </div>
      <div class="set-grid">
        <div class="f-item">
          <div class="f-label">接口超时(秒)</div>
          <a-input-number v-model="form['metric.timeout-seconds']" :min="1" :max="300" style="width: 100%" />
        </div>
        <div class="f-item">
          <div class="f-label">主机白名单</div>
          <a-input v-model="form['metric.allowed-hosts']" placeholder="空=不限制；多个用逗号分隔" />
        </div>
        <div class="f-item hint-cell span2">
          <div class="f-hint">白名单用于防止指标 ENDPOINT 被配置为任意外呼地址（SSRF）；超时由 RestTemplate 启动时确定，修改后需重启。</div>
        </div>
      </div>
    </div>

    <!-- 运行参数 -->
    <div class="set-card">
      <div class="set-card-head">
        <span class="set-card-title">运行参数</span>
        <span class="set-card-sub">保存后热生效</span>
      </div>
      <div class="set-grid">
        <div class="f-item">
          <div class="f-label">会话缓存上限</div>
          <a-input-number v-model="form['session.max']" :min="10" :max="10000" :step="50" style="width: 100%" />
        </div>
        <div class="f-item">
          <div class="f-label">分页大小上限</div>
          <a-input-number v-model="form['page.max-size']" :min="10" :max="500" :step="10" style="width: 100%" />
        </div>
      </div>
    </div>

    <!-- 大模型（可选）：只做指标匹配兜底，不生成/执行 SQL -->
    <div class="set-card">
      <div class="set-card-head">
        <span class="set-card-title">大模型（可选）</span>
        <span class="set-card-sub">仅用于指标匹配兜底，不生成 SQL</span>
      </div>
      <div class="llm-switch">
        <a-switch v-model="llmEnabled" />
        <span class="llm-switch-label">启用大模型兜底</span>
        <span class="llm-state" :class="{ ok: llmConfigured }">
          {{ llmConfigured ? '已配置' : '未配置' }}
        </span>
      </div>
      <div class="set-grid">
        <div class="f-item span2">
          <div class="f-label">接口地址 Base URL（OpenAI 兼容）</div>
          <a-input v-model="form['llm.base-url']" placeholder="https://api.openai.com/v1 或内网模型网关" />
        </div>
        <div class="f-item">
          <div class="f-label">模型名称</div>
          <a-input v-model="form['llm.model']" placeholder="gpt-4o-mini / deepseek-chat / qwen-plus" />
        </div>
        <div class="f-item">
          <div class="f-label">API Key</div>
          <a-input-password v-model="form['llm.api-key']" :placeholder="apiKeyHint" />
        </div>
        <div class="f-item">
          <div class="f-label">Temperature (0 ~ 2)</div>
          <a-input-number v-model="form['llm.temperature']" :min="0" :max="2" :step="0.1" style="width: 100%" />
        </div>
        <div class="f-item">
          <div class="f-label">超时(秒)</div>
          <a-input-number v-model="form['llm.timeout-seconds']" :min="5" :max="120" style="width: 100%" />
        </div>
        <div class="f-item">
          <div class="f-label">输入价 / 千 token</div>
          <a-input-number v-model="form['llm.price-input-per-1k']" :min="0" :step="0.001" style="width: 100%" />
        </div>
        <div class="f-item">
          <div class="f-label">输出价 / 千 token</div>
          <a-input-number v-model="form['llm.price-output-per-1k']" :min="0" :step="0.001" style="width: 100%" />
        </div>
        <div class="f-item hint-cell span2">
          <div class="f-hint">
            API Key 加密存储、只回显掩码，留空表示保持原值不变；大模型只从已登记指标中挑选，
            不确定时回退到规则候选，不会编造指标或生成 SQL。
          </div>
        </div>
      </div>
      <div class="llm-test">
        <a-button size="small" icon="api" :loading="testing" :disabled="!llmConfigured" @click="test">
          测试连接
        </a-button>
        <span v-if="testMessage" class="test-msg" :class="testOk ? 'test-ok' : 'test-bad'">{{ testMessage }}</span>
      </div>
    </div>

    <!-- 大模型用量（近 7 天，当前账号） -->
    <div class="set-card">
      <div class="set-card-head">
        <span class="set-card-title">大模型用量（近 7 天）</span>
        <span class="set-card-sub">成本按上方单价估算，仅统计当前账号</span>
        <a class="usage-refresh" @click="loadUsage">刷新</a>
      </div>
      <div class="usage-grid">
        <div class="usage-cell">
          <b>{{ usage.calls || 0 }}</b>
          <span>调用次数</span>
        </div>
        <div class="usage-cell">
          <b>{{ usage.totalTokens || 0 }}</b>
          <span>总 token</span>
        </div>
        <div class="usage-cell">
          <b>{{ fmtCost(usage.cost) }}</b>
          <span>预估成本</span>
        </div>
        <div class="usage-cell">
          <b>{{ usage.avgLatencyMs || 0 }} ms</b>
          <span>平均耗时</span>
        </div>
      </div>
      <a-table
        :columns="usageColumns"
        :data-source="usage.recent || []"
        :loading="usageLoading"
        row-key="id"
        size="small"
        :pagination="false"
      >
        <template slot="time" slot-scope="text">{{ fmtTime(text) }}</template>
        <template slot="purpose" slot-scope="text">{{ purposeLabel(text) }}</template>
        <template slot="tokens" slot-scope="text, record">
          {{ record.promptTokens || 0 }} / {{ record.completionTokens || 0 }} / {{ record.totalTokens || 0 }}
        </template>
        <template slot="cost" slot-scope="text">{{ fmtCost(text) }}</template>
        <template slot="success" slot-scope="text">
          <a-tag :color="text === 'Y' ? 'green' : 'red'">{{ text === 'Y' ? '成功' : '失败' }}</a-tag>
        </template>
      </a-table>
    </div>

    <div class="save-bar">
      <a-button type="primary" size="large" :loading="saving" @click="save">保存设置</a-button>
      <span class="save-tip">除指标接口超时外，保存后立即生效</span>
    </div>
  </div>
</template>

<script>
import { fetchSettings, saveSettings, testLlm, fetchLlmUsage } from '../data/chatbiAdminService'

export default {
  name: 'AdminSettingPage',
  data() {
    return {
      loading: false,
      saving: false,
      mockEnabled: false,
      llmEnabled: false,
      llmConfigured: false,
      apiKeyMasked: '',
      testing: false,
      testMessage: '',
      testOk: false,
      usageLoading: false,
      usage: { calls: 0, totalTokens: 0, cost: 0, avgLatencyMs: 0, recent: [] },
      usageColumns: [
        { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 140, scopedSlots: { customRender: 'time' } },
        { title: '用途', dataIndex: 'purpose', key: 'purpose', width: 105, scopedSlots: { customRender: 'purpose' } },
        { title: '模型', dataIndex: 'model', key: 'model', width: 130, ellipsis: true },
        { title: 'token(入/出/总)', key: 'tokens', width: 150, scopedSlots: { customRender: 'tokens' } },
        { title: '成本', dataIndex: 'cost', key: 'cost', width: 90, scopedSlots: { customRender: 'cost' } },
        { title: '耗时', dataIndex: 'latencyMs', key: 'latencyMs', width: 80, customRender: t => (t || 0) + ' ms' },
        { title: '结果', dataIndex: 'success', key: 'success', width: 70, scopedSlots: { customRender: 'success' } }
      ],
      form: {
        'metric.timeout-seconds': 30,
        'metric.allowed-hosts': '',
        'session.max': 500,
        'page.max-size': 200,
        'llm.base-url': 'https://api.openai.com/v1',
        'llm.model': 'gpt-4o-mini',
        'llm.api-key': '',
        'llm.temperature': 0.1,
        'llm.timeout-seconds': 30,
        'llm.price-input-per-1k': 0,
        'llm.price-output-per-1k': 0
      }
    }
  },
  computed: {
    apiKeyHint() {
      return this.apiKeyMasked
        ? `已配置 ${this.apiKeyMasked}，留空保持不变`
        : '填写 API Key'
    }
  },
  mounted() {
    this.load()
    this.loadUsage()
  },
  methods: {
    async load() {
      this.loading = true
      try {
        const data = await fetchSettings()
        this.mockEnabled = !!data.mockEnabled
        this.llmEnabled = !!data.llmEnabled
        this.llmConfigured = !!data.llmConfigured
        const s = data.settings || {}
        Object.keys(this.form).forEach(k => {
          if (s[k] !== undefined && s[k] !== null) {
            this.form[k] = s[k]
          }
        })
        ;['metric.timeout-seconds', 'session.max', 'page.max-size',
          'llm.temperature', 'llm.timeout-seconds',
          'llm.price-input-per-1k', 'llm.price-output-per-1k'].forEach(k => {
          if (this.form[k] != null && this.form[k] !== '') this.form[k] = Number(this.form[k])
        })
        this.apiKeyMasked = s['llm.api-key'] || ''
        // 掩码只用于提示，输入框始终留空；留空提交 = 保持原密钥
        this.form['llm.api-key'] = ''
      } catch (e) {
        this.$message.error('设置加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    async save() {
      this.saving = true
      try {
        const payload = { ...this.form, 'llm.enabled': String(this.llmEnabled) }
        const res = await saveSettings(payload)
        if (res && res.restartRequired) {
          this.$message.warning('已保存；指标接口超时需重启服务后生效')
        } else {
          this.$message.success('设置已保存并生效')
        }
        this.load()
        this.loadUsage()
      } catch (e) {
        this.$message.error('保存失败: ' + e.message)
      } finally {
        this.saving = false
      }
    },
    async test() {
      this.testing = true
      this.testMessage = ''
      try {
        const r = await testLlm()
        this.testOk = true
        this.testMessage = '连接成功' + (r.reply ? '：' + r.reply : '')
      } catch (e) {
        this.testOk = false
        this.testMessage = e && e.message ? e.message : '连接失败'
      } finally {
        this.testing = false
        this.loadUsage()
      }
    },
    async loadUsage() {
      this.usageLoading = true
      try {
        const data = await fetchLlmUsage(7, 20)
        this.usage = data || this.usage
      } catch (e) {
        console.warn('load LLM usage failed:', e)
      } finally {
        this.usageLoading = false
      }
    },
    purposeLabel(p) {
      const map = {
        metric_pick: '指标匹配',
        table_analyze: '宽表分析',
        summary: '结论摘要',
        test: '连通测试',
        general: '通用'
      }
      return map[p] || p || '-'
    },
    fmtTime(v) {
      return v ? String(v).replace('T', ' ').slice(0, 19) : '—'
    },
    fmtCost(v) {
      const n = Number(v || 0)
      return n.toFixed(4)
    }
  }
}
</script>

<style scoped>
.setting-page {
  max-width: 880px;
}

.engine-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  border-radius: 14px;
  padding: 16px 20px;
  margin-bottom: 18px;
}

.engine-on {
  background: linear-gradient(120deg, #eef2ff, #f5f3ff);
  border: 1px solid #c7d2fe;
}

.engine-off {
  background: linear-gradient(120deg, #fffbeb, #fff7ed);
  border: 1px solid #fde68a;
}

.engine-info {
  display: flex;
  align-items: center;
  gap: 14px;
}

.engine-ico {
  font-size: 26px;
}

.engine-title {
  font-size: 14.5px;
  font-weight: 700;
  color: #1f2337;
}

.engine-desc {
  font-size: 12px;
  color: #8b8fa3;
  margin-top: 3px;
  max-width: 560px;
  line-height: 1.5;
}

.engine-badge {
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 1.5px;
  padding: 3px 10px;
  border-radius: 999px;
  flex-shrink: 0;
}

.engine-on .engine-badge {
  color: #4f46e5;
  background: rgba(79, 70, 229, 0.1);
  border: 1px solid rgba(79, 70, 229, 0.25);
}

.engine-off .engine-badge {
  color: #b45309;
  background: rgba(217, 119, 6, 0.1);
  border: 1px solid rgba(217, 119, 6, 0.25);
}

.api-note {
  font-size: 12.5px;
  color: #5c6178;
  line-height: 1.75;
}

.api-note p {
  margin: 0 0 6px;
}

.api-note ul {
  margin: 0;
  padding-left: 18px;
}

.api-note li {
  margin: 2px 0;
}

.api-note code {
  font-family: Consolas, monospace;
  font-size: 11.5px;
  color: #7c3aed;
  background: #f1edfd;
  padding: 1px 5px;
  border-radius: 4px;
}

.llm-switch {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.llm-switch-label {
  font-size: 13px;
  color: #3a3f57;
}

.llm-state {
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 999px;
  color: #b45309;
  background: rgba(217, 119, 6, 0.1);
}

.llm-state.ok {
  color: #0d9488;
  background: rgba(13, 148, 136, 0.1);
}

.llm-test {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}

.usage-refresh {
  margin-left: auto;
  font-size: 12px;
  color: #6366f1;
}

.usage-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}

.usage-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid #eef0f7;
  border-radius: 10px;
  background: #f8fafc;
}

.usage-cell b {
  font-size: 18px;
  color: #1f2337;
}

.usage-cell span {
  font-size: 11.5px;
  color: #8b8fa3;
}

.test-msg {
  font-size: 12px;
}

.test-ok {
  color: #0d9488;
}

.test-bad {
  color: #e11d48;
}

.set-card {
  background: #fff;
  border: 1px solid #e9ebf3;
  border-radius: 14px;
  padding: 18px 20px;
  margin-bottom: 18px;
}

.set-card-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 16px;
}

.set-card-title {
  font-size: 15px;
  font-weight: 700;
  color: #1f2337;
}

.set-card-sub {
  font-size: 12px;
  color: #9aa0b4;
}

.set-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px 16px;
}

.f-item.span2 {
  grid-column: span 2;
}

.f-label {
  font-size: 12.5px;
  font-weight: 700;
  color: #5c6178;
  margin-bottom: 6px;
}

.f-hint {
  font-size: 11.5px;
  color: #9aa0b4;
  background: #f8f9fc;
  border-radius: 10px;
  padding: 12px 14px;
  line-height: 1.6;
  align-self: end;
}

.save-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-top: 4px;
}

.save-tip {
  font-size: 12px;
  color: #9aa0b4;
}
</style>
