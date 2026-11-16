<!--
  自动关系发现面板组件
  功能：
    1. 支持全库扫描、指定表空间、仅跨表空间三种扫描模式
    2. 可配置置信度阈值，高于阈值自动入库，低于阈值进入人工审查
    3. 展示发现结果统计（总数、自动入库、待审查、跨表空间、同表空间）
    4. 支持按统计维度筛选发现明细
    5. 展示发现明细列表，含子表/主表、字段、置信度、处理方式等
--><template>
  <!-- 自动发现面板容器 -->
  <div class="relation-discovery-panel glass-effect">
    <!-- 面板头部 -->
    <div class="panel-header">
      <a-icon type="thunderbolt" class="panel-icon" />
      <span>自动关系发现</span>
      <a-tag color="cyan" style="margin-left: 8px;">支持跨表空间</a-tag>
    </div>

    <div class="discovery-content">
      <!-- 输入配置区 -->
      <div class="config-section">
        <a-row :gutter="16">
          <a-col :span="10">
            <div class="form-item">
              <label class="form-label">扫描范围</label>
              <!-- 扫描模式单选按钮组 -->
              <a-radio-group v-model="scanMode" style="margin-bottom: 8px;">
                <a-radio-button value="all">全库扫描</a-radio-button>
                <a-radio-button value="multi">指定表空间</a-radio-button>
                <a-radio-button value="cross">仅跨表空间</a-radio-button>
              </a-radio-group>
              <!-- 多选表空间下拉框（仅指定表空间模式显示） -->
              <a-select
                v-if="scanMode === 'multi'"
                v-model="selectedTablespaces"
                mode="multiple"
                placeholder="选择要扫描的表空间（可多选）"
                style="width: 100%;"
                allow-clear
              >
                <a-select-option
                  v-for="ts in tablespaces"
                  :key="ts.name || ts"
                  :value="ts.name || ts"
                >
                  {{ ts.name || ts }}
                </a-select-option>
              </a-select>
              <!-- 全库扫描模式提示 -->
              <div v-if="scanMode === 'all'" class="mode-tip">
                <a-icon type="info-circle" />
                扫描所有表空间中的表，自动发现同表空间和跨表空间的关系
              </div>
              <!-- 仅跨表空间模式提示 -->
              <div v-if="scanMode === 'cross'" class="mode-tip">
                <a-icon type="swap" />
                仅发现不同表空间之间的表关系（跨表空间关系）
              </div>
            </div>
          </a-col>
          <a-col :span="8">
            <div class="form-item confidence-section">
              <label class="form-label">
                置信度阈值
                <span class="threshold-value">{{ confidenceThreshold.toFixed(2) }}</span>
              </label>
              <!-- 置信度阈值滑块 -->
              <div class="slider-container">
                <a-slider
                  v-model="confidenceThreshold"
                  :min="0"
                  :max="1"
                  :step="0.05"
                  :tip-formatter="v => v.toFixed(2)"
                />
              </div>
            </div>
          </a-col>
          <a-col :span="6">
            <div class="form-item button-section">
              <!-- 触发自动发现按钮 -->
              <a-button
                type="primary"
                class="glow-button"
                :loading="discovering"
                @click="startDiscovery"
                block
              >
                <a-icon type="thunderbolt" />触发自动发现
              </a-button>
            </div>
          </a-col>
        </a-row>
        <!-- 阈值说明提示 -->
        <div class="tip-text">
          <a-icon type="info-circle" />
          高于阈值的关系将自动入库，低于阈值的关系将进入人工审查队列
        </div>
      </div>

      <!-- 结果统计区 -->
      <div v-if="discoveryResult" class="result-section">
        <div class="result-header">
          <a-icon type="bar-chart" />
          <span>发现结果统计</span>
        </div>
        <!-- 统计卡片行 -->
        <a-row :gutter="12" class="stats-row">
          <!-- 发现关系总数 -->
          <a-col :span="5">
            <div class="stat-box stat-total clickable" :class="{ active: activeFilter === 'total' }" @click="toggleFilter('total')">
              <a-icon type="database" class="stat-icon" />
              <div class="stat-value">{{ discoveryResult.totalCount || 0 }}</div>
              <div class="stat-label">发现关系总数</div>
            </div>
          </a-col>
          <!-- 自动入库数量 -->
          <a-col :span="5">
            <div class="stat-box stat-auto clickable" :class="{ active: activeFilter === 'auto' }" @click="toggleFilter('auto')">
              <a-icon type="check-circle" class="stat-icon" />
              <div class="stat-value">{{ discoveryResult.autoStoredCount || 0 }}</div>
              <div class="stat-label">自动入库</div>
            </div>
          </a-col>
          <!-- 待人工审查数量 -->
          <a-col :span="5">
            <div class="stat-box stat-pending clickable" :class="{ active: activeFilter === 'pending' }" @click="toggleFilter('pending')">
              <a-icon type="audit" class="stat-icon" />
              <div class="stat-value">{{ discoveryResult.pendingReviewCount || 0 }}</div>
              <div class="stat-label">待人工审查</div>
            </div>
          </a-col>
          <!-- 跨表空间数量 -->
          <a-col :span="5">
            <div class="stat-box stat-cross clickable" :class="{ active: activeFilter === 'cross' }" @click="toggleFilter('cross')">
              <a-icon type="swap" class="stat-icon" />
              <div class="stat-value">{{ discoveryResult.crossTablespaceCount || 0 }}</div>
              <div class="stat-label">跨表空间</div>
            </div>
          </a-col>
          <!-- 同表空间数量 -->
          <a-col :span="4">
            <div class="stat-box stat-same clickable" :class="{ active: activeFilter === 'same' }" @click="toggleFilter('same')">
              <a-icon type="link" class="stat-icon" />
              <div class="stat-value">{{ discoveryResult.sameTablespaceCount || 0 }}</div>
              <div class="stat-label">同表空间</div>
            </div>
          </a-col>
        </a-row>

        <!-- 发现明细 -->
        <div v-if="discoveryResult.details && discoveryResult.details.length" class="detail-list">
          <div class="result-header">
            <a-icon type="unordered-list" />
            <span>发现明细</span>
            <span class="detail-count">共 {{ filteredDetails.length }} 条</span>
            <a-input-search
              v-model="detailKeyword"
              size="small"
              style="width: 220px; margin-left: auto;"
              placeholder="搜索表名/字段名"
              allow-clear
              @search="() => {}"
            />
          </div>
          <!-- 明细表格 -->
          <vxe-table
            :data="pagedDetails"
            border
            stripe
            :row-config="{ isHover: true }"
            :row-class-name="detailRowClassName"
            height="360"
            :scroll-y="{ enabled: true, gt: 50 }"
            :scroll-x="{ enabled: true, gt: 60 }"
          >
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
                  :type="row.isCrossTablespace ? 'swap' : 'arrow-right'"
                  :style="{ color: row.isCrossTablespace ? '#fa8c16' : '#8c8c8c' }"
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
                <a-tag v-if="row.isCrossTablespace" color="orange">跨表空间</a-tag>
                <a-tag v-else color="blue">同表空间</a-tag>
              </template>
            </vxe-column>
            <!-- 置信度进度条列 -->
            <vxe-column field="confidence" title="置信度" width="140">
              <template v-slot="{ row }">
                <a-progress
                  :percent="Math.round((row.confidence || 0) * 100)"
                  :strokeColor="(row.confidence || 0) >= confidenceThreshold ? '#52c41a' : '#faad14'"
                  :format="() => (row.confidence || 0).toFixed(2)"
                  size="small"
                />
              </template>
            </vxe-column>
            <!-- 处理方式列（自动入库/待审查） -->
            <vxe-column field="action" title="处理方式" width="100">
              <template v-slot="{ row }">
                <a-tag :color="(row.confidence || 0) >= confidenceThreshold ? 'green' : 'orange'">
                  {{ (row.confidence || 0) >= confidenceThreshold ? '自动入库' : '待审查' }}
                </a-tag>
              </template>
            </vxe-column>
          </vxe-table>
          <a-pagination
            :current="pageNum"
            :page-size="pageSize"
            :total="filteredDetails.length"
            :page-size-options="['10', '20', '50', '100']"
            :show-size-changer="true"
            :show-quick-jumper="true"
            :show-total="(total, range) => `共 ${total} 条`"
            @change="onPageChange"
            @showSizeChange="onSizeChange"
            style="margin-top: 12px; text-align: right;"
          />
        </div>
      </div>

      <!-- 空状态 -->
      <a-empty
        v-if="!discoveryResult && !discovering"
        description="尚未执行自动发现，请配置参数后点击触发按钮"
      />
    </div>
  </div>
</template>

<script>
import schemaService from '../data/schemaService'
import relationService from '../data/relationService'
import { TABLESPACE_COLORS } from '../utils/status-visual'

export default {
  name: 'RelationDiscoveryPanel',
  data() {
    return {
      tablespaces: [],           // 表空间列表
      scanMode: 'all',           // 扫描模式：all-全库，multi-指定表空间，cross-仅跨表空间
      selectedTablespaces: [],   // 已选表空间列表（multi模式使用）
      confidenceThreshold: 0.7,  // 置信度阈值（高于自动入库，低于待审查）
      discovering: false,        // 发现中状态
      discoveryResult: null,     // 发现结果数据
      activeFilter: null,         // 当前激活的统计筛选类型
      detailKeyword: '',          // 发现明细搜索关键词
      // 分页参数
      pageNum: 1,
      pageSize: 10
    }
  },
  /**
   * 计算属性：过滤后的发现明细
   * 根据 activeFilter 筛选不同类型的明细数据
   */
  computed: {
    filteredDetails() {
      if (!this.discoveryResult || !this.discoveryResult.details) return []
      let list = this.discoveryResult.details
      if (this.detailKeyword) {
        const kw = this.detailKeyword.toUpperCase()
        list = list.filter(d =>
          (d.childTable && d.childTable.toUpperCase().includes(kw)) ||
          (d.childColumn && d.childColumn.toUpperCase().includes(kw)) ||
          (d.parentTable && d.parentTable.toUpperCase().includes(kw)) ||
          (d.parentColumn && d.parentColumn.toUpperCase().includes(kw))
        )
      }
      if (!this.activeFilter || this.activeFilter === 'total') return list
      if (this.activeFilter === 'auto') return list.filter(d => d.confidence >= this.confidenceThreshold)
      if (this.activeFilter === 'pending') return list.filter(d => d.confidence < this.confidenceThreshold)
      if (this.activeFilter === 'cross') return list.filter(d => d.isCrossTablespace)
      if (this.activeFilter === 'same') return list.filter(d => !d.isCrossTablespace)
      return list
    },
    /**
     * 当前页展示的发现明细列表
     */
    pagedDetails() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredDetails.slice(startIdx, startIdx + this.pageSize)
    }
  },
  watch: {
    /**
     * 筛选条件变化时重置页码
     */
    activeFilter() { this.pageNum = 1 },
    detailKeyword() { this.pageNum = 1 }
  },
  methods: {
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
     * 加载表空间列表
     * @returns {Promise<void>} 无返回值
     */
    async loadTablespaces() {
      try {
        this.tablespaces = await schemaService.getTablespaces()
      } catch {
        this.$message.error('加载表空间列表失败')
      }
    },

    /**
     * 启动自动关系发现
     * 根据配置的扫描模式和置信度阈值调用后端接口
     * @returns {Promise<void>} 无返回值
     */
    async startDiscovery() {
      if (this.scanMode === 'multi' && !this.selectedTablespaces.length) {
        this.$message.warning('请至少选择一个表空间')
        return
      }
      this.discovering = true
      this.discoveryResult = null
      this.activeFilter = null
      try {
        const payload = {
          scanMode: this.scanMode,
          confidenceThreshold: this.confidenceThreshold
        }
        if (this.scanMode === 'multi') {
          payload.tablespaces = this.selectedTablespaces
        }
        const res = await relationService.autoDiscover(payload)
        this.discoveryResult = res.data || {}
        // 自动发现写入了新的 AUTO 关系，必须清空缓存：
        // 否则 relationService.getApprovedRelations()、getAllList()
        // 会一直返回触发前的旧缓存（流向地图 / 关联配置 Tab / 血缘分析都取不到新数据）
        relationService.refresh()
        const total = this.discoveryResult.totalCount || 0
        const auto = this.discoveryResult.autoStoredCount || 0
        const pending = this.discoveryResult.pendingReviewCount || 0
        const cross = this.discoveryResult.crossTablespaceCount || 0
        this.$message.success(
          `发现完成：共 ${total} 条（跨表空间 ${cross} 条），自动入库 ${auto} 条，待审查 ${pending} 条`
        )
      } catch {
        this.$message.error('自动发现请求失败')
      } finally {
        this.discovering = false
      }
    },

    /**
     * 切换统计筛选器
     * 点击相同类型则取消筛选，点击不同类型则切换筛选
     * @param {string} type - 筛选类型（total/auto/pending/cross/same）
     * @returns {void} 无返回值
     */
    toggleFilter(type) {
      this.activeFilter = this.activeFilter === type ? null : type
    },

    /**
     * 获取明细行的样式类名
     * 跨表空间行添加特殊背景色
     * @param {Object} row - 行数据对象
     * @returns {string} 样式类名
     */
    detailRowClassName({ row }) {
      return row.isCrossTablespace ? 'cross-tablespace-row' : ''
    },

    /**
     * 获取表空间标签颜色
     * @param {string} tablespace - 表空间名称
     * @returns {string} 标签颜色
     */
    getTablespaceColor(tablespace) {
      return TABLESPACE_COLORS[tablespace] || 'blue'
    }
  },
  /**
   * 组件挂载时执行：加载表空间列表
   */
  mounted() {
    this.loadTablespaces()
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.relation-discovery-panel {
  border: 1px solid @primary-blue;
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
  color: @primary-blue;
  font-size: 18px;
}
.discovery-content {
  padding: 16px;
}
.config-section {
  border: 1px solid rgba(24, 144, 255, 0.15);
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
  background: #fff;
}
.form-item {
  margin-bottom: 8px;
}
.form-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 500;
  color: @text-color;
}
.threshold-value {
  color: @primary-blue;
  font-weight: 600;
}
.confidence-section {
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.button-section {
  display: flex;
  align-items: flex-end;
  padding-top: 24px;
}
.slider-container {
  width: 100%;
  padding: 8px 4px;
  box-sizing: border-box;
}
.slider-container .ant-slider {
  margin: 0;
}
.slider-container .ant-slider-rail {
  background-color: #e8e8e8;
}
.slider-container .ant-slider-track {
  background-color: @primary-blue;
}
.slider-container .ant-slider-handle {
  border-color: @primary-blue;
}
.mode-tip {
  margin-top: 8px;
  padding: 6px 10px;
  background: rgba(24, 144, 255, 0.05);
  border-radius: 4px;
  font-size: 12px;
  color: @primary-blue;
}
.mode-tip .anticon {
  margin-right: 4px;
}
.tip-text {
  margin-top: 12px;
  padding: 8px 12px;
  background: rgba(24, 144, 255, 0.05);
  border-radius: 4px;
  font-size: 12px;
  color: @primary-blue;
}
.tip-text .anticon {
  margin-right: 4px;
}
.result-section {
  margin-top: 16px;
}
.result-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 600;
  color: @primary-blue;
  border-bottom: 1px solid #f0f0f0;
}
.stats-row {
  margin-bottom: 16px;
}
.stat-box {
  padding: 16px;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  background: #fff;
  text-align: center;
  transition: all 0.2s ease;

  .stat-icon {
    font-size: 24px;
    margin-bottom: 8px;
  }
  .stat-value {
    font-size: 28px;
    font-weight: 700;
    line-height: 1.2;
  }
  .stat-label {
    font-size: 13px;
    color: @text-color-muted;
    margin-top: 4px;
  }
}
.stat-box.clickable {
  cursor: pointer;
  &:hover {
    box-shadow: 0 2px 8px rgba(0,0,0,0.12);
    transform: translateY(-2px);
  }
  &.active {
    box-shadow: 0 2px 12px rgba(24, 144, 255, 0.3);
    transform: translateY(-2px);
  }
}
.stat-total.active { border-color: #1890ff; }
.stat-auto.active { border-color: #52c41a; }
.stat-pending.active { border-color: #faad14; }
.stat-cross.active { border-color: #fa8c16; }
.stat-same.active { border-color: #1890ff; }
.stat-total .stat-icon { color: #1890ff; }
.stat-total .stat-value { color: #1890ff; }
.stat-auto .stat-icon { color: #52c41a; }
.stat-auto .stat-value { color: #52c41a; }
.stat-pending .stat-icon { color: #faad14; }
.stat-pending .stat-value { color: #faad14; }
.stat-cross .stat-icon { color: #fa8c16; }
.stat-cross .stat-value { color: #fa8c16; }
.stat-same .stat-icon { color: #1890ff; }
.stat-same .stat-value { color: #1890ff; }

.detail-list {
  margin-top: 16px;
}
.detail-count {
  font-size: 12px;
  color: @text-color-muted;
  font-weight: normal;
  margin-left: 4px;
}
.table-name-cell {
  font-weight: 600;
  font-size: 13px;
}
.cross-tablespace-row {
  background-color: rgba(250, 140, 22, 0.04) !important;
}
.glow-button {
  background: linear-gradient(135deg, @brand-primary, @accent-purple) !important;
  border: none !important;
  box-shadow: 0 0 20px rgba(67, 97, 238, 0.4);
}
</style>
