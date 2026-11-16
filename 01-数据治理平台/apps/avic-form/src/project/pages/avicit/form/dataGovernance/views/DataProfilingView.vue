<template>
  <div class="data-profiling-page">
    <!-- 操作栏 -->
    <div class="page-section-actions">
      <a-space>
        <a-select
          v-model="selectedTable"
          placeholder="请选择目标表"
          style="width: 280px"
          show-search
          allow-clear
          :filter-option="false"
          :loading="tableSearchLoading"
          @search="onTableSearch"
        >
          <a-select-option v-for="t in tableOptions" :key="t.tableName" :value="t.tableName">
            {{ t.tableName }} <span style="color:#999;font-size:12px;">{{ t.tablespace }}</span>
          </a-select-option>
        </a-select>
        <a-button type="primary" :loading="loading" @click="startProfiling">
          <a-icon type="scan" /> 开始画像分析
        </a-button>
      </a-space>
    </div>

    <a-spin :spinning="loading">
      <!-- 画像结果仪表盘 -->
      <div v-if="selectedTask" class="profiling-dashboard">
        <a-row :gutter="16" style="margin-bottom:16px;">
          <a-col :span="6">
            <a-card size="small" :bordered="false" class="stat-card">
              <a-statistic title="总行数" :value="selectedTask.totalRows" :value-style="{ color: '#2563EB' }">
                <template #prefix><a-icon type="table" /></template>
              </a-statistic>
            </a-card>
          </a-col>
          <a-col :span="6">
            <a-card size="small" :bordered="false" class="stat-card">
              <a-statistic title="总列数" :value="selectedTask.totalColumns" :value-style="{ color: '#059669' }">
                <template #prefix><a-icon type="bars" /></template>
              </a-statistic>
            </a-card>
          </a-col>
          <a-col :span="6">
            <a-card size="small" :bordered="false" class="stat-card">
              <a-statistic title="空值率" :value="selectedTask.nullRate" suffix="%" :precision="2" :value-style="{ color: '#F59E0B' }">
                <template #prefix><a-icon type="exclamation-circle" /></template>
              </a-statistic>
            </a-card>
          </a-col>
          <a-col :span="6">
            <a-card size="small" :bordered="false" class="stat-card">
              <a-statistic title="整体质量评分" :value="selectedTask.qualityScore" suffix="分" :value-style="{ color: selectedTask.qualityScore >= 80 ? '#059669' : selectedTask.qualityScore >= 60 ? '#F59E0B' : '#EF4444' }">
                <template #prefix><a-icon type="safety-certificate" /></template>
              </a-statistic>
            </a-card>
          </a-col>
        </a-row>

        <!-- 画像历史列表 -->
        <a-card title="画像历史" size="small" :bordered="false" style="margin-bottom:16px;">
          <a-tabs default-active-key="history">
            <a-tab-pane key="history" tab="历史记录">
              <a-table
                :columns="historyColumns"
                :data-source="profilingTasks"
                :pagination="{ pageSize: 5, showTotal: t => '共 ' + t + ' 条' }"
                size="middle"
                row-key="id"
              >
                <template slot="qualityScore" slot-scope="text">
                  <a-tag :color="text >= 80 ? 'green' : text >= 60 ? 'orange' : 'red'">{{ text }}</a-tag>
                </template>
                <template slot="action" slot-scope="text, record">
                  <a-button type="link" size="small" @click="viewTaskResult(record)">查看</a-button>
                  <a-popconfirm title="确定删除该记录？" @confirm="deleteTask(record)">
                    <a-button type="link" size="small" danger>删除</a-button>
                  </a-popconfirm>
                </template>
              </a-table>
            </a-tab-pane>
          </a-tabs>
        </a-card>

        <!-- 列级概览表格 -->
        <a-card title="列级概览" size="small" :bordered="false">
          <a-table
            :columns="columnColumns"
            :data-source="profilingColumnResults"
            :pagination="false"
            size="middle"
            row-key="columnName"
          >
            <template slot="qualityScore" slot-scope="text">
              <a-tag :color="text >= 80 ? 'green' : text >= 60 ? 'orange' : 'red'">{{ text }}</a-tag>
            </template>
            <template slot="action" slot-scope="text, record">
              <a-button type="link" size="small" @click="showColumnDetail(record)">详情</a-button>
              <a-button v-if="isAbnormalColumn(record)" type="link" size="small" @click="generateRule(record)">生成规则</a-button>
            </template>
          </a-table>
        </a-card>
      </div>

      <a-empty v-else description="请选择目标表并点击「开始画像分析」" style="margin-top:80px;" />
    </a-spin>

    <!-- 列详情抽屉 -->
    <a-drawer
      title="列详情"
      :visible="detailDrawerVisible"
      :width="560"
      @close="detailDrawerVisible = false"
    >
      <div v-if="selectedColumn">
        <a-descriptions :column="1" size="small" bordered style="margin-bottom:16px;">
          <a-descriptions-item label="列名">{{ selectedColumn.columnName }}</a-descriptions-item>
          <a-descriptions-item label="数据类型">{{ selectedColumn.dataType }}</a-descriptions-item>
          <a-descriptions-item label="去重数">{{ selectedColumn.distinctCount }}</a-descriptions-item>
          <a-descriptions-item label="空值率">{{ selectedColumn.nullRate }}%</a-descriptions-item>
          <a-descriptions-item label="零值率">{{ selectedColumn.zeroRate }}%</a-descriptions-item>
          <a-descriptions-item label="质量评分">
            <a-tag :color="selectedColumn.qualityScore >= 80 ? 'green' : selectedColumn.qualityScore >= 60 ? 'orange' : 'red'">
              {{ selectedColumn.qualityScore }}
            </a-tag>
          </a-descriptions-item>
        </a-descriptions>

        <a-card title="值分布" size="small" :bordered="false" style="margin-bottom:12px;">
          <a-table
            :columns="valueDistColumns"
            :data-source="selectedColumn.valueDistribution || []"
            :pagination="false"
            size="small"
            row-key="value"
          />
        </a-card>

        <a-card title="模式识别" size="small" :bordered="false" style="margin-bottom:12px;">
          <div v-if="selectedColumn.patterns && selectedColumn.patterns.length">
            <a-tag v-for="p in selectedColumn.patterns" :key="p" style="margin:4px;">{{ p }}</a-tag>
          </div>
          <span v-else style="color:#999;">暂无模式识别结果</span>
        </a-card>

        <a-card title="异常值" size="small" :bordered="false" style="margin-bottom:12px;">
          <div v-if="selectedColumn.outliers && selectedColumn.outliers.length">
            <a-tag color="red" v-for="o in selectedColumn.outliers" :key="o" style="margin:4px;">{{ o }}</a-tag>
          </div>
          <span v-else style="color:#999;">未检测到异常值</span>
        </a-card>

        <div style="text-align:right; margin-top:8px;">
          <a-button v-if="isAbnormalColumn(selectedColumn)" type="primary" size="small" @click="generateRule(selectedColumn)">
            <a-icon type="tool" /> 生成质量规则
          </a-button>
        </div>
      </div>
    </a-drawer>

    <!-- 生成规则弹窗（P2c：规则类型 + 阈值由用户指定） -->
    <a-modal
      title="生成质量规则"
      :visible="ruleModalVisible"
      @ok="confirmGenerateRule"
      @cancel="ruleModalVisible = false"
      ok-text="生成"
      cancel-text="取消"
      :confirm-loading="ruleSaving"
      width="480px"
    >
      <a-form layout="vertical" v-if="ruleForm">
        <a-descriptions :column="1" size="small" bordered style="margin-bottom:16px;">
          <a-descriptions-item label="目标表">{{ ruleForm.tableName }}</a-descriptions-item>
          <a-descriptions-item label="异常列">{{ ruleForm.columnName }}</a-descriptions-item>
          <a-descriptions-item label="当前空值率">{{ ruleForm.nullRate }}%</a-descriptions-item>
          <a-descriptions-item label="当前零值率">{{ ruleForm.zeroRate }}%</a-descriptions-item>
        </a-descriptions>
        <a-form-item label="规则类型" required>
          <a-select v-model="ruleForm.ruleType">
            <a-select-option value="NULL_RATE">空值率检查（NULL_RATE）</a-select-option>
            <a-select-option value="ZERO_RATE">零值率检查（ZERO_RATE）</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="阈值（%，超过即告警）" required>
          <a-select v-model="ruleForm.threshold" style="width:100%">
            <a-select-option v-for="v in [5, 10, 15, 20, 30]" :key="v" :value="v">{{ v }}%</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="严重级别">
          <a-select v-model="ruleForm.severity">
            <a-select-option value="LOW">LOW</a-select-option>
            <a-select-option value="MEDIUM">MEDIUM</a-select-option>
            <a-select-option value="HIGH">HIGH</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { get } from '../utils/request'
import schemaService from '../data/schemaService'
import qualityService from '../data/qualityService'

export default {
  name: 'DataProfilingView',
  data() {
    return {
      loading: false,
      selectedTable: '',
      selectedTask: null,
      tableOptions: [],
      tableSearchLoading: false,      // 表远程搜索加载中
      allTableOptionsBackup: [],      // mock 模式全量表备份（用于本地搜索过滤）
      profilingTasks: [],
      profilingColumnResults: [],
      detailDrawerVisible: false,
      selectedColumn: null,
      ruleModalVisible: false,
      ruleSaving: false,
      ruleForm: null,
      columnColumns: [
        { title: '列名', dataIndex: 'columnName', key: 'columnName', width: 160 },
        { title: '数据类型', dataIndex: 'dataType', key: 'dataType', width: 110 },
        { title: '去重数', dataIndex: 'distinctCount', key: 'distinctCount', width: 100 },
        { title: '空值率', dataIndex: 'nullRate', key: 'nullRate', width: 100 },
        { title: '零值率', dataIndex: 'zeroRate', key: 'zeroRate', width: 100 },
        { title: '质量评分', dataIndex: 'qualityScore', key: 'qualityScore', width: 100, scopedSlots: { customRender: 'qualityScore' } },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 150 }
      ],
      historyColumns: [
        { title: '目标表', dataIndex: 'tableName', key: 'tableName', width: 180 },
        { title: '总行数', dataIndex: 'totalRows', key: 'totalRows', width: 100 },
        { title: '总列数', dataIndex: 'totalColumns', key: 'totalColumns', width: 100 },
        { title: '空值率', dataIndex: 'nullRate', key: 'nullRate', width: 100 },
        { title: '质量评分', dataIndex: 'qualityScore', key: 'qualityScore', width: 100, scopedSlots: { customRender: 'qualityScore' } },
        { title: '分析时间', dataIndex: 'createTime', key: 'createTime', width: 170 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 120 }
      ],
      valueDistColumns: [
        { title: '值', dataIndex: 'value', key: 'value' },
        { title: '计数', dataIndex: 'count', key: 'count', width: 100 },
        { title: '占比', dataIndex: 'ratio', key: 'ratio', width: 100 }
      ]
    }
  },
  mounted() {
    this.fetchData()
  },
  methods: {
    /**
     * 表下拉远程搜索（按需加载，不再全量拉取）
     * @param {string} keyword - 搜索关键词
     * @returns {Promise<void>} 无返回值
     */
    async onTableSearch(keyword) {
      const kw = (keyword || '').trim()
      if (kw.length < 2) {
        this.tableOptions = []
        return
      }
      this.tableSearchLoading = true
      try {
        const list = await schemaService.searchTables(kw)
        this.tableOptions = (list || []).map(t => ({ tableName: t.tableName, tablespace: t.tablespace }))
      } catch (e) {
        this.tableOptions = []
      } finally {
        this.tableSearchLoading = false
      }
    },
    async fetchData() {
      this.loading = true
      try {
        // 生产数据源（2026-08-31 平台去 mock 整改）：
        // 表下拉改为远程搜索按需加载（不再全量拉取 getAllTables）；任务列表 = profiling-task 后端接口
        try {
          const res = await get('/profiling-task/page', { pageNum: 1, pageSize: 200 })
          this.profilingTasks = res.data || []
        } catch (e) {
          this.profilingTasks = []
        }
      } finally {
        this.loading = false
      }
    },
    getMockTableOptions() {
      return [
        { tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA' },
        { tableName: 'FLIGHT_ROUTE', tablespace: 'FLIGHT_DATA' },
        { tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA' },
        { tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA' },
        { tableName: 'QUALITY_INSPECTION', tablespace: 'QUALITY_DATA' },
        { tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA' },
        { tableName: 'PART_INVENTORY', tablespace: 'MAINT_DATA' },
        { tableName: 'PILOT_TRAINING', tablespace: 'TRAIN_DATA' }
      ]
    },
    getMockTasks() {
      return [
        { id: 1, tableName: 'FLIGHT_RECORD', totalRows: 1250000, totalColumns: 28, nullRate: 3.52, qualityScore: 87, createTime: '2026-08-05 09:30:00' },
        { id: 2, tableName: 'ENGINE_TELEMETRY', totalRows: 58000000, totalColumns: 45, nullRate: 1.78, qualityScore: 92, createTime: '2026-08-04 14:15:00' },
        { id: 3, tableName: 'MAINTENANCE_LOG', totalRows: 480000, totalColumns: 22, nullRate: 8.31, qualityScore: 71, createTime: '2026-08-03 11:00:00' },
        { id: 4, tableName: 'QUALITY_INSPECTION', totalRows: 320000, totalColumns: 18, nullRate: 5.64, qualityScore: 78, createTime: '2026-08-02 16:45:00' }
      ]
    },
    getMockColumnResults(tableName) {
      const baseCols = {
        'FLIGHT_RECORD': [
          { columnName: 'RECORD_ID', dataType: 'VARCHAR2(32)', distinctCount: 1250000, nullRate: 0, zeroRate: 0, qualityScore: 98, valueDistribution: [{ value: '-', count: 1250000, ratio: '100%' }], patterns: ['UUID格式'], outliers: [] },
          { columnName: 'FLIGHT_NO', dataType: 'VARCHAR2(20)', distinctCount: 125000, nullRate: 0.02, zeroRate: 0, qualityScore: 95, valueDistribution: [{ value: 'CA1xxx', count: 625000, ratio: '50%' }, { value: 'CA2xxx', count: 625000, ratio: '50%' }], patterns: ['CA+4位数字'], outliers: [] },
          { columnName: 'AIRCRAFT_ID', dataType: 'VARCHAR2(32)', distinctCount: 45, nullRate: 0, zeroRate: 0, qualityScore: 96, valueDistribution: [{ value: 'AC-001~045', count: 1250000, ratio: '100%' }], patterns: ['AC-+3位数字'], outliers: [] },
          { columnName: 'ALTITUDE', dataType: 'NUMBER(10,2)', distinctCount: 85000, nullRate: 2.15, zeroRate: 0.03, qualityScore: 88, valueDistribution: [{ value: '0~10000m', count: 11500000, ratio: '92%' }, { value: 'null', count: 26875, ratio: '2.15%' }], patterns: ['数值型'], outliers: ['-50.00', '99999.99'] },
          { columnName: 'SPEED', dataType: 'NUMBER(8,2)', distinctCount: 12000, nullRate: 1.03, zeroRate: 0.12, qualityScore: 91, valueDistribution: [{ value: '200~900km/h', count: 1237125, ratio: '98.97%' }], patterns: ['数值型'], outliers: ['1200.00'] },
          { columnName: 'FUEL_LEVEL', dataType: 'NUMBER(10,2)', distinctCount: 96000, nullRate: 3.88, zeroRate: 0.01, qualityScore: 82, valueDistribution: [{ value: '0~100%', count: 1201500, ratio: '96.12%' }], patterns: ['数值型'], outliers: ['-5.00'] },
          { columnName: 'RECORD_TIME', dataType: 'DATE', distinctCount: 1250000, nullRate: 0, zeroRate: 0, qualityScore: 99, valueDistribution: [], patterns: ['日期时间格式'], outliers: [] },
          { columnName: 'REMARK', dataType: 'VARCHAR2(500)', distinctCount: 350000, nullRate: 45.60, zeroRate: 0, qualityScore: 67, valueDistribution: [{ value: '(非空)', count: 680000, ratio: '54.4%' }, { value: '(空值)', count: 570000, ratio: '45.6%' }], patterns: ['自由文本'], outliers: [] }
        ]
      }
      return baseCols[tableName] || [
        { columnName: 'COL_1', dataType: 'VARCHAR2(50)', distinctCount: 10000, nullRate: 5.0, zeroRate: 0, qualityScore: 85, valueDistribution: [{ value: 'Value_A', count: 3500, ratio: '35.0%' }, { value: 'Value_B', count: 2800, ratio: '28.0%' }, { value: 'Value_C', count: 2200, ratio: '22.0%' }, { value: '(空值)', count: 500, ratio: '5.0%' }], patterns: ['枚举值(5种)'], outliers: ['INVALID_KEY'] },
        { columnName: 'COL_2', dataType: 'NUMBER', distinctCount: 5000, nullRate: 2.0, zeroRate: 8.0, qualityScore: 80, valueDistribution: [{ value: '0-100', count: 3200, ratio: '64.0%' }, { value: '100-500', count: 1200, ratio: '24.0%' }, { value: '500-1000', count: 400, ratio: '8.0%' }, { value: '(零值)', count: 400, ratio: '8.0%' }], patterns: ['数值型'], outliers: ['99999', '-1'] }
      ]
    },
    /** 列平均（表级指标由列结果聚合） */
    avgOf(list, key) {
      if (!list || !list.length) return 0
      const s = list.reduce((acc, x) => acc + (Number(x[key]) || 0), 0)
      return Math.round((s / list.length) * 100) / 100
    },
    /** 列是否异常（低分/高空值/高零值）——决定是否显示"生成规则"入口 */
    isAbnormalColumn(col) {
      if (!col) return false
      return (col.qualityScore != null && col.qualityScore < 80) ||
        (col.nullRate != null && col.nullRate > 5) ||
        (col.zeroRate != null && col.zeroRate > 5)
    },
    async startProfiling() {
      if (!this.selectedTable) {
        this.$message.warning('请先选择目标表')
        return
      }
      // 调用后端真实列级画像统计
      this.loading = true
      try {
        const sel = this.tableOptions.find(t => t.tableName === this.selectedTable)
        const res = await qualityService.runProfiling(this.selectedTable, sel && sel.tablespace)
        const task = res.task || {}
        const cols = res.columns || []
        this.selectedTask = {
          ...task,
          totalColumns: cols.length,
          nullRate: this.avgOf(cols, 'nullRate'),
          qualityScore: this.avgOf(cols, 'qualityScore')
        }
        this.profilingColumnResults = cols
        this.$message.success('画像分析完成')
        this.fetchData()
      } catch (e) {
        this.$message.error('画像分析失败：' + ((e && e.message) || '请查看后端日志'))
      } finally {
        this.loading = false
      }
    },
    startProfilingMock() {
      this.loading = true
      setTimeout(() => {
        const task = {
          id: Date.now(),
          tableName: this.selectedTable,
          totalRows: Math.floor(Math.random() * 5000000) + 100000,
          totalColumns: 0,
          nullRate: (Math.random() * 15).toFixed(2),
          qualityScore: Math.floor(Math.random() * 30) + 70,
          createTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
        }
        const newCols = this.getMockColumnResults(this.selectedTable).map(r => ({ ...r, taskId: task.id }))
        this.profilingColumnResults = newCols
        task.totalColumns = this.profilingColumnResults.length
        this.profilingTasks.unshift(task)
        this.selectedTask = task
        // 将新画像的列数据追加到快照，保证后续"查看"可还原
        if (this.allColumnResults) {
          this.allColumnResults = this.allColumnResults.concat(newCols)
        }
        this.loading = false
        this.$message.success('画像分析完成')
      }, 1500)
    },
    async viewTaskResult(record) {
      this.selectedTask = record
      this.selectedTable = record.tableName
      // 按任务 ID 拉取真实列级结果
      try {
        const res = await qualityService.getProfilingColumnResults(record.id)
        const cols = res.data || []
        this.profilingColumnResults = cols
        if (record.nullRate == null || record.qualityScore == null) {
          this.selectedTask = {
            ...record,
            totalColumns: cols.length,
            nullRate: this.avgOf(cols, 'nullRate'),
            qualityScore: this.avgOf(cols, 'qualityScore')
          }
        }
      } catch (e) {
        this.profilingColumnResults = []
      }
    },
    async deleteTask(record) {
      try {
        await qualityService.deleteProfilingTask(record.id)
        this.profilingTasks = this.profilingTasks.filter(t => t.id !== record.id)
        if (this.selectedTask && this.selectedTask.id === record.id) {
          this.selectedTask = null
          this.profilingColumnResults = []
        }
        this.$message.success('已删除')
      } catch (e) {
        // 错误提示由请求拦截器统一处理
      }
    },
    showColumnDetail(record) {
      this.selectedColumn = record
      this.detailDrawerVisible = true
    },
    /**
     * 画像异常 → 一键生成质量规则（P2c 2026-08-31 评审定案）
     * 打开弹窗由用户指定规则类型 + 阈值（决策2：前端下拉指定，后端不设默认阈值），
     * 确认后复用 POST /quality/rules（saveWarehouseRule），不新增后端接口
     */
    generateRule(col) {
      if (!col) return
      const tableName = (this.selectedTask && this.selectedTask.tableName) || ''
      const nullRate = Number(col.nullRate) || 0
      const zeroRate = Number(col.zeroRate) || 0
      // 默认取主导异常类型：零值率更高且>0 → 零值率检查；否则空值率检查
      const useZero = zeroRate > nullRate && zeroRate > 0
      const maxRate = Math.max(nullRate, zeroRate)
      this.ruleForm = {
        tableName,
        columnName: col.columnName,
        nullRate,
        zeroRate,
        ruleType: useZero ? 'ZERO_RATE' : 'NULL_RATE',
        threshold: maxRate > 30 ? 15 : 10,
        severity: maxRate > 30 ? 'HIGH' : maxRate > 15 ? 'MEDIUM' : 'LOW'
      }
      this.ruleModalVisible = true
    },
    /** 确认生成规则（复用 saveWarehouseRule → POST /quality/rules） */
    async confirmGenerateRule() {
      if (!this.ruleForm) return
      const f = this.ruleForm
      const rateLabel = f.ruleType === 'ZERO_RATE' ? '零值率' : '空值率'
      const thresholdKey = f.ruleType === 'ZERO_RATE' ? 'zeroRate' : 'nullRate'
      const payload = {
        ruleName: `${f.tableName}.${f.columnName}.${rateLabel}检查`,
        ruleType: f.ruleType,
        description: `画像分析发现列 ${f.columnName} 空值率 ${f.nullRate}% / 零值率 ${f.zeroRate}%，自动生成质量检查规则`,
        checkLogicDesc: `检查 ${f.tableName}.${f.columnName} 的${rateLabel}是否超过阈值（${f.threshold}%）`,
        tableFilter: f.tableName,
        columnPattern: f.columnName,
        severity: f.severity,
        enabled: '1',
        thresholdConfig: JSON.stringify({ [thresholdKey]: f.threshold })
      }
      this.ruleSaving = true
      try {
        const res = await qualityService.saveWarehouseRule(payload)
        this.ruleModalVisible = false
        this.$message.success('已生成规则「' + payload.ruleName + '」，可在检查规则页启用')
      } catch (e) {
        // 规则重名等错误由请求拦截器统一 message.error
      } finally {
        this.ruleSaving = false
      }
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.data-profiling-page {
  height: 100%;
  background: @bg-color-page;
  padding: @space-lg;
  overflow-y: auto;
}

.profiling-dashboard {
  margin-top: @space-md;
}

.stat-card {
  text-align: center;
  ::v-deep .ant-card-body { padding: 16px; }
}

::v-deep .ant-table { font-size: @font-size-body; }
</style>
