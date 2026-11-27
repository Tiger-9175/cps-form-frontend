<template>
  <div class="next-chat">
    <div class="next-chat-head">
      <div>
        <div class="next-chat-title">受控语义问数</div>
        <div class="next-chat-desc">基于语义数据集生成 SQL，执行前统一校验；回答与旧 ChatBI 完全独立。</div>
      </div>
      <div class="next-chat-actions">
        <a-radio-group v-model="engine" size="small" button-style="solid">
          <a-radio-button value="auto">自动</a-radio-button>
          <a-radio-button value="llm">LLM</a-radio-button>
          <a-radio-button value="rule">规则</a-radio-button>
        </a-radio-group>
        <a-button size="small" icon="plus" @click="newSession">新会话</a-button>
      </div>
    </div>

    <div class="next-examples">
      <span class="next-example-label">试试：</span>
      <a-tag v-for="q in examples" :key="q" class="next-example" @click="useExample(q)">{{ q }}</a-tag>
    </div>

    <div ref="scroll" class="next-messages">
      <div v-if="!messages.length" class="next-empty">
        <div class="next-empty-icon">N</div>
        <div class="next-empty-title">从问题到受控 SQL</div>
        <div class="next-empty-text">
          新平台只使用语义模型中的 10 个数据集，生成 SQL 必须通过表白名单、只读和行数限制。
        </div>
      </div>

      <div v-for="(m, i) in messages" :key="i" class="next-msg" :class="m.role">
        <div class="next-avatar">{{ m.role === 'user' ? '我' : 'N' }}</div>
        <div class="next-bubble">
          <div v-if="m.role === 'user'" class="next-user-text">{{ m.text }}</div>
          <div v-else-if="m.loading" class="next-loading">正在生成并校验 SQL…</div>
          <template v-else>
            <div v-if="!m.result || !m.result.success" class="next-error">
              {{ (m.result && m.result.error) || m.error || '查询失败' }}
            </div>
            <template v-else>
              <div class="next-result-card">
                <div class="next-result-head">
                  <div class="next-result-title">
                    {{ m.result.explanation || '查询完成' }}
                  </div>
                  <a
                    v-if="m.result.sql"
                    class="next-sql-toggle"
                    @click="toggleSql(i)"
                  >
                    {{ m.sqlOpen ? '收起 SQL' : '查看 SQL' }}
                  </a>
                </div>
                <div class="next-meta">
                  <span class="next-pill">{{ m.result.engine || 'auto' }}</span>
                  <span class="next-pill">{{ m.result.datasetName || m.result.datasetCode || '-' }}</span>
                  <span class="next-pill">{{ m.result.rowCount }} 行</span>
                  <span class="next-pill">{{ m.result.elapsedMs }}ms</span>
                  <span v-if="m.result.inherited" class="next-pill next-pill-inherit">承接上一问</span>
                </div>
                <div v-if="m.result.resolvedQuestion && m.result.inherited" class="next-resolved">
                  实际执行：{{ m.result.resolvedQuestion }}
                </div>

                <a-table
                  v-if="m.result.rows && m.result.rows.length"
                  class="next-table"
                  size="small"
                  :columns="tableColumns(m.result)"
                  :data-source="tableRows(m.result)"
                  :pagination="false"
                  :scroll="{ x: 'max-content' }"
                />

                <div v-if="m.result.sql && m.sqlOpen" class="next-sql-panel">
                  <pre>{{ m.result.sql }}</pre>
                </div>
              </div>
            </template>
          </template>
        </div>
      </div>
    </div>

    <div class="next-composer">
      <a-textarea
        v-model="question"
        :rows="2"
        placeholder="例如：按业务域统计业务对象数量；或追问：按分类呢 / 只看已发布"
        @pressEnter="onEnter"
      />
      <a-button type="primary" :loading="asking" @click="ask">发送</a-button>
    </div>
  </div>
</template>

<script>
import { askNext } from '../data/nextApi'

export default {
  name: 'NextChatPage',
  data() {
    return {
      question: '',
      sessionId: 'next-' + Date.now(),
      asking: false,
      engine: 'auto',
      messages: [],
      examples: [
        '数据治理平台有多少个业务对象',
        '按业务域统计业务对象数量',
        '成果共享平台有多少条已发布成果',
        '按分类统计成果数量',
        '逻辑字段有多少个',
        '统计快照有多少条'
      ]
    }
  },
  methods: {
    async ask() {
      const q = (this.question || '').trim()
      if (!q || this.asking) return
      this.messages.push({ role: 'user', text: q })
      const assistant = { role: 'assistant', loading: true, result: null, sqlOpen: false }
      this.messages.push(assistant)
      this.question = ''
      this.asking = true
      this.scrollBottom()
      try {
        const result = await askNext(q, this.sessionId, this.engine)
        assistant.result = result
      } catch (e) {
        if (e && e.response && e.response.status === 401) {
          assistant.error = '未识别当前登录用户，请重新登录或刷新门户后再试'
        } else {
          assistant.error = e.message || '网络错误'
        }
      } finally {
        assistant.loading = false
        this.asking = false
        this.scrollBottom()
      }
    },
    onEnter(e) {
      if (e && e.shiftKey) return
      e.preventDefault()
      this.ask()
    },
    useExample(q) {
      this.question = q
      this.ask()
    },
    newSession() {
      this.sessionId = 'next-' + Date.now()
      this.messages = []
    },
    toggleSql(index) {
      const message = this.messages[index]
      if (message) {
        this.$set(message, 'sqlOpen', !message.sqlOpen)
      }
    },
    scrollBottom() {
      this.$nextTick(() => {
        const el = this.$refs.scroll
        if (el) el.scrollTop = el.scrollHeight
      })
    },
    tableColumns(result) {
      return (result.columns || []).map((col, idx) => ({
        title: col,
        dataIndex: 'c' + idx,
        key: 'c' + idx,
        ellipsis: true
      }))
    },
    tableRows(result) {
      return (result.rows || []).map((row, r) => {
        const item = { key: r }
        ;(result.columns || []).forEach((col, c) => {
          item['c' + c] = row[c]
        })
        return item
      })
    }
  }
}
</script>

<style scoped>
.next-chat { display: flex; flex-direction: column; min-height: 620px; }
.next-chat-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 12px; }
.next-chat-title { font-size: 18px; font-weight: 700; color: #111827; }
.next-chat-desc { margin-top: 5px; font-size: 12px; color: #7c8599; }
.next-chat-actions { display: flex; gap: 8px; align-items: center; }
.next-examples { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
.next-example-label { font-size: 11px; color: #94a3b8; }
.next-example { cursor: pointer; border-radius: 12px; font-size: 11px; }
.next-example:hover { color: #4f46e5; border-color: #a5b4fc; }
.next-messages {
  flex: 1; min-height: 360px; max-height: 560px; overflow-y: auto;
  background: #fff; border: 1px solid #e7ebf3; border-radius: 12px; padding: 18px;
}
.next-empty { text-align: center; padding: 70px 20px; }
.next-empty-icon {
  width: 44px; height: 44px; margin: 0 auto 14px; border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  color: #fff; font-weight: 800; background: linear-gradient(135deg, #22d3ee, #6366f1);
}
.next-empty-title { font-size: 15px; font-weight: 600; color: #1f2937; }
.next-empty-text { max-width: 440px; margin: 8px auto 0; font-size: 12px; line-height: 1.7; color: #8b93a7; }
.next-msg { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 20px; }
.next-msg.user { flex-direction: row-reverse; }
.next-avatar {
  width: 28px; height: 28px; flex: 0 0 28px; margin-top: 2px; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  background: #eef2ff; color: #4f46e5; font-size: 11px; font-weight: 700;
}
.next-msg.user .next-avatar { background: #ecfeff; color: #0891b2; }
.next-bubble { min-width: 0; max-width: calc(100% - 50px); }
.next-user-text {
  padding: 9px 12px; border-radius: 10px; background: #4f46e5; color: #fff;
  font-size: 12px; line-height: 1.6; word-break: break-word;
}
.next-result-card {
  overflow: hidden;
  padding: 14px 16px 12px;
  background: #fff;
  border: 1px solid #e7ebf3;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, .04);
}
.next-result-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.next-result-title {
  min-width: 0;
  font-size: 13px;
  font-weight: 600;
  color: #1f2937;
  line-height: 1.55;
  word-break: break-word;
}
.next-sql-toggle {
  flex: 0 0 auto;
  padding: 3px 8px;
  border-radius: 6px;
  background: #eef2ff;
  color: #4f46e5;
  font-size: 10px;
  line-height: 1.5;
  white-space: nowrap;
}
.next-sql-toggle:hover { background: #e0e7ff; color: #3730a3; }
.next-meta { display: flex; gap: 6px; flex-wrap: wrap; margin: 9px 0 2px; }
.next-pill {
  font-size: 10px; color: #64748b; background: #f1f5f9;
  border-radius: 10px; padding: 3px 7px; line-height: 1.3;
}
.next-pill-inherit { color: #7c3aed; background: #f3e8ff; }
.next-resolved { font-size: 11px; color: #7c3aed; margin-top: 7px; line-height: 1.5; }
.next-table { margin-top: 11px; }
.next-table ::v-deep .ant-table { font-size: 11px; }
.next-table ::v-deep .ant-table-thead > tr > th { padding: 7px 8px; white-space: nowrap; }
.next-table ::v-deep .ant-table-tbody > tr > td { padding: 7px 8px; }
.next-sql-panel { margin-top: 10px; }
.next-sql-panel pre {
  margin: 0; padding: 10px; border-radius: 8px; background: #0f172a;
  color: #dbeafe; font-size: 11px; line-height: 1.6; white-space: pre-wrap; word-break: break-all;
}
.next-error { padding: 9px 12px; border-radius: 8px; background: #fff1f2; color: #be123c; font-size: 12px; }
.next-loading { color: #8b93a7; font-size: 12px; padding: 8px 0; }
.next-composer { display: flex; gap: 10px; align-items: flex-end; margin-top: 12px; }
.next-composer .ant-input { resize: none; border-radius: 10px; }
.next-composer .ant-btn { height: 54px; min-width: 78px; border-radius: 10px; background: #4f46e5; border-color: #4f46e5; }

@media (max-width: 768px) {
  .next-chat-head { flex-direction: column; }
  .next-chat-actions { width: 100%; justify-content: space-between; }
  .next-messages { padding: 12px; max-height: none; }
  .next-bubble { max-width: calc(100% - 40px); }
  .next-result-card { padding: 12px; }
  .next-composer { align-items: stretch; }
  .next-composer .ant-btn { height: auto; }
}
</style>
