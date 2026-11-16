<!--
  抽样检查日志面板组件
  功能：
    1. 展示抽样检查的历史日志列表
    2. 展示旧置信度、新置信度及变化趋势
    3. 展示检查结果（通过/失败/警告）
    4. 跨表空间关系高亮显示
    5. 支持刷新日志列表
--><template>
  <!-- 抽样日志面板容器 -->
  <div class="sampling-log-panel glass-effect">
    <!-- 面板头部 -->
    <div class="panel-header">
      <a-icon type="schedule" class="panel-icon" />
      <span>抽样检查日志</span>
      <!-- 刷新按钮 -->
      <a-button size="small" @click="loadLogs" style="margin-left: auto;">
        <a-icon type="reload" />刷新
      </a-button>
    </div>

    <!-- 日志内容区 -->
    <div class="log-content">
      <!-- 加载中状态 -->
      <a-spin :spinning="loading">
        <!-- 日志表格 -->
        <vxe-table
          :data="pagedList"
          border
          stripe
          :row-config="{ isHover: true }"
          :row-class-name="rowClassName"
          height="480"
        >
          <vxe-column field="childTable" title="子表" min-width="130">
            <template v-slot="{ row }">
              <span class="table-name-cell">{{ row.childTable }}</span>
              <br>
              <a-tag size="small" :color="getTablespaceColor(row.childTablespace)">{{ row.childTablespace }}</a-tag>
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
          <vxe-column field="parentTable" title="主表" min-width="130">
            <template v-slot="{ row }">
              <span class="table-name-cell">{{ row.parentTable }}</span>
              <br>
              <a-tag size="small" :color="getTablespaceColor(row.parentTablespace)">{{ row.parentTablespace }}</a-tag>
            </template>
          </vxe-column>
          <!-- 关系类型列（跨表空间/同表空间） -->
          <vxe-column title="类型" width="90">
            <template v-slot="{ row }">
              <a-tag v-if="isCross(row)" color="orange">跨表空间</a-tag>
              <a-tag v-else color="blue">同表空间</a-tag>
            </template>
          </vxe-column>
          <!-- 旧置信度列 -->
          <vxe-column field="oldConfidence" title="旧置信度" width="140" align="center">
            <template v-slot="{ row }">
              <span class="confidence-old">{{ (row.oldConfidence || 0).toFixed(2) }}</span>
            </template>
          </vxe-column>
          <!-- 新置信度列（带变化趋势箭头） -->
          <vxe-column field="newConfidence" title="新置信度" width="160" align="center">
            <template v-slot="{ row }">
              <span :class="getConfidenceClass(row)">
                {{ (row.newConfidence || 0).toFixed(2) }}
                <!-- 置信度下降箭头 -->
                <a-icon
                  v-if="row.newConfidence < row.oldConfidence"
                  type="arrow-down"
                  class="trend-icon trend-down"
                />
                <!-- 置信度上升箭头 -->
                <a-icon
                  v-else-if="row.newConfidence > row.oldConfidence"
                  type="arrow-up"
                  class="trend-icon trend-up"
                />
              </span>
            </template>
          </vxe-column>
          <!-- 检查结果列 -->
          <vxe-column field="checkResult" title="检查结果" width="120" align="center">
            <template v-slot="{ row }">
              <a-tag :color="getResultColor(row.checkResult)">
                <a-icon :type="getResultIcon(row.checkResult)" style="margin-right: 2px;" />
                {{ getResultText(row.checkResult) }}
              </a-tag>
            </template>
          </vxe-column>
          <vxe-column field="checkTime" title="检查时间" width="180"></vxe-column>
        </vxe-table>
        <!-- 分页器：所有统计报表统一显示分页器 -->
        <a-pagination
          :current="pageNum"
          :page-size="pageSize"
          :total="logList.length"
          :page-size-options="['10', '20', '50', '100']"
          :show-size-changer="true"
          :show-quick-jumper="true"
          :show-total="(total, range) => `共 ${total} 条`"
          @change="onPageChange"
          @showSizeChange="onSizeChange"
          style="margin-top: 12px; text-align: right;"
        />
      </a-spin>
      <!-- 空状态 -->
      <a-empty
        v-if="!logList.length && !loading"
        description="暂无抽样检查日志"
      />
    </div>
  </div>
</template>

<script>
import samplingService from '../data/samplingService'
import {
  SAMPLING_RESULT_MAP,
  getTablespaceTagColor,
  getStatusColor as getStatusColorFromMap,
  getStatusText as getStatusTextFromMap
} from '../utils/status-visual'

/** 检查结果图标映射（模块级常量，避免每次渲染创建新对象） */
const RESULT_ICON_MAP = {
  PASS: 'check-circle', FAIL: 'close-circle', WARNING: 'warning',
  PASSED: 'check-circle', FAILED: 'close-circle'
}

export default {
  name: 'SamplingLogPanel',
  data() {
    return {
      logList: [],     // 抽样检查日志列表
      loading: false,   // 加载状态
      // 分页参数
      pageNum: 1,
      pageSize: 10
    }
  },
  computed: {
    /**
     * 当前页展示的日志列表
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.logList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  methods: {
    /**
     * 加载抽样检查日志
     * @returns {Promise<void>} 无返回值
     */
    async loadLogs() {
      this.loading = true
      try {
        const logs = await samplingService.getLogs()
        this.logList = logs || []
        this.pageNum = 1
      } catch {
        this.$message.error('加载抽样检查日志失败')
      } finally {
        this.loading = false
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
     * 获取置信度变化的样式类
     * 新值低于旧值用红色标记，正常用绿色
     * @param {Object} row - 行数据对象
     * @returns {string} 样式类名
     */
    getConfidenceClass(row) {
      const oldVal = row.oldConfidence || 0
      const newVal = row.newConfidence || 0
      if (newVal < oldVal) {
        return 'confidence-down'
      }
      return 'confidence-up'
    },

    /**
     * 获取检查结果标签颜色（桥接工具函数）
     * @param {string} result - 检查结果
     * @returns {string} 标签颜色
     */
    getResultColor(result) {
      return getStatusColorFromMap(result, SAMPLING_RESULT_MAP)
    },

    /**
     * 获取检查结果显示文本（桥接工具函数）
     * @param {string} result - 检查结果
     * @returns {string} 检查结果中文文本
     */
    getResultText(result) {
      return getStatusTextFromMap(result, SAMPLING_RESULT_MAP)
    },

    /**
     * 获取检查结果图标（兼容 PASSED/FAILED 多种命名）
     * @param {string} result - 检查结果
     * @returns {string} 图标名称
     */
    getResultIcon(result) {
      return RESULT_ICON_MAP[result] || 'question-circle'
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
    }
  },
  /**
   * 组件挂载时执行：加载抽样检查日志
   */
  mounted() {
    this.loadLogs()
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.sampling-log-panel {
  border: 1px solid @success-color;
  border-radius: 8px;
  background: rgba(82, 196, 26, 0.02);
  margin-bottom: 12px;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(82, 196, 26, 0.2);
  font-weight: 600;
  background: rgba(82, 196, 26, 0.05);
}
.panel-icon {
  color: @success-color;
  font-size: 18px;
}
.log-content {
  padding: 16px;
}
.table-name-cell {
  font-weight: 600;
  font-size: 13px;
}
.cross-tablespace-row {
  background-color: rgba(250, 140, 22, 0.04) !important;
}
.confidence-old {
  color: @text-color-secondary;
  font-size: 13px;
}
.confidence-down {
  color: @error-color;
  font-weight: 600;
}
.confidence-up {
  color: @success-color;
  font-weight: 600;
}
.trend-icon {
  margin-left: 4px;
  font-size: 12px;
}
.trend-down {
  color: @error-color;
}
.trend-up {
  color: @success-color;
}
</style>
