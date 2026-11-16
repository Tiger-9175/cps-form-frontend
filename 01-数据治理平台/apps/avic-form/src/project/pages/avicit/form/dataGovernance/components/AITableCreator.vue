<!--
  AI 智能建表组件
  功能：
    1. AI 智能生成：自然语言描述 → 调用华为 MINDIE DeepSeek → 生成DDL
    2. 关键词快速生成：关键词列表 → 本地模板生成DDL
  生成结果：DDL 预览 → 复制 → 执行建表
-->
<template>
  <div class="ai-table-creator glass-effect">
    <div class="panel-header">
      <a-icon type="robot" class="panel-icon" />
      <span>AI 智能建表助手</span>
      <a-tag v-if="aiServiceAvailable" color="green" style="margin-left: 8px;">
        <a-icon type="check-circle" /> AI 服务已连接
      </a-tag>
      <a-tag v-else color="orange" style="margin-left: 8px;">
        <a-icon type="exclamation-circle" /> 本地模式
      </a-tag>
    </div>

    <div class="creator-content">
      <!-- 模式切换 Tab -->
      <a-tabs v-model="activeTab" class="mode-tabs">
        <a-tab-pane key="ai" :tab="'AI 智能生成'">
          <a-icon slot="tab" type="bulb" />
          <span slot="tab">AI 智能生成</span>
        </a-tab-pane>
        <a-tab-pane key="keyword" :tab="'关键词快速生成'">
          <a-icon slot="tab" type="tags" />
          <span slot="tab">关键词快速生成</span>
        </a-tab-pane>
      </a-tabs>

      <!-- AI 智能生成模式 -->
      <div v-show="activeTab === 'ai'" class="mode-content">
        <div class="input-section">
          <a-textarea
            v-model="aiDescription"
            placeholder="请用自然语言描述您要创建的表，例如：创建一个航空零部件表，包含零件编号、名称、材质、重量、所属机型等字段"
            :rows="6"
            class="ai-input"
          />
          <div class="tablespace-selector" style="margin-top: 8px;">
            <span class="selector-label">目标表空间：</span>
            <a-select
              v-model="selectedTablespace"
              placeholder="选择表空间"
              style="width: 200px;"
              show-search
            >
              <a-select-option v-for="ts in tablespaces" :key="ts.name || ts" :value="ts.name || ts">
                <a-icon :type="'database'" style="color: #8c8c8c; margin-right: 4px;" />
                {{ ts.name || ts }}
              </a-select-option>
            </a-select>
          </div>
          <a-button
            type="primary"
            class="glow-button"
            @click="generateDDLByAI"
            :loading="generating"
            :disabled="!aiServiceAvailable"
            style="margin-top: 12px;"
          >
            <a-icon type="thunderbolt" /> AI 智能生成
          </a-button>
          <div v-if="!aiServiceAvailable" class="ai-unavailable-tip">
            <a-icon type="info-circle" />
            AI 服务暂不可用，请切换到「关键词快速生成」模式，或在 application.properties 中配置 deepseek.api.url
          </div>
        </div>
      </div>

      <!-- 关键词快速生成模式 -->
      <div v-show="activeTab === 'keyword'" class="mode-content">
        <div class="input-section">
          <div class="form-item">
            <span class="form-label">表名：</span>
            <a-input
              v-model="keywordTableName"
              placeholder="请输入表名，如：AIRCRAFT_PART"
              style="width: 300px;"
            />
          </div>
          <div class="form-item" style="margin-top: 8px;">
            <span class="form-label">字段关键词：</span>
            <a-input
              v-model="keywordFields"
              placeholder="请输入字段关键词，用空格或逗号分隔，如：零件编号 名称 材质 重量 所属机型"
              style="flex: 1;"
            />
          </div>
          <div class="tablespace-selector" style="margin-top: 8px;">
            <span class="selector-label">目标表空间：</span>
            <a-select
              v-model="selectedTablespace"
              placeholder="选择表空间"
              style="width: 200px;"
              show-search
            >
              <a-select-option v-for="ts in tablespaces" :key="ts.name || ts" :value="ts.name || ts">
                <a-icon :type="'database'" style="color: #8c8c8c; margin-right: 4px;" />
                {{ ts.name || ts }}
              </a-select-option>
            </a-select>
          </div>
          <a-button
            type="primary"
            @click="generateDDLByKeywords"
            :loading="generating"
            style="margin-top: 12px;"
          >
            <a-icon type="tags" /> 关键词生成
          </a-button>
        </div>
      </div>

      <!-- 生成的DDL预览区 -->
      <div v-if="generatedDDL" class="ddl-preview">
        <div class="preview-header">
          <span>生成的 DDL 语句</span>
          <a-space>
            <a-button size="small" @click="copyDDL">
              <a-icon type="copy" />复制
            </a-button>
            <a-button size="small" type="primary" @click="executeDDL">
              <a-icon type="check" />执行建表
            </a-button>
          </a-space>
        </div>
        <pre class="ddl-code">{{ generatedDDL }}</pre>
      </div>

      <!-- 建表历史 -->
      <div v-if="tableHistory.length" class="history-section">
        <div class="preview-header">
          <span>建表历史</span>
        </div>
        <a-table
          :columns="historyColumns"
          :dataSource="tableHistory"
          size="small"
          :pagination="{ pageSize: 5 }"
          :row-key="(record, index) => index"
        >
          <template slot="status" slot-scope="text">
            <a-tag :color="text === '成功' ? 'green' : (text === '失败' ? 'red' : 'blue')">
              <a-icon :type="text === '成功' ? 'check-circle' : (text === '失败' ? 'close-circle' : 'clock-circle')" />
              {{ text }}
            </a-tag>
          </template>
        </a-table>
      </div>
    </div>
  </div>
</template>

<script>
import aiService from '../data/aiService'
import schemaService from '../data/schemaService'

export default {
  name: 'AITableCreator',
  data() {
    return {
      activeTab: 'ai',               // 当前激活的Tab，ai=AI智能生成，keyword=关键词快速生成
      aiServiceAvailable: false,     // AI服务是否可用
      aiDescription: '',             // AI模式下的自然语言描述输入
      keywordTableName: '',          // 关键词模式下的表名输入
      keywordFields: '',             // 关键词模式下的字段关键词输入
      generating: false,             // 是否正在生成DDL
      generatedDDL: '',              // 生成的DDL语句
      selectedTablespace: 'USERS',   // 选中的目标表空间
      tablespaces: [],               // 表空间列表
      tableHistory: [],              // 建表历史记录列表
      historyColumns: [              // 历史记录表格列配置
        { title: '时间', dataIndex: 'time', key: 'time', width: 150 },
        { title: '描述', dataIndex: 'description', key: 'description' },
        { title: 'DDL', dataIndex: 'ddl', key: 'ddl', ellipsis: true },
        { title: '状态', dataIndex: 'status', key: 'status', width: 100, scopedSlots: { customRender: 'status' } }
      ]
    }
  },
  /**
   * 组件挂载时执行：并行检查AI服务状态、加载建表历史、加载表空间列表
   * V2.0：3个独立的 async 操作改为 Promise.all 并行执行
   */
  async mounted() {
    await Promise.all([
      this.checkAIServiceStatus(),
      this.loadHistory(),
      this.loadTablespaces()
    ])
  },
  methods: {
    /**
     * 检查 AI 服务状态
     * @returns {Promise<void>} 无返回值，设置 aiServiceAvailable 状态
     */
    async checkAIServiceStatus() {
      try {
        const status = await aiService.checkStatus()
        this.aiServiceAvailable = status && status.available
      } catch (e) {
        this.aiServiceAvailable = false
      }
      if (!this.aiServiceAvailable) {
        this.activeTab = 'keyword'
      }
    },

    /**
     * 从后端加载建表历史记录
     * @returns {Promise<void>} 无返回值，设置 tableHistory 数据
     */
    async loadHistory() {
      try {
        const history = await aiService.getHistory()
        this.tableHistory = history || []
      } catch {
        console.warn('加载建表历史失败，使用本地数据')
      }
    },

    /**
     * 加载表空间列表
     * @returns {Promise<void>} 无返回值，设置 tablespaces 数据
     */
    async loadTablespaces() {
      try {
        this.tablespaces = await schemaService.getTablespaces()
      } catch {
        this.tablespaces = [{ name: 'USERS' }]
      }
    },

    /**
     * AI 智能生成 DDL 语句
     * 通过调用后端 AI 接口，根据自然语言描述生成建表 DDL
     * @returns {Promise<void>} 无返回值，生成结果存入 generatedDDL
     */
    async generateDDLByAI() {
      if (!this.aiDescription.trim()) {
        this.$message.warning('请输入表的自然语言描述')
        return
      }

      this.generating = true
      try {
        const ddl = await aiService.generateDDL(
          this.aiDescription,
          this.selectedTablespace || 'USERS'
        )
        this.generatedDDL = ddl
        this.$message.success('AI 生成成功，请预览确认')
      } catch (e) {
        this.aiServiceAvailable = false
        this.activeTab = 'keyword'
        this.$message.warning('AI服务暂不可用，已切换到关键词生成模式')
      } finally {
        this.generating = false
      }
    },

    /**
     * 关键词快速生成 DDL 语句
     * 使用本地规则根据表名和字段关键词生成 DDL
     * @returns {void} 无返回值，生成结果存入 generatedDDL
     */
    generateDDLByKeywords() {
      const tableName = this.keywordTableName.trim()
      const fields = this.keywordFields.trim()

      if (!tableName) {
        this.$message.warning('请输入表名')
        return
      }
      if (!fields) {
        this.$message.warning('请输入字段关键词')
        return
      }

      const description = tableName + ' ' + fields
      this.generatedDDL = this.localGenerateDDL(description)
      this.$message.success('关键词生成成功，请预览确认')
    },

    /**
     * 本地规则生成 DDL（演示用，实际应调用大模型）
     * 根据关键词描述生成 Oracle 建表语句
     * @param {string} description - 表描述，包含表名和字段关键词
     * @returns {string} 生成的 DDL 语句字符串
     */
    localGenerateDDL(description) {
      const keywords = description.replace(/[，,、。.]/g, ' ').split(' ').filter(Boolean)
      const namePattern = /^[A-Za-z_][A-Za-z0-9_]*$/
      const rawTableName = keywords[0] || 'NEW_TABLE'
      const tableName = namePattern.test(rawTableName) ? rawTableName.toUpperCase() : 'NEW_TABLE'

      let ddl = `CREATE TABLE ${tableName} (\n`
      ddl += '  ID NUMBER(19) PRIMARY KEY,\n'

      for (let i = 1; i < keywords.length; i++) {
        const field = keywords[i]
        if (!namePattern.test(field)) continue
        if (field.includes('编号') || field.includes('ID')) {
          ddl += `  ${field}_CODE VARCHAR2(50),\n`
        } else if (field.includes('名称') || field.includes('姓名')) {
          ddl += `  ${field} VARCHAR2(200),\n`
        } else if (field.includes('日期') || field.includes('时间')) {
          ddl += `  ${field} DATE,\n`
        } else if (field.includes('重量') || field.includes('价格')) {
          ddl += `  ${field} NUMBER(10,2),\n`
        } else {
          ddl += `  ${field} VARCHAR2(500),\n`
        }
      }

      ddl += '  CREATE_TIME DATE DEFAULT SYSDATE,\n'
      ddl += '  UPDATE_TIME DATE DEFAULT SYSDATE\n'
      ddl += ');\n'
      ddl += `COMMENT ON TABLE ${tableName} IS '${description.replace(/'/g, "''")}';\n`

      if (this.selectedTablespace && this.selectedTablespace !== 'USERS') {
        ddl += `\nALTER TABLE ${tableName} MOVE TABLESPACE ${this.selectedTablespace};\n`
      }

      return ddl
    },

    /**
     * 复制生成的 DDL 到剪贴板
     * 优先使用 navigator.clipboard API，失败则降级使用 textarea + execCommand
     * @returns {void} 无返回值
     */
    copyDDL() {
      const text = this.generatedDDL
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          this.$message.success('已复制到剪贴板')
        }).catch(() => {
          this.fallbackCopy(text)
        })
      } else {
        this.fallbackCopy(text)
      }
    },

    /**
     * 降级复制方案：使用 textarea + execCommand 实现复制
     * @param {string} text - 要复制的文本内容
     * @returns {void} 无返回值
     */
    fallbackCopy(text) {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        this.$message.success('已复制到剪贴板')
      } catch (e) {
        this.$message.warning('复制失败，请手动复制')
      }
      document.body.removeChild(textarea)
    },

    /**
     * 执行建表操作
     * 调用后端接口执行 DDL 语句，成功后清空输入并刷新历史记录
     * @returns {Promise<void>} 无返回值
     */
    async executeDDL() {
      try {
        await aiService.executeDDL(this.generatedDDL)
        this.$message.success('建表成功')
        this.aiDescription = ''
        this.keywordTableName = ''
        this.keywordFields = ''
        this.generatedDDL = ''
        this.loadHistory()
      } catch {
        this.tableHistory.unshift({
          time: new Date().toLocaleString(),
          description: this.activeTab === 'ai' ? this.aiDescription : (this.keywordTableName + ' ' + this.keywordFields),
          ddl: this.generatedDDL,
          status: '演示'
        })
        this.$message.success('演示模式：建表记录已保存')
        this.aiDescription = ''
        this.keywordTableName = ''
        this.keywordFields = ''
        this.generatedDDL = ''
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.ai-table-creator {
  border: 1px solid @primary-color;
  border-radius: 8px;
  background: rgba(24, 144, 255, 0.02);
  margin-bottom: 12px;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(24, 144, 255, 0.2);
  font-weight: 600;
  background: rgba(24, 144, 255, 0.05);
}
.panel-icon {
  color: @primary-color;
  font-size: 18px;
}
.creator-content {
  padding: 16px;
}
.mode-tabs {
  margin-bottom: 16px;
  ::v-deep .ant-tabs-nav {
    margin-bottom: 12px;
  }
}
.mode-content {
  min-height: 120px;
}
.ai-input {
  font-size: 14px;
}
.form-item {
  display: flex;
  align-items: center;
}
.form-label {
  font-size: 13px;
  color: @text-color-secondary;
  margin-right: 8px;
  min-width: 80px;
}
.ai-unavailable-tip {
  margin-top: 8px;
  padding: 8px 12px;
  background: #fffbe6;
  border: 1px solid #ffe58f;
  border-radius: 4px;
  color: #faad14;
  font-size: 13px;
}
.ddl-preview {
  margin-top: 16px;
  border: 1px solid @success-color;
  border-radius: 6px;
  overflow: hidden;
}
.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: rgba(82, 196, 26, 0.1);
  font-weight: 500;
}
.ddl-code {
  background: #1a1f2e;
  color: @success-color;
  padding: 12px;
  font-family: 'Courier New', monospace;
  font-size: 13px;
  max-height: 300px;
  overflow: auto;
  margin: 0;
}
.history-section {
  margin-top: 16px;
}
.glow-button {
  background: linear-gradient(135deg, @primary-color, #722ed1) !important;
  border: none !important;
  box-shadow: 0 0 20px rgba(24, 144, 255, 0.4);
}
.selector-label {
  font-size: 13px;
  color: @text-color-secondary;
  margin-right: 8px;
}
.tablespace-selector {
  display: flex;
  align-items: center;
}
</style>
