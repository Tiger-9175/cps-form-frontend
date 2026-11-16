<!--
  审查历史记录面板组件
  功能：
    1. 展示关系审查历史记录列表
    2. 支持按操作类型过滤历史记录
    3. 展示操作人、操作类型、备注、审查时间等信息
    4. 跨表空间关系高亮显示
    5. 支持刷新历史记录
--><template>
  <!-- 审查历史面板容器 -->
  <div class="review-history-panel glass-effect">
    <!-- 面板头部 -->
    <div class="panel-header">
      <a-icon type="history" class="panel-icon" />
      <span>审查历史记录</span>
      <!-- 操作类型筛选下拉框 -->
      <a-select
        v-model="actionFilter"
        size="small"
        style="width: 120px; margin-left: 8px;"
        allowClear
        placeholder="操作类型"
        @change="handleActionFilterChange"
      >
        <a-select-option value="">全部</a-select-option>
        <a-select-option value="approve">通过</a-select-option>
        <a-select-option value="reject">拒绝</a-select-option>
        <a-select-option value="add">新增</a-select-option>
        <a-select-option value="edit">编辑</a-select-option>
        <a-select-option value="delete">删除</a-select-option>
        <a-select-option value="restore">恢复</a-select-option>
        <a-select-option value="restore_to_pending">恢复至待审查</a-select-option>
      </a-select>
      <!-- 搜索框 -->
      <a-input-search
        v-model="keyword"
        size="small"
        style="width: 200px; margin-left: 8px;"
        placeholder="搜索表名/审查人"
        allow-clear
        @search="handleSearch"
      />
      <!-- 刷新按钮 -->
      <a-button size="small" @click="loadHistory" style="margin-left: auto;">
        <a-icon type="reload" />刷新
      </a-button>
    </div>

    <!-- 历史记录内容区 -->
    <div class="history-content">
      <!-- 加载中状态 -->
      <a-spin :spinning="loading">
        <!-- 历史记录表格 -->
        <vxe-table
          :data="historyList"
          border
          stripe
          :row-config="{ isHover: true }"
          :row-class-name="rowClassName"
          height="420"
          :scroll-y="{ enabled: true, gt: 50 }"
          :scroll-x="{ enabled: true, gt: 60 }"
        >
          <vxe-column field="childTable" title="子表" min-width="120">
            <template v-slot="{ row }">
              <span class="table-name-cell">{{ row.childTable }}</span>
              <br>
              <a-tag :color="getTablespaceColor(row.childTablespace)">{{ row.childTablespace }}</a-tag>
            </template>
          </vxe-column>
          <!-- 关系方向图标列 -->
          <vxe-column title="" width="40" align="center">
            <template v-slot="{ row }">
              <a-icon
                :type="isCross(row) ? 'swap' : 'arrow-right'"
                :style="{ color: isCross(row) ? '#fa8c16' : '#8c8c8c' }"
              />
            </template>
          </vxe-column>
          <vxe-column field="parentTable" title="主表" min-width="120">
            <template v-slot="{ row }">
              <span class="table-name-cell">{{ row.parentTable }}</span>
              <br>
              <a-tag :color="getTablespaceColor(row.parentTablespace)">{{ row.parentTablespace }}</a-tag>
            </template>
          </vxe-column>
          <!-- 关系类型列（跨表空间/同表空间） -->
          <vxe-column title="类型" width="90">
            <template v-slot="{ row }">
              <a-tag v-if="isCross(row)" color="orange">跨表空间</a-tag>
              <a-tag v-else color="blue">同表空间</a-tag>
            </template>
          </vxe-column>
          <vxe-column field="reviewer" title="审查人" width="100"></vxe-column>
          <!-- 操作类型列 -->
          <vxe-column field="action" title="操作" width="120" align="center">
            <template v-slot="{ row }">
              <a-tag :color="getActionColor(row.action)">
                <a-icon :type="getActionIcon(row.action)" />
                {{ getActionText(row.action) }}
              </a-tag>
            </template>
          </vxe-column>
          <vxe-column field="comment" title="备注" min-width="180" show-overflow="title"></vxe-column>
          <vxe-column field="reviewTime" title="审查时间" width="170"></vxe-column>
        </vxe-table>
      </a-spin>

      <!-- 分页组件 -->
      <div class="pagination-wrapper">
        <a-pagination
          v-model="pageNum"
          :total="total"
          :page-size="pageSize"
          :page-size-options="['10', '20', '50', '100']"
          show-size-changer
          show-quick-jumper
          :show-total="total => `共 ${total} 条记录`"
          @change="handlePageChange"
          @showSizeChange="handlePageSizeChange"
        />
      </div>

      <!-- 空状态 -->
      <a-empty
        v-if="!historyList.length && !loading"
        description="暂无审查历史记录"
      />
    </div>
  </div>
</template>

<script>
import relationService from '../data/relationService'
import { TABLESPACE_COLORS } from '../utils/status-visual'

/** 操作类型 → ant-design-vue Tag 颜色映射 */
const ACTION_COLORS = {
  approve: 'green',
  reject: 'red',
  delete: 'volcano',
  restore: 'cyan',
  restore_to_pending: 'blue',
  add: 'geekblue',
  edit: 'purple',
  discover: 'default'
}

/** 操作类型 → ant-design-vue Icon 名称映射 */
const ACTION_ICONS = {
  approve: 'check',
  reject: 'close',
  delete: 'delete',
  restore: 'undo',
  restore_to_pending: 'redo',
  add: 'plus',
  edit: 'edit',
  discover: 'search'
}

/** 操作类型 → 中文文本映射 */
const ACTION_TEXTS = {
  approve: '通过',
  reject: '拒绝',
  delete: '删除',
  restore: '恢复',
  restore_to_pending: '恢复至待审查',
  add: '新增',
  edit: '编辑',
  discover: '发现'
}

export default {
  name: 'ReviewHistoryPanel',
  data() {
    return {
      historyList: [],      // 审查历史记录列表（当前页）
      actionFilter: undefined, // 操作类型筛选条件
      pageNum: 1,           // 当前页码
      pageSize: 20,         // 每页条数
      total: 0,             // 总记录数
      keyword: '',          // 搜索关键词
      loading: false       // 加载状态
    }
  },
  methods: {
    /**
     * 加载审查历史记录（分页模式）
     * @returns {Promise<void>} 无返回值
     */
    async loadHistory() {
      this.loading = true
      try {
        const res = await relationService.getReviewHistory({
          action: this.actionFilter || '',
          keyword: this.keyword || '',
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        this.historyList = res.data || []
        this.total = res.total || 0
      } catch {
        // 接口失败时保留 Mock 数据，不清空列表
      } finally {
        this.loading = false
      }
    },

    /**
     * 操作类型筛选变化处理
     * @returns {void} 无返回值
     */
    handleActionFilterChange() {
      this.pageNum = 1
      this.loadHistory()
    },

    /**
     * 搜索处理
     * @returns {void} 无返回值
     */
    handleSearch() {
      this.pageNum = 1
      this.loadHistory()
    },

    /**
     * 页码变化处理
     * @param {number} page - 新页码
     * @returns {void} 无返回值
     */
    handlePageChange(page) {
      this.pageNum = page
      this.loadHistory()
    },

    /**
     * 每页条数变化处理
     * ant-design-vue 1.x showSizeChange 回调签名为 (current, size)
     * @param {number} current - 当前页码
     * @param {number} size - 新的每页条数
     * @returns {void} 无返回值
     */
    handlePageSizeChange(current, size) {
      this.pageSize = size
      this.pageNum = 1
      this.loadHistory()
    },

    /**
     * 判断是否为跨表空间关系
     * @param {Object} row - 行数据对象
     * @returns {boolean} 是否跨表空间
     */
    isCross(row) {
      return row.childTablespace !== row.parentTablespace
    },

    /**
     * 获取行的样式类名
     * 跨表空间行添加特殊背景色
     * @param {Object} row - 行数据对象
     * @returns {string} 样式类名
     */
    rowClassName({ row }) {
      return this.isCross(row) ? 'cross-tablespace-row' : ''
    },

    /**
     * 获取表空间标签颜色
     * @param {string} tablespace - 表空间名称
     * @returns {string} 标签颜色
     */
    getTablespaceColor(tablespace) {
      return TABLESPACE_COLORS[tablespace] || 'default'
    },

    /**
     * 获取操作类型的Tag颜色
     * @param {string} action - 操作类型
     * @returns {string} 标签颜色
     */
    getActionColor(action) {
      return ACTION_COLORS[action] || 'default'
    },

    /**
     * 获取操作类型的Icon名称
     * @param {string} action - 操作类型
     * @returns {string} 图标名称
     */
    getActionIcon(action) {
      return ACTION_ICONS[action] || 'question'
    },

    /**
     * 获取操作类型的中文文本
     * @param {string} action - 操作类型
     * @returns {string} 操作类型中文文本
     */
    getActionText(action) {
      return ACTION_TEXTS[action] || action
    }
  },
  /**
   * 组件挂载时执行：加载审查历史记录
   */
  mounted() {
    this.loadHistory()
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.review-history-panel {
  border: 1px solid @border-color;
  border-radius: @card-radius;
  background: @bg-color;
  box-shadow: @shadow-sm;
  margin-bottom: @space-md;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: @space-sm;
  padding: 12px 16px;
  border-bottom: 1px solid @border-color-split;
  font-size: @font-size-h2;
  font-weight: @font-weight-semibold;
  color: @text-color;
  background: @bg-color-light;
  border-radius: @card-radius @card-radius 0 0;

  > span:first-of-type {
    padding-left: @space-sm;
    border-left: 3px solid @warning-color;
  }
}
.panel-icon {
  color: @warning-color;
  font-size: 18px;
}
.history-content {
  padding: @space-lg;
}
.table-name-cell {
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}
.cross-tablespace-row {
  background-color: rgba(250, 140, 22, 0.04) !important;
}
.pagination-wrapper {
  margin-top: @space-md;
  display: flex;
  justify-content: flex-end;
}
::v-deep .ant-tag {
  margin-bottom: 2px;
  font-size: @font-size-sm;
}
::v-deep .ant-empty {
  margin-top: @space-lg;
}
</style>
