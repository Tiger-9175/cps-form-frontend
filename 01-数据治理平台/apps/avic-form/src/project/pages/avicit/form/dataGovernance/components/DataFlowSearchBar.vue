<!--
  数据流向图搜索栏组件
  功能：
    1. 提供表名搜索输入框（支持300ms防抖）
    2. 提供「表空间」「数仓分层」「数据架构」三个独立维度筛选下拉框
    3. 提供跨空间边筛选开关
    4. 提供孤立节点显示/隐藏开关
    5. 所有筛选操作通过事件向外通知
--><template>
  <!-- 搜索栏容器 -->
  <div class="dataflow-search-bar">
    <a-input-search
      v-model="localKeyword"
      placeholder="搜索表名..."
      style="width: 200px;"
      @search="onSearch"
    />
    <span class="filter-label">视图：</span>
    <a-radio-group v-model="localClusterMode" size="small" button-style="solid" @change="onClusterModeChange($event.target.value)">
      <a-radio-button v-for="opt in clusterOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-radio-button>
    </a-radio-group>
    <!-- 表空间维度 -->
    <span class="filter-label">表空间：</span>
    <a-select
      v-model="localSelectedTablespaces"
      mode="multiple"
      :max-tag-count="2"
      placeholder="全部表空间"
      style="min-width: 160px; max-width: 260px;"
      size="small"
      allow-clear
      @change="onTablespaceChange"
    >
      <a-select-option v-for="c in tablespaces" :key="c.name" :value="c.name">{{ c.name }}</a-select-option>
    </a-select>
    <!-- 数仓分层维度 -->
    <span class="filter-label">数仓分层：</span>
    <a-select
      v-model="localSelectedLayers"
      mode="multiple"
      :max-tag-count="2"
      placeholder="全部分层"
      style="min-width: 150px; max-width: 240px;"
      size="small"
      allow-clear
      @change="onLayerChange"
    >
      <a-select-option v-for="lt in layerTypes" :key="lt" :value="lt">
        <a-tag :color="getLayerColor(lt)" size="small">{{ lt }}</a-tag>
      </a-select-option>
    </a-select>
    <!-- 业务域维度 -->
    <span class="filter-label">数据架构：</span>
    <a-select
      v-model="localSelectedDomains"
      mode="multiple"
      :max-tag-count="2"
      placeholder="全数据架构"
      style="min-width: 150px; max-width: 240px;"
      size="small"
      allow-clear
      @change="onDomainChange"
    >
      <a-select-option v-for="d in domains" :key="d" :value="d">{{ d }}</a-select-option>
    </a-select>
    <span class="filter-label">边：</span>
    <a-switch v-model="localCrossSpace" size="small" @change="onCrossSpaceChange" />
    <span class="filter-label" :style="{ color: localCrossSpace ? '#1890ff' : '' }">{{ localCrossSpace ? '仅跨空间' : '全部' }}</span>
    <span class="filter-label">孤立节点：</span>
    <a-switch v-model="localOrphan" size="small" @change="onOrphanChange" />
    <span class="filter-label" :style="{ color: localOrphan ? '#52c41a' : '#8c8c8c' }">{{ localOrphan ? '显示' : '隐藏' }}</span>
  </div>
</template>
<script>
export default {
  name: 'DataFlowSearchBar',
  /**
   * 组件属性
   * @param {String} searchKeyword       - 搜索关键词
   * @param {Array} tablespaces          - 表空间分类列表（[{name,index}]）
   * @param {Array} selectedTablespaces  - 已选中的表空间
   * @param {Array} layerTypes           - 数仓分层选项列表
   * @param {Array} selectedLayers       - 已选中的数仓分层
   * @param {Array} domains              - 业务域选项列表
   * @param {Array} selectedDomains      - 已选中的业务域
   * @param {Boolean} showCrossSpace     - 是否只显示跨空间边
   * @param {Boolean} showOrphan         - 是否显示孤立节点
   */
  props: {
    searchKeyword: { type: String, default: '' },
    tablespaces: { type: Array, default: () => [] },
    selectedTablespaces: { type: Array, default: () => [] },
    layerTypes: { type: Array, default: () => [] },
    selectedLayers: { type: Array, default: () => [] },
    domains: { type: Array, default: () => [] },
    selectedDomains: { type: Array, default: () => [] },
    showCrossSpace: { type: Boolean, default: false },
    showOrphan: { type: Boolean, default: false },
    clusterMode: { type: String, default: 'tablespace' },
    clusterOptions: { type: Array, default: () => ([
      { value: 'tablespace', label: '按表空间' },
      { value: 'layer', label: '按数仓分层' },
      { value: 'domain', label: '按数据架构' }
    ]) }
  },
  data() {
    return {
      localKeyword: this.searchKeyword || '',
      localSelectedTablespaces: Array.isArray(this.selectedTablespaces) ? [...this.selectedTablespaces] : [],
      localSelectedLayers: Array.isArray(this.selectedLayers) ? [...this.selectedLayers] : [],
      localSelectedDomains: Array.isArray(this.selectedDomains) ? [...this.selectedDomains] : [],
      localCrossSpace: this.showCrossSpace || false,
      localOrphan: this.showOrphan || true,
      localClusterMode: this.clusterMode || 'tablespace',
      _searchTimer: null
    }
  },
  watch: {
    localKeyword(val) {
      clearTimeout(this._searchTimer)
      this._searchTimer = setTimeout(() => {
        this.$emit('search', val || '')
      }, 300)
    },
    searchKeyword(val) { this.localKeyword = val || '' },
    selectedTablespaces(val) { this.localSelectedTablespaces = Array.isArray(val) ? [...val] : [] },
    selectedLayers(val) { this.localSelectedLayers = Array.isArray(val) ? [...val] : [] },
    selectedDomains(val) { this.localSelectedDomains = Array.isArray(val) ? [...val] : [] },
    showCrossSpace(val) { this.localCrossSpace = val },
    showOrphan(val) { this.localOrphan = val },
    clusterMode(val) { this.localClusterMode = val || 'tablespace' }
  },
  beforeDestroy() {
    clearTimeout(this._searchTimer)
  },
  methods: {
    onSearch(val) {
      this.$emit('search', val || '')
    },
    onTablespaceChange(selected) {
      this.$emit('filter-tablespaces', Array.isArray(selected) ? [...selected] : [])
    },
    onLayerChange(selected) {
      this.$emit('filter-layers', Array.isArray(selected) ? [...selected] : [])
    },
    onDomainChange(selected) {
      this.$emit('filter-domains', Array.isArray(selected) ? [...selected] : [])
    },
    onCrossSpaceChange(flag) {
      this.$emit('toggle-cross-space', flag)
    },
    onOrphanChange(flag) {
      this.$emit('toggle-orphan', flag)
    },
    onClusterModeChange(mode) { this.$emit('cluster-mode-change', mode) },
    getLayerColor(layerType) {
      const map = { ODS: '#1890ff', DWD: '#13c2c2', DWS: '#722ed1', DIM: '#2f54eb', ADS: '#fa8c16' }
      return map[layerType] || '#8c8c8c'
    }
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';

.dataflow-search-bar {
  display: flex;
  align-items: center;
  gap: @space-sm;
  padding: 10px 14px;
  background: @bg-color;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  box-shadow: @shadow-sm;
  flex-wrap: wrap;
}
.filter-label {
  font-size: @font-size-sm;
  color: @text-color-secondary;
  white-space: nowrap;
}
</style>