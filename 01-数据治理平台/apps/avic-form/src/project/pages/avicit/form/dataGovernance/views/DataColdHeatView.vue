<!--
  冷热数据识别（AO-05）
  - 热/温/冷/僵尸资产统计 + 筛选 + 列表
  - 批量归档/下线操作
  - 存储节省预估
-->
<template>
  <div class="data-cold-heat-page"><a-spin :spinning="loading">
      <!-- 统计卡片 -->
      <a-row :gutter="16" style="margin-bottom:16px">
        <a-col :span="6">
          <a-card :bordered="false" class="stat-card stat-card--red">
            <a-statistic title="热数据资产数" :value="stats.hot" :value-style="{ color: '#EF4444' }">
              <template #prefix><a-icon type="fire" /></template>
              <template #suffix>个</template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="stat-card stat-card--orange">
            <a-statistic title="温数据资产数" :value="stats.warm" :value-style="{ color: '#F59E0B' }">
              <template #prefix><a-icon type="clock-circle" /></template>
              <template #suffix>个</template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="stat-card stat-card--cyan">
            <a-statistic title="冷数据资产数" :value="stats.cold" :value-style="{ color: '#06B6D4' }">
              <template #prefix><a-icon type="inbox" /></template>
              <template #suffix>个</template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="stat-card stat-card--gray">
            <a-statistic title="僵尸资产数" :value="stats.zombie" :value-style="{ color: '#9CA3AF' }">
              <template #prefix><a-icon type="stop" /></template>
              <template #suffix>个</template>
            </a-statistic>
          </a-card>
        </a-col>
      </a-row>

      <!-- 存储节省预估 -->
      <a-card :bordered="false" size="small" class="save-card" style="margin-bottom:16px">
        <a-row :gutter="32" type="flex" align="middle">
          <a-col :span="6">
            <a-statistic title="当前总存储量" :value="saveEstimate.current" suffix="GB"
              :value-style="{ color: '#EF4444', fontSize: '24px' }" />
          </a-col>
          <a-col :span="6">
            <a-statistic title="归档后存储量" :value="saveEstimate.afterArchive" suffix="GB"
              :value-style="{ color: '#059669', fontSize: '24px' }" />
          </a-col>
          <a-col :span="6">
            <a-statistic title="预计节省" :value="saveEstimate.saved" suffix="GB"
              :value-style="{ color: '#2563EB', fontSize: '24px' }">
              <template #prefix>
                <span style="font-size:16px;color:#8B5CF6">{{ saveEstimate.savePercent }}%</span>
              </template>
            </a-statistic>
          </a-col>
          <a-col :span="6" style="text-align:right">
            <a-space>
              <a-button type="primary" :disabled="selectedRowKeys.length === 0" @click="handleBatchArchive">
                批量归档
              </a-button>
              <a-button type="danger" :disabled="selectedRowKeys.length === 0" @click="handleBatchOffline">
                批量下线
              </a-button>
            </a-space>
          </a-col>
        </a-row>
      </a-card>

      <!-- 筛选区 -->
      <a-card :bordered="false" size="small" class="filter-card" style="margin-bottom:16px">
        <a-row :gutter="16" type="flex" align="middle">
          <a-col>
            <span class="filter-label">数据分层：</span>
            <a-select v-model="filters.layer" placeholder="全部" allowClear style="width:140px" @change="onFilterChange">
              <a-select-option value="热">热数据</a-select-option>
              <a-select-option value="温">温数据</a-select-option>
              <a-select-option value="冷">冷数据</a-select-option>
              <a-select-option value="僵尸">僵尸数据</a-select-option>
            </a-select>
          </a-col>
          <a-col>
            <span class="filter-label">表空间：</span>
            <a-select v-model="filters.tablespace" placeholder="全部" allowClear style="width:180px" @change="onFilterChange">
              <a-select-option v-for="ts in tablespaceList" :key="ts" :value="ts">{{ ts }}</a-select-option>
            </a-select>
          </a-col>
          <a-col>
            <a-button @click="handleReset">重置</a-button>
          </a-col>
          <a-col flex="auto" style="text-align:right">
            <span class="result-count">共 {{ filteredList.length }} 条记录</span>
          </a-col>
        </a-row>
      </a-card>

      <!-- 冷热资产列表 -->
      <a-card :bordered="false" size="small" class="table-card">
        <a-table
          :row-selection="{ selectedRowKeys, onChange: onSelectChange }"
          :columns="columns"
          :data-source="pagedList"
          :pagination="{ current: pageNum, pageSize: pageSize, total: filteredList.length, showTotal: t => '共 ' + t + ' 条', showSizeChanger: true, pageSizeOptions: ['10','20','50'], onChange: onPageChange, onShowSizeChange: onSizeChange }"
          size="middle"
          row-key="id"
        >
          <template slot="layer" slot-scope="text">
            <a-tag :color="getLayerColor(text)">{{ text === '热' ? '热数据' : text === '温' ? '温数据' : text === '冷' ? '冷数据' : '僵尸数据' }}</a-tag>
          </template>
          <template slot="storageSize" slot-scope="text">
            {{ formatStorage(text) }}
          </template>
          <template slot="suggestion" slot-scope="text">
            <a-tag :color="getSuggestionColor(text)">{{ text }}</a-tag>
          </template>
          <template slot="action" slot-scope="text, record">
            <a-button type="link" size="small" @click="handleArchive(record)">归档</a-button>
            <a-button type="link" size="small" style="color:#EF4444" @click="handleOffline(record)">下线</a-button>
            <a-button type="link" size="small" @click="handleIgnore(record)">忽略</a-button>
          </template>
        </a-table>
      </a-card>
    </a-spin>

    <!-- 确认弹窗 -->
    <a-modal
      :title="confirmModal.title"
      :visible="confirmModal.visible"
      :confirm-loading="confirmModal.loading"
      @ok="handleConfirmOk"
      @cancel="confirmModal.visible = false"
    >
      <p>{{ confirmModal.content }}</p>
    </a-modal>
  </div>
</template>

<script>

export default {
  name: 'DataColdHeatView',
  data() {
    return {
      loading: true,
      coldHeatList: [],
      stats: { hot: 0, warm: 0, cold: 0, zombie: 0 },
      saveEstimate: { current: 0, afterArchive: 0, saved: 0, savePercent: '0.0' },
      filters: { layer: undefined, tablespace: undefined },
      pageNum: 1,
      pageSize: 10,
      selectedRowKeys: [],
      confirmModal: { visible: false, title: '', content: '', loading: false, targetRecords: [], action: '' },
      columns: [
        { title: '表名', dataIndex: 'tableName', key: 'tableName', ellipsis: true },
        { title: '所属系统', dataIndex: 'systemName', key: 'systemName', width: 120 },
        { title: '存储量', dataIndex: 'storageSize', key: 'storageSize', width: 100, scopedSlots: { customRender: 'storageSize' } },
        { title: '最近访问时间', dataIndex: 'lastAccessTime', key: 'lastAccessTime', width: 140 },
        { title: '访问频率', dataIndex: 'accessFreq', key: 'accessFreq', width: 100 },
        { title: '数据分层', dataIndex: 'layer', key: 'layer', width: 90, scopedSlots: { customRender: 'layer' } },
        { title: '建议操作', dataIndex: 'suggestion', key: 'suggestion', width: 90, scopedSlots: { customRender: 'suggestion' } },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 180 }
      ]
    }
  },
  computed: {
    filteredList() {
      var list = this.coldHeatList
      if (this.filters.layer) {
        list = list.filter(function(l) { return l.layer === this.filters.layer }.bind(this))
      }
      if (this.filters.tablespace) {
        list = list.filter(function(l) { return l.systemName === this.filters.tablespace }.bind(this))
      }
      return list
    },
    pagedList() {
      var start = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(start, start + this.pageSize)
    },
    tablespaceList() {
      var set = {}
      this.coldHeatList.forEach(function(item) { set[item.systemName] = true })
      return Object.keys(set)
    }
  },
  mounted() {
    this.calcStats()
  },
  methods: {
    calcStats() {
      var hot = 0, warm = 0, cold = 0, zombie = 0
      this.coldHeatList.forEach(function(item) {
        if (item.layer === '热') hot++
        else if (item.layer === '温') warm++
        else if (item.layer === '冷') cold++
        else zombie++
      })
      this.stats = { hot: hot, warm: warm, cold: cold, zombie: zombie }
    },
    formatStorage(size) {
      if (!size && size !== 0) return '-'
      if (size >= 1024) return (size / 1024).toFixed(1) + ' TB'
      return size + ' GB'
    },
    getLayerColor(layer) {
      var map = { '热': 'red', '温': 'orange', '冷': 'cyan', '僵尸': 'default' }
      return map[layer] || 'default'
    },
    getSuggestionColor(suggestion) {
      var map = { '保持': 'green', '监控': 'blue', '归档建议': 'orange', '下线建议': 'red' }
      return map[suggestion] || 'default'
    },
    onFilterChange() { this.pageNum = 1 },
    handleReset() {
      this.filters = { layer: undefined, tablespace: undefined }
      this.pageNum = 1
    },
    onPageChange(page) { this.pageNum = page },
    onSizeChange(current, size) { this.pageNum = 1; this.pageSize = size },
    onSelectChange(keys) { this.selectedRowKeys = keys },
    handleArchive(record) {
      this.confirmModal = {
        visible: true, title: '确认归档', content: '确定归档资产 "' + record.tableName + '" 吗？归档后数据将移入低成本存储。',
        loading: false, targetRecords: [record], action: 'archive'
      }
    },
    handleOffline(record) {
      this.confirmModal = {
        visible: true, title: '确认下线', content: '确定下线资产 "' + record.tableName + '" 吗？下线后数据将不再提供访问。',
        loading: false, targetRecords: [record], action: 'offline'
      }
    },
    handleIgnore(record) {
      this.$message.info('已忽略资产 "' + record.tableName + '"')
    },
    handleBatchArchive() {
      var records = this.coldHeatList.filter(function(r) { return this.selectedRowKeys.indexOf(r.id) >= 0 }.bind(this))
      if (!records.length) return
      this.confirmModal = {
        visible: true, title: '批量归档', content: '确定批量归档 ' + records.length + ' 个资产吗？',
        loading: false, targetRecords: records, action: 'batchArchive'
      }
    },
    handleBatchOffline() {
      var records = this.coldHeatList.filter(function(r) { return this.selectedRowKeys.indexOf(r.id) >= 0 }.bind(this))
      if (!records.length) return
      this.confirmModal = {
        visible: true, title: '批量下线', content: '确定批量下线 ' + records.length + ' 个资产吗？',
        loading: false, targetRecords: records, action: 'batchOffline'
      }
    },
    handleConfirmOk() {
      var self = this
      self.confirmModal.loading = true
      setTimeout(function() {
        self.confirmModal.loading = false
        self.confirmModal.visible = false
        self.$message.success('操作成功')
        self.selectedRowKeys = []
      }, 800)
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.data-cold-heat-page {
  padding: 0;
}
.stat-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}
.save-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
  border-left: 4px solid @brand-primary;
}
.filter-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}
.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}
.filter-label {
  font-size: 13px;
  color: @text-color-secondary;
}
.result-count {
  font-size: 13px;
  color: @text-color-secondary;
}
</style>
