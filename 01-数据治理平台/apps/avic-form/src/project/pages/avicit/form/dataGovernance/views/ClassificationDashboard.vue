<!--
  分级看板页面组件
  功能：
    1. 分级统计卡片（公开/内部/秘密/机密/绝密）
    2. 分级分布饼图
    3. 最近审计记录时间线
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="dashboard-view">
    <!-- 注：页面标题已由 DbMonitorIndex.vue 的 merged-header 第三层统一承接 -->
    <a-spin :spinning="loading">
      <!-- 统计卡片 -->
      <div class="stats-row">
        <a-card :bordered="false" size="small" class="stat-card" v-for="item in gradeStats" :key="item.gradeCode">
          <a-statistic
            :title="item.gradeName"
            :value="item.count"
            :value-style="{ color: item.color, fontSize: '28px' }"
          >
            <template #prefix>
              <a-icon :type="item.icon" :style="{ color: item.color }" />
            </template>
            <template #suffix>
              <span style="font-size:14px">列</span>
            </template>
          </a-statistic>
          <div class="stat-desc" :title="item.riskDesc || item.gradeCode">{{ item.riskDesc || item.gradeCode }}</div>
        </a-card>
      </div>

      <!-- 图表与时间线 -->
      <a-row :gutter="16">
        <a-col :span="14">
          <a-card title="分级分布" :bordered="false" size="small" class="chart-card">
            <div v-show="hasChartData" ref="gradeChart" style="height:320px"></div>
            <a-empty v-if="!hasChartData" description="暂无数据" style="padding:80px 0" />
          </a-card>
        </a-col>
        <a-col :span="10">
          <a-card title="最近审计记录" :bordered="false" size="small" class="chart-card">
            <div class="timeline-container">
              <a-timeline v-if="pagedLogs.length > 0">
                <a-timeline-item v-for="log in pagedLogs" :key="log.id" :color="getLogColor(log)">
                  <div class="timeline-item">
                    <span class="timeline-time">{{ log.createTime }}</span>
                    <span class="timeline-op">
                      <a-tag :color="getOpColor(log.operationType)" style="font-size:11px">{{ getOpLabel(log.operationType) }}</a-tag>
                    </span>
                    <span class="timeline-detail">{{ log.tableName }}{{ log.columnName ? '.' + log.columnName : '' }}</span>
                    <span class="timeline-grade">{{ log.oldGradeName || log.oldGrade || '-' }} → {{ log.newGradeName || log.newGrade || '-' }}</span>
                  </div>
                </a-timeline-item>
              </a-timeline>
              <a-empty v-else description="暂无记录" />
            </div>

            <!-- 分页器：所有统计报表统一显示分页器 -->
            <a-pagination
              :current="pageNum"
              :page-size="pageSize"
              :total="recentLogs.length"
              :page-size-options="['5', '10', '20']"
              :show-size-changer="true"
              :show-total="(total, range) => `共 ${total} 条`"
              @change="onPageChange"
              @showSizeChange="onSizeChange"
              size="small"
              style="margin-top: 12px; text-align: right;"
            />
          </a-card>
        </a-col>
      </a-row>
    </a-spin>
  </div>
</template>

<script>
// echarts 全量引入：CDN 仅部署全量 echarts.js，按需子路径(echarts/core 等)会命中 alias 被替换成不存在的地址
import * as echarts from 'echarts'
import classificationService from '../data/classificationService'

export default {
  name: 'ClassificationDashboard',
  data() {
    return {
      loading: false,
      // 分级统计
      gradeStats: [
        { gradeCode: 'PUBLIC', gradeName: '公开', count: 0, color: '#059669', icon: 'unlock', level: 0, riskDesc: '可对外发布' },
        { gradeCode: 'INTERNAL', gradeName: '内部', count: 0, color: '#2563EB', icon: 'team', level: 1, riskDesc: '企业内部使用' },
        { gradeCode: 'SECRET', gradeName: '秘密', count: 0, color: '#F59E0B', icon: 'eye', level: 2, riskDesc: '泄露损害国家和利益' },
        { gradeCode: 'CONFIDENTIAL', gradeName: '机密', count: 0, color: '#EF4444', icon: 'lock', level: 3, riskDesc: '泄露严重损害国家' },
        { gradeCode: 'TOP_SECRET', gradeName: '绝密', count: 0, color: '#8b0000', icon: 'safety-certificate', level: 4, riskDesc: '泄露特别严重损害' }
      ],
      // 全量审计日志
      recentLogs: [],
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      chart: null
    }
  },
  computed: {
    /**
     * 是否有图表数据
     */
    hasChartData() {
      return this.gradeStats.some(s => s.count > 0)
    },
    /**
     * 当前页展示的审计日志
     */
    pagedLogs() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.recentLogs.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadData()
  },
  beforeDestroy() {
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
  },
  methods: {
    /**
     * 加载看板数据
     */
    async loadData() {
      this.loading = true
      try {
        // 加载分级定义统计
        const grades = await classificationService.getGradeList()
        if (grades) {
          this.gradeStats = this.gradeStats.map(stat => {
            const grade = grades.find(g => g.gradeCode === stat.gradeCode)
            return grade ? { ...stat, gradeName: grade.gradeName, color: grade.color || stat.color } : stat
          })
        }
        // 加载审计日志
        const logs = await classificationService.getAuditLogList()
        if (logs) {
          this.recentLogs = logs.slice(0, 50)
          // 统计分级分布（使用新数组触发响应式）
          const stats = this.gradeStats.map(s => ({ ...s, count: s.count || 0 }))
          logs.forEach(l => {
            const stat = stats.find(s => s.gradeCode === l.newGrade)
            if (stat) stat.count++
          })
          this.gradeStats = stats
        }
        this.$nextTick(() => {
          setTimeout(() => this.initChart(), 200)
        })
      } catch (e) {
        // 部分数据加载失败用mock
      } finally {
        this.loading = false
      }
    },
    /**
     * 计算分级统计数据
     * 基于审计日志统计各分级列数，使用新数组触发响应式
     */
    calcGradeStats() {
      // 以 classificationGrades 的 count 为基础，累加审计日志中的分级变更
      const stats = this.gradeStats.map(s => ({ ...s, count: s.count || 0 }))
      this.recentLogs.forEach(l => {
        const stat = stats.find(s => s.gradeCode === l.newGrade)
        if (stat) stat.count++
      })
      this.gradeStats = stats
    },
    /**
     * 初始化 ECharts 图表
     */
    initChart() {
      if (!this.$refs.gradeChart) return
      try {
        // 销毁旧实例，避免重复初始化警告
        const existingInstance = echarts.getInstanceByDom(this.$refs.gradeChart)
        if (existingInstance) {
          existingInstance.dispose()
        }
        this.chart = echarts.init(this.$refs.gradeChart)
        this.chart.setOption({
          tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
          legend: { orient: 'vertical', right: 10, top: 'center' },
          series: [{
            type: 'pie',
            radius: ['40%', '70%'],
            avoidLabelOverlap: false,
            itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
            label: { show: true, formatter: '{b}\n{d}%' },
            data: this.gradeStats.filter(s => s.count > 0).map(s => ({
              name: s.gradeName,
              value: s.count,
              itemStyle: { color: s.color }
            }))
          }]
        })
      } catch (e) {
        console.warn('[ClassificationDashboard] 图表初始化失败:', e)
      }
    },
    /**
     * 分页页码变化
     */
    onPageChange(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    /**
     * 分页每页条数变化
     */
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    /**
     * 获取日志颜色
     */
    getLogColor(log) {
      const map = { ASSIGN_GRADE: 'blue', CHANGE_GRADE: 'orange', SCAN_CONFIRM: 'cyan' }
      return map[log.operationType] || 'gray'
    },
    /**
     * 获取操作类型标签
     */
    getOpLabel(t) {
      const map = {
        ASSIGN_GRADE: '分级指定',
        CHANGE_GRADE: '分级变更',
        ASSIGN_CATEGORY: '分类指定',
        CHANGE_CATEGORY: '分类变更',
        SCAN_CONFIRM: '扫描确认'
      }
      return map[t] || t
    },
    /**
     * 获取操作类型颜色
     */
    getOpColor(t) {
      const map = {
        ASSIGN_GRADE: 'blue',
        CHANGE_GRADE: 'orange',
        ASSIGN_CATEGORY: 'green',
        CHANGE_CATEGORY: 'purple',
        SCAN_CONFIRM: 'cyan'
      }
      return map[t] || 'default'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.dashboard-view {
  padding: @space-lg;
}

/* 统计卡片行：flex 均分 + 等高 + 溢出省略 */
.stats-row {
  display: flex;
  gap: @space-md;
  margin-bottom: @space-lg;
  flex-wrap: wrap;
  .stat-card {
    flex: 1;
    min-width: 0;
    text-align: center;
    border-radius: @card-radius !important;
    box-shadow: @shadow-1;
    transition: box-shadow 0.3s ease;
    &:hover {
      box-shadow: @shadow-2;
    }
    .stat-desc {
      font-size: @font-size-sm;
      color: @text-color-muted;
      margin-top: @space-xs;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    ::v-deep .ant-statistic-title {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

/* 图表卡片 */
.chart-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

/* 时间线容器 */
.timeline-container {
  max-height: 320px;
  overflow-y: auto;
  padding-right: @space-xs;
}

/* 时间线条目溢出控制 */
.timeline-item {
  font-size: @font-size-sm;
  display: flex;
  flex-wrap: wrap;
  gap: @space-xs @space-sm;
  .timeline-time {
    color: @text-color-muted;
    flex-shrink: 0;
  }
  .timeline-op {
    flex-shrink: 0;
  }
  .timeline-detail {
    font-weight: @font-weight-medium;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 180px;
  }
  .timeline-grade {
    color: @text-color-secondary;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
