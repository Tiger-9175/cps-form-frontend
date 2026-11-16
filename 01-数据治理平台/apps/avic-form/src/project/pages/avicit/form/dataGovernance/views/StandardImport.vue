<template>
  <div class="standard-import-page">
    <!-- 步骤条 -->
    <a-steps :current="currentStep" class="import-steps">
      <a-step title="上传文档">
        <a-icon slot="icon" type="upload" />
      </a-step>
      <a-step title="AI 解析预览">
        <a-icon slot="icon" type="robot" />
      </a-step>
      <a-step title="导入完成">
        <a-icon slot="icon" type="check-circle" />
      </a-step>
    </a-steps>

    <div class="step-content">
      <!-- ========== Step 1: 上传文档 ========== -->
      <div v-show="currentStep === 0" class="step-panel">
        <div class="upload-zone">
          <a-upload-dragger
            name="file"
            :multiple="false"
            :before-upload="handleBeforeUpload"
            :custom-request="handleCustomUpload"
            :file-list="fileList"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
            @change="handleFileChange"
          >
            <p class="upload-icon">
              <a-icon type="cloud-upload" style="font-size: 48px; color: #1890ff;" />
            </p>
            <p class="upload-text">点击或拖拽文件到此区域上传</p>
            <p class="upload-hint">
              支持 PDF / Word (.doc/.docx) / Excel (.xls/.xlsx) / CSV / TXT 格式<br />
              文件大小不超过 20MB
            </p>
          </a-upload-dragger>
        </div>

        <div v-if="attachInfo" class="upload-success-card">
          <a-card :bordered="false" style="background: #f6ffed; border: 1px solid #b7eb8f;">
            <div class="success-info">
              <a-icon type="check-circle" style="font-size: 24px; color: #52c41a;" />
              <span class="file-name">{{ attachInfo.fileName }}</span>
              <span class="file-size">{{ formatSize(attachInfo.fileSize) }}</span>
            </div>
          </a-card>
        </div>

        <div class="step-actions">
          <a-button
            type="primary"
            size="large"
            :disabled="!attachInfo"
            :loading="parsing"
            @click="startParse"
          >
            <a-icon type="robot" />
            {{ parsing ? 'AI 正在解析文档...' : '开始 AI 解析' }}
          </a-button>
        </div>
      </div>

      <!-- ========== Step 2: AI 解析预览 ========== -->
      <div v-show="currentStep === 1" class="step-panel">
        <a-alert
          type="info"
          show-icon
          message="AI 已从文档中识别出以下标准条目，请逐条确认或修改后导入。"
          style="margin-bottom: 16px;"
        />

        <div class="parse-summary">
          <a-row :gutter="16">
            <a-col :span="6">
              <a-statistic title="识别条目数" :value="parsePreview.length" suffix="条" />
            </a-col>
            <a-col :span="6">
              <a-statistic title="已确认" :value="confirmedCount" suffix="条" />
            </a-col>
            <a-col :span="6">
              <a-statistic title="待确认" :value="parsePreview.length - confirmedCount" suffix="条" />
            </a-col>
          </a-row>
        </div>

        <a-table
          :columns="previewColumns"
          :data-source="parsePreview"
          :pagination="{ pageSize: 8 }"
          :row-key="(r) => r.tempId"
          size="middle"
          bordered
          class="parse-table"
        >
          <template slot="confirmed" slot-scope="confirmed, record">
            <a-checkbox :checked="confirmed" @change="(e) => toggleConfirm(record, e.target.checked)" />
          </template>
          <template slot="standardType" slot-scope="type, record">
            <a-select
              v-model="record.standardType"
              style="width: 130px;"
              size="small"
              @change="(val) => record.standardType = val"
            >
              <a-select-option
                v-for="opt in TYPE_OPTIONS"
                :key="opt.value"
                :value="opt.value"
              >{{ opt.label }}</a-select-option>
            </a-select>
          </template>
          <template slot="severity" slot-scope="severity, record">
            <a-select
              v-model="record.severity"
              style="width: 110px;"
              size="small"
              @change="(val) => record.severity = val"
            >
              <a-select-option value="MANDATORY">强制 (M)</a-select-option>
              <a-select-option value="RECOMMENDED">推荐 (R)</a-select-option>
              <a-select-option value="SUGGESTED">建议 (S)</a-select-option>
            </a-select>
          </template>
          <template slot="standardValue" slot-scope="value, record">
            <a-textarea
              v-model="record.standardValue"
              :rows="1"
              size="small"
              @change="(e) => record.standardValue = e.target.value"
            />
          </template>
          <template slot="description" slot-scope="desc, record">
            <a-textarea
              v-model="record.description"
              :rows="1"
              size="small"
              @change="(e) => record.description = e.target.value"
            />
          </template>
        </a-table>

        <div class="step-actions">
          <a-space>
            <a-button size="large" @click="currentStep = 0">
              <a-icon type="left" /> 返回上传
            </a-button>
            <a-button size="large" @click="selectAll(true)">
              全选确认
            </a-button>
            <a-button size="large" @click="selectAll(false)">
              全部取消
            </a-button>
            <a-button
              type="primary"
              size="large"
              :disabled="confirmedItems.length === 0"
              :loading="importing"
              @click="startImport"
            >
              <a-icon type="import" />
              导入已确认的 {{ confirmedItems.length }} 条标准
            </a-button>
          </a-space>
        </div>
      </div>

      <!-- ========== Step 3: 导入完成 ========== -->
      <div v-show="currentStep === 2" class="step-panel">
        <a-result
          status="success"
          :title="'成功导入 ' + importResult.imported + ' 条标准条目'"
          :sub-title="'从文档 \"' + importResult.fileName + '\" 中导入，所属目录：' + importResult.catalogName"
        >
          <div slot="extra">
            <a-row :gutter="16" style="max-width: 500px; margin: 24px auto;">
              <a-col :span="8">
                <a-statistic title="导入成功" :value="importResult.imported" value-style="color: #52c41a" />
              </a-col>
              <a-col :span="8">
                <a-statistic title="导入失败" :value="importResult.failed" value-style="color: #ff4d4f" />
              </a-col>
              <a-col :span="8">
                <a-statistic title="跳过重复" :value="importResult.skipped" value-style="color: #faad14" />
              </a-col>
            </a-row>
            <a-space size="large" style="margin-top: 32px;">
              <a-button type="primary" size="large" @click="goToItems">
                <a-icon type="file-text" /> 查看标准条目
              </a-button>
              <a-button size="large" @click="resetImport">
                <a-icon type="upload" /> 继续导入
              </a-button>
            </a-space>
          </div>
        </a-result>
      </div>
    </div>
  </div>
</template>

<script>
import { STANDARD } from '../data/standardService'
import { TYPE_OPTIONS } from '../data/standardTypes'

export default {
  name: 'StandardImport',
  components: {},
  data() {
    return {
      currentStep: 0,
      fileList: [],
      attachInfo: null,
      parsing: false,
      importing: false,
      parsePreview: [], // AI 解析预览数据
      importResult: {
        imported: 0,
        failed: 0,
        skipped: 0,
        fileName: '',
        catalogName: ''
      }
    }
  },
  computed: {
    confirmedCount() {
      return this.parsePreview.filter(item => item.confirmed).length
    },
    confirmedItems() {
      return this.parsePreview.filter(item => item.confirmed)
    },
    previewColumns() {
      return [
        { title: '确认', dataIndex: 'confirmed', scopedSlots: { customRender: 'confirmed' }, width: 60 },
        { title: '条目名称', dataIndex: 'itemName', width: 180 },
        { title: '标准类型', dataIndex: 'standardType', scopedSlots: { customRender: 'standardType' }, width: 130 },
        { title: '严重程度', dataIndex: 'severity', scopedSlots: { customRender: 'severity' }, width: 110 },
        { title: '标准值/规范', dataIndex: 'standardValue', scopedSlots: { customRender: 'standardValue' }, width: 200 },
        { title: '说明', dataIndex: 'description', scopedSlots: { customRender: 'description' }, width: 200 },
        { title: '来源页/行', dataIndex: 'sourceRef', width: 100 }
      ]
    }
  },
  mounted() {
    this.attachInfo = null
    this.parsePreview = []
    this.currentStep = 0
  },
  methods: {
    // ========== 文件上传 ==========
    handleBeforeUpload(file) {
      const maxSize = 20 * 1024 * 1024
      if (file.size > maxSize) {
        this.$message.error('文件大小不能超过 20MB')
        return false
      }
      const ext = file.name.split('.').pop().toLowerCase()
      const allowed = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'txt']
      if (!allowed.includes(ext)) {
        this.$message.error('不支持的文件格式，支持：PDF/Word/Excel/CSV/TXT')
        return false
      }
      return true
    },

    async handleCustomUpload({ file, onSuccess, onError }) {
      const formData = new FormData()
      formData.append('file', file)
      // 默认上传到第一个标准目录
      formData.append('catalogId', '1')
      try {
        const res = await STANDARD.uploadAttachment(formData)
        this.attachInfo = {
          id: res.data?.id || res.data?.attachId,
          fileName: file.name,
          fileSize: file.size
        }
        onSuccess(res, file)
        this.$message.success('文件上传成功')
      } catch (err) {
        onError(err)
        this.$message.error('文件上传失败：' + (err.message || '未知错误'))
      }
    },

    handleFileChange(info) {
      this.fileList = info.fileList.filter(f => f.status !== 'error')
    },

    formatSize(bytes) {
      if (bytes < 1024) return bytes + ' B'
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
      return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
    },

    // ========== AI 解析 ==========
    async startParse() {
      if (!this.attachInfo) {
        this.$message.warning('请先上传文档')
        return
      }
      this.parsing = true
      try {
        // Step 1: 触发后台 AI 解析
        const res = await STANDARD.parseDocument(this.attachInfo.id)
        const parseStatus = res.data?.parseStatus || 'PROCESSING'

        if (parseStatus === 'FAILED') {
          this.$message.error('AI 解析失败，请检查文档格式')
          this.parsing = false
          return
        }

        // Step 2: 轮询检查解析进度
        this.$message.loading('AI 正在解析文档，请稍候...', 0)
        const items = await this.pollParseResult(this.attachInfo.id)
        this.$message.destroy()

        if (!items || items.length === 0) {
          this.$message.warning('AI 未能从文档中识别出标准条目，请检查文档内容')
        } else {
          this.parsePreview = items.map((item, idx) => ({
            tempId: 'preview_' + idx + '_' + Date.now(),
            itemName: item.itemName || item.columnName || '',
            standardType: item.standardType || 'NAMING',
            severity: item.severity || '建议',
            standardValue: item.standardValue || item.namingPattern || '',
            description: item.description || item.comment || '',
            sourceRef: item.sourceRef || item.pageRef || 'AI导入',
            confirmed: true
          }))
          this.$message.success('AI 解析完成，识别出 ' + items.length + ' 条标准条目')
          this.currentStep = 1
        }
      } catch (err) {
        this.$message.destroy()
        this.$message.error('AI 解析失败：' + (err.message || '服务器异常'))
      } finally {
        this.parsing = false
      }
    },

    /**
     * 轮询解析结果（最长等待 120 秒）
     */
    async pollParseResult(attachId) {
      const maxRetries = 24  // 24 * 5s = 120s
      for (let i = 0; i < maxRetries; i++) {
        await this.sleep(5000)
        try {
          const detail = await STANDARD.getAttachmentDetail(attachId)
          const status = detail.parseStatus || detail.data?.parseStatus
          if (status === 'DONE' || status === 'done') {
            const parseResult = detail.parseResult || detail.data?.parseResult || '[]'
            try {
              return typeof parseResult === 'string' ? JSON.parse(parseResult) : parseResult
            } catch (e) {
              console.error('解析 parseResult JSON 失败', parseResult)
              return []
            }
          }
          if (status === 'FAILED') {
            throw new Error('AI 解析失败')
          }
        } catch (err) {
          if (err.message === 'AI 解析失败') throw err
          // 忽略网络错误，继续轮询
        }
      }
      throw new Error('AI 解析超时，请检查服务器日志')
    },

    sleep(ms) {
      return new Promise(resolve => setTimeout(resolve, ms))
    },

    toggleConfirm(record, checked) {
      record.confirmed = checked
    },

    selectAll(flag) {
      this.parsePreview.forEach(item => {
        item.confirmed = flag
      })
    },

    // ========== 导入 ==========
    async startImport() {
      this.importing = true
      const payload = {
        catalogId: this.$route?.query?.catalogId || '1',
        items: this.confirmedItems.map(item => ({
          itemName: item.itemName,
          standardType: item.standardType,
          severity: item.severity,
          standardValue: item.standardValue,
          description: item.description,
          sourceRef: item.sourceRef || 'AI导入'
        }))
      }
      try {
        const res = await STANDARD.batchImportItems(payload)
        this.importResult = {
          imported: res.data?.imported || this.confirmedItems.length,
          failed: res.data?.failed || 0,
          skipped: res.data?.skipped || 0,
          fileName: this.attachInfo?.fileName || '未知文档',
          catalogName: res.data?.catalogName || '默认目录'
        }
        this.currentStep = 2
        this.$message.success('标准条目导入完成')
      } catch (err) {
        this.$message.error('导入失败：' + (err.message || '服务器异常'))
      } finally {
        this.importing = false
      }
    },

    goToItems() {
      this.$emit('navigate', { path: 'standard-manage', params: { activeTab: 'items' } })
    },

    resetImport() {
      this.currentStep = 0
      this.fileList = []
      this.attachInfo = null
      this.parsePreview = []
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.standard-import-page {
  padding: 24px;
  background: @bg-color;
  min-height: 500px;
}

.import-steps {
  max-width: 800px;
  margin: 0 auto 32px;
}

.step-content {
  max-width: 1000px;
  margin: 0 auto;
}

.step-panel {
  min-height: 360px;
}

.upload-zone {
  margin-bottom: 24px;
}

.upload-text {
  font-size: 16px;
  color: #333;
}

.upload-hint {
  font-size: 13px;
  color: @text-color-muted;
}

.upload-success-card {
  margin-bottom: 24px;
}

.success-info {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 15px;
}

.file-name {
  font-weight: 600;
  color: #333;
}

.file-size {
  color: @text-color-muted;
  font-size: 13px;
}

.step-actions {
  text-align: center;
  margin-top: 24px;
}

.parse-summary {
  margin-bottom: 16px;
  padding: 16px;
  background: @bg-color-light;
  border-radius: 4px;
}

.parse-table ::v-deep .ant-table-thead > tr > th {
  background: @bg-color-light;
}
</style>
