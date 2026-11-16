<!--
  血缘路径列表组件
  功能：
    1. 以表格形式展示血缘路径列表
    2. 展示来源表（含表空间）、目标表（含表空间）、深度、是否跨空间、是否循环等信息
    3. 支持可选的字段级展示
    4. 无数据时显示空状态
--><template>
  <!-- 路径列表容器 -->
  <div class="lineage-path-list">
    <!-- 路径表格 -->
    <vxe-table
      v-if="paths.length > 0"
      :data="paths"
      border
      stripe
      max-height="560"
      size="small"
      :row-config="{ isHover: true }"
      :row-class-name="rowClassName"
    >
      <vxe-column field="id" title="序号" width="60" align="center" />
      <!-- 起点表列（方向中立：下游=来源表，上游=当前表） -->
      <vxe-column field="fromTable" :title="direction === 'upstream' ? '当前表' : '来源表'" min-width="160">
        <template #default="{ row }">
          <span class="table-name-cell">{{ row.fromTable }}</span>
          <br>
          <a-tag :color="getTablespaceColor(row.fromTablespace)">{{ row.fromTablespace || '-' }}</a-tag>
        </template>
      </vxe-column>
      <!-- 来源字段列（showColumnLevel 为 true 时显示） -->
      <vxe-column v-if="showColumnLevel" field="fromColumn" :title="direction === 'upstream' ? '当前字段' : '来源字段'" min-width="120" show-overflow="title" />
      <!-- 方向箭头列：箭头 + 中文说明（2026-08-31 增强，行内语义一目了然） -->
      <vxe-column :title="direction === 'upstream' ? '溯源方向' : '流向方向'" width="100" align="center">
        <template #default="{ row }">
          <span class="flow-arrow-cell">
            <a-icon
              :type="row.isCrossSpace ? 'swap' : (direction === 'upstream' ? 'arrow-up' : 'arrow-down')"
              :style="{ color: row.isCrossSpace ? '#fa8c16' : '#8c8c8c' }"
            />
            <span class="flow-arrow-text" :style="{ color: row.isCrossSpace ? '#fa8c16' : '#8c8c8c' }">
              {{ row.isCrossSpace ? '跨空间' : (direction === 'upstream' ? '溯源' : '流向') }}
            </span>
          </span>
        </template>
      </vxe-column>
      <!-- 终点表列（方向中立：下游=目标表，上游=依赖表） -->
      <vxe-column field="toTable" :title="direction === 'upstream' ? '依赖表' : '目标表'" min-width="160">
        <template #default="{ row }">
          <span class="table-name-cell">{{ row.toTable }}</span>
          <br>
          <a-tag :color="getTablespaceColor(row.toTablespace)">{{ row.toTablespace || '-' }}</a-tag>
        </template>
      </vxe-column>
      <!-- 目标字段列（showColumnLevel 为 true 时显示） -->
      <vxe-column v-if="showColumnLevel" field="toColumn" :title="direction === 'upstream' ? '依赖字段' : '目标字段'" min-width="120" show-overflow="title" />
      <vxe-column field="depth" title="深度" width="60" align="center" />
      <!-- 数仓分层列：展示来源表→目标表的分层流转（ODS→DWD→DWS→ADS） -->
      <vxe-column title="数仓分层" width="150" align="center">
        <template #default="{ row }">
          <template v-if="row.fromLayerType || row.toLayerType">
            <a-tag v-if="row.fromLayerType" :color="getLayerColor(row.fromLayerType)" size="small">{{ row.fromLayerType }}</a-tag>
            <a-icon type="arrow-right" style="font-size: 10px; color: #8c8c8c; margin: 0 2px;" />
            <a-tag v-if="row.toLayerType" :color="getLayerColor(row.toLayerType)" size="small">{{ row.toLayerType }}</a-tag>
          </template>
          <span v-else style="color: #999;">-</span>
        </template>
      </vxe-column>
      <!-- 是否跨空间列 -->
      <vxe-column title="跨空间" width="80" align="center">
        <template #default="{ row }">
          <a-tag v-if="row.isCrossSpace" color="orange">跨</a-tag>
          <a-tag v-else color="blue">同</a-tag>
        </template>
      </vxe-column>
      <!-- 是否循环列 -->
      <vxe-column title="循环" width="80" align="center">
        <template #default="{ row }">
          <a-icon v-if="row.isCycle" type="warning" style="color: #ff4d4f;" />
          <span v-else>-</span>
        </template>
      </vxe-column>
    </vxe-table>
    <!-- 空状态 -->
    <a-empty v-else description="暂无路径数据" />
  </div>
</template>
<script>
import { TABLESPACE_COLORS } from '../utils/status-visual'

export default {
  name: 'LineagePathList',
  /**
   * 组件属性
   * @param {Array} paths - 血缘路径数组，每项包含id、fromTable、fromColumn、toTable、toColumn、depth、isCrossSpace、isCycle
   * @param {Boolean} showColumnLevel - 是否显示字段级信息
   */
  props: {
    paths: { type: Array, default: function() { return [] } },
    showColumnLevel: { type: Boolean, default: false },
    direction: { type: String, default: 'downstream', validator: v => ['downstream', 'upstream'].includes(v) }
  },
  methods: {
    /**
     * 获取表空间标签颜色
     * @param {string} tablespace - 表空间名称
     * @returns {string} 标签颜色
     */
    getTablespaceColor: function(tablespace) {
      return TABLESPACE_COLORS[tablespace] || 'blue'
    },
    /**
     * 获取数仓分层对应的标签颜色
     * @param {string} layerType - 分层标识（ODS/DWD/DWS/DIM/ADS）
     * @returns {string} 标签颜色
     */
    getLayerColor: function(layerType) {
      var map = { ODS: 'blue', DWD: 'cyan', DWS: 'purple', DIM: 'geekblue', ADS: 'orange' }
      return map[layerType] || 'default'
    },
    /**
     * 跨表空间行高亮样式
     * @param {Object} param - 行数据
     * @returns {string} 样式类名
     */
    rowClassName: function({ row }) {
      return row.isCrossSpace ? 'cross-tablespace-row' : ''
    }
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';
.lineage-path-list {
  padding: 8px;
}
.table-name-cell {
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
  display: inline-block;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}
.flow-arrow-cell {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.flow-arrow-text {
  font-size: 11px;
  white-space: nowrap;
}
::v-deep .cross-tablespace-row {
  background-color: rgba(250, 140, 22, 0.04) !important;
}
::v-deep .ant-tag {
  margin-bottom: 2px;
  font-size: @font-size-sm;
}
</style>
