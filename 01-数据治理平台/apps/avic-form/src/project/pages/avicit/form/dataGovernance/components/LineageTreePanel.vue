<!--
  血缘树面板组件
  功能：
    1. 以树形结构展示数据表血缘关系
    2. 支持加载状态显示
    3. 节点选中时向外抛出 node-click 事件
    4. 循环节点显示警告图标
    5. 无数据时显示空状态
    6. 节点显示数仓分层标签（ODS/DWD/DWS/ADS）并按分层着色
--><template>
  <!-- 血缘树面板容器 -->
  <div class="lineage-tree-panel">
    <!-- 加载中状态 -->
    <a-spin v-if="loading" tip="加载血缘数据..." />
    <!-- 血缘树（数据存在时显示） -->
    <a-tree
      v-else-if="treeData.length > 0"
      :tree-data="treeData"
      default-expand-all
      show-icon
      @select="onSelect"
    >
      <!-- 自定义节点图标 -->
      <template #icon="nodeData">
        <a-icon :type="nodeData.isCycle ? 'warning' : (nodeData.isLeaf ? 'file' : 'folder-open')" />
      </template>
      <!-- 自定义节点标题：表名 + 分层标签 -->
      <template #title="nodeData">
        <span class="tree-node-title-wrapper">
          <span class="tree-node-title" :title="nodeData.title">{{ nodeData.title }}</span>
          <a-tag
            v-if="nodeData.layerType"
            :color="getLayerColor(nodeData.layerType)"
            size="small"
            class="layer-tag"
          >{{ nodeData.layerType }}</a-tag>
        </span>
      </template>
    </a-tree>
    <!-- 空状态 -->
    <a-empty v-else description="暂无血缘数据" />
  </div>
</template>
<script>
export default {
  name: 'LineageTreePanel',
  /**
   * 组件属性
   * @param {Array} treeData - 树形结构数据数组
   * @param {Boolean} loading - 是否正在加载数据
   */
  props: {
    treeData: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false }
  },
  methods: {
    /**
     * 获取数仓分层对应的标签颜色
     * @param {string} layerType - 分层标识（ODS/DWD/DWS/DIM/ADS）
     * @returns {string} 标签颜色
     */
    getLayerColor(layerType) {
      const map = { ODS: 'blue', DWD: 'cyan', DWS: 'purple', DIM: 'geekblue', ADS: 'orange' }
      return map[layerType] || 'default'
    },
    /**
     * 树节点选中事件处理
     * @param {Array} selectedKeys - 选中的节点key数组
     * @param {Object} info - 选中事件信息对象，包含node等
     * @returns {void} 无返回值，向外抛出 node-click 事件
     */
    onSelect(selectedKeys, info) {
      if (selectedKeys.length > 0) {
        const node = info.node.dataRef || info.node
        this.$emit('node-click', {
          key: node.key || selectedKeys[0],
          tableName: node.tableName || '',
          depth: node.depth || 0,
          isCycle: node.isCycle || false,
          fkColumn: node.fkColumn || '',
          pkColumn: node.pkColumn || '',
          layerType: node.layerType || ''
        })
      }
    }
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';
.lineage-tree-panel {
  padding: 8px 12px;
  min-height: 200px;
  max-height: 62vh;
  overflow-y: auto;
  overflow-x: hidden;
}
.tree-node-title-wrapper {
  display: inline-flex;
  align-items: center;
  max-width: 210px;
  overflow: hidden;
  vertical-align: middle;
}
.tree-node-title {
  font-size: @font-size-body;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}
.layer-tag {
  margin-left: 6px;
  font-size: @font-size-sm;
  line-height: 16px;
  padding: 0 4px;
  flex-shrink: 0;
}
</style>
