<!--
  质量预警视图组件
  功能：数据质量异常告警中心，展示统计卡片、预警列表、筛选、确认、详情查看
  V3.8.0 新增
-->
<template>
  <div class="quality-alert-view"><!-- 统计卡片行 -->
    <a-row :gutter="16" style="margin-top: 16px;">
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="stat-card">
          <div class="stat-label">总预警数</div>
          <div class="stat-value total">{{ stats.total || 0 }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="stat-card">
          <div class="stat-label">高危</div>
          <div class="stat-value high">{{ stats.high || 0 }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="stat-card">
          <div class="stat-label">中危</div>
          <div class="stat-value medium">{{ stats.medium || 0 }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="stat-card">
          <div class="stat-label">低危</div>
          <div class="stat-value low">{{ stats.low || 0 }}</div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 筛选栏 -->
    <a-card :bordered="false" class="filter-card">
      <a-form layout="inline" :model="filters">
        <a-form-item label="严重程度">
          <a-select
            v-model="filters.severity"
            placeholder="全部"
            style="width: 130px;"
            allow-clear
            @change="handleSearch"
          >
            <a-select-option value="HIGH">高危</a-select-option>
            <a-select-option value="MEDIUM">中危</a-select-option>
            <a-select-option value="LOW">低危</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="预警类型">
          <a-select
            v-model="filters.alertType"
            placeholder="全部"
            style="width: 140px;"
            allow-clear
            @change="handleSearch"
          >
            <a-select-option value="COMPLETENESS">完整性</a-select-option>
            <a-select-option value="CONSISTENCY">规范性</a-select-option>
            <a-select-option value="TIMELINESS">时效性</a-select-option>
            <a-select-option value="ACCURACY">准确性</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="时间范围">
          <NativeDateRangePicker
            v-model="filters.dateRange"
            :placeholder="['开始时间', '结束时间']"
            style="width: 300px;"
            @change="handleSearch"
          />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch">查询</a-button>
            <a-button @click="handleReset">重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 预警列表表格 -->
    <a-card :bordered="false" class="table-card" title="预警列表">
      <a-table
        :columns="columns"
        :data-source="alertList"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        size="middle"
        @change="handleTableChange"
      >
        <!-- 预警类型列 -->
        <template slot="alertType" slot-scope="text">
          <a-tag :color="getAlertTypeColor(text)">{{ getAlertTypeText(text) }}</a-tag>
        </template>

        <!-- 严重程度列 -->
        <template slot="severity" slot-scope="text">
          <a-tag :color="getSeverityColor(text)">{{ getSeverityText(text) }}</a-tag>
        </template>

        <!-- 状态列 -->
        <template slot="status" slot-scope="text">
          <a-badge
            :status="getStatusBadge(text)"
            :text="getStatusText(text)"
          />
        </template>

        <!-- 操作列 -->
        <template slot="action" slot-scope="text, record">
          <a-space>
            <a-button
              v-if="record.status === 'UNPROCESSED'"
              type="link"
              size="small"
              @click="handleAcknowledge(record)"
            >
              确认告警
            </a-button>
            <a-button type="link" size="small" @click="handleShowDetail(record)">
              详情
            </a-button>
          </a-space>
        </template>
      </a-table>
    </a-card>

    <!-- 详情抽屉 -->
    <a-drawer
      :visible="detailVisible"
      title="预警详情"
      width="560px"
      @close="detailVisible = false"
    >
      <template v-if="currentDetail">
        <a-descriptions :column="1" size="small" bordered>
          <a-descriptions-item label="预警ID">{{ currentDetail.id }}</a-descriptions-item>
          <a-descriptions-item label="表名">{{ currentDetail.tableName }}</a-descriptions-item>
          <a-descriptions-item label="预警类型">
            <a-tag :color="getAlertTypeColor(currentDetail.alertType)">
              {{ getAlertTypeText(currentDetail.alertType) }}
            </a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="严重程度">
            <a-tag :color="getSeverityColor(currentDetail.severity)">
              {{ getSeverityText(currentDetail.severity) }}
            </a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="触发值">{{ currentDetail.triggerValue || '-' }}</a-descriptions-item>
          <a-descriptions-item label="阈值">{{ currentDetail.threshold || '-' }}</a-descriptions-item>
          <a-descriptions-item label="触发时间">{{ currentDetail.triggerTime || '-' }}</a-descriptions-item>
          <a-descriptions-item label="状态">
            {{ getStatusText(currentDetail.status) }}
          </a-descriptions-item>
          <a-descriptions-item label="描述">{{ currentDetail.description || '-' }}</a-descriptions-item>
          <a-descriptions-item label="建议操作">{{ currentDetail.suggestion || currentDetail.recommendAction || '-' }}</a-descriptions-item>
        </a-descriptions>

        <!-- 历史趋势区域 -->
        <a-divider orientation="left">历史趋势</a-divider>
        <div class="trend-placeholder" v-if="currentDetail.trendData && currentDetail.trendData.length > 0">
          <div
            v-for="(point, idx) in currentDetail.trendData"
            :key="idx"
            class="trend-item"
          >
            <span class="trend-time">{{ point.time || point.date }}</span>
            <span class="trend-value" :style="{ color: point.value > (currentDetail.threshold || 0) ? '#ff4d4f' : '#52c41a' }">
              {{ point.value }}
            </span>
          </div>
        </div>
        <a-empty v-else description="暂无历史趋势数据" />
      </template>
    </a-drawer>
  </div>
</template>

<script>
import { getAlertList, getAlertStats, acknowledgeAlert, getAlertDetail } from '../data/qualityAlertService'
import { formatDate as formatDateUtil } from '../utils/format'
import NativeDateRangePicker from '../components/NativeDateRangePicker.vue'

export default {
  name: 'QualityAlertView',
  components: { NativeDateRangePicker},

  data() {
    return {
      loading: false,
      stats: {
        total: 0,
        high: 0,
        medium: 0,
        low: 0
      },
      filters: {
        severity: undefined,
        alertType: undefined,
        dateRange: []
      },
      alertList: [],
      pagination: {
        current: 1,
        pageSize: 20,
        total: 0,
        showSizeChanger: true,
        showTotal: (total) => `共 ${total} 条`
      },
      columns: [
        { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
        { title: '表名', dataIndex: 'tableName', key: 'tableName', width: 180, ellipsis: true },
        { title: '预警类型', key: 'alertType', width: 90, scopedSlots: { customRender: 'alertType' }, dataIndex: 'alertType' },
        { title: '严重程度', key: 'severity', width: 80, scopedSlots: { customRender: 'severity' }, dataIndex: 'severity' },
        { title: '触发值', dataIndex: 'triggerValue', key: 'triggerValue', width: 100 },
        { title: '阈值', dataIndex: 'threshold', key: 'threshold', width: 100 },
        { title: '触发时间', dataIndex: 'triggerTime', key: 'triggerTime', width: 170 },
        { title: '状态', key: 'status', width: 90, scopedSlots: { customRender: 'status' }, dataIndex: 'status' },
        { title: '操作', key: 'action', width: 150, scopedSlots: { customRender: 'action' } }
      ],
      detailVisible: false,
      currentDetail: null
    }
  },

  created() {
    this.loadAlertList()
    this.loadStats()
  },

  mounted() {
  },

  methods: {
    /**
     * 通用日期格式化，兼容 moment/dayjs/Date/字符串
     */
    formatDate(val, pattern) {
      return formatDateUtil(val, pattern)
    },
    /**
     * 加载预警统计概览
     */
    async loadStats() {
      try {
        const res = await getAlertStats()
        const data = res.data || res
        this.stats = {
          total: data.total || 0,
          high: data.high || data.highCount || 0,
          medium: data.medium || data.mediumCount || 0,
          low: data.low || data.lowCount || 0
        }
      } catch (e) {
        // 统计加载失败不影响主流程
      }
    },

    /**
     * 加载预警列表
     */
    async loadAlertList() {
      this.loading = true
      try {
        const params = this.buildQueryParams()
        const res = await getAlertList(params)
        const data = res.data || res
        this.alertList = data.records || data.data || []
        this.pagination.total = data.total || 0
      } catch (e) {
        this.$message.error('预警列表加载失败')
        this.alertList = []
      } finally {
        this.loading = false
      }
    },

    /**
     * 构建查询参数
     * @returns {Object} 查询参数对象
     */
    buildQueryParams() {
      const params = {
        pageNum: this.pagination.current,
        pageSize: this.pagination.pageSize
      }
      if (this.filters.severity) {
        params.severity = this.filters.severity
      }
      if (this.filters.alertType) {
        params.alertType = this.filters.alertType
      }
      if (this.filters.dateRange && this.filters.dateRange.length === 2) {
        params.startTime = this.formatDate(this.filters.dateRange[0], 'YYYY-MM-DD HH:mm:ss')
        params.endTime = this.formatDate(this.filters.dateRange[1], 'YYYY-MM-DD HH:mm:ss')
      }
      return params
    },

    /**
     * 执行搜索
     */
    handleSearch() {
      this.pagination.current = 1
      this.loadAlertList()
    },

    /**
     * 重置筛选条件
     */
    handleReset() {
      this.filters = {
        severity: undefined,
        alertType: undefined,
        dateRange: []
      }
      this.pagination.current = 1
      this.loadAlertList()
    },

    /**
     * 表格分页变更处理
     * @param {Object} pag - 分页对象
     */
    handleTableChange(pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
      this.loadAlertList()
    },

    /**
     * 确认预警
     * @param {Object} record - 预警记录
     */
    async handleAcknowledge(record) {
      try {
        await acknowledgeAlert(record.id)
        record.status = 'ACKNOWLEDGED'
        this.$message.success('预警已确认')
        this.loadStats()
      } catch (e) {
        this.$message.error('确认预警失败')
      }
    },

    /**
     * 显示预警详情
     * @param {Object} record - 预警记录
     */
    async handleShowDetail(record) {
      try {
        const res = await getAlertDetail(record.id)
        const data = res.data || res
        this.currentDetail = data
        this.detailVisible = true
      } catch (e) {
        // 降级：直接使用列表中的记录作为详情
        this.currentDetail = record
        this.detailVisible = true
      }
    },

    /**
     * 获取预警类型对应颜色
     * @param {string} type - 预警类型
     * @returns {string} 颜色名称
     */
    getAlertTypeColor(type) {
      const map = {
        COMPLETENESS: 'blue',
        CONSISTENCY: 'orange',
        TIMELINESS: 'purple',
        ACCURACY: 'cyan'
      }
      return map[type] || 'default'
    },

    /**
     * 获取预警类型对应显示文本
     * @param {string} type - 预警类型
     * @returns {string} 显示文本
     */
    getAlertTypeText(type) {
      const map = {
        COMPLETENESS: '完整性',
        CONSISTENCY: '规范性',
        TIMELINESS: '时效性',
        ACCURACY: '准确性'
      }
      return map[type] || type || '未知'
    },

    /**
     * 获取严重程度对应颜色
     * @param {string} severity - 严重程度
     * @returns {string} 颜色名称
     */
    getSeverityColor(severity) {
      const map = {
        HIGH: 'red',
        MEDIUM: 'orange',
        LOW: 'green'
      }
      return map[severity] || 'default'
    },

    /**
     * 获取严重程度对应显示文本
     * @param {string} severity - 严重程度
     * @returns {string} 显示文本
     */
    getSeverityText(severity) {
      const map = {
        HIGH: '高危',
        MEDIUM: '中危',
        LOW: '低危'
      }
      return map[severity] || severity || '未知'
    },

    /**
     * 获取状态对应徽章状态
     * @param {string} status - 状态
     * @returns {string} 徽章状态类型
     */
    getStatusBadge(status) {
      const map = {
        UNPROCESSED: 'error',
        ACKNOWLEDGED: 'processing',
        IGNORED: 'default'
      }
      return map[status] || 'default'
    },

    /**
     * 获取状态对应显示文本
     * @param {string} status - 状态
     * @returns {string} 显示文本
     */
    getStatusText(status) {
      const map = {
        UNPROCESSED: '未处理',
        ACKNOWLEDGED: '已确认',
        IGNORED: '已忽略'
      }
      return map[status] || status || '未知'
    }
  }
}
</script>

<style scoped>
.quality-alert-view {
  padding: 0;
}

.stat-card {
  text-align: center;
}

.stat-label {
  font-size: 13px;
  color: #8c8c8c;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1.2;
}

.stat-value.total {
  color: #1890ff;
}

.stat-value.high {
  color: #ff4d4f;
}

.stat-value.medium {
  color: #fa8c16;
}

.stat-value.low {
  color: #52c41a;
}

.filter-card {
  margin-top: 16px;
}

.filter-card .ant-form-item {
  margin-bottom: 0;
}

.table-card {
  margin-top: 16px;
}

.trend-placeholder {
  max-height: 200px;
  overflow-y: auto;
}

.trend-item {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  border-bottom: 1px solid #f0f0f0;
}

.trend-time {
  color: #8c8c8c;
  font-size: 12px;
}

.trend-value {
  font-weight: 600;
  font-size: 13px;
}
</style>
