<!--
  敏感数据发现页面
  功能：扫描任务管理和敏感数据发现结果，含扫描进度和结果统计
  样式规范：航枢设计令牌（.page-section-header + .page-title + .page-section-actions）
-->
<template>
  <div class="sensitive-data-discovery-page"><a-tabs v-model="activeTab" @change="onTabChange" style="margin-top: 16px;">
      <a-tab-pane key="tasks" tab="扫描任务">
        <a-card :bordered="false" size="small">
          <a-table
            :columns="taskColumns"
            :data-source="taskList"
            :loading="loading"
            :pagination="pagination"
            row-key="id"
            size="middle"
            @change="handleTableChange"
          >
            <span slot="taskName" slot-scope="text, record">{{ record.taskName }}</span>
            <span slot="taskScope" slot-scope="text, record">
              <a-tag v-for="(s, i) in (record.scanScope || [])" :key="i" color="blue">{{ s }}</a-tag>
            </span>
            <span slot="taskMethod" slot-scope="text, record">{{ getScanMethodLabel(record.scanMethod) }}</span>
            <span slot="taskProgress" slot-scope="text, record">
              <a-progress :percent="record.progress || 0" :status="getProgressStatus(record)" size="small" style="width: 120px;" />
            </span>
            <span slot="taskStatus" slot-scope="text, record">
              <a-badge :status="getTaskStatusBadge(record.status)" :text="getTaskStatusLabel(record.status)" />
            </span>
            <span slot="taskAction" slot-scope="text, record">
              <a-space>
                <a-button v-if="record.status === 'PENDING'" type="link" size="small" @click="startTask(record)">开始</a-button>
                <a-button v-if="record.status === 'RUNNING'" type="link" size="small" @click="cancelTask(record)">取消</a-button>
                <a-button v-if="record.status === 'COMPLETED'" type="link" size="small" @click="viewTaskResults(record)">查看结果</a-button>
                <a-popconfirm
                  title="确定删除该任务？"
                  ok-text="确定"
                  cancel-text="取消"
                  @confirm="deleteTask(record.id)"
                >
                  <a-button type="link" size="small" style="color: #cf1322;">删除</a-button>
                </a-popconfirm>
              </a-space>
            </span>
          </a-table>
          <div v-if="taskList.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
            <a-empty description="暂无扫描任务" />
          </div>
        </a-card>
      </a-tab-pane>

      <a-tab-pane key="results" tab="发现结果">
        <!-- 敏感类型统计卡片 -->
        <a-row :gutter="12" style="margin-bottom: 16px;">
          <a-col
            v-for="(stat, key) in sensitivityStats"
            :key="key"
            :span="4"
          >
            <a-card :bordered="false" size="small" class="sensitivity-stat-card">
              <span class="sensitivity-label">{{ getSensitivityTypeLabel(key) }}</span>
              <div class="sensitivity-count">{{ stat }}</div>
            </a-card>
          </a-col>
        </a-row>
        <a-card :bordered="false" size="small">
          <a-table
            :columns="resultColumns"
            :data-source="resultList"
            :loading="loading"
            :pagination="resultPagination"
            row-key="id"
            size="middle"
            @change="handleResultTableChange"
          >
            <span slot="resConfidence" slot-scope="text, record">
              <a-progress
                :percent="record.confidence || 0"
                :stroke-color="getConfidenceColor(record.confidence)"
                size="small"
                style="width: 80px; display: inline-block;"
              />
              <span style="margin-left: 4px; font-size: 12px;">{{ record.confidence }}%</span>
            </span>
            <span slot="resSample" slot-scope="text, record">
              <span style="font-family: 'SF Mono', 'Consolas', monospace; font-size: 11px; color: #888;">{{ record.sampleData || '-' }}</span>
            </span>
            <span slot="resStatus" slot-scope="text, record">
              <a-tag :color="getResultStatusColor(record.status)">{{ getResultStatusLabel(record.status) }}</a-tag>
            </span>
            <span slot="resAction" slot-scope="text, record">
              <a-space>
                <a-button v-if="record.status === 'PENDING'" type="link" size="small" @click="confirmResult(record)">确认</a-button>
                <a-button v-if="record.status === 'PENDING'" type="link" size="small" @click="rejectResult(record)">驳回</a-button>
                <a-button v-if="record.status === 'PENDING'" type="link" size="small" @click="markResult(record)">标记</a-button>
              </a-space>
            </span>
          </a-table>
          <div v-if="resultList.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
            <a-empty description="暂无发现结果" />
          </div>
        </a-card>
      </a-tab-pane>
    </a-tabs>

    <!-- 新建任务弹窗 -->
    <a-modal
      title="新建扫描任务"
      :visible="taskModalVisible"
      :confirm-loading="submitting"
      @ok="submitTask"
      @cancel="taskModalVisible = false"
      ok-text="创建"
      cancel-text="取消"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="任务名称" required>
          <a-input v-model="taskForm.taskName" placeholder="输入任务名称" />
        </a-form-item>
        <a-form-item label="扫描范围" required>
          <a-checkbox-group v-model="taskForm.scanScope">
            <a-row>
              <a-col :span="12">
                <a-checkbox value="ods">ODS层</a-checkbox>
              </a-col>
              <a-col :span="12">
                <a-checkbox value="dwd">DWD层</a-checkbox>
              </a-col>
              <a-col :span="12">
                <a-checkbox value="dws">DWS层</a-checkbox>
              </a-col>
              <a-col :span="12">
                <a-checkbox value="ads">ADS层</a-checkbox>
              </a-col>
            </a-row>
          </a-checkbox-group>
        </a-form-item>
        <a-form-item label="扫描方法" required>
          <a-select v-model="taskForm.scanMethod">
            <a-select-option value="RULE">规则匹配</a-select-option>
            <a-select-option value="REGEX">正则表达式</a-select-option>
            <a-select-option value="ML">机器学习</a-select-option>
            <a-select-option value="HYBRID">混合模式</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import securityService from '@projectPages/avicit/form/dataGovernance/data/securityService'

const { SensitiveDiscoveryTask, SensitiveDiscoveryResult } = securityService

export default {
  name: 'SensitiveDataDiscoveryView',
  components: {},

  data() {
    return {
      activeTab: 'tasks',
      loading: false,
      submitting: false,
      taskList: [],
      resultList: [],
      sensitivityStats: {},
      pagination: {
        current: 1,
        pageSize: 15,
        total: 0,
        showSizeChanger: true,
        showTotal: (total) => `共 ${total} 条`
      },
      resultPagination: {
        current: 1,
        pageSize: 15,
        total: 0,
        showSizeChanger: true,
        showTotal: (total) => `共 ${total} 条`
      },
      taskColumns: [
        { title: '任务名称', key: 'taskName', width: 180, scopedSlots: { customRender: 'taskName' } },
        { title: '扫描范围', key: 'taskScope', width: 200, scopedSlots: { customRender: 'taskScope' } },
        { title: '扫描方法', key: 'taskMethod', width: 100, scopedSlots: { customRender: 'taskMethod' } },
        { title: '状态', key: 'taskStatus', width: 80, scopedSlots: { customRender: 'taskStatus' } },
        { title: '进度', key: 'taskProgress', width: 150, scopedSlots: { customRender: 'taskProgress' } },
        { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 160 },
        { title: '操作', key: 'taskAction', width: 220, scopedSlots: { customRender: 'taskAction' }, align: 'center' }
      ],
      resultColumns: [
        { title: '表名', dataIndex: 'tableName', key: 'tableName', width: 160 },
        { title: '字段名', dataIndex: 'columnName', key: 'columnName', width: 140 },
        { title: '疑似类型', dataIndex: 'suspectedType', key: 'suspectedType', width: 100 },
        { title: '置信度', key: 'resConfidence', width: 140, scopedSlots: { customRender: 'resConfidence' } },
        { title: '样本数据', key: 'resSample', width: 180, scopedSlots: { customRender: 'resSample' }, ellipsis: true },
        { title: '状态', key: 'resStatus', width: 80, scopedSlots: { customRender: 'resStatus' } },
        { title: '操作', key: 'resAction', width: 180, scopedSlots: { customRender: 'resAction' }, align: 'center' }
      ],
      taskModalVisible: false,
      taskForm: { taskName: '', scanScope: [], scanMethod: 'RULE' }
    }
  },

  mounted() {
    this.loadData()
  },

  methods: {
    onTabChange(key) {
      this.activeTab = key
      this.pagination.current = 1
      this.loadData()
    },

    async loadData() {
      this.loading = true
      try {
        if (this.activeTab === 'tasks') {
          const res = await SensitiveDiscoveryTask.list('', '', this.pagination.current, this.pagination.pageSize)
          this.taskList = (res.data || []).map(t => ({
            ...t,
            taskName: t.taskName || t.name,
            scanScope: t.scanScope || (t.tablePattern ? t.tablePattern.split(',') : []),
            scanMethod: t.scanMethod || t.scanMode
          }))
          this.pagination.total = res.total || 0
        } else {
          const [listRes, statsRes] = await Promise.all([
            SensitiveDiscoveryResult.list('', '', this.resultPagination.current, this.resultPagination.pageSize),
            SensitiveDiscoveryResult.getStats()
          ])
          this.resultList = (listRes.data || []).map(r => ({
            ...r,
            suspectedType: r.suspectedType || r.sensitiveType || '未知',
            confidence: r.confidence != null ? Math.round(r.confidence > 1 ? r.confidence : r.confidence * 100) : 0,
            status: r.status || 'PENDING'
          }))
          this.resultPagination.total = listRes.total || 0
          this.sensitivityStats = statsRes.byType || {}
        }
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('数据加载失败')
        }
      } finally {
        this.loading = false
      }
    },

    handleTableChange(pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
      this.loadData()
    },

    handleResultTableChange(pag) {
      this.resultPagination.current = pag.current
      this.resultPagination.pageSize = pag.pageSize
      this.loadData()
    },

    openTaskModal() {
      this.taskForm = { taskName: '', scanScope: [], scanMethod: 'RULE' }
      this.taskModalVisible = true
    },

    async submitTask() {
      if (!this.taskForm.taskName) { this.$message.warning('请输入任务名称'); return }
      if (!this.taskForm.scanScope.length) { this.$message.warning('请选择扫描范围'); return }
      this.submitting = true
      try {
        const payload = {
          name: this.taskForm.taskName,
          taskName: this.taskForm.taskName,
          tablePattern: this.taskForm.scanScope.join(','),
          scanScope: this.taskForm.scanScope,
          scanMode: this.taskForm.scanMethod,
          scanMethod: this.taskForm.scanMethod,
          status: 'PENDING',
          progress: 0
        }
        const res = await SensitiveDiscoveryTask.create(payload)
        if (res && res.success === false) {
          this.$message.error(res.message || '创建失败')
          return
        }
        this.$message.success('任务创建成功')
        this.taskModalVisible = false
        // 刷新任务列表
        const listRes = await SensitiveDiscoveryTask.list('', '', this.pagination.current, this.pagination.pageSize)
        this.taskList = (listRes.data || []).map(t => ({
          ...t,
          taskName: t.taskName || t.name,
          scanScope: t.scanScope || (t.tablePattern ? t.tablePattern.split(',') : []),
          scanMethod: t.scanMethod || t.scanMode
        }))
        this.pagination.total = listRes.total || 0
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('创建失败')
        }
      } finally {
        this.submitting = false
      }
    },

    async startTask(record) {
      try {
        const res = await SensitiveDiscoveryTask.start(record.id)
        if (res && res.success === false) {
          this.$message.error(res.message || '启动失败')
          return
        }
        this.$message.success('任务已启动: ' + record.taskName)
        const item = this.taskList.find(t => t.id === record.id)
        if (item) {
          item.status = 'RUNNING'
          item.progress = 10
        }
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('启动失败')
        }
      }
    },

    async cancelTask(record) {
      try {
        const res = await SensitiveDiscoveryTask.stop(record.id)
        if (res && res.success === false) {
          this.$message.error(res.message || '取消失败')
          return
        }
        this.$message.info('任务已取消: ' + record.taskName)
        const item = this.taskList.find(t => t.id === record.id)
        if (item) {
          item.status = 'CANCELLED'
        }
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('取消失败')
        }
      }
    },

    async viewTaskResults(record) {
      this.activeTab = 'results'
      this.$message.info('查看任务结果: ' + record.taskName)
      this.loading = true
      try {
        const [listRes, statsRes] = await Promise.all([
          SensitiveDiscoveryResult.getByTaskId(record.id, this.resultPagination.current, this.resultPagination.pageSize),
          SensitiveDiscoveryResult.getStats()
        ])
        this.resultList = (listRes.data || []).map(r => ({
          ...r,
          suspectedType: r.suspectedType || r.sensitiveType || '未知',
          confidence: r.confidence != null ? Math.round(r.confidence > 1 ? r.confidence : r.confidence * 100) : 0,
          status: r.status || 'PENDING'
        }))
        this.resultPagination.total = listRes.total || 0
        this.sensitivityStats = statsRes.byType || {}
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('结果加载失败')
        }
      } finally {
        this.loading = false
      }
    },

    async deleteTask(id) {
      try {
        const res = await SensitiveDiscoveryTask.del(id)
        if (res && res.success === false) {
          this.$message.error(res.message || '删除失败')
          return
        }
        this.$message.success('删除成功')
        const idx = this.taskList.findIndex(t => t.id === id)
        if (idx >= 0) this.taskList.splice(idx, 1)
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('删除失败')
        }
      }
    },

    async updateResultStatus(record, newStatus, successMsg) {
      try {
        const res = await SensitiveDiscoveryResult.update(record.id, { status: newStatus })
        if (res && res.success === false) {
          this.$message.error(res.message || '操作失败')
          return
        }
        this.$message.success(successMsg)
        const item = this.resultList.find(r => r.id === record.id)
        if (item) item.status = newStatus
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('操作失败')
        }
      }
    },

    confirmResult(record) {
      this.updateResultStatus(record, 'CONFIRMED', '已确认')
    },

    rejectResult(record) {
      this.updateResultStatus(record, 'REJECTED', '已驳回')
    },

    markResult(record) {
      this.updateResultStatus(record, 'MARKED', '已标记')
    },

    getScanMethodLabel(method) {
      const map = { RULE: '规则匹配', REGEX: '正则表达式', ML: '机器学习', HYBRID: '混合模式', FULL: '全量扫描', INCREMENTAL: '增量扫描', TARGETED: '定向扫描' }
      return map[method] || method
    },

    getTaskStatusBadge(status) {
      const map = { PENDING: 'default', RUNNING: 'processing', COMPLETED: 'success', CANCELLED: 'warning', FAILED: 'error' }
      return map[status] || 'default'
    },

    getTaskStatusLabel(status) {
      const map = { PENDING: '待执行', RUNNING: '运行中', COMPLETED: '已完成', CANCELLED: '已取消', FAILED: '失败' }
      return map[status] || status
    },

    getProgressStatus(record) {
      if (record.status === 'COMPLETED') return 'success'
      if (record.status === 'FAILED') return 'exception'
      if (record.status === 'RUNNING') return 'active'
      return 'normal'
    },

    getSensitivityTypeLabel(type) {
      const map = {
        PHONE: '手机号', ID_CARD: '身份证', EMAIL: '邮箱', NAME: '姓名', ADDRESS: '地址', BANK_CARD: '银行卡',
        '身份证号': '身份证号', '手机号': '手机号', '银行卡号': '银行卡号', '姓名': '姓名'
      }
      return map[type] || type
    },

    getConfidenceColor(confidence) {
      if (confidence >= 80) return '#52c41a'
      if (confidence >= 60) return '#faad14'
      return '#ff4d4f'
    },

    getResultStatusColor(status) {
      const map = { PENDING: 'orange', CONFIRMED: 'green', REJECTED: 'red', MARKED: 'blue' }
      return map[status] || 'default'
    },

    getResultStatusLabel(status) {
      const map = { PENDING: '待处理', CONFIRMED: '已确认', REJECTED: '已驳回', MARKED: '已标记' }
      return map[status] || status
    }
  }
}
</script>

<style lang="less" scoped>
.sensitive-data-discovery-page {
  padding: 0;

  .sensitivity-stat-card {
    border-left: 4px solid #1890ff;
    text-align: center;
    padding: 12px 8px;

    .sensitivity-label {
      font-size: 12px;
      color: #888;
      display: block;
      margin-bottom: 4px;
    }

    .sensitivity-count {
      font-size: 22px;
      font-weight: 700;
      color: #1a1a2e;
      font-family: 'SF Mono', 'Consolas', monospace;
    }
  }

  .empty-hint {
    text-align: center;
    padding: 48px 0;
  }
}
</style>
