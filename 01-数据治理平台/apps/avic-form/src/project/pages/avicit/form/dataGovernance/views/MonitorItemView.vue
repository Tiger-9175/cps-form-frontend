<!--
  监控条目 — 「监控配置」栏目页签（P1-1 ~ P1-4）
  功能：把两类依据（绑定标准条目的字段 / 孤立表）落为监控条目，作为检查任务的唯一范围来源。
  设计依据：检查任务不再全库盲扫，而是"配置了才查"——这是消除推断噪声的根本手段。

  布局约定（团队前端规范）：
    - 表格列宽超过容器宽度时开启 X 轴横向滚动（:scroll="{ x }"）
    - 列表行数不确定的一律分页（服务端分页优先）
    - 弹窗内表格同时限制纵向高度（:scroll="{ x, y }"），避免弹窗被撑破
-->
<template>
  <div class="monitor-item">
    <!-- 条目概览 -->
    <a-row :gutter="16" class="item-stats">
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">条目总数</div>
          <div class="stat-value">{{ stats.total }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">字段级（标准驱动）</div>
          <div class="stat-value">{{ stats.columnLevel }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">表级（孤表驱动）</div>
          <div class="stat-value">{{ stats.tableLevel }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">已启用</div>
          <div class="stat-value success">{{ stats.enabled }}</div>
        </a-card>
      </a-col>
    </a-row>

    <a-card :bordered="false">
      <!-- 工具栏 -->
      <div class="item-toolbar">
        <a-space>
          <a-select v-model="query.sourceType" style="width: 150px" @change="handleSearch">
            <a-select-option value="">全部来源</a-select-option>
            <a-select-option value="STANDARD_FIELD">标准驱动字段</a-select-option>
            <a-select-option value="ORPHAN_TABLE">孤立表</a-select-option>
          </a-select>
          <a-select v-model="query.status" style="width: 120px" @change="handleSearch">
            <a-select-option value="">全部状态</a-select-option>
            <a-select-option value="ENABLED">已启用</a-select-option>
            <a-select-option value="DISABLED">已停用</a-select-option>
          </a-select>
          <a-input-search
            v-model="query.keyword"
            placeholder="表名 / 字段名"
            style="width: 220px"
            @search="handleSearch"
          />
        </a-space>
        <a-space>
          <a-button icon="sync" :loading="loading" @click="loadItems">刷新</a-button>
          <a-button icon="eye" @click="openBasisModal">预览依据清单</a-button>
          <a-dropdown>
            <a-button type="primary" icon="plus" :loading="generating">
              生成监控条目 <a-icon type="down" />
            </a-button>
            <a-menu slot="overlay" @click="handleGenerate">
              <a-menu-item key="STANDARD_FIELD">仅生成标准驱动字段</a-menu-item>
              <a-menu-item key="ORPHAN_TABLE">仅生成孤立表</a-menu-item>
              <a-menu-item key="ALL">两类都生成</a-menu-item>
              <a-menu-divider />
              <a-menu-item key="RESET_ALL">重新生成（先清理自动条目）</a-menu-item>
            </a-menu>
          </a-dropdown>
        </a-space>
      </div>

      <a-alert
        class="item-tip"
        type="info"
        show-icon
        message="监控条目说明"
        description="检查任务严格按监控条目执行：字段级条目（绑定标准）做值域/格式/非空深检；表级条目（孤立表）只做结构类检查。重复生成不会产生重复条目，也不会覆盖人工修改。"
      />

      <!-- 检查范围预览（P1-5）：让用户对"本次将扫描多少"有感知 -->
      <a-alert
        class="item-tip"
        :type="scopePreview.hasScope ? 'success' : 'warning'"
        show-icon
        :message="'当前检查范围：' + scopePreview.tableCount + ' 张表'"
        :description="scopePreview.tip"
      >
        <a-button
          slot="action"
          type="primary"
          size="small"
          icon="play-circle"
          :loading="checking"
          :disabled="!scopePreview.hasScope"
          @click="handleRunCheck"
        >按监控条目执行检查</a-button>
      </a-alert>

      <a-table
        row-key="id"
        :columns="columns"
        :data-source="items"
        :loading="loading"
        :pagination="pagination"
        :scroll="{ x: 1560 }"
        size="middle"
        @change="handleTableChange"
      >
        <template slot="sourceType" slot-scope="text, record">
          <a-tag :color="record.sourceType === 'STANDARD_FIELD' ? 'blue' : 'orange'">
            {{ record.sourceType === 'STANDARD_FIELD' ? '标准驱动' : '孤立表' }}
          </a-tag>
        </template>
        <template slot="scopeLevel" slot-scope="text, record">
          <a-tag :color="record.scopeLevel === 'COLUMN' ? 'purple' : 'default'">
            {{ record.scopeLevel === 'COLUMN' ? '字段级' : '表级' }}
          </a-tag>
        </template>
        <template slot="basis" slot-scope="text, record">
          <span v-if="record.sourceType === 'STANDARD_FIELD'">{{ standardTypeText(record.standardType) }}</span>
          <span v-else>{{ orphanTypeText(record.orphanType) }}</span>
        </template>
        <template slot="status" slot-scope="text, record">
          <a-tag :color="record.status === 'ENABLED' ? 'green' : 'default'">
            {{ record.status === 'ENABLED' ? '已启用' : '已停用' }}
          </a-tag>
        </template>
        <template slot="action" slot-scope="text, record">
          <a-button
            type="link"
            size="small"
            @click="handleToggleStatus(record)"
          >{{ record.status === 'ENABLED' ? '停用' : '启用' }}</a-button>
          <a-divider type="vertical" />
          <a-popconfirm title="确认删除该监控条目？" @confirm="handleDelete(record)">
            <a-button type="link" size="small" class="danger-link">删除</a-button>
          </a-popconfirm>
        </template>
      </a-table>
    </a-card>

    <!-- 依据清单预览弹窗 -->
    <a-modal
      v-model="basisVisible"
      title="依据清单预览（生成条目的来源）"
      :width="1180"
      :footer="null"
      wrap-class-name="monitor-item-modal"
    >
      <a-tabs v-model="basisTab" :animated="false">
        <a-tab-pane key="standard" :tab="'标准驱动字段（' + standardFields.length + '）'">
          <a-table
            row-key="rowKey"
            :columns="standardColumns"
            :data-source="standardFields"
            :loading="basisLoading"
            :pagination="basisPagination"
            :scroll="{ x: 1250, y: 380 }"
            size="small"
          >
            <template slot="standardType" slot-scope="text, record">
              <a-tag color="blue">{{ standardTypeText(record.standardType) }}</a-tag>
            </template>
          </a-table>
        </a-tab-pane>
        <a-tab-pane key="orphan" :tab="'孤立表（' + orphanTables.length + '）'">
          <a-table
            row-key="rowKey"
            :columns="orphanColumns"
            :data-source="orphanTables"
            :loading="basisLoading"
            :pagination="basisPagination"
            :scroll="{ x: 1500, y: 380 }"
            size="small"
          >
            <template slot="orphanType" slot-scope="text, record">
              <a-tag :color="orphanTypeColor(record.orphanType)">{{ orphanTypeText(record.orphanType) }}</a-tag>
            </template>
            <template slot="hasConfig" slot-scope="text, record">
              <a-tag :color="record.hasConfig ? 'green' : 'red'">{{ record.hasConfig ? '有' : '无' }}</a-tag>
            </template>
            <template slot="hasFk" slot-scope="text, record">
              <a-tag :color="record.hasFk ? 'green' : 'red'">{{ record.hasFk ? '有' : '无' }}</a-tag>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-modal>
  </div>
</template>

<script>
import {
  listStandardFields,
  listOrphanTables,
  generateItems,
  pageItems,
  getItemSummary,
  getScopePreview,
  updateItemStatus,
  deleteItem
} from '../data/monitorItemService'
import qualityService from '../data/qualityService'

export default {
  name: 'MonitorItemView',
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      loading: false,
      generating: false,
      basisLoading: false,
      basisVisible: false,
      basisTab: 'standard',
      checking: false,
      items: [],
      total: 0,
      stats: { total: 0, enabled: 0, disabled: 0, columnLevel: 0, tableLevel: 0 },
      // 检查范围预览（P1-5）：口径与检查引擎一致
      scopePreview: { tableCount: 0, hasScope: false, tip: '', sample: [] },
      query: {
        sourceType: '',
        status: '',
        keyword: '',
        pageNum: 1,
        pageSize: 20
      },
      standardFields: [],
      orphanTables: [],
      columns: [
        { title: '来源', dataIndex: 'sourceType', width: 120, scopedSlots: { customRender: 'sourceType' } },
        { title: '库', dataIndex: 'tableOwner', width: 120 },
        { title: '表名', dataIndex: 'tableName', width: 220, ellipsis: true },
        { title: '字段', dataIndex: 'columnName', width: 180, ellipsis: true },
        { title: '检查项', dataIndex: 'checkItems', width: 260, ellipsis: true },
        { title: '粒度', dataIndex: 'scopeLevel', width: 100, scopedSlots: { customRender: 'scopeLevel' } },
        { title: '依据', dataIndex: 'basis', width: 150, scopedSlots: { customRender: 'basis' } },
        { title: '表空间', dataIndex: 'tablespaceName', width: 160, ellipsis: true },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 140, scopedSlots: { customRender: 'action' } }
      ],
      standardColumns: [
        { title: '库', dataIndex: 'tableOwner', width: 110 },
        { title: '表名', dataIndex: 'tableName', width: 200, ellipsis: true },
        { title: '字段', dataIndex: 'columnName', width: 180, ellipsis: true },
        { title: '标准名', dataIndex: 'standardName', width: 160, ellipsis: true },
        { title: '标准类型', dataIndex: 'standardType', width: 110, scopedSlots: { customRender: 'standardType' } },
        { title: '检查项', dataIndex: 'checkItems', width: 180, ellipsis: true },
        { title: '绑定说明', dataIndex: 'bindReason', ellipsis: true }
      ],
      orphanColumns: [
        { title: '库', dataIndex: 'tableOwner', width: 110 },
        { title: '表名', dataIndex: 'tableName', width: 220, ellipsis: true },
        { title: '表空间', dataIndex: 'tablespaceName', width: 140, ellipsis: true },
        { title: '列数', dataIndex: 'columnCount', width: 80 },
        { title: '有关系配置', dataIndex: 'hasConfig', width: 110, scopedSlots: { customRender: 'hasConfig' } },
        { title: '有真实外键', dataIndex: 'hasFk', width: 110, scopedSlots: { customRender: 'hasFk' } },
        { title: '孤立类型', dataIndex: 'orphanType', width: 140, scopedSlots: { customRender: 'orphanType' } },
        { title: '建议检查项', dataIndex: 'checkItems', width: 240, ellipsis: true },
        { title: '表注释', dataIndex: 'tableComments', ellipsis: true }
      ]
    }
  },
  computed: {
    /** 服务端分页配置（总条数来自后端 total） */
    pagination() {
      return {
        current: this.query.pageNum,
        pageSize: this.query.pageSize,
        total: this.total,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50', '100'],
        showTotal: total => `共 ${total} 条监控条目`
      }
    },
    /** 弹窗内表格分页（客户端分页，数据量不大） */
    basisPagination() {
      return {
        pageSize: 10,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50'],
        showTotal: total => `共 ${total} 条`
      }
    }
  },
  created() {
    this.loadItems()
    this.loadSummary()
    this.loadScopePreview()
  },
  methods: {
    /** 加载监控条目（服务端分页） */
    loadItems() {
      this.loading = true
      pageItems({
        sourceType: this.query.sourceType,
        status: this.query.status,
        keyword: this.query.keyword,
        pageNum: this.query.pageNum,
        pageSize: this.query.pageSize
      })
        .then(res => {
          this.items = (res && res.data) || []
          this.total = (res && res.total) || 0
        })
        .finally(() => {
          this.loading = false
        })
    },

    /** 加载条目概览 */
    loadSummary() {
      getItemSummary().then(res => {
        const d = (res && res.data) || {}
        this.stats = {
          total: d.total || 0,
          enabled: d.enabled || 0,
          disabled: d.disabled || 0,
          columnLevel: d.columnLevel || 0,
          tableLevel: d.tableLevel || 0
        }
      })
    },

    /** 加载检查范围预览 */
    loadScopePreview() {
      getScopePreview().then(res => {
        const d = (res && res.data) || {}
        this.scopePreview = {
          tableCount: d.tableCount || 0,
          hasScope: !!d.hasScope,
          tip: d.tip || '',
          sample: d.sample || []
        }
      })
    },

    /**
     * 按监控条目执行检查（P1-5）
     * 提交 scopeType='MONITOR_CONFIG' 的检查任务：范围在执行期从监控条目解析，
     * 不再全库盲扫。任务为异步执行，提交后到「检查任务」栏目查看进度。
     */
    handleRunCheck() {
      const self = this
      this.$confirm({
        title: '确认按监控条目执行检查？',
        content: `本次将扫描 ${this.scopePreview.tableCount} 张表（仅限已启用的监控条目，不再全库扫描）。`,
        onOk() {
          self.checking = true
          return qualityService
            .check({ scopeType: 'MONITOR_CONFIG' })
            .then(res => {
              const d = (res && res.data) || {}
              self.$message.success(
                `检查已提交（任务 ${d.taskId || '-'}），执行中，请到「检查任务」查看进度`
              )
            })
            .finally(() => {
              self.checking = false
            })
        }
      })
    },

    /** 筛选条件变化：回到第 1 页重查 */
    handleSearch() {
      this.query.pageNum = 1
      this.loadItems()
    },

    /** 表格分页变化 */
    handleTableChange(pagination) {
      this.query.pageNum = pagination.current
      this.query.pageSize = pagination.pageSize
      this.loadItems()
    },

    /** 打开依据清单预览弹窗（按需加载） */
    openBasisModal() {
      this.basisVisible = true
      if (this.standardFields.length === 0 && this.orphanTables.length === 0) {
        this.loadBasisLists()
      }
    },

    /** 加载两类依据清单 */
    loadBasisLists() {
      this.basisLoading = true
      Promise.all([listStandardFields(), listOrphanTables()])
        .then(([stdRes, orphanRes]) => {
          this.standardFields = ((stdRes && stdRes.data) || []).map((r, i) => ({ ...r, rowKey: 's' + i }))
          this.orphanTables = ((orphanRes && orphanRes.data) || []).map((r, i) => ({ ...r, rowKey: 'o' + i }))
        })
        .finally(() => {
          this.basisLoading = false
        })
    },

    /**
     * 生成监控条目
     * @param {Object} e 菜单事件，key 为 STANDARD_FIELD / ORPHAN_TABLE / ALL / RESET_ALL
     */
    handleGenerate(e) {
      const key = e && e.key ? e.key : 'ALL'
      const payload = {}
      if (key === 'STANDARD_FIELD') {
        payload.sourceType = 'STANDARD_FIELD'
      } else if (key === 'ORPHAN_TABLE') {
        payload.sourceType = 'ORPHAN_TABLE'
      } else if (key === 'RESET_ALL') {
        payload.reset = true
      }
      const label = key === 'RESET_ALL' ? '重新生成（先清理自动条目）' : '生成'
      const self = this
      this.$confirm({
        title: '确认' + label + '监控条目？',
        content: key === 'RESET_ALL'
          ? '将先删除所有"自动生成"的条目（人工新增的条目保留），再按最新依据清单重新生成。'
          : '将按依据清单生成条目；已存在的条目自动跳过，不会产生重复。',
        onOk() {
          return self.doGenerate(payload)
        }
      })
    },

    /** 执行生成 */
    doGenerate(payload) {
      this.generating = true
      return generateItems(payload)
        .then(res => {
          const d = (res && res.data) || {}
          this.$message.success(
            `生成完成：候选 ${d.candidateTotal || 0} 条，新增 ${d.generated || 0} 条，` +
            `已存在跳过 ${d.skipped || 0} 条${d.removed ? '，清理 ' + d.removed + ' 条' : ''}`
          )
          this.query.pageNum = 1
          this.loadItems()
          this.loadSummary()
          this.loadScopePreview()
          // 依据清单可能已变化，下次打开弹窗时重新拉取
          this.standardFields = []
          this.orphanTables = []
        })
        .finally(() => {
          this.generating = false
        })
    },

    /** 启用/停用条目 */
    handleToggleStatus(record) {
      const target = record.status === 'ENABLED' ? 'DISABLED' : 'ENABLED'
      updateItemStatus(record.id, target).then(() => {
        this.$message.success(target === 'ENABLED' ? '已启用' : '已停用')
        this.loadItems()
        this.loadSummary()
        this.loadScopePreview()
      })
    },

    /** 删除条目 */
    handleDelete(record) {
      deleteItem(record.id).then(() => {
        this.$message.success('已删除')
        this.loadItems()
        this.loadSummary()
        this.loadScopePreview()
      })
    },

    /** 标准类型中文名 */
    standardTypeText(type) {
      const map = {
        DOMAIN: '值域', FORMAT: '格式', RELATION: '关系',
        NULLABLE: '可空', NAMING: '命名', CUSTOM: '自定义'
      }
      return map[type] || type || '-'
    },

    /** 孤立类型中文名 */
    orphanTypeText(type) {
      const map = {
        NO_CONFIG: '无关系配置', NO_FK: '无真实外键',
        BOTH: '既无配置也无外键', NONE: '非孤立'
      }
      return map[type] || type || '-'
    },

    /** 孤立类型配色 */
    orphanTypeColor(type) {
      switch (type) {
        case 'NO_CONFIG': return 'orange'
        case 'NO_FK': return 'blue'
        case 'BOTH': return 'red'
        default: return 'default'
      }
    }
  }
}
</script>

<style scoped>
.monitor-item {
  padding: 0;
}
.item-stats {
  margin-bottom: 16px;
}
.stat-card {
  text-align: center;
}
.stat-label {
  color: rgba(0, 0, 0, 0.45);
  font-size: 13px;
}
.stat-value {
  margin-top: 6px;
  font-size: 24px;
  font-weight: 600;
}
.stat-value.success {
  color: #52c41a;
}
.item-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.item-tip {
  margin-bottom: 12px;
}
.danger-link {
  color: #ff4d4f;
}
</style>
