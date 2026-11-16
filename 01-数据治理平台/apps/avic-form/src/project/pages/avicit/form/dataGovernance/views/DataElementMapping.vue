<!--
  数据元-字段映射（DE-03）
  左栏：数据元选择器 + 列表 → 右栏：字段列表，含合规状态高亮
-->
<template>
  <div class="data-element-mapping">
    <a-row :gutter="16">
      <!-- 左侧：数据元选择器 + 列表 -->
      <a-col :span="10">
        <a-card title="数据元列表" :bordered="false" size="small">
          <div class="mapping-toolbar" style="margin-bottom: 12px;">
            <a-input-search
              v-model="searchKeyword"
              placeholder="搜索数据元"
              style="width: 200px;"
              @search="onSearch"
            />
          </div>
          <a-table
            :columns="deColumns"
            :data-source="filteredDeList"
            :loading="loading"
            :pagination="false"
            row-key="id"
            size="small"
            :show-header="false"
            :scroll="{ y: 400 }"
            :row-class-name="function(record) { return record.elementCode === selectedElementCode ? 'de-row-selected' : '' }"
            :customRow="function(record) { return { on: { click: function() { onSelectElement(record) } } } }"
          >
            <template slot="info" slot-scope="text, record">
              <div>
                <span style="font-weight: bold;">{{ record.chName }}</span>
                <span style="color: #999; margin-left: 8px;">{{ record.elementCode }}</span>
                <br />
                <span style="font-size: 12px; color: #999;">{{ record.dataType }} {{ record.dataFormat }}</span>
              </div>
            </template>
          </a-table>
        </a-card>
      </a-col>

      <!-- 右侧：字段列表 -->
      <a-col :span="14">
        <a-card :title="selectedElement ? '映射字段 — ' + selectedElement.chName + ' (' + selectedElement.elementCode + ')' : '映射字段'" :bordered="false" size="small">
          <template slot="extra">
            <a-button type="primary" size="small" icon="thunderbolt" :disabled="!selectedElement" @click="handleBatchMapping">
              批量映射
            </a-button>
          </template>

          <a-empty v-if="!selectedElement" description="请从左侧选择一个数据元" />

          <a-table
            v-if="selectedElement"
            :columns="mappingColumns"
            :data-source="selectedMappings"
            :loading="mappingLoading"
            :pagination="false"
            row-key="id"
            size="small"
            :scroll="{ x: 900 }"
            :row-class-name="function(record) { return record.complianceStatus === '不一致' ? 'mapping-row-noncompliant' : '' }"
          >
            <template slot="complianceStatus" slot-scope="text">
              <a-tag :color="text === '一致' ? 'green' : 'red'">{{ text }}</a-tag>
            </template>
            <template slot="complianceDetail" slot-scope="text">
              <span :style="{ color: text ? '#ff4d4f' : '', fontWeight: text ? 'bold' : '' }">
                {{ text || '-' }}
              </span>
            </template>
          </a-table>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script>
import dataElementService from '@projectPages/avicit/form/dataGovernance/data/dataElementService'
import dataElementMappingService from '@projectPages/avicit/form/dataGovernance/data/dataElementMappingService'

export default {
  name: 'DataElementMapping',
  data: function() {
    return {
      loading: true,
      mappingLoading: false,
      searchKeyword: '',
      dataElementList: [],
      selectedElementCode: '',
      selectedElement: null,
      selectedMappings: []
    }
  },
  computed: {
    deColumns: function() {
      return [
        { title: 'info', key: 'info', scopedSlots: { customRender: 'info' } }
      ]
    },
    filteredDeList: function() {
      var self = this
      var list = this.dataElementList
      if (self.searchKeyword) {
        var kw = self.searchKeyword.toLowerCase()
        list = list.filter(function(item) {
          return (item.elementCode || '').toLowerCase().indexOf(kw) !== -1 ||
                 (item.chName || '').toLowerCase().indexOf(kw) !== -1
        })
      }
      return list
    },
    mappingColumns: function() {
      return [
        { title: '字段锚点', dataIndex: 'anchorKey', key: 'anchorKey', width: 220, ellipsis: true },
        { title: '表名', dataIndex: 'tableName', key: 'tableName', width: 150 },
        { title: '表空间', dataIndex: 'tablespaceName', key: 'tablespaceName', width: 120 },
        { title: '字段名', dataIndex: 'columnName', key: 'columnName', width: 130 },
        { title: '字段类型', dataIndex: 'fieldType', key: 'fieldType', width: 90 },
        { title: '字段长度', dataIndex: 'fieldLength', key: 'fieldLength', width: 80 },
        { title: '合规状态', dataIndex: 'complianceStatus', key: 'complianceStatus', scopedSlots: { customRender: 'complianceStatus' }, width: 90 },
        { title: '差异说明', dataIndex: 'complianceDetail', key: 'complianceDetail', scopedSlots: { customRender: 'complianceDetail' }, ellipsis: true }
      ]
    }
  },
  mounted: function() {
    this.loadData()
  },
  methods: {
    loadData: async function() {
      var self = this
      self.loading = true
      try {
        var res = await dataElementService.getList({ pageNum: 1, pageSize: 500 })
        self.dataElementList = res.data || []
      } catch (e) {
        self.dataElementList = []
      }
      self.loading = false
    },
    loadMappings: async function(elementCode) {
      var self = this
      self.mappingLoading = true
      try {
        var res = await dataElementMappingService.getList({ elementCode: elementCode, pageNum: 1, pageSize: 500 })
        self.selectedMappings = res.data || []
      } catch (e) {
        self.selectedMappings = []
      }
      self.mappingLoading = false
    },
    onSearch: function() {
      // searchKeyword 变化时自动过滤
    },
    onSelectElement: function(record) {
      this.selectedElementCode = record.elementCode
      this.selectedElement = record
      this.loadMappings(record.elementCode)
    },
    handleBatchMapping: async function() {
      var self = this
      if (!self.selectedElement) {
        this.$message.warning('请先选择数据元')
        return
      }
      self.mappingLoading = true
      try {
        var res = await dataElementMappingService.batchMap(self.selectedElement.elementCode, self.selectedElement.chName)
        var created = (res && res.data) || 0
        this.$message.success((res && res.message) || ('批量映射完成，新增 ' + created + ' 条映射'))
      } catch (e) {
        // 错误已由 request 拦截器统一提示
      }
      await self.loadMappings(self.selectedElement.elementCode)
    }
  }
}
</script>

<style scoped>
.data-element-mapping {
  padding: 0;
}
.mapping-toolbar {
  margin-bottom: 0;
}
.de-row-selected {
  background-color: #e6f7ff !important;
}
.de-row-selected td {
  background-color: #e6f7ff !important;
}
.mapping-row-noncompliant td {
  color: #ff4d4f;
}
</style>
