<template>
  <div class="etl-pipeline-page"><a-spin :spinning="loading">
      <a-card size="small" :bordered="false">
        <a-table
          :columns="columns"
          :data-source="pipelineList"
          :pagination="{ pageSize: 10, showTotal: t => '共 ' + t + ' 条' }"
          size="middle"
          row-key="id"
        >
          <template slot="pipelineType" slot-scope="text">
            <a-tag :color="text === 'BATCH' ? 'blue' : 'green'">{{ text === 'BATCH' ? '批量' : '实时' }}</a-tag>
          </template>
          <template slot="status" slot-scope="text">
            <a-badge
              :status="text === 'RUNNING' ? 'processing' : text === 'PAUSED' ? 'warning' : text === 'DRAFT' ? 'default' : 'success'"
              :text="statusText(text)"
            />
          </template>
          <template slot="lastRunStatus" slot-scope="text, record">
            <span v-if="record.lastRunStatus">
              <a-tag v-if="record.lastRunStatus === 'SUCCESS'" color="green">{{ statusText(record.lastRunStatus) }}</a-tag>
              <a-tag v-else-if="record.lastRunStatus === 'FAILED'" color="red">{{ statusText(record.lastRunStatus) }}</a-tag>
              <a-tag v-else color="default">{{ statusText(record.lastRunStatus) }}</a-tag>
            </span>
            <span v-else>-</span>
          </template>
          <template slot="action" slot-scope="text, record">
            <a-button type="link" size="small" @click="showEditModal(record)">编辑</a-button>
            <a-button v-if="record.status === 'PAUSED' || record.status === 'DRAFT'" type="link" size="small" @click="changeStatus(record, 'RUNNING')">启动</a-button>
            <a-button v-if="record.status === 'RUNNING'" type="link" size="small" @click="changeStatus(record, 'PAUSED')">暂停</a-button>
            <a-button type="link" size="small" @click="manualExecute(record)">执行</a-button>
            <a-button type="link" size="small" @click="showLogs(record)">日志</a-button>
            <a-popconfirm title="确定删除该管道？" @confirm="deletePipeline(record)">
              <a-button type="link" size="small" danger>删除</a-button>
            </a-popconfirm>
          </template>
        </a-table>
      </a-card>
    </a-spin>

    <!-- 新增/编辑弹窗 -->
    <a-modal
      :title="isEdit ? '编辑管道' : '新建管道'"
      :visible="modalVisible"
      :confirm-loading="saving"
      @ok="handleSave"
      @cancel="modalVisible = false"
      ok-text="保存"
      cancel-text="取消"
      width="720px"
      :mask-closable="false"
    >
      <a-form layout="vertical">
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item label="管道名称" required>
              <a-input v-model="form.pipelineName" placeholder="请输入管道名称" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="管道类型" required>
              <a-select v-model="form.pipelineType">
                <a-select-option value="BATCH">批量处理</a-select-option>
                <a-select-option value="STREAM">实时流处理</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="目标物理表（质量门禁按此表检查）">
              <a-input v-model="form.targetTable" placeholder="如 PRODUCT_MODEL，留空则跳过门禁" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item label="调度Cron表达式">
              <a-input v-model="form.cronExpression" placeholder="0 0 2 * * ?" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="超时(秒)">
              <a-input-number v-model="form.timeoutSeconds" :min="60" style="width:100%" placeholder="3600" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="重试次数">
              <a-input-number v-model="form.retryTimes" :min="0" :max="10" style="width:100%" placeholder="3" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item label="源端配置">
              <a-textarea v-model="form.sourceConfig" :rows="3" placeholder="JSON格式：{&quot;type&quot;:&quot;ORACLE&quot;,&quot;host&quot;:&quot;...&quot;,&quot;table&quot;:&quot;...&quot;}" class="code-textarea" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="目标端配置">
              <a-textarea v-model="form.targetConfig" :rows="3" placeholder="JSON格式：{&quot;type&quot;:&quot;MYSQL&quot;,&quot;host&quot;:&quot;...&quot;,&quot;table&quot;:&quot;...&quot;}" class="code-textarea" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="字段映射">
          <a-table
            :columns="mappingColumns"
            :data-source="fieldMappingList"
            :pagination="false"
            size="small"
            row-key="key"
          >
            <template slot="sourceField" slot-scope="text, record, index">
              <a-input v-model="fieldMappingList[index].sourceField" size="small" placeholder="源字段" />
            </template>
            <template slot="targetField" slot-scope="text, record, index">
              <a-input v-model="fieldMappingList[index].targetField" size="small" placeholder="目标字段" />
            </template>
            <template slot="transform" slot-scope="text, record, index">
              <a-input v-model="fieldMappingList[index].transform" size="small" placeholder="转换表达式" />
            </template>
            <template slot="action" slot-scope="text, record, index">
              <a-button type="link" size="small" danger @click="removeFieldMapping(index)">删除</a-button>
            </template>
          </a-table>
          <a-button type="dashed" size="small" style="margin-top:8px;width:100%;" @click="addFieldMapping">
            <a-icon type="plus" /> 添加字段映射
          </a-button>
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="form.description" :rows="2" placeholder="备注说明" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 日志抽屉 -->
    <a-drawer
      title="执行日志"
      :visible="logDrawerVisible"
      :width="720"
      @close="logDrawerVisible = false"
    >
      <a-card size="small" :bordered="false" style="margin-bottom:12px;" v-if="selectedLog">
        <a-descriptions :column="2" size="small" bordered>
          <a-descriptions-item label="执行ID">{{ selectedLog.executionId || selectedLog.id }}</a-descriptions-item>
          <a-descriptions-item label="状态">
            <a-badge :status="selectedLog.status === 'SUCCESS' ? 'success' : 'error'" :text="selectedLog.status" />
          </a-descriptions-item>
          <a-descriptions-item label="开始时间">{{ selectedLog.startTime }}</a-descriptions-item>
          <a-descriptions-item label="结束时间">{{ selectedLog.endTime }}</a-descriptions-item>
          <a-descriptions-item label="耗时">{{ selectedLog.durationMs }}ms</a-descriptions-item>
          <a-descriptions-item label="处理行数">{{ selectedLog.recordsWritten }}</a-descriptions-item>
          <a-descriptions-item label="门禁状态">
            <a-tag v-if="selectedLog.gateStatus === 'BLOCK'" color="red">BLOCK 门禁拦截</a-tag>
            <a-tag v-else-if="selectedLog.gateStatus === 'WARN'" color="orange">WARN 门禁告警</a-tag>
            <a-tag v-else-if="selectedLog.gateStatus === 'PASS'" color="green">PASS 门禁通过</a-tag>
            <a-tag v-else-if="selectedLog.gateStatus === 'SKIP'" color="default">SKIP 门禁跳过</a-tag>
            <a-tag v-else color="default">NONE 未配置</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="门禁汇总" :span="2">{{ selectedLog.gateSummary || '-' }}</a-descriptions-item>
        </a-descriptions>
        <div style="margin-top:12px;">
          <pre class="log-output">{{ selectedLog.detailLog }}</pre>
        </div>
      </a-card>

      <a-tabs default-active-key="history">
        <a-tab-pane key="history" tab="执行历史">
          <a-table
            :columns="logColumns"
            :data-source="executionLogs"
            :pagination="{ pageSize: 8, showTotal: t => '共 ' + t + ' 条' }"
            size="small"
            row-key="id"
            @row-click="onLogRowClick"
          >
            <template slot="status" slot-scope="text">
              <a-badge :status="text === 'SUCCESS' ? 'success' : 'error'" :text="text" />
            </template>
            <template slot="action" slot-scope="text, record">
              <a-button type="link" size="small" @click.stop="viewLogDetail(record)">详情</a-button>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-drawer>
  </div>
</template>

<script>

import { get } from '../utils/request'
import { createEtlPipeline, updateEtlPipeline, deleteEtlPipeline, startEtlPipeline, stopEtlPipeline, executeEtlPipeline, getEtlExecutionLogs } from '../data/etlService'

export default {
  name: 'EtlPipelineView',
  data() {
    return {
      loading: false,
      saving: false,
      pipelineList: [],
      executionLogs: [],
      modalVisible: false,
      logDrawerVisible: false,
      isEdit: false,
      form: this.getDefaultForm(),
      selectedPipeline: null,
      selectedLog: null,
      fieldMappingList: [],
      columns: [
        { title: '管道名称', dataIndex: 'pipelineName', key: 'pipelineName', width: 160 },
        { title: '类型', dataIndex: 'pipelineType', key: 'pipelineType', width: 80, scopedSlots: { customRender: 'pipelineType' } },
        { title: '目标表', dataIndex: 'targetTable', key: 'targetTable', width: 130 },
        { title: '调度Cron', dataIndex: 'cronExpression', key: 'cronExpression', width: 130 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '上次执行', dataIndex: 'lastRunTime', key: 'lastRunTime', width: 150 },
        { title: '运行状态', dataIndex: 'lastRunStatus', key: 'lastRunStatus', width: 110, scopedSlots: { customRender: 'lastRunStatus' } },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 250 }
      ],
      mappingColumns: [
        { title: '源字段', key: 'sourceField', scopedSlots: { customRender: 'sourceField' } },
        { title: '目标字段', key: 'targetField', scopedSlots: { customRender: 'targetField' } },
        { title: '转换表达式', key: 'transform', scopedSlots: { customRender: 'transform' } },
        { title: '操作', key: 'action', width: 60, scopedSlots: { customRender: 'action' } }
      ],
      logColumns: [
        { title: '执行ID', dataIndex: 'executionId', key: 'executionId', width: 180 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 80, scopedSlots: { customRender: 'status' } },
        { title: '门禁', dataIndex: 'gateStatus', key: 'gateStatus', width: 90 },
        { title: '开始时间', dataIndex: 'startTime', key: 'startTime', width: 150 },
        { title: '耗时', dataIndex: 'durationMs', key: 'durationMs', width: 80 },
        { title: '处理行数', dataIndex: 'recordsWritten', key: 'recordsWritten', width: 90 },
        { title: '操作', key: 'action', width: 60, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  mounted() {
    this.fetchData()
  },
  methods: {
    getDefaultForm() {
      return {
        id: null, pipelineName: '', pipelineType: 'BATCH', cronExpression: '',
        retryTimes: 3, timeoutSeconds: 3600, sourceConfig: '', targetConfig: '',
        targetTable: '', tasksConfig: '', status: 'DRAFT', description: ''
      }
    },
    statusText(s) {
      return { RUNNING: '运行中', PAUSED: '已暂停', COMPLETED: '已完成', DRAFT: '草稿', FAILED: '失败' }[s] || s
    },
    async fetchData() {
      this.loading = true
      try {
        // 生产数据源：后端 etl-pipeline 分页接口（2026-08-31 平台去 mock 整改）
        const res = await get('/etl-pipeline/page', { pageNum: 1, pageSize: 200 })
        this.pipelineList = res.data || []
      } catch (e) {
        this.pipelineList = []
      } finally {
        this.loading = false
      }
    },
    getMockPipelines() {
      return [
        { id: 1, pipelineName: '飞行记录同步管道', pipelineType: 'BATCH', cronExpression: '0 0 2 * * ?', status: 'RUNNING', lastExecuteTime: '2026-08-05 02:00:00', retryTimes: 3, timeoutSeconds: 3600, sourceConfig: '{"type":"ORACLE","table":"FLIGHT_RECORD"}', targetConfig: '{"type":"MYSQL","table":"flight_record_dw"}' },
        { id: 2, pipelineName: '发动机遥测实时流', pipelineType: 'STREAM', cronExpression: '-', status: 'RUNNING', lastExecuteTime: '2026-08-05 10:30:00', retryTimes: 5, timeoutSeconds: 600, sourceConfig: '{"type":"API","url":"/api/telemetry"}', targetConfig: '{"type":"MYSQL","table":"engine_telemetry_realtime"}' },
        { id: 3, pipelineName: '维修日志增量同步', pipelineType: 'BATCH', cronExpression: '0 30 1 * * ?', status: 'PAUSED', lastExecuteTime: '2026-08-03 01:30:00', retryTimes: 3, timeoutSeconds: 1800, sourceConfig: '{}', targetConfig: '{}' },
        { id: 4, pipelineName: '质量检查数据ETL', pipelineType: 'BATCH', cronExpression: '0 0 6 * * ?', status: 'DRAFT', lastExecuteTime: null, retryTimes: 2, timeoutSeconds: 7200, sourceConfig: '{}', targetConfig: '{}' }
      ]
    },
    getMockLogs() {
      return [
        { id: 101, batchNo: 'BATCH-20260805-001', status: 'SUCCESS', startTime: '2026-08-05 02:00:00', endTime: '2026-08-05 02:03:15', duration: 195, rowsProcessed: 1250000, logDetail: '[INFO] 开始执行飞行记录同步\n[INFO] 源端读取完成: 1250000行\n[INFO] 目标端写入完成: 1250000行\n[INFO] 执行成功，耗时195秒' },
        { id: 102, batchNo: 'BATCH-20260805-002', status: 'SUCCESS', startTime: '2026-08-05 02:03:30', endTime: '2026-08-05 02:05:45', duration: 135, rowsProcessed: 890000, logDetail: '[INFO] 开始执行发动机遥测同步\n[INFO] 源端读取完成: 890000行\n[INFO] 目标端写入完成: 890000行\n[INFO] 执行成功，耗时135秒' },
        { id: 103, batchNo: 'BATCH-20260804-001', status: 'FAILED', startTime: '2026-08-04 01:30:00', endTime: '2026-08-04 01:33:00', duration: 180, rowsProcessed: 350000, logDetail: '[INFO] 开始执行维修日志增量同步\n[ERROR] 连接超时: 目标端数据库不可达\n[ERROR] 已重试3次，执行失败' },
        { id: 104, batchNo: 'BATCH-20260803-001', status: 'SUCCESS', startTime: '2026-08-03 01:30:00', endTime: '2026-08-03 01:35:00', duration: 300, rowsProcessed: 480000, logDetail: '[INFO] 开始执行维修日志增量同步\n[INFO] 源端读取完成: 480000行\n[INFO] 目标端写入完成: 480000行\n[INFO] 执行成功，耗时300秒' }
      ]
    },
    showAddModal() {
      this.isEdit = false
      this.form = this.getDefaultForm()
      this.fieldMappingList = [{ key: 1, sourceField: '', targetField: '', transform: '' }]
      this.modalVisible = true
    },
    showEditModal(record) {
      this.isEdit = true
      this.form = {
        id: record.id, pipelineName: record.pipelineName, pipelineType: record.pipelineType,
        cronExpression: record.cronExpression || '', retryTimes: record.retryTimes || 3,
        timeoutSeconds: record.timeoutSeconds || 3600,
        sourceConfig: record.sourceConfig || '', targetConfig: record.targetConfig || '',
        targetTable: record.targetTable || '', tasksConfig: '', status: record.status, description: record.description || ''
      }
      this.fieldMappingList = record.fieldMappingList || [{ key: 1, sourceField: '', targetField: '', transform: '' }]
      this.modalVisible = true
    },
    addFieldMapping() {
      this.fieldMappingList.push({ key: Date.now(), sourceField: '', targetField: '', transform: '' })
    },
    removeFieldMapping(index) {
      if (this.fieldMappingList.length > 1) {
        this.fieldMappingList.splice(index, 1)
      }
    },
    async changeStatus(record, newStatus) {
      try {
        if (newStatus === 'RUNNING') {
          await startEtlPipeline(record.id)
        } else {
          await stopEtlPipeline(record.id)
        }
        const idx = this.pipelineList.findIndex(p => p.id === record.id)
        if (idx >= 0) {
          this.pipelineList[idx].status = newStatus
        }
        this.$message.success(newStatus === 'RUNNING' ? '已启动' : '已暂停')
      } catch (e) {
        // 错误提示由请求拦截器统一处理
      }
    },
    /** 手动执行（P2a：接真实接口 + 门禁结果展示） */
    async manualExecute(record) {
      this.$message.loading({ content: '正在执行并触发质量门禁...', key: 'execute' })
      try {
        const res = await executeEtlPipeline(record.id)
        const d = res && res.data ? res.data : (res || {})
        const gate = d.gateStatus || 'NONE'
        const gateMap = {
          BLOCK: { color: 'red', text: '门禁拦截（BLOCK）' },
          WARN: { color: 'orange', text: '门禁告警（WARN）' },
          PASS: { color: 'green', text: '门禁通过（PASS）' },
          SKIP: { color: 'default', text: '门禁跳过（SKIP）' },
          NONE: { color: 'default', text: '未配置目标表（NONE）' }
        }
        const g = gateMap[gate] || gateMap.NONE
        this.$message.success({ content: `执行完成：${g.text}${d.gateSummary ? '，' + d.gateSummary : ''}`, key: 'execute', duration: 5 })
        // 刷新列表（更新 lastRunTime/lastRunStatus）与日志
        this.fetchData()
        await this.showLogs(record)
      } catch (e) {
        this.$message.error({ content: '执行失败：' + ((e && e.message) || '请查看后端日志'), key: 'execute' })
      }
    },
    async showLogs(record) {
      this.selectedPipeline = record
      this.selectedLog = null
      try {
        const res = await getEtlExecutionLogs(record.id)
        this.executionLogs = (res && res.data) || []
      } catch (e) {
        this.executionLogs = []
      }
      this.logDrawerVisible = true
    },
    onLogRowClick(record) {
      this.viewLogDetail(record)
    },
    viewLogDetail(record) {
      this.selectedLog = record
    },
    async handleSave() {
      if (!this.form.pipelineName.trim()) {
        this.$message.warning('请输入管道名称')
        return
      }
      this.saving = true
      try {
        const payload = { ...this.form }
        payload.targetTable = (payload.targetTable || '').trim().toUpperCase()
        if (this.isEdit) {
          await updateEtlPipeline(payload)
          this.$message.success('修改成功')
        } else {
          await createEtlPipeline(payload)
          this.$message.success('新增成功')
        }
        this.modalVisible = false
        this.fetchData()
      } catch (e) {
        // 错误提示由请求拦截器统一处理
      } finally {
        this.saving = false
      }
    },
    async deletePipeline(record) {
      try {
        await deleteEtlPipeline(record.id)
        this.pipelineList = this.pipelineList.filter(p => p.id !== record.id)
        this.$message.success('已删除')
      } catch (e) {
        // 错误提示由请求拦截器统一处理
      }
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.etl-pipeline-page {
  height: 100%;
  background: @bg-color-page;
  padding: @space-lg;
  overflow-y: auto;
}

.code-textarea {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
}

.log-output {
  background: #1e1e1e;
  color: #d4d4d4;
  padding: 12px;
  border-radius: 6px;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  max-height: 200px;
  overflow-y: auto;
  white-space: pre-wrap;
  margin: 0;
}

::v-deep .ant-table { font-size: @font-size-body; }
</style>
