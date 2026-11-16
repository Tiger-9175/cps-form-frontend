<!--
  血缘表列表组件
  功能：
    1. 通用的血缘关联表列表展示（支持上游/下游）
    2. 可配置显示：影响类型、严重级别、血缘深度、影响说明
    3. 方向感知：列名随 direction 变化（受影响表 / 依赖表）
    4. 无数据时显示空状态
  适用场景：
    - ImpactAnalysisView：受影响下游表 / 上游依赖表
    - LineageAnalysisView：血缘节点表格化展示
--><template>
  <div class="lineage-table-list">
    <a-table
      v-if="tables.length > 0"
      :columns="effectiveColumns"
      :data-source="tables"
      :pagination="pagination"
      :row-key="rowKey"
      size="middle"
    >
      <!-- 影响类型 -->
      <span slot="impactType" slot-scope="text, record">
        <a-tag :color="getImpactTypeColor(record.impactType)">
          {{ getImpactTypeLabel(record.impactType) }}
        </a-tag>
      </span>
      <!-- 严重级别 -->
      <span slot="severity" slot-scope="text, record">
        <a-tag :color="getSeverityColor(record.severity)">
          {{ record.severity || 'MEDIUM' }}
        </a-tag>
      </span>
      <!-- 血缘深度 -->
      <span slot="depth" slot-scope="text, record">
        <a-tag color="blue">{{ record.depth || 1 }}</a-tag>
      </span>
    </a-table>
    <a-empty v-else :description="emptyDescription" />
  </div>
</template>

<script>
export default {
  name: 'LineageTableList',
  props: {
    tables: { type: Array, default: () => [] },
    direction: { type: String, default: 'downstream', validator: v => ['downstream', 'upstream'].includes(v) },
    showImpactType: { type: Boolean, default: true },
    showSeverity: { type: Boolean, default: true },
    showDepth: { type: Boolean, default: true },
    showDescription: { type: Boolean, default: true },
    pagination: { type: [Object, Boolean], default: false },
    rowKey: { type: String, default: 'tableName' },
    emptyDescription: { type: String, default: '暂无表数据' }
  },
  computed: {
    tableNameTitle() {
      return this.direction === 'upstream' ? '依赖表名' : '表名'
    },
    effectiveColumns() {
      const cols = [
        { title: this.tableNameTitle, dataIndex: 'tableName', key: 'tableName', width: 200, ellipsis: true }
      ]
      if (this.showImpactType) {
        cols.push({ title: '影响类型', key: 'impactType', width: 110, scopedSlots: { customRender: 'impactType' } })
      }
      if (this.showSeverity) {
        cols.push({ title: '严重级别', key: 'severity', width: 100, scopedSlots: { customRender: 'severity' } })
      }
      if (this.showDepth) {
        cols.push({ title: '血缘深度', key: 'depth', width: 100, align: 'center', scopedSlots: { customRender: 'depth' } })
      }
      if (this.showDescription) {
        cols.push({ title: '说明', dataIndex: 'description', key: 'description', ellipsis: true })
      }
      return cols
    }
  },
  methods: {
    getImpactTypeColor(type) {
      const map = { DIRECT: 'red', INDIRECT: 'orange', POTENTIAL: 'blue' }
      return map[type] || 'default'
    },
    getImpactTypeLabel(type) {
      const map = { DIRECT: '直接影响', INDIRECT: '间接影响', POTENTIAL: '潜在影响' }
      return map[type] || type || '未知'
    },
    getSeverityColor(severity) {
      const map = { HIGH: 'red', MEDIUM: 'orange', LOW: 'green' }
      return map[severity] || 'orange'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.lineage-table-list {
  ::v-deep .ant-table {
    background: #fff;
  }
}
</style>
