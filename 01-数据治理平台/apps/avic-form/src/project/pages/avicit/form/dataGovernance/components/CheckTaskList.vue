<!--
  检查任务清单组件
  功能：展示质量检查任务列表，支持按检查模式过滤、分页和查看详情
  优化：
    V3.0.5 增加分页（避免数据量太大页面无限拉伸）
    V3.0.6 修复字段渲染缺失（对齐 mock 数据字段），统一样式至航枢设计令牌
-->
<template>
  <div class="check-task-list glass-effect">
    <!-- 区域标题：使用统一样式（标题指示条 + 图标 + 文字 + 操作区） -->
    <div class="panel-header">
      <span class="title-bar"></span>
      <a-icon type="schedule" class="panel-icon" />
      <span class="panel-title">检查任务清单</span>
      <span class="result-count">共 {{ filteredTasks.length }} 条</span>
      <div class="panel-actions">
        <a-radio-group v-model="taskFilter" size="small" @change="onFilterChange">
          <a-radio-button value="">全部</a-radio-button>
          <a-radio-button value="FULL">全量</a-radio-button>
          <a-radio-button value="INCREMENT">增量</a-radio-button>
        </a-radio-group>
        <a-button size="small" icon="reload" @click="loadData">刷新</a-button>
      </div>
    </div>

    <!-- 任务列表表格：border + stripe，操作列固定右侧 220px -->
    <vxe-table
      :data="pagedTasks"
      border
      stripe
      size="small"
      max-height="360"
      :row-config="{ isHover: true }"
      :scroll-y="{enabled: true, gt: 50}"
    >
      <vxe-column field="id" title="任务ID" width="60" align="center" />
      <vxe-column field="taskName" title="任务名称" min-width="160" show-overflow="title" />
      <vxe-column field="scopeType" title="范围" width="70" align="center">
        <template #default="{ row }">{{ scopeLabels[row.scopeType] || row.scopeType || '-' }}</template>
      </vxe-column>
      <vxe-column field="checkMode" title="模式" width="70" align="center">
        <template #default="{ row }">
          <a-tag :color="row.checkMode === 'FULL' ? 'blue' : 'green'">
            {{ row.checkMode === 'FULL' ? '全量' : '增量' }}
          </a-tag>
        </template>
      </vxe-column>
      <vxe-column field="status" title="状态" width="70" align="center">
        <template #default="{ row }">
          <a-tag :color="statusColor(row.status)">{{ statusText(row.status) }}</a-tag>
        </template>
      </vxe-column>
      <vxe-column title="进度" width="140">
        <template #default="{ row }">
          <a-progress
            :percent="row.totalRules ? Math.round(row.completedRules / row.totalRules * 100) : 0"
            size="small"
            :status="row.status === 'FAILED' ? 'exception' : (row.status === 'COMPLETED' ? 'success' : 'active')"
          />
          <span class="progress-text">{{ row.completedRules || 0 }}/{{ row.totalRules || 0 }} 规则</span>
        </template>
      </vxe-column>
      <vxe-column field="issuesFound" title="问题数" width="60" align="center">
        <template #default="{ row }">
          <span :class="['issue-count', row.issuesFound > 0 ? 'issue-count--warn' : 'issue-count--ok']">
            {{ row.issuesFound || 0 }}
          </span>
        </template>
      </vxe-column>
      <vxe-column field="operator" title="操作人" min-width="80" show-overflow="title" />
      <vxe-column field="createTime" title="创建时间" min-width="140" show-overflow="title" />
      <vxe-column field="endTime" title="完成时间" min-width="140" show-overflow="title">
        <template #default="{ row }">
          <span v-if="row.endTime">{{ row.endTime }}</span>
          <span v-else class="text-muted">-</span>
        </template>
      </vxe-column>
      <vxe-column title="操作" width="180" align="center">
        <template #default="{ row }">
          <a-button type="link" size="small" @click="viewDetail(row)">
            <a-icon type="profile" />详情
          </a-button>
        </template>
      </vxe-column>
    </vxe-table>

    <!-- 分页器：所有统计报表统一显示分页器，避免数据量增长后页面无限拉伸 -->
    <a-pagination
      :current="pageNum"
      :page-size="pageSize"
      :total="filteredTasks.length"
      :page-size-options="['10', '20', '50', '100']"
      :show-size-changer="true"
      :show-quick-jumper="true"
      :show-total="(total, range) => `共 ${total} 条`"
      @change="onPageChange"
      @showSizeChange="onSizeChange"
      style="margin-top: 16px; text-align: right;"
    />
  </div>
</template>

<script>
import { loadStaticData } from '@projectPages/avicit/form/dataGovernance/mock'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import qualityService from '@projectPages/avicit/form/dataGovernance/data/qualityService'

export default {
  name: 'CheckTaskList',
  data() {
    return {
      // 全量任务（Mock 模式下从 mock 加载）
      allTasks: [],
      // loading 状态
      loading: false,
      // 检查模式筛选
      taskFilter: '',
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      // 范围标签映射 — 兼容 mock 数据的中文 scopeType 和英文枚举
      scopeLabels: {
        ALL: '全量', FULL: '全量', TABLESPACE: '按表空间',
        TABLE: '按表', DATABASE: '全库',
        '全表': '全表', '单表': '单表', '全库': '全库'
      }
    }
  },
  computed: {
    /**
     * 经 taskFilter 过滤后的任务列表（未分页）
     */
    filteredTasks() {
      if (!this.taskFilter) return this.allTasks
      return this.allTasks.filter(t => t.checkMode === this.taskFilter)
    },
    /**
     * 当前页展示的任务列表
     */
    pagedTasks() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredTasks.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() { this.loadData() },
  methods: {
    /**
     * 加载检查任务列表
     * Mock 模式：从 mock 静态数据加载全量
     * 生产模式：调用后端接口（若后端未实现则降级为空）
     */
    async loadData() {
      this.loading = true
      try {
        if (USE_MOCK_DATA) {
          // Mock 模式：从 mock 静态数据加载全量任务到 allTasks
          loadStaticData(this, 'CheckTaskList')
          // 重置页码到第1页
          this.pageNum = 1
          return
        }
        // 生产模式：调用后端接口
        try {
          const res = await qualityService.getCheckTasks({ mode: this.taskFilter })
          this.allTasks = res.data || []
          this.pageNum = 1
        } catch (e) {
          // /monitor/check-tasks 后端不存在，降级为空
          console.warn('[CheckTaskList] 后端接口未实现，降级为空列表', e)
          this.allTasks = []
        }
      } catch (e) {
        console.warn('[CheckTaskList] load tasks failed', e)
      } finally {
        this.loading = false
      }
    },
    /**
     * 筛选条件变化时触发：重置页码到第1页
     */
    onFilterChange() {
      this.pageNum = 1
    },
    /**
     * 处理页码变化（a-pagination）
     */
    onPageChange(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    /**
     * 处理每页条数变化（a-pagination）
     */
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    /**
     * 任务状态 → 标签颜色映射（使用高对比色，避免低对比度）
     */
    statusColor(s) {
      return s === 'COMPLETED' ? 'green' : s === 'RUNNING' ? 'blue' : s === 'FAILED' ? 'red' : 'geekblue'
    },
    /**
     * 任务状态 → 中文文案映射
     */
    statusText(s) {
      return s === 'COMPLETED' ? '完成' : s === 'RUNNING' ? '运行中' : s === 'FAILED' ? '失败' : (s || '-')
    },
    /**
     * 查看任务详情
     */
    viewDetail(row) {
      this.$message.info(`任务 #${row.id} ${row.taskName || ''}: 发现 ${row.issuesFound || 0} 个问题，状态: ${this.statusText(row.status)}`)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.check-task-list {
  margin-top: @space-lg;
  padding: @space-lg;
  background: @bg-color;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  box-shadow: @shadow-1;
}

/* 区域标题：统一标题指示条 + 图标 + 文字 + 操作区 */
.panel-header {
  display: flex;
  align-items: center;
  margin-bottom: @space-lg;
  padding: @space-md @space-lg;
  background: @bg-color-light;
  border-radius: @card-radius;
  border: 1px solid @border-color;

  .title-bar {
    display: inline-block;
    width: 4px;
    height: 16px;
    background: @brand-primary;
    border-radius: 2px;
    margin-right: @space-sm;
  }

  .panel-icon {
    color: @brand-primary;
    font-size: @font-size-h3;
    margin-right: @space-sm;
  }

  .panel-title {
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @text-color;
    letter-spacing: @letter-spacing-h2;
  }

  .result-count {
    margin-left: @space-md;
    font-size: @font-size-body;
    color: @text-color-muted;
    font-weight: @font-weight-semibold;
  }

  .panel-actions {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: @space-sm;
  }
}

/* 进度文案 */
.progress-text {
  display: block;
  font-size: @font-size-sm;
  color: @text-color-muted;
  margin-top: 2px;
  font-family: @font-family-data;
}

/* 问题数高亮：有问题的用警告色，无问题的用成功色 */
.issue-count {
  font-weight: @font-weight-semibold;
  font-family: @font-family-data;

  &--warn {
    color: @warning-color;
  }

  &--ok {
    color: @success-color;
  }
}

.text-muted {
  color: @text-color-disabled;
}

/* vxe-table 表头样式（设计令牌）—— ::v-deep 穿透 scoped 作用域 */
.check-task-list ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.check-task-list ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}
</style>
