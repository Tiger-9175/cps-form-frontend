<!--
  扫描任务管理页面组件
  功能：
    1. 扫描任务列表（创建/执行/删除/查看结果）
    2. 扫描结果列表（确认/忽略/批量确认）
    3. 创建扫描任务弹窗
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="scan-manage-view">
    <!-- 扫描任务区 -->
    <div class="section">
      <div class="page-section-header">
        <h3 class="page-title">
          <span class="title-bar"></span>
          <a-icon type="thunderbolt" class="title-icon" /> 扫描任务
        </h3>
        <div class="page-section-actions">
          <a-button type="primary" size="small" icon="plus" @click="showCreateTaskModal">创建扫描任务</a-button>
          <a-button size="small" icon="reload" :loading="taskLoading" @click="loadTasks">刷新</a-button>
        </div>
      </div>
      <a-card :bordered="false" size="small" class="section-card">
        <vxe-table
          :data="taskList"
          size="small"
          width="100%"
          max-height="320"
          show-overflow="title"
          :row-config="{ isHover: true }"
          @cell-click="selectTask"
        >
          <vxe-column field="taskName" title="任务名称" min-width="200" show-overflow="title" />
          <vxe-column field="status" title="状态" width="110" align="center">
            <template #default="{ row }">
              <a-badge :status="getStatusBadge(row.status)" :text="getStatusText(row.status)" />
            </template>
          </vxe-column>
          <vxe-column field="progress" title="进度" width="160" align="center">
            <template #default="{ row }">
              <a-progress :percent="row.totalTables > 0 ? Math.round(row.scannedTables / row.totalTables * 100) : 0" size="small" />
            </template>
          </vxe-column>
          <vxe-column field="totalTables" title="总表数" width="90" align="center" />
          <vxe-column field="scannedTables" title="已扫描" width="90" align="center" />
          <vxe-column field="creator" title="创建人" width="100" />
          <vxe-column field="startTime" title="开始时间" width="160" />
          <vxe-column title="操作" width="220" fixed="right" align="center">
            <template #default="{ row }">
              <a-space>
                <a-button v-if="row.status === 'PENDING' || row.status === 'FAILED'"
                  size="small" type="link" icon="play-circle"
                  @click.stop="executeScan(row)">执行</a-button>
                <a-button v-if="row.status === 'RUNNING'"
                  size="small" type="link" icon="sync" :loading="pollingId === row.id"
                  @click.stop="refreshTask(row)">刷新</a-button>
                <a-popconfirm title="确定删除此任务及结果？" @confirm="handleTaskDelete(row)">
                  <a-button size="small" type="link" icon="delete" style="color:#EF4444" @click.stop>删除</a-button>
                </a-popconfirm>
              </a-space>
            </template>
          </vxe-column>
        </vxe-table>
      </a-card>
    </div>

    <!-- 扫描结果区 -->
    <div class="section" v-if="selectedTaskId">
      <div class="page-section-header">
        <h3 class="page-title">
          <span class="title-bar"></span>
          <a-icon type="profile" class="title-icon" /> 扫描结果（任务ID: {{ selectedTaskId }}）
        </h3>
        <div class="page-section-actions">
          <a-radio-group v-model="resultFilter" button-style="solid" size="small" @change="onFilterChange">
            <a-radio-button value="">全部</a-radio-button>
            <a-radio-button value="PENDING">待确认</a-radio-button>
            <a-radio-button value="CONFIRMED">已确认</a-radio-button>
            <a-radio-button value="IGNORE">已忽略</a-radio-button>
          </a-radio-group>
          <a-button size="small" type="primary" :disabled="selectedRows.length === 0" @click="batchConfirmResults">批量确认</a-button>
        </div>
      </div>
      <a-card :bordered="false" size="small" class="section-card">
        <vxe-table
          :data="pagedResultList"
          size="small"
          width="100%"
          max-height="420"
          show-overflow="title"
          :row-config="{ isHover: true }"
          :radio-config="{ trigger: 'row', highlight: true }"
          @radio-change="onSelectChange"
        >
          <vxe-column type="radio" width="50" align="center" />
          <vxe-column field="tableName" title="表名" width="180" show-overflow="title" />
          <vxe-column field="columnName" title="列名" width="150" show-overflow="title" />
          <vxe-column field="ruleName" title="命中规则" width="160" show-overflow="title" />
          <vxe-column field="matchedGrade" title="建议分级" width="110" align="center">
            <template #default="{ row }">
              <a-tag :color="getGradeColor(row.matchedGrade)">{{ row.gradeName || row.matchedGrade }}</a-tag>
            </template>
          </vxe-column>
          <vxe-column field="categoryName" title="分类目录" width="130" align="center">
            <template #default="{ row }">
              <a-tag v-if="row.categoryName" color="blue">{{ row.categoryName }}</a-tag>
              <span v-else style="color:#ccc">-</span>
            </template>
          </vxe-column>
          <vxe-column field="confirmStatus" title="状态" width="100" align="center">
            <template #default="{ row }">
              <a-tag v-if="row.confirmStatus === 'PENDING'" color="orange">待确认</a-tag>
              <a-tag v-else-if="row.confirmStatus === 'CONFIRMED'" color="green">已确认</a-tag>
              <a-tag v-else-if="row.confirmStatus === 'IGNORE'" color="default">已忽略</a-tag>
              <a-tag v-else>{{ row.confirmStatus }}</a-tag>
            </template>
          </vxe-column>
          <vxe-column field="scanTime" title="扫描时间" width="160" />
          <vxe-column title="操作" width="220" fixed="right" align="center">
            <template #default="{ row }">
              <template v-if="row.confirmStatus === 'PENDING'">
                <a-space>
                  <a-button size="small" type="link" @click="confirmSingle(row, 'CONFIRMED')">
                    <a-icon type="check" />确认
                  </a-button>
                  <a-button size="small" type="link" style="color:#999" @click="confirmSingle(row, 'IGNORE')">
                    <a-icon type="stop" />忽略
                  </a-button>
                </a-space>
              </template>
              <span v-else style="color:#999">-</span>
            </template>
          </vxe-column>
        </vxe-table>

        <!-- 分页器：所有统计报表统一显示分页器 -->
        <a-pagination
          :current="resultPageNum"
          :page-size="resultPageSize"
          :total="filteredResultList.length"
          :page-size-options="['10', '20', '50', '100']"
          :show-size-changer="true"
          :show-quick-jumper="true"
          :show-total="(total, range) => `共 ${total} 条`"
          @change="onResultPageChange"
          @showSizeChange="onResultSizeChange"
          style="margin-top: 16px; text-align: right;"
        />
      </a-card>
    </div>

    <!-- 创建任务弹窗 -->
    <a-modal title="创建扫描任务" :visible="createModalVisible" :confirm-loading="creating" @ok="handleCreateTask" @cancel="createModalVisible = false">
      <a-form layout="vertical">
        <a-form-item label="任务名称" required>
          <a-input v-model="newTask.taskName" placeholder="如：全库分类分级扫描-2026Q3" />
        </a-form-item>
        <a-form-item label="扫描范围">
          <a-select v-model="newTask.scanScope">
            <a-select-option value="ALL_TABLES">全库扫描</a-select-option>
            <a-select-option value="BY_TABLESPACE">按表空间扫描</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="指定表空间" v-if="newTask.scanScope === 'BY_TABLESPACE'">
          <a-input v-model="newTask.tablespaceName" placeholder="表空间名称" />
        </a-form-item>
        <a-form-item label="表名过滤器（可选）">
          <a-input v-model="newTask.tableFilter" placeholder="如：T_EMP_%，留空=全部" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import classificationService from '../data/classificationService'

export default {
  name: 'ClassificationScanManage',
  data() {
    return {
      taskLoading: false,
      resultLoading: false,
      creating: false,
      pollingId: null,
      // 任务列表
      taskList: [],
      // 选中的任务ID
      selectedTaskId: null,
      // 全量结果列表
      resultList: [],
      // 结果筛选
      resultFilter: '',
      // 结果分页
      resultPageNum: 1,
      resultPageSize: 10,
      // 选中的结果行
      selectedRows: [],
      // 创建任务弹窗
      createModalVisible: false,
      newTask: { taskName: '', scanScope: 'ALL_TABLES', tablespaceName: '', tableFilter: '' }
    }
  },
  computed: {
    /**
     * 按状态筛选后的结果列表
     */
    filteredResultList() {
      if (!this.resultFilter) return [...this.resultList]
      return this.resultList.filter(r => r.confirmStatus === this.resultFilter)
    },
    /**
     * 当前页展示的结果列表
     */
    pagedResultList() {
      const startIdx = (this.resultPageNum - 1) * this.resultPageSize
      return this.filteredResultList.slice(startIdx, startIdx + this.resultPageSize)
    }
  },
  mounted() {
    this.loadTasks()
  },
  methods: {
    /**
     * 加载扫描任务列表（GET /classification-scan/tasks）
     */
    async loadTasks() {
      this.taskLoading = true
      try {
        this.taskList = await classificationService.getScanTaskList()
      } catch (e) {
        this.$message.warning('加载扫描任务失败')
      } finally {
        this.taskLoading = false
      }
    },
    /**
     * 加载扫描结果
     */
    async loadResults() {
      if (!this.selectedTaskId) return
      this.resultLoading = true
      try {
        if (this.resultFilter) {
          this.resultList = await classificationService.getScanResultsByStatus(this.selectedTaskId, this.resultFilter)
        } else {
          this.resultList = await classificationService.getScanResults(this.selectedTaskId)
        }
      } catch (e) {
        this.$message.warning('加载扫描结果失败')
      } finally {
        this.resultLoading = false
      }
    },
    /**
     * 选中任务行
     */
    selectTask({ row }) {
      this.selectedTaskId = row.id
      this.selectedRows = []
      this.resultPageNum = 1
      this.loadResults()
    },
    /**
     * 筛选条件变化时重置页码
     */
    onFilterChange() {
      this.resultPageNum = 1
    },
    /**
     * 结果分页页码变化
     */
    onResultPageChange(page, pageSize) {
      this.resultPageNum = page
      this.resultPageSize = pageSize
    },
    /**
     * 结果分页每页条数变化
     */
    onResultSizeChange(current, size) {
      this.resultPageNum = 1
      this.resultPageSize = size
    },
    /**
     * 单选行变化
     */
    onSelectChange({ records }) {
      this.selectedRows = records || []
    },
    /**
     * 获取状态徽标
     */
    getStatusBadge(status) {
      const map = { PENDING: 'default', RUNNING: 'processing', COMPLETED: 'success', FAILED: 'error', CANCELLED: 'warning' }
      return map[status] || 'default'
    },
    /**
     * 获取状态文本
     */
    getStatusText(status) {
      const map = { PENDING: '待执行', RUNNING: '扫描中', COMPLETED: '已完成', FAILED: '失败', CANCELLED: '已取消' }
      return map[status] || status
    },
    /**
     * 获取分级颜色
     */
    getGradeColor(grade) {
      const map = { PUBLIC: '#52c41a', INTERNAL: '#1890ff', SECRET: '#faad14', CONFIDENTIAL: '#ff4d4f', TOP_SECRET: '#8b0000' }
      return map[grade] || '#ccc'
    },
    /**
     * 显示创建任务弹窗
     */
    showCreateTaskModal() {
      this.newTask = { taskName: '', scanScope: 'ALL_TABLES', tablespaceName: '', tableFilter: '' }
      this.createModalVisible = true
    },
    /**
     * 创建任务
     */
    async handleCreateTask() {
      if (!this.newTask.taskName) {
        this.$message.warning('请输入任务名称')
        return
      }
      this.creating = true
      try {
        await classificationService.createScanTask(this.newTask)
        this.$message.success('任务创建成功')
        this.createModalVisible = false
        await this.loadTasks()
      } catch (e) {
        this.$message.warning('创建失败')
      } finally {
        this.creating = false
      }
    },
    /**
     * 执行扫描任务
     */
    async executeScan(record) {
      try {
        await classificationService.executeScanTask(record.id)
        this.$message.success('扫描已启动，请稍后刷新查看结果')
        this.pollingId = record.id
        setTimeout(() => this.refreshTask(record), 3000)
      } catch (e) {
        this.$message.warning('启动扫描失败')
      }
    },
    /**
     * 刷新任务状态
     */
    async refreshTask(record) {
      try {
        const status = await classificationService.getScanTaskStatus(record.id)
        const idx = this.taskList.findIndex(t => t.id === record.id)
        if (idx >= 0) {
          this.$set(this.taskList, idx, {
            ...this.taskList[idx],
            status: status.status,
            scannedTables: status.scannedTables,
            totalTables: status.totalTables || this.taskList[idx].totalTables
          })
        }
        if (status.status === 'COMPLETED' || status.status === 'FAILED') {
          this.pollingId = null
          if (status.status === 'COMPLETED') {
            this.$message.success('扫描完成！')
          }
          this.selectedTaskId = record.id
          await this.loadResults()
        } else if (status.status === 'RUNNING') {
          setTimeout(() => this.refreshTask(record), 3000)
        }
      } catch (e) {
        /* polling error, ignore */
      }
    },
    /**
     * 确认单个结果
     */
    async confirmSingle(record, status) {
      try {
        await classificationService.confirmResult(record.id, {
          confirmStatus: status,
          confirmedBy: 'USER',
          confirmedGrade: status === 'CONFIRMED' ? record.matchedGrade : null
        })
        this.$message.success(status === 'CONFIRMED' ? '已确认' : '已忽略')
        await this.loadResults()
      } catch (e) {
        this.$message.warning('操作失败')
      }
    },
    /**
     * 批量确认结果
     */
    async batchConfirmResults() {
      if (this.selectedRows.length === 0) {
        this.$message.warning('请勾选要确认的结果')
        return
      }
      try {
        await classificationService.batchConfirm({
          ids: this.selectedRows.map(r => r.id),
          confirmStatus: 'CONFIRMED',
          confirmedBy: 'USER',
          confirmedGrade: this.selectedRows[0].matchedGrade
        })
        this.$message.success('批量确认成功')
        this.selectedRows = []
        await this.loadResults()
      } catch (e) {
        this.$message.warning('批量确认失败')
      }
    },
    /**
     * 删除任务
     */
    async handleTaskDelete(record) {
      try {
        await classificationService.deleteScanTask(record.id)
        this.$message.success('删除成功')
        if (this.selectedTaskId === record.id) {
          this.selectedTaskId = null
          this.resultList = []
        }
        await this.loadTasks()
      } catch (e) {
        this.$message.warning('删除失败')
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.scan-manage-view {
  padding: @space-lg;
}

/* 区块 */
.section {
  margin-bottom: @space-lg;
  &:last-child { margin-bottom: 0; }
}

.section-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

/* vxe-table 表头样式（设计令牌） */
.scan-manage-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.scan-manage-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.scan-manage-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
