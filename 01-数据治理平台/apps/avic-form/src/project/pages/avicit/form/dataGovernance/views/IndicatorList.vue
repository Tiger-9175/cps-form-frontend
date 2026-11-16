<!--
  指标目录管理（IM-01/IM-02/IM-06/IM-08）
  功能：按业务主题域分类展示指标列表，支持新建、编辑、变更审批、导入导出
-->
<template>
  <div class="indicator-list-view">
    <!-- 操作按钮栏 -->
    <div class="toolbar">
      <a-button type="primary" @click="showAddModal">
        <a-icon type="plus" /> 新建指标
      </a-button>
      <a-button style="margin-left: 8px" @click="handleApproval">
        <a-icon type="audit" /> 变更审批
      </a-button>
      <a-dropdown style="margin-left: 8px">
        <a-menu slot="overlay" @click="handleExport">
          <a-menu-item key="excel">导出 Excel</a-menu-item>
          <a-menu-item key="csv">导出 CSV</a-menu-item>
        </a-menu>
        <a-button>
          <a-icon type="export" /> 导出 <a-icon type="down" />
        </a-button>
      </a-dropdown>
      <a-button style="margin-left: 8px" @click="handleImport">
        <a-icon type="import" /> 导入
      </a-button>
      <a-input-search
        v-model="searchKeyword"
        placeholder="搜索指标编码/名称..."
        style="width: 260px; margin-left: 16px"
        allow-clear
        @search="handleSearch"
      />
    </div>

    <!-- 主体：左侧分类树 + 右侧指标列表 -->
    <div class="content-body" style="margin-top: 12px">
      <div class="domain-tree-panel">
        <div class="panel-header">
          <span class="panel-title">业务主题域</span>
        </div>
        <a-tree
          :tree-data="domainTree"
          :default-expand-all="true"
          :selected-keys="selectedDomainKeys"
          @select="handleDomainSelect"
        >
          <template slot="title" slot-scope="{ title }">
            <span class="tree-node-title">{{ title }}</span>
          </template>
        </a-tree>
      </div>

      <div class="indicator-list-panel">
        <a-spin :spinning="loading">
          <a-table
            :columns="columns"
            :data-source="filteredIndicators"
            :pagination="pagination"
            :row-key="record => record.indicatorCode"
            size="middle"
            @change="handleTableChange"
          >
            <!-- 指标编码列 -->
            <template slot="indicatorCode" slot-scope="text, record">
              <span :style="{ fontWeight: record.level === '一级' ? 'bold' : 'normal' }">
                {{ text }}
              </span>
              <span v-if="record.level === '衍生'" style="color: #999; font-size: 12px; margin-left: 4px;">
                ({{ record.sourceIndicator }})
              </span>
            </template>
            <!-- 统计周期 -->
            <template slot="statisticsCycle" slot-scope="text">
              <a-tag :color="cycleColor(text)">{{ text }}</a-tag>
            </template>
            <!-- 完整度 -->
            <template slot="completeness" slot-scope="text">
              <a-progress
                :percent="text"
                :size="'small'"
                :stroke-color="completenessColor(text)"
                style="width: 100px"
              />
            </template>
            <!-- 状态 -->
            <template slot="status" slot-scope="text">
              <a-badge :status="statusBadge(text)" :text="text" />
            </template>
            <!-- 操作 -->
            <template slot="action" slot-scope="text, record">
              <a @click="handleEdit(record)">编辑</a>
              <a-divider type="vertical" />
              <a @click="handleDetail(record)">详情</a>
              <a-divider type="vertical" />
              <a-popconfirm title="确定停用该指标吗？" @confirm="handleDisable(record)" ok-text="确定" cancel-text="取消">
                <a style="color: #ff4d4f">停用</a>
              </a-popconfirm>
            </template>
          </a-table>
        </a-spin>
      </div>
    </div>

    <!-- 新建/编辑指标弹窗 -->
    <a-modal
      :title="isEdit ? '编辑指标' : '新建指标'"
      :visible="modalVisible"
      :confirm-loading="submitting"
      @ok="handleSubmit"
      @cancel="modalVisible = false"
      width="640px"
    >
      <a-form-model :model="form" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-model-item label="指标编码" required>
          <a-input v-model="form.indicatorCode" placeholder="如 IND_FIN_001" :disabled="isEdit" />
        </a-form-model-item>
        <a-form-model-item label="指标名称" required>
          <a-input v-model="form.indicatorName" placeholder="如 营收总额" />
        </a-form-model-item>
        <a-form-model-item label="业务定义">
          <a-textarea v-model="form.bizDefinition" placeholder="描述该指标的业务含义" :rows="3" />
        </a-form-model-item>
        <a-form-model-item label="统计周期" required>
          <a-select v-model="form.statisticsCycle" placeholder="请选择统计周期">
            <a-select-option value="日">日</a-select-option>
            <a-select-option value="周">周</a-select-option>
            <a-select-option value="月">月</a-select-option>
            <a-select-option value="季">季</a-select-option>
            <a-select-option value="年">年</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="计量单位" required>
          <a-input v-model="form.unit" placeholder="如 元、人、%" />
        </a-form-model-item>
        <a-form-model-item label="数据类型">
          <a-select v-model="form.dataType" placeholder="请选择数据类型">
            <a-select-option value="数值">数值</a-select-option>
            <a-select-option value="百分比">百分比</a-select-option>
            <a-select-option value="整数">整数</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="精度">
          <a-input-number v-model="form.precision" :min="0" :max="6" style="width: 100%" placeholder="小数位数" />
        </a-form-model-item>
        <a-form-model-item label="责任人">
          <a-input v-model="form.owner" placeholder="责任人姓名" />
        </a-form-model-item>
        <a-form-model-item label="数据来源">
          <a-input v-model="form.dataSource" placeholder="如 财务报表系统" />
        </a-form-model-item>
        <a-form-model-item label="数据架构">
          <a-select v-model="form.domain" placeholder="请选择数据架构">
            <a-select-option v-for="d in domainList" :key="d" :value="d">{{ d }}</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="指标分级">
          <a-select v-model="form.level" placeholder="请选择指标分级">
            <a-select-option value="一级">一级</a-select-option>
            <a-select-option value="二级">二级</a-select-option>
            <a-select-option value="衍生">衍生</a-select-option>
          </a-select>
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import { loadStaticData } from '@projectPages/avicit/form/dataGovernance/mock'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import businessDomainService from '@projectPages/avicit/form/dataGovernance/data/businessDomainService'

export default {
  name: 'IndicatorList',
  data() {
    return {
      loading: true,
      indicators: [],
      allIndicators: [],
      searchKeyword: '',
      selectedDomain: '',
      selectedDomainKeys: [],
      domainList: [],
      domainTree: [],
      pagination: { current: 1, pageSize: 10, total: 0 },
      modalVisible: false,
      isEdit: false,
      submitting: false,
      form: this.getEmptyForm(),
      columns: [
        { title: '指标编码', dataIndex: 'indicatorCode', key: 'indicatorCode', scopedSlots: { customRender: 'indicatorCode' }, width: 160 },
        { title: '指标名称', dataIndex: 'indicatorName', key: 'indicatorName', width: 140 },
        { title: '统计周期', dataIndex: 'statisticsCycle', key: 'statisticsCycle', scopedSlots: { customRender: 'statisticsCycle' }, width: 90 },
        { title: '计量单位', dataIndex: 'unit', key: 'unit', width: 80 },
        { title: '数据类型', dataIndex: 'dataType', key: 'dataType', width: 80 },
        { title: '责任人', dataIndex: 'owner', key: 'owner', width: 90 },
        { title: '完整度', dataIndex: 'completeness', key: 'completeness', scopedSlots: { customRender: 'completeness' }, width: 130 },
        { title: '状态', dataIndex: 'status', key: 'status', scopedSlots: { customRender: 'status' }, width: 90 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 180 }
      ]
    }
  },
  computed: {
    filteredIndicators() {
      var list = this.indicators || []
      if (this.selectedDomain) {
        var sd = String(this.selectedDomain)
        list = list.filter(function(i) {
          var d = String(i.domain || '')
          // 精确匹配 或 选中域是所选叶子路径的最后一段（如 生产制造域/MES制造执行 都能匹配到顶层 生产制造域 的指标）
          return d === sd || (sd.indexOf(' / ') >= 0 && sd.indexOf(d + ' / ') === 0) || (d.indexOf(' / ') >= 0 && d.indexOf(sd + ' / ') === 0)
        }.bind(this))
      }
      if (this.searchKeyword) {
        var kw = String(this.searchKeyword || '').toLowerCase()
        list = list.filter(function(i) {
          return (String(i.indicatorCode || '').toLowerCase().indexOf(kw) >= 0) ||
                 (String(i.indicatorName || '').toLowerCase().indexOf(kw) >= 0)
        })
      }
      this.pagination = this.pagination || { current: 1, pageSize: 10, total: 0 }
      this.pagination.total = list.length
      var pageSize = parseInt(this.pagination.pageSize) || 10
      var current = parseInt(this.pagination.current) || 1
      var start = (current - 1) * pageSize
      return list.slice(start, start + pageSize)
    }
  },
  mounted() {
    this.loadDomainTree()
    loadStaticData(this, 'IndicatorList')
  },
  methods: {
    async loadDomainTree() {
      try {
        const tree = await businessDomainService.getTree()
        this.domainTree = this._buildTree(tree)
        this.domainList = this._flattenNames(tree)
      } catch (e) {
        console.error('加载数据架构失败:', e)
      }
    },
    _buildTree(nodes) {
      var self = this
      return nodes.map(function(n) {
        return {
          key: n.name,
          title: n.name,
          scopedSlots: { title: 'title' },
          children: n.children && n.children.length ? self._buildTree(n.children) : []
        }
      })
    },
    _flattenNames(nodes, prefix) {
      // 统一收敛到 businessDomainService.flattenNames（与指标口径页同一实现）
      return businessDomainService.flattenNames(nodes, prefix)
    },
    getEmptyForm() {
      return {
        indicatorCode: '', indicatorName: '', bizDefinition: '',
        statisticsCycle: undefined, unit: '', dataType: undefined,
        precision: 0, owner: '', dataSource: '', domain: '', level: '二级'
      }
    },
    cycleColor(cycle) {
      var map = { '日': 'blue', '周': 'green', '月': 'orange', '季': 'purple', '年': 'red' }
      return map[cycle] || 'default'
    },
    completenessColor(val) {
      if (val >= 80) return '#52c41a'
      if (val >= 60) return '#faad14'
      return '#ff4d4f'
    },
    statusBadge(status) {
      if (status === '已发布') return 'success'
      if (status === '草稿') return 'processing'
      return 'default'
    },
    handleDomainSelect(keys) {
      if (keys && keys.length > 0) {
        this.selectedDomain = keys[0]
        this.selectedDomainKeys = keys.slice()
      } else {
        this.selectedDomain = ''
        this.selectedDomainKeys = []
      }
      this.pagination = this.pagination || { current: 1, pageSize: 10, total: 0 }
      this.pagination.current = 1
    },
    handleSearch() {
      this.pagination = this.pagination || { current: 1, pageSize: 10, total: 0 }
      this.pagination.current = 1
    },
    handleTableChange(pagination) {
      this.pagination = this.pagination || { current: 1, pageSize: 10, total: 0 }
      this.pagination.current = (pagination && pagination.current) ? pagination.current : 1
      this.pagination.pageSize = (pagination && pagination.pageSize) ? pagination.pageSize : 10
    },
    showAddModal() {
      this.isEdit = false
      this.form = this.getEmptyForm()
      this.modalVisible = true
    },
    handleEdit(record) {
      this.isEdit = true
      this.form = Object.assign({}, record)
      this.modalVisible = true
    },
    handleDetail(record) {
      this.$message.info('查看指标详情: ' + record.indicatorName)
    },
    handleSubmit() {
      var form = this.form || {}
      if (!form.indicatorCode || !form.indicatorName || !form.statisticsCycle || !form.unit) {
        this.$message.warning('请填写必填项（指标编码、指标名称、统计周期、计量单位）')
        return
      }
      // 生产模式：指标接口尚未接入，不能伪造“保存成功”（原实现只改内存并提示成功）
      if (!USE_MOCK_DATA) {
        this.$message.warning('指标接口尚未接入，当前操作不会保存')
        return
      }
      this.submitting = true
      var self = this
      setTimeout(function() {
        if (!self.indicators) self.indicators = []
        if (self.isEdit) {
          var idx = self.indicators.findIndex(function(i) { return i && i.indicatorCode === self.form.indicatorCode })
          if (idx >= 0) {
            Object.assign(self.indicators[idx], self.form)
          }
          self.$message.success('指标更新成功（模拟）')
        } else {
          self.indicators.push(Object.assign({}, self.form, {
            completeness: 100,
            status: '草稿'
          }))
          self.$message.success('指标创建成功（模拟）')
        }
        self.modalVisible = false
        self.submitting = false
        self.pagination = self.pagination || { current: 1, pageSize: 10, total: 0 }
        self.pagination.total = self.indicators.length
      }, 300)
    },
    handleDisable(record) {
      if (!USE_MOCK_DATA) {
        this.$message.warning('指标接口尚未接入，当前操作不会保存')
        return
      }
      record.status = '已停用'
      this.$message.success('指标已停用')
    },
    handleApproval() {
      this.$message.info('变更审批功能（模拟）')
    },
    handleExport(e) {
      this.$message.success('导出 ' + e.key.toUpperCase() + ' 文件（模拟）')
    },
    handleImport() {
      this.$message.info('导入功能（模拟）')
    }
  }
}
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0;
}
.content-body {
  display: flex;
  gap: 16px;
}
.domain-tree-panel {
  width: 200px;
  min-width: 200px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 8px;
}
.domain-tree-panel .panel-header {
  font-weight: 600;
  padding: 8px 4px;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 8px;
}
.indicator-list-panel {
  flex: 1;
  min-width: 0;
}
.tree-node-title {
  font-size: 13px;
}
</style>
