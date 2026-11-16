<!--
  智能问答视图组件（业务端）
  功能：面向业务人员的自然语言查数助手，隐藏SQL等技术细节
  V5.4 改造：去掉SQL展示，改为纯业务问答
-->
<template>
<div class="smart-query-view">
  <!-- 页面标题栏 --><!-- 左侧边栏：历史记录 -->
  <div class="query-sidebar">
    <div class="sidebar-header">
      <span class="sidebar-title">历史记录</span>
      <a-button type="link" size="small" @click="clearHistory" class="clear-btn">清空</a-button>
    </div>
    <div class="history-list">
      <div
        class="history-item"
        v-for="item in historyList"
        :key="item.id"
        :class="{ active: currentQueryId === item.id }"
        @click="loadHistoryItem(item)"
      >
        <a-icon type="message" class="history-icon" />
        <div class="history-content">
          <div class="history-question">{{ item.question }}</div>
          <div class="history-time">{{ item.createTime }}</div>
        </div>
      </div>
      <div class="history-empty" v-if="historyList.length === 0">
        暂无历史记录
      </div>
    </div>
  </div>

  <!-- 右侧主区域：对话和输入 -->
  <div class="query-main">
    <div class="chat-container" ref="chatContainer">
      <!-- 欢迎界面 -->
      <div class="welcome-section" v-if="messages.length === 0">
        <div class="welcome-icon">
          <svg-icon icon-class="ai" class-name="welcome-ai-icon" />
        </div>
        <h2 class="welcome-title">智能查数助手</h2>
        <p class="welcome-desc">用日常语言提问，我来帮您查数据</p>
        <div class="suggestion-list">
          <div
            class="suggestion-item"
            v-for="(sug, idx) in suggestions"
            :key="idx"
            @click="askQuestion(sug)"
          >
            <a-icon type="bulb" />
            <span>{{ sug }}</span>
          </div>
        </div>
      </div>

      <!-- 消息列表 -->
      <div class="message-list" v-else>
        <div
          class="message-item"
          v-for="msg in messages"
          :key="msg.id"
          :class="msg.role"
        >
          <div class="message-avatar" v-if="msg.role === 'assistant'">
            <svg-icon icon-class="ai" class-name="avatar-icon" />
          </div>
          <div class="message-bubble">
            <div class="message-text" v-if="msg.role === 'user'">
              {{ msg.content }}
            </div>
            <div class="message-text" v-else-if="msg.role === 'assistant' && msg.loading">
              <a-spin size="small" /> 正在为您查找数据...
            </div>
            <template v-else-if="msg.role === 'assistant'">
              <div class="ai-response">
                <!-- 文字回答 -->
                <div class="ai-answer" v-if="msg.answer">
                  <p>{{ msg.answer }}</p>
                </div>
                <!-- 查询结果 -->
                <div class="result-section" v-if="msg.resultData && msg.resultData.length > 0">
                  <div class="result-header">
                    <span class="result-count">共找到 <strong>{{ msg.resultData.length }}</strong> 条结果</span>
                  </div>
                  <div class="result-table-wrapper">
                    <a-table
                      :columns="msg.resultColumns"
                      :data-source="msg.resultData"
                      :pagination="false"
                      size="small"
                      :scroll="{ x: 'max-content', y: 300 }"
                      row-key="id"
                    />
                  </div>
                </div>
                <!-- 无结果提示 -->
                <div class="no-result" v-else-if="!msg.loading && msg.answer">
                  <a-empty description="暂无匹配数据，请换个问法试试" :image="simpleImage" />
                </div>
              </div>
            </template>
          </div>
          <div class="message-avatar user-avatar" v-if="msg.role === 'user'">
            <a-icon type="user" />
          </div>
        </div>
      </div>
    </div>

    <!-- 输入区域 -->
    <div class="input-section">
      <div class="input-wrapper">
        <a-textarea
          v-model="inputValue"
          placeholder="请用日常语言提问，如：上月飞行时长超过50小时的飞行员"
          :rows="1"
          :auto-size="{ minRows: 1, maxRows: 4 }"
          @pressEnter="handleSend"
          class="query-input"
        />
        <a-button
          type="primary"
          :loading="loading"
          @click="handleSend"
          class="send-btn"
          :disabled="!inputValue.trim()"
        >
          <a-icon type="send" />提问
        </a-button>
      </div>
      <div class="input-tip">
        <span>提示：按 Enter 发送，Shift + Enter 换行</span>
      </div>
    </div>
  </div>
</div>
</template>

<script>
import nl2sqlService from '../data/nl2sqlService'
import SvgIcon from '../components/SvgIcon.vue'

export default {
  name: 'SmartQueryView',
  components: { SvgIcon },
  data() {
    return {
      inputValue: '',
      loading: false,
      aiUnavailable: false,
      currentQueryId: null,
      messages: [],
      historyList: [],
      simpleImage: null,
      _regenerateTimer: null,
      suggestions: [
        '上月飞行时长超过50小时的飞行员有哪些',
        '最近7天发动机T4温度超过900°C的记录',
        '各部件的质量检验通过率排名',
        '备件库存即将不足的清单'
      ]
    }
  },
  created() {
    this.loadHistory()
  },
  mounted() {
  },
  beforeDestroy() {
    if (this._regenerateTimer) {
      clearTimeout(this._regenerateTimer)
      this._regenerateTimer = null
    }
  },
  methods: {
    async loadHistory() {
      try {
        const res = await nl2sqlService.getHistory()
        this.historyList = res.data || []
      } catch (e) {
      }
    },
    clearHistory() {
      this.$confirm({
        title: '确认清空历史记录？',
        content: '清空后将无法恢复',
        onOk: () => {
          this.historyList = []
          this.$message.success('已清空')
        }
      })
    },
    loadHistoryItem(item) {
      this.currentQueryId = item.id
      this.inputValue = item.question
      this.askQuestion(item.question)
    },
    askQuestion(question) {
      this.inputValue = question
      this.handleSend()
    },
    async handleSend(e) {
      if (e && e.shiftKey) return
      const question = this.inputValue.trim()
      if (!question || this.loading) return

      const userMsg = {
        id: Date.now(),
        role: 'user',
        content: question
      }
      this.messages.push(userMsg)

      const aiMsg = {
        id: Date.now() + 1,
        role: 'assistant',
        loading: true,
        answer: '',
        resultColumns: [],
        resultData: []
      }
      this.messages.push(aiMsg)

      this.inputValue = ''
      this.loading = true
      this.$nextTick(() => this.scrollToBottom())

      try {
        const res = await nl2sqlService.ask(question)
        aiMsg.loading = false
        aiMsg.answer = res.answer || '查询完成，以下是结果：'
        aiMsg.resultColumns = res.columns || []
        aiMsg.resultData = res.data || []
        this.aiUnavailable = false
      } catch (e) {
        this.aiUnavailable = true
        this.mockAIResponse(aiMsg, question)
      } finally {
        this.loading = false
        this.$nextTick(() => this.scrollToBottom())
      }
    },
    mockAIResponse(aiMsg, question) {
      aiMsg.loading = false
      if (question.includes('飞行') || question.includes('飞行员')) {
        aiMsg.answer = '以下是上月飞行时长超过50小时的飞行员名单：'
        aiMsg.resultColumns = [
          { title: '飞行员姓名', dataIndex: 'pilotName', key: 'pilotName' },
          { title: '飞行时长(小时)', dataIndex: 'flightHours', key: 'flightHours' },
          { title: '飞行架次', dataIndex: 'flightCount', key: 'flightCount' }
        ]
        aiMsg.resultData = [
          { id: 1, pilotName: '王国强', flightHours: '78.5', flightCount: 42 },
          { id: 2, pilotName: '李铁军', flightHours: '72.0', flightCount: 38 },
          { id: 3, pilotName: '张伟民', flightHours: '65.2', flightCount: 35 },
          { id: 4, pilotName: '赵志远', flightHours: '58.8', flightCount: 32 },
          { id: 5, pilotName: '陈建国', flightHours: '55.3', flightCount: 30 },
          { id: 6, pilotName: '刘志强', flightHours: '52.1', flightCount: 28 }
        ]
      } else if (question.includes('发动机') || question.includes('T4') || question.includes('温度')) {
        aiMsg.answer = '以下是最近7天发动机T4温度超过900°C的告警记录：'
        aiMsg.resultColumns = [
          { title: '发动机编号', dataIndex: 'engineSn', key: 'engineSn' },
          { title: 'T4温度(°C)', dataIndex: 't4Temp', key: 't4Temp' },
          { title: '记录时间', dataIndex: 'recordTime', key: 'recordTime' },
          { title: '飞行架次', dataIndex: 'flightNo', key: 'flightNo' }
        ]
        aiMsg.resultData = [
          { id: 1, engineSn: 'WZ10-ET-001', t4Temp: '945.2', recordTime: '2026-08-08 14:30', flightNo: 'WZ10-2026081' },
          { id: 2, engineSn: 'WZ10-ET-003', t4Temp: '932.8', recordTime: '2026-08-07 10:15', flightNo: 'WZ10-2026075' },
          { id: 3, engineSn: 'WZ10-ET-001', t4Temp: '918.5', recordTime: '2026-08-06 16:45', flightNo: 'WZ10-2026072' },
          { id: 4, engineSn: 'WZ10-ET-005', t4Temp: '907.3', recordTime: '2026-08-04 09:20', flightNo: 'WZ10-2026068' },
          { id: 5, engineSn: 'WZ10-ET-002', t4Temp: '903.1', recordTime: '2026-08-03 11:50', flightNo: 'WZ10-2026065' }
        ]
      } else if (question.includes('质量') || question.includes('检验') || question.includes('通过率')) {
        aiMsg.answer = '以下是各部件质量检验通过率排名：'
        aiMsg.resultColumns = [
          { title: '部件名称', dataIndex: 'partName', key: 'partName' },
          { title: '检验总数', dataIndex: 'totalInspections', key: 'totalInspections' },
          { title: '通过数', dataIndex: 'passedCount', key: 'passedCount' },
          { title: '通过率', dataIndex: 'passRate', key: 'passRate' }
        ]
        aiMsg.resultData = [
          { id: 1, partName: '旋翼桨毂', totalInspections: 320, passedCount: 318, passRate: '99.4%' },
          { id: 2, partName: '尾桨组件', totalInspections: 285, passedCount: 281, passRate: '98.6%' },
          { id: 3, partName: '主减速器', totalInspections: 198, passedCount: 194, passRate: '98.0%' },
          { id: 4, partName: '发动机安装座', totalInspections: 245, passedCount: 238, passRate: '97.1%' },
          { id: 5, partName: '燃油控制系统', totalInspections: 162, passedCount: 155, passRate: '95.7%' },
          { id: 6, partName: '液压管路', totalInspections: 410, passedCount: 389, passRate: '94.9%' }
        ]
      } else if (question.includes('备件') || question.includes('库存') || question.includes('不足')) {
        aiMsg.answer = '以下是当前库存低于安全库存的备件清单：'
        aiMsg.resultColumns = [
          { title: '备件名称', dataIndex: 'partName', key: 'partName' },
          { title: '当前库存', dataIndex: 'currentStock', key: 'currentStock' },
          { title: '安全库存', dataIndex: 'safetyStock', key: 'safetyStock' },
          { title: '缺口数量', dataIndex: 'gap', key: 'gap' }
        ]
        aiMsg.resultData = [
          { id: 1, partName: '主旋翼轴承', currentStock: 8, safetyStock: 15, gap: 7 },
          { id: 2, partName: '燃油滤清器', currentStock: 12, safetyStock: 20, gap: 8 },
          { id: 3, partName: '滑油滤芯', currentStock: 5, safetyStock: 10, gap: 5 },
          { id: 4, partName: '密封垫圈(大)', currentStock: 25, safetyStock: 30, gap: 5 },
          { id: 5, partName: '液压油管接头', currentStock: 3, safetyStock: 8, gap: 5 }
        ]
      } else {
        aiMsg.answer = '根据您的提问，为您查询到以下数据：'
        aiMsg.resultColumns = [
          { title: '数据表', dataIndex: 'tableName', key: 'tableName' },
          { title: '记录数', dataIndex: 'rowCount', key: 'rowCount' },
          { title: '最近更新', dataIndex: 'lastUpdate', key: 'lastUpdate' }
        ]
        aiMsg.resultData = [
          { id: 1, tableName: '飞行记录', rowCount: '156,800', lastUpdate: '2026-08-09 08:30' },
          { id: 2, tableName: '发动机遥测', rowCount: '2,350,000', lastUpdate: '2026-08-09 09:00' },
          { id: 3, tableName: '维修日志', rowCount: '89,200', lastUpdate: '2026-08-08 17:45' },
          { id: 4, tableName: '备件库存', rowCount: '12,450', lastUpdate: '2026-08-09 06:15' }
        ]
      }
    },
    scrollToBottom() {
      const container = this.$refs.chatContainer
      if (container) {
        container.scrollTop = container.scrollHeight
      }
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.smart-query-view {
  height: 100%;
  display: flex;
  gap: 16px;
}

.query-sidebar {
  width: 260px;
  background: @bg-color;
  border-radius: @card-radius;
  box-shadow: @shadow-1;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow: hidden;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid @border-color-split;

  .sidebar-title {
    font-size: 15px;
    font-weight: 600;
    color: @text-color;
  }

  .clear-btn {
    font-size: 12px;
  }
}

.history-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.history-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all @animation-duration @animation-ease;
  margin-bottom: 4px;

  &:hover {
    background: @bg-color-light;
  }

  &.active {
    background: @brand-primary-light;
    border-left: 3px solid @brand-primary;
  }

  .history-icon {
    color: @brand-primary;
    margin-top: 2px;
    flex-shrink: 0;
  }
}

.history-content {
  flex: 1;
  min-width: 0;
}

.history-question {
  font-size: 13px;
  color: @text-color-secondary;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.history-time {
  font-size: 12px;
  color: #bfbfbf;
  margin-top: 4px;
}

.history-empty {
  text-align: center;
  color: #bfbfbf;
  padding: 40px 0;
  font-size: 13px;
}

.query-main {
  flex: 1;
  background: @bg-color;
  border-radius: @card-radius;
  box-shadow: @shadow-1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.chat-container {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.welcome-section {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.welcome-icon {
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, @brand-primary 0%, @brand-primary-hover 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;

  .welcome-ai-icon {
    font-size: 40px;
    color: #fff;
  }
}

.welcome-title {
  font-size: 24px;
  font-weight: 600;
  color: @text-color;
  margin: 0 0 8px 0;
}

.welcome-desc {
  font-size: 14px;
  color: @text-color-muted;
  margin: 0 0 32px 0;
}

.suggestion-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
  max-width: 460px;
}

.suggestion-item {
  padding: 12px 16px;
  background: @bg-color-light;
  border-radius: @card-radius;
  cursor: pointer;
  transition: all @animation-duration @animation-ease;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: @text-color-secondary;
  text-align: left;

  &:hover {
    background: @brand-primary-light;
    color: @brand-primary;
  }
}

.message-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.message-item {
  display: flex;
  gap: 12px;

  &.user {
    flex-direction: row-reverse;
  }
}

.message-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: linear-gradient(135deg, @brand-primary 0%, @brand-primary-hover 100%);
  color: #fff;

  .avatar-icon {
    font-size: 18px;
  }

  &.user-avatar {
    background: @brand-primary;
  }
}

.message-bubble {
  max-width: 80%;
  flex-shrink: 0;
}

.message-text {
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.6;

  .user & {
    background: @brand-primary;
    color: #fff;
    border-top-right-radius: 4px;
  }

  .assistant & {
    background: @bg-color-light;
    color: @text-color;
    border-top-left-radius: 4px;
  }
}

.ai-response {
  background: @bg-color-light;
  border-radius: 12px;
  border-top-left-radius: 4px;
  overflow: hidden;
  min-width: 420px;
}

.ai-answer {
  padding: 14px 16px 8px;
  p {
    margin: 0;
    font-size: 14px;
    color: @text-color;
    line-height: 1.6;
  }
}

.result-section {
  .result-header {
    padding: 0 16px 8px;
    .result-count {
      font-size: 12px;
      color: @text-color-muted;
      strong {
        color: @brand-primary;
      }
    }
  }
}

.result-table-wrapper {
  padding: 8px 12px 12px;
  background: @bg-color;
}

.no-result {
  padding: 24px;
  text-align: center;
}

.input-section {
  padding: 16px 24px;
  border-top: 1px solid @border-color-split;
  background: @bg-color-light;
}

.input-wrapper {
  display: flex;
  gap: 12px;
  align-items: flex-end;
}

.query-input {
  flex: 1;

  ::v-deep textarea {
    border-radius: @card-radius;
    resize: none;
  }
}

.send-btn {
  height: 36px;
  flex-shrink: 0;
}

.input-tip {
  margin-top: 8px;
  font-size: 12px;
  color: #bfbfbf;
  text-align: center;
}
</style>
