<!--
  数据库表结构浏览器组件
  功能：
    1. 左侧展示表空间-表层级树，支持表名搜索
    2. 右侧展示选中表的字段详情（字段名、类型、长度、是否为空、注释）
    3. 展示表的主键信息和外键关系
    4. 支持高亮问题表（未配置外键表、孤立表）
    5. 支持从路由参数传入高亮类型自动定位问题表
    6. 防抖搜索优化性能
--><template>
  <!-- 表结构浏览器容器 -->
  <div class="schema-browser glass-effect">
    <!-- 面板头部 -->
    <div class="panel-header">
      <a-icon type="table" class="panel-icon" />
      <span>数据库表结构浏览器</span>
    </div>

    <div class="browser-content">
      <a-row :gutter="16">
        <!-- 左侧：表空间与表层级树 -->
        <a-col :span="8">
          <div class="tree-panel">
            <!-- 表名搜索框 -->
            <a-input-search
              v-model="searchKeyword"
              placeholder="搜索表名"
              allow-clear
              style="margin-bottom: 12px;"
              @change="debouncedSearch"
            />
            <!-- 高亮提示条 -->
            <div v-if="highlightInfo" class="highlight-info-bar">
              <a-icon type="warning" style="color: #EF4444;" />
              <span>{{ highlightInfo }}</span>
              <a-button size="small" type="link" @click="clearHighlight">清除高亮</a-button>
            </div>
            <!-- 树形结构 -->
            <a-spin :spinning="loadingTree">
              <a-tree
                :tree-data="filteredTableTree"
                :selected-keys="selectedKeys"
                @select="onTableSelect"
                :expand-all="true"
                class="schema-tree"
              >
                <template #title="nodeData">
                  <!-- 表空间层节点 -->
                  <span v-if="!nodeData.isLeaf" class="tree-node-tablespace">
                    <a-icon type="database" style="color: #8c8c8c;" />
                    {{ nodeData.title }}
                  </span>
                  <!-- 表叶子节点：增强渲染（显示主键字段和外键数量） -->
                  <span v-else class="tree-node-table" :class="{ 'tree-node-highlight': isHighlightTable(nodeData.tableName) }">
                    <!-- 高亮问题标记 -->
                    <a-icon v-if="isHighlightTable(nodeData.tableName)" type="warning" style="color: #ff4d4f; font-size: 12px;" />
                    <!-- 表名（主键：字段名称；外键：数量） -->
                    <span :style="{ color: getTablespaceColor(nodeData.tablespace), fontWeight: nodeData.pkColumn ? '600' : '400' }">
                      {{ nodeData.tableName }}
                    </span>
                    <span style="color: #8c8c8c; font-size: 12px; margin-left: 4px;">
                      (主键：{{ nodeData.pkColumn || '无' }}；外键：{{ nodeData.fkCount || 0 }})
                    </span>
                    <!-- 无主键警告标记 -->
                    <a-icon v-if="!nodeData.pkColumn" type="exclamation-circle" style="color: #ff4d4f; font-size: 12px; margin-left: 4px;" title="该表未配置主键" />
                  </span>
                </template>
              </a-tree>
            </a-spin>
            <!-- 空状态 -->
            <a-empty
              v-if="!originalTableTree.length && !loadingTree"
              description="暂无表结构数据"
              :image="simpleImage"
            />
          </div>
        </a-col>

        <!-- 右侧：选中表的字段详情 -->
        <a-col :span="16">
          <div class="detail-panel">
            <!-- 表详情头部 -->
            <div v-if="selectedTable" class="detail-header">
              <a-icon type="profile" />
              <span class="table-name">{{ selectedTable }}</span>
              <a-tag color="blue">{{ columns.length }} 个字段</a-tag>
              <a-tag v-if="pkColumn" color="gold" size="small">
                <a-icon type="key" /> PK: {{ pkColumn }}
              </a-tag>
              <a-tag v-if="tableFkCount > 0" color="orange" size="small">
                <a-icon type="link" /> FK: {{ tableFkCount }}
              </a-tag>
              <!-- 配置关联关系按钮：跳转到关系配置页面，预填子表信息 -->
              <a-button
                type="primary"
                size="small"
                style="margin-left: auto;"
                @click="goToRelationConfig"
              >
                <a-icon type="apartment" />配置关联关系
              </a-button>
            </div>
            <!-- 字段详情表格 -->
            <a-spin :spinning="loadingColumns">
              <vxe-table
                v-if="columns.length"
                :data="columns"
                border
                stripe
                :row-config="{ isHover: true }"
                height="480"
                :scroll-y="{enabled: true, gt: 50}"
              >
                <vxe-column field="columnName" title="字段名" min-width="140"></vxe-column>
                <vxe-column field="dataType" title="数据类型" min-width="120"></vxe-column>
                <vxe-column field="dataLength" title="长度" width="80"></vxe-column>
                <!-- 是否允许为空列 -->
                <vxe-column field="nullable" title="允许为空" width="100">
                  <template v-slot="{ row }">
                    <a-tag :color="row.nullable === 'Y' ? 'green' : 'red'">
                      {{ row.nullable === 'Y' ? '是' : '否' }}
                    </a-tag>
                  </template>
                </vxe-column>
                <vxe-column field="comments" title="字段注释" min-width="180" show-overflow="title"></vxe-column>
                <!-- FK 关系列 -->
                <vxe-column field="fkRelations" title="FK 关系" min-width="160" show-overflow="title">
                  <template v-slot="{ row }">
                    <div v-if="row.fkRelations && row.fkRelations.length">
                      <div v-for="rel in row.fkRelations" :key="rel.id" class="fk-rel-item">
                        <a-icon type="link" style="color: #722ed1; font-size: 12px;" />
                        <span class="fk-rel-text">
                          → {{ rel.parentTable }}.{{ rel.parentColumn }}
                        </span>
                        <a-tag size="small" :color="getRelStatusColor(rel.status)">{{ getRelStatusText(rel.status) }}</a-tag>
                      </div>
                    </div>
                    <span v-else-if="row.isPK" style="color: #d4b106; font-size: 12px;">
                      <a-icon type="key" /> 主键
                    </span>
                    <span v-else style="color: #999;">-</span>
                  </template>
                </vxe-column>
              </vxe-table>
            </a-spin>
            <!-- 空状态 -->
            <a-empty
      v-if="!selectedTable && !loadingColumns"
      description="请从左侧选择一张表查看字段详情"
    />
          </div>
        </a-col>
      </a-row>
    </div>
  </div>
</template>

<script>
import monitorService from '../data/monitorService'
import { Empty } from 'ant-design-vue'
import schemaService from '../data/schemaService'
import relationService from '../data/relationService'
import { loadStaticData } from '@projectPages/avicit/form/dataGovernance/mock'
import {
  RELATION_STATUS_MAP,
  getTablespaceTextColor,
  getStatusColor,
  getStatusText
} from '../utils/status-visual'

/**
 * 防抖函数
 * 用于优化搜索输入的性能，避免频繁触发过滤
 * @param {Function} func - 要防抖的函数
 * @param {number} wait - 等待时间（毫秒）
 * @returns {Function} 防抖后的函数
 */
function debounce(func, wait) {
  let timeout
  return function(...args) {
    clearTimeout(timeout)
    timeout = setTimeout(() => func.apply(this, args), wait)
  }
}

export default {
  name: 'SchemaBrowser',
  // 接收外部传入的高亮类型参数（优先级高于路由参数）
  props: {
    highlightType: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      tablespaces: [],          // 表空间列表
      originalTableTree: [],    // 树形结构原始数据（搜索过滤的基准）
      selectedTable: '',        // 当前选中的表名
      selectedKeys: [],         // 选中节点的 key
      columns: [],              // 选中表的字段列表
      searchKeyword: '',        // 表名搜索关键字
      loadingTree: false,       // 树加载状态
      loadingColumns: false,    // 字段加载状态
      simpleImage: Empty.PRESENTED_IMAGE_SIMPLE, // 空状态简化图片
      relationList: [],         // FK 关系列表
      pkColumn: '',             // 当前选中表的主键列名
      localHighlightType: '',   // 本地高亮类型（内部使用）
      highlightTables: [],      // 需高亮的表名列表
      highlightTablespaces: [], // 需展开的表空间列表
      highlightInfo: '',        // 高亮提示文字
      debouncedSearch: null,    // 防抖搜索函数
    }
  },
  /**
   * 组件创建时执行：初始化防抖搜索函数
   */
  created() {
    // 初始化防抖函数（300ms）
    this.debouncedSearch = debounce(() => {
      // 防抖后触发搜索过滤（通过 filteredTableTree computed 自动实现）
    }, 300)
  },
  computed: {
    /**
     * 过滤后的表树数据
     * 基于 searchKeyword 过滤 originalTableTree，避免修改原始数据
     */
    filteredTableTree() {
      if (!this.searchKeyword) return this.originalTableTree
      const lowerKey = this.searchKeyword.toLowerCase()
      return this.originalTableTree
        .map(node => {
          const children = (node.children || []).filter(child =>
            child.title.toLowerCase().includes(lowerKey)
          )
          return { ...node, children }
        })
        .filter(node => node.children && node.children.length)
    },

    /**
     * 当前选中表的 FK 总数（基于后端返回的字段级 fkRelations 汇总）
     */
    tableFkCount() {
      return this.columns.reduce((sum, col) => sum + (col.fkRelations ? col.fkRelations.length : 0), 0)
    },

    /**
     * 高亮类型的中文标签
     */
    highlightTypeLabel() {
      if (this.localHighlightType === 'missingFK') return '未配置外键表'
      if (this.localHighlightType === 'orphan') return '孤立表'
      return ''
    },
  },
  methods: {
    /**
     * 加载所有表空间
     * @returns {Promise<void>} 无返回值
     */
    async loadTablespaces() {
      this.loadingTree = true
      try {
        this.tablespaces = await schemaService.getTablespaces()
        await this.buildTableTree()
      } catch {
        this.$message.error('加载表空间列表失败')
      } finally {
        this.loadingTree = false
      }
    },

    /**
     * 加载 FK 关系列表
     * @returns {Promise<void>} 无返回值
     */
    async loadRelationList() {
      try {
        this.relationList = await relationService.getAllList()
      } catch {
        this.relationList = []
      }
    },

    /**
     * 构建表空间-表层级树
     * 优化版：一次性获取所有表，前端按 tablespace 分组
     * @returns {Promise<void>} 无返回值
     */
    async buildTableTree() {
      try {
        // 通过统一数据服务获取所有表（带 tablespace 字段）
        const allTables = await schemaService.getAllTables()

        // 按 tablespace 分组
        const tablespaceMap = {}
        for (const t of allTables) {
          const ts = t.tablespace || 'USERS'
          if (!tablespaceMap[ts]) {
            tablespaceMap[ts] = []
          }
          tablespaceMap[ts].push({
            key: `${ts}::${t.tableName}`,
            title: t.tableName,
            isLeaf: true,
            tableName: t.tableName,
            tablespace: ts,
            // 使用后端返回的主键字段和外键数量
            pkColumn: t.pkColumn || '',
            fkCount: t.fkCount || 0,
            hasPK: !!t.pkColumn
          })
        }

        // 构建树结构
        const tree = Object.keys(tablespaceMap).map(ts => ({
          key: ts,
          title: ts,
          children: tablespaceMap[ts],
          selectable: false
        }))

        this.originalTableTree = tree
      } catch {
        this.$message.error('加载表列表失败')
        this.originalTableTree = []
      }
    },

    /**
     * 选中表节点后加载字段详情
     * @param {Array} selectedKeys - 选中的节点key数组
     * @returns {Promise<void>} 无返回值
     */
    async onTableSelect(selectedKeys) {
      if (!selectedKeys.length) return
      const key = selectedKeys[0]
      // 仅处理叶子节点（表）
      if (key.includes('::')) {
        const [schema, tableName] = key.split('::')
        this.selectedTable = tableName
        this.selectedKeys = selectedKeys
        await this.loadColumns(tableName, schema)
        // 通知父组件当前选中的表，便于工作台联动元数据维护
        this.$emit('table-selected', { tableName, schema })
      }
    },

    /**
     * 加载指定表的字段详情（后端已附加真实主外键约束信息）
     * @param {string} tableName - 表名
     * @param {string} schema - 表所属schema（表空间）
     * @returns {Promise<void>} 无返回值
     */
    async loadColumns(tableName, schema) {
      this.loadingColumns = true
      try {
        // 通过统一数据服务获取字段详情，schema 参数代表表空间 tablespace
        const rawColumns = await schemaService.getColumns(tableName, schema)
        // 直接使用后端返回的 isPK 和 fkRelations（已合并数据库真实约束 + 手动配置）
        this.columns = rawColumns.map(col => ({
          ...col,
          isPK: col.isPK === true,
          fkRelations: col.fkRelations || []
        }))
        // 更新树节点的 hasPK 和 pkColumn
        const pkCol = rawColumns.find(c => c.isPK === true)
        const pkColumnName = pkCol ? pkCol.columnName : ''
        this.pkColumn = pkColumnName
        this.updateTreeNodePK(tableName, pkColumnName)
      } catch {
        this.$message.error('加载字段详情失败')
        this.columns = []
      } finally {
        this.loadingColumns = false
      }
    },

    /**
     * 更新树节点的主键信息
     * @param {string} tableName - 表名
     * @param {string} pkColumnName - 主键列名
     * @returns {void} 无返回值
     */
    updateTreeNodePK(tableName, pkColumnName) {
      for (const tsNode of this.originalTableTree) {
        for (const child of tsNode.children || []) {
          if (child.tableName === tableName) {
            child.hasPK = !!pkColumnName
            child.pkColumn = pkColumnName
          }
        }
      }
    },

    /**
     * 从专用API加载高亮表列表
     * 与Dashboard computeSummary共享同一数据源
     * @returns {Promise<void>} 无返回值
     */
    async loadHighlightTables() {
      if (!this.localHighlightType) return
      try {
        // 根据高亮类型调用对应的专用API端点，与Dashboard使用同一计算逻辑
        const tableList = this.localHighlightType === 'missingFK'
          ? await monitorService.getMissingFkTables()
          : await monitorService.getOrphanTables()
        // tableList格式: [{ tableName, tablespace }, ...]
        this.highlightTables = tableList.map(t => t.tableName)
        this.highlightTablespaces = tableList.map(t => t.tablespace)
        this.highlightInfo = `当前高亮：${this.highlightTables.length} 个${this.highlightTypeLabel}`

        // 自动选中第一个问题表
        if (this.highlightTables.length > 0) {
          const firstTable = this.highlightTables[0]
          const firstTablespace = this.highlightTablespaces[0]
          const key = `${firstTablespace}::${firstTable}`
          this.selectedKeys = [key]
          this.selectedTable = firstTable
          await this.loadColumns(firstTable, firstTablespace)
        }
      } catch {
        this.highlightTables = []
        this.highlightTablespaces = []
        this.highlightInfo = ''
      }
    },

    /**
     * 判断表名是否在高亮列表中
     * @param {string} tableName - 表名
     * @returns {boolean} 是否高亮
     */
    isHighlightTable(tableName) {
      return this.highlightTables.includes(tableName)
    },

    /**
     * 清除高亮状态并清除URL query参数
     * @returns {void} 无返回值
     */
    clearHighlight() {
      this.localHighlightType = ''
      this.highlightTables = []
      this.highlightTablespaces = []
      this.highlightInfo = ''
      // 清除URL中的query参数（不刷新页面）
      if (this.$router) {
        this.$router.replace({ query: {} }).catch(() => { console.error('清除URL参数失败') })
      }
    },

    /**
     * 桥接方法：获取表空间文字颜色
     * @param {string} tablespace - 表空间名称
     * @returns {string} 文字颜色
     */
    getTablespaceColor(tablespace) {
      return getTablespaceTextColor(tablespace)
    },

    /**
     * 桥接方法：获取关系状态 Tag 颜色
     * @param {string} status - 关系状态
     * @returns {string} 标签颜色
     */
    getRelStatusColor(status) {
      return getStatusColor(status, RELATION_STATUS_MAP)
    },

    /**
     * 桥接方法：获取关系状态文字
     * @param {string} status - 关系状态
     * @returns {string} 状态中文文本
     */
    getRelStatusText(status) {
      return getStatusText(status, RELATION_STATUS_MAP)
    },

    // ===== 配置关联关系弹窗方法 =====

    /**
     * 跳转到关系配置页面，预填当前选中的子表信息
     */
    goToRelationConfig() {
      if (!this.selectedTable) {
        this.$message.warning('请先从左侧选择一张表')
        return
      }
      const selectedNode = this.findSelectedNode()
      const tablespace = selectedNode ? selectedNode.tablespace : ''
      this.$emit('navigate', {
        path: 'relation-manage',
        params: {
          openAdd: true,
          childTablespace: tablespace,
          childTable: this.selectedTable
        }
      })
    },

    /**
     * 查找当前选中的树节点
     */
    findSelectedNode() {
      for (const tsNode of this.originalTableTree) {
        for (const child of tsNode.children || []) {
          if (child.tableName === this.selectedTable) {
            return child
          }
        }
      }
      return null
    },








    /**
     * 获取有效的高亮类型：优先使用 props，其次使用路由参数
     * @returns {string} 高亮类型
     */
    getEffectiveHighlightType() {
      // props 传入的 highlightType 优先级最高
      if (this.highlightType) {
        return this.highlightType
      }
      // 回退到路由参数
      return (this.$route && this.$route.query) ? this.$route.query.highlightType : '' || ''
    }
  },
  /**
   * 组件挂载时执行：加载数据并初始化高亮
   */
  mounted() {
    // 初始化高亮类型：优先使用 props，其次使用路由参数
    this.localHighlightType = this.getEffectiveHighlightType()
    // 尝试加载静态数据，如果USE_MOCK_DATA=true则跳过API调用
    loadStaticData(this, 'SchemaBrowser')
    this.loadTablespaces()
    this.loadRelationList()
    this.loadHighlightTables()
  },
  /**
   * 监听 props 中的 highlightType 变化
   */
  watch: {
    highlightType(newVal) {
      this.localHighlightType = newVal || ''
      this.loadHighlightTables()
    },
    /**
     * 监听路由query变化（兼容路由参数方式）
     * 同路由不同query不会重新mount组件，需要手动重新加载高亮表
     */
    '$route.query.highlightType'(newVal) {
      // 如果没有通过 props 传入，则使用路由参数
      if (!this.highlightType) {
        this.localHighlightType = newVal || ''
        this.loadHighlightTables()
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.schema-browser {
  border: 1px solid @primary-color;
  border-radius: 8px;
  background: rgba(24, 144, 255, 0.02);
  margin-bottom: 12px;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(24, 144, 255, 0.2);
  font-weight: 600;
  background: rgba(24, 144, 255, 0.05);
}
.panel-icon {
  color: @primary-color;
  font-size: 18px;
}
.browser-content {
  padding: 16px;
}
.tree-panel {
  border: 1px solid rgba(24, 144, 255, 0.15);
  border-radius: 6px;
  padding: 12px;
  min-height: 500px;
  max-height: 540px;
  overflow: auto;
  background: #fff;
}
.schema-tree :deep(.ant-tree-node-content-wrapper) {
  font-size: 13px;
}
.detail-panel {
  border: 1px solid rgba(24, 144, 255, 0.15);
  border-radius: 6px;
  padding: 12px;
  min-height: 500px;
  background: #fff;
}
.detail-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
  font-size: 15px;
  font-weight: 600;
  color: @primary-color;
}
.table-name {
  margin-right: 8px;
}
.tree-node-tablespace {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.tree-node-table {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.tree-node-highlight {
  background: rgba(255, 77, 79, 0.08);
  border-radius: 4px;
  padding: 2px 6px;
}
.highlight-info-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  margin-bottom: 8px;
  background: rgba(255, 77, 79, 0.06);
  border: 1px solid rgba(255, 77, 79, 0.2);
  border-radius: 4px;
  font-size: 13px;
  color: #595959;
}
.fk-rel-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
}
.fk-rel-text {
  color: #595959;
}
</style>
