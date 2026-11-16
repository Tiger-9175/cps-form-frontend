<!--
  待人工审查关系面板组件
  功能：
    1. 展示待人工审查的关系列表
    2. 支持单个关系通过/拒绝操作
    3. 支持批量通过/拒绝操作
    4. 展示跨表空间关系数量和选中数量
    5. 显示关系置信度和发现时间
--><template>
  <!-- 审查面板容器 -->
  <div class="review-panel glass-effect">
    <!-- 面板头部 -->
    <div class="panel-header">
      <a-icon type="audit" class="panel-icon" />
      <span>待人工审查关系</span>
      <!-- 待审查数量徽标 -->
      <a-badge :count="total" :number-style="{ backgroundColor: '#faad14' }" style="margin-left: 8px;" />
      <!-- 跨表空间数量标签 -->
      <a-tag v-if="crossCount > 0" color="orange" style="margin-left: 4px;">
        <a-icon type="swap" /> 跨表空间 {{ crossCount }}
      </a-tag>
      <!-- 搜索框 -->
      <a-input-search
        v-model="keyword"
        style="width: 200px; margin-left: auto;"
        placeholder="搜索表名/字段名"
        allow-clear
        size="small"
        @search="handleSearch"
      />
      <!-- 批量操作按钮区 -->
      <div class="batch-actions" style="margin-left: 12px;">
        <a-button type="primary" size="small" :disabled="selectedRelations.length === 0" @click="batchApprove">
          <a-icon type="check" />批量通过
        </a-button>
        <a-button type="danger" size="small" :disabled="selectedRelations.length === 0" @click="batchReject" style="margin-left: 8px;">
          <a-icon type="close" />批量拒绝
        </a-button>
        <span v-if="selectedRelations.length > 0" class="selected-count">已选 {{ selectedRelations.length }} 项</span>
      </div>
    </div>

    <!-- 待审查关系表格 -->
    <vxe-table
      ref="reviewTable"
      :data="pendingList"
      border
      stripe
      :row-config="{ isHover: true }"
      :row-class-name="rowClassName"
      height="420"
      :scroll-y="{ enabled: true, gt: 50 }"
      :scroll-x="{ enabled: true, gt: 60 }"
      @checkbox-all="handleCheckboxChange"
      @checkbox-change="handleCheckboxChange"
    >
      <vxe-column type="checkbox" width="60" />
      <vxe-column field="childTable" title="子表" min-width="130">
        <template v-slot="{ row }">
          <span class="table-name-cell">{{ row.childTable }}</span>
          <br>
          <a-tag :color="getTablespaceColor(row.childTablespace)">{{ row.childTablespace }}</a-tag>
        </template>
      </vxe-column>
      <vxe-column field="childColumn" title="子表字段" min-width="110"></vxe-column>
      <!-- 关系方向图标列 -->
      <vxe-column title="" width="40" align="center">
        <template v-slot="{ row }">
          <a-icon
            :type="isCross(row) ? 'swap' : 'arrow-right'"
            :style="{ color: isCross(row) ? '#fa8c16' : '#8c8c8c' }"
          />
        </template>
      </vxe-column>
      <vxe-column field="parentTable" title="主表" min-width="130">
        <template v-slot="{ row }">
          <span class="table-name-cell">{{ row.parentTable }}</span>
          <br>
          <a-tag :color="getTablespaceColor(row.parentTablespace)">{{ row.parentTablespace }}</a-tag>
        </template>
      </vxe-column>
      <vxe-column field="parentColumn" title="主表字段" min-width="110"></vxe-column>
      <!-- 关系类型列（跨表空间/同表空间） -->
      <vxe-column title="类型" width="90">
        <template v-slot="{ row }">
          <a-tag v-if="isCross(row)" color="orange">跨表空间</a-tag>
          <a-tag v-else color="blue">同表空间</a-tag>
        </template>
      </vxe-column>
      <!-- 置信度进度条列 -->
      <vxe-column field="confidence" title="置信度" width="140">
        <template v-slot="{ row }">
          <a-progress
            :percent="Math.round((row.confidence || 0) * 100)"
            :strokeColor="getConfidenceColor(row.confidence)"
            :format="() => (row.confidence || 0).toFixed(2)"
            size="small"
          />
        </template>
      </vxe-column>
      <vxe-column field="discoverTime" title="发现时间" width="170"></vxe-column>
      <!-- 操作按钮列 -->
      <vxe-column title="操作" width="150" fixed="right">
        <template v-slot="{ row }">
          <a-space>
            <a-button size="small" type="primary" @click="approveRelation(row)">
              <a-icon type="check" />通过
            </a-button>
            <a-button size="small" type="danger" @click="rejectRelation(row)">
              <a-icon type="close" />拒绝
            </a-button>
          </a-space>
        </template>
      </vxe-column>
    </vxe-table>

    <!-- 分页组件 -->
    <div class="pagination-wrapper">
      <a-pagination
        v-model="pageNum"
        :total="total"
        :page-size="pageSize"
        :page-size-options="['10', '20', '50', '100']"
        show-size-changer
        show-quick-jumper
        :show-total="total => `共 ${total} 条待审查`"
        @change="handlePageChange"
        @showSizeChange="handlePageSizeChange"
      />
    </div>

    <!-- 空状态 -->
    <a-empty v-if="!pendingList.length && !loading" description="暂无待审查关系" />
  </div>
</template>

<script>
import relationService from '../data/relationService'
import {
  getTablespaceTagColor,
  getConfidenceColor as getConfidenceColorFromUtil
} from '../utils/status-visual'
import { showPrompt } from '../utils/antd-prompt'

export default {
  name: 'ReviewPanel',
  data() {
    return {
      pendingList: [],        // 待审查关系列表
      selectedRelations: [],  // 已选中的关系列表（用于批量操作）
      pageNum: 1,             // 当前页码
      pageSize: 20,           // 每页条数
      total: 0,               // 总记录数
      keyword: '',            // 搜索关键词
      loading: false          // 加载状态
    }
  },
  /**
   * 计算属性：跨表空间关系数量
   */
  computed: {
    crossCount() {
      return this.pendingList.filter(r => r.childTablespace !== r.parentTablespace).length
    }
  },
  methods: {
    /**
     * 复选框变化事件处理
     * 更新已选中的关系列表
     * @returns {void} 无返回值
     */
    handleCheckboxChange() {
      const table = this.$refs.reviewTable
      if (table) {
        this.selectedRelations = table.getCheckboxRecords()
      }
    },

    /**
     * 加载待审查关系列表（分页模式）
     * @returns {Promise<void>} 无返回值
     */
    async loadPendingList() {
      this.loading = true
      try {
        const res = await relationService.getPendingReview({
          keyword: this.keyword || '',
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        this.pendingList = res.data || []
        this.total = res.total || 0
        this.selectedRelations = []
      } catch {
        // 接口失败时保留 Mock 数据，不清空列表
      } finally {
        this.loading = false
      }
    },

    /**
     * 搜索处理
     * @returns {void} 无返回值
     */
    handleSearch() {
      this.pageNum = 1
      this.loadPendingList()
    },

    /**
     * 页码变化处理
     * @param {number} page - 新页码
     * @returns {void} 无返回值
     */
    handlePageChange(page) {
      this.pageNum = page
      this.loadPendingList()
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
      this.loadPendingList()
    },

    /**
     * 批量通过审查
     * 弹出确认框，确认后调用批量通过接口
     * @returns {Promise<void>} 无返回值
     */
    async batchApprove() {
      if (this.selectedRelations.length === 0) return
      const ids = this.selectedRelations.map(r => r.id)
      this.$confirm({
        title: '批量通过',
        content: `确定要批量通过选中的 ${ids.length} 条关系审查吗？`,
        okText: '确认通过',
        cancelText: '取消',
        onOk: async () => {
          try {
            const res = await relationService.batchApprove({ ids, action: 'approve' })
            if (!res.success) {
              this.$message.error(res.message || '批量通过失败')
              return
            }
            this.$message.success(`批量通过成功，共 ${ids.length} 条`)
            this.selectedRelations = []
            this.loadPendingList()
          } catch {
            this.$message.error('操作失败')
          }
        }
      })
    },

    /**
     * 批量拒绝审查
     * 弹出输入框让用户输入拒绝原因，确认后调用批量拒绝接口
     * @returns {Promise<void>} 无返回值
     */
    async batchReject() {
      if (this.selectedRelations.length === 0) return
      const ids = this.selectedRelations.map(r => r.id)
      showPrompt(this, '请输入拒绝原因（可选）', '批量拒绝', {
        confirmButtonText: '确认拒绝',
        cancelButtonText: '取消',
        inputPlaceholder: '输入拒绝原因'
      }).then(async ({ value }) => {
        try {
          const res = await relationService.batchApprove({
            ids,
            action: 'reject',
            reason: value ? value.trim() : ''
          })
          if (!res.success) {
            this.$message.error(res.message || '批量拒绝失败')
            return
          }
          this.$message.success(`批量拒绝成功，共 ${ids.length} 条`)
          this.selectedRelations = []
          this.loadPendingList()
        } catch {
          this.$message.error('操作失败')
        }
      }).catch((err) => { console.error('批量通过审查失败:', err) })
    },

    /**
     * 单个关系通过审查
     * @param {Object} record - 关系记录对象
     * @returns {Promise<void>} 无返回值
     */
    async approveRelation(record) {
      try {
        await relationService.confirmReview({
          relationId: record.id,
          action: 'approve'
        })
        this.$message.success('已通过审查，关系已入库')
        this.loadPendingList()
      } catch {
        this.$message.error('操作失败')
      }
    },

    /**
     * 单个关系拒绝审查
     * @param {Object} record - 关系记录对象
     * @returns {Promise<void>} 无返回值
     */
    async rejectRelation(record) {
      try {
        await relationService.confirmReview({
          relationId: record.id,
          action: 'reject'
        })
        this.$message.success('已拒绝')
        this.loadPendingList()
      } catch {
        this.$message.error('操作失败')
      }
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
      return getTablespaceTagColor(tablespace)
    },

    /**
     * 获取置信度颜色
     * @param {number} confidence - 置信度值（0-1）
     * @returns {string} 颜色值
     */
    getConfidenceColor(confidence) {
      return getConfidenceColorFromUtil(confidence)
    }
  },
  /**
   * 组件挂载时执行：加载待审查关系列表
   */
  mounted() {
    this.loadPendingList()
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.review-panel {
  border: 1px solid @warning-color;
  border-radius: 8px;
  margin-top: 12px;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(250, 173, 20, 0.2);
  background: rgba(250, 173, 20, 0.05);
  font-weight: 600;
}
.panel-icon {
  color: @warning-color;
  font-size: 18px;
}
.table-name-cell {
  font-weight: 600;
  font-size: 13px;
}
.cross-tablespace-row {
  background-color: rgba(250, 140, 22, 0.04) !important;
}
.batch-actions {
  display: flex;
  align-items: center;
}
.selected-count {
  margin-left: 12px;
  font-size: 12px;
  color: #faad14;
}
.pagination-wrapper {
  margin-top: 12px;
  padding: 0 16px 12px;
  display: flex;
  justify-content: flex-end;
}
</style>
