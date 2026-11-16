<template>
<div class="api-builder-view"><!-- 我的 API 列表 -->
  <a-card title="我的 API" size="small" style="margin-top:12px;" v-if="myApiList.length || showMyList">
    <vxe-table :data="myApiList" size="small" max-height="400" width="100%" show-overflow="title">
      <vxe-column field="apiName" title="API 名称" min-width="180" />
      <vxe-column field="apiPath" title="路径" min-width="200" />
      <vxe-column field="status" title="状态" width="90">
      <template #default="{ row }">
        <a-tag :color="statusColor(row.status)">{{ statusText(row.status) }}</a-tag>
      </template>
      </vxe-column>
      <vxe-column field="totalCalls" title="调用次数" width="90" />
      <vxe-column field="lastCallTime" title="最后调用" width="140" />
      <vxe-column title="操作" width="220" fixed="right">
      <template #default="{ row }">
      <a @click="editApi(row)">编辑</a>
      <a-divider type="vertical" />
      <a @click="openTest(row)" v-if="row.status === 'PENDING' || row.status === 'REJECTED' || row.status === 'PUBLISHED'">测试</a>
      <a-divider type="vertical" v-if="row.status === 'PENDING' || row.status === 'REJECTED'" />
      <a @click="submitApi(row)" v-if="row.status === 'PENDING' || row.status === 'REJECTED'" class="text-primary">提交</a>
      </template>
      </vxe-column>
      </vxe-table>
      </a-card>
      <!-- 新建/编辑 API 弹窗 -->
      <a-modal :visible="showCreateModal" title="新建 API" width="960px" @cancel="showCreateModal = false" :footer="null">
      <a-form :label-col="{ span: 4 }" :wrapper-col="{ span: 20 }">
      <a-form-item label="API 名称"><a-input v-model="form.apiName" placeholder="如：订单查询接口" /></a-form-item>
      <a-form-item label="API 路径"><a-input v-model="form.apiPath" placeholder="如：/order/query" /></a-form-item>
      <a-form-item label="描述"><a-textarea v-model="form.description" :rows="2" /></a-form-item>
      <a-form-item label="模式">
      <a-radio-group v-model="form.apiMode">
      <a-radio value="VIEW">单表/视图</a-radio>
      <a-radio value="MULTI_TABLE">多表 JOIN</a-radio>
      </a-radio-group>
      </a-form-item>
      <a-form-item label="表空间"><a-input v-model="form.tablespaceName" placeholder="如：CPS_BIZ" /></a-form-item>
      <a-form-item label="主表"><a-input v-model="form.tableName" placeholder="如：ORDER_MAIN" @blur="loadColumns" /></a-form-item>
      <!-- 字段选择 -->
      <a-form-item label="选择字段" v-if="columnList.length">
      <a-checkbox-group v-model="selectedColumns">
      <a-row v-for="col in columnList" :key="col.COLUMN_NAME" style="margin-bottom:4px;">
      <a-checkbox :value="col.COLUMN_NAME">
      {{ col.COLUMN_NAME }}
      <span style="color:#999;font-size:12px;">({{ col.DATA_TYPE }})</span>
      <span v-if="col.COMMENTS" style="color:#666;font-size:12px;">{{ col.COMMENTS }}</span>
      </a-checkbox>
      </a-row>
      </a-checkbox-group>
      </a-form-item>
      <!-- 关联表（多表模式） -->
      <a-form-item label="关联表" v-if="form.apiMode === 'MULTI_TABLE' && relations.length">
      <a-checkbox-group v-model="selectedRelations">
      <div v-for="rel in relations" :key="rel.parentTable + rel.parentColumn" style="margin-bottom:4px;">
      <a-checkbox :value="rel.parentTable">
      {{ rel.parentTable }} (通过 {{ rel.childColumn }}={{ rel.parentColumn }}, {{ rel.relationType }}, {{ Math.round((rel.confidence || 0) * 100) }}%)
      </a-checkbox>
      </div>
      </a-checkbox-group>
      </a-form-item>
      <!-- 查询参数 -->
      <a-form-item label="查询参数" v-if="selectedColumns.length">
      <div v-for="col in selectedColumns" :key="col">
      <a-checkbox :checked="paramChecked(col)" @change="toggleParam(col)">
      {{ col }} 可作为查询参数
      </a-checkbox>
      </div>
      </a-form-item>
      <a-form-item label="分页大小"><a-input-number v-model="form.pageSize" :min="10" :max="500" /></a-form-item>
      </a-form>
      <div style="text-align:right;">
      <a-button @click="showCreateModal = false">取消</a-button>
      <a-button type="primary" @click="saveApi" :loading="saving" style="margin-left:8px;">保存</a-button>
      </div>
      </a-modal>
      <!-- 测试弹窗（Postman 风格） -->
      <a-modal :visible="showTestModal" :title="'测试: ' + testApiName" width="800px" @cancel="showTestModal = false" :footer="null">
      <div v-if="testResult">
      <div style="margin-bottom:8px;">
      <a-tag :color="testResult.statusCode === 200 ? 'green' : 'red'">
      {{ testResult.statusCode }}
      </a-tag>
      <span style="margin-left:8px;color:#999;">{{ testResult.responseMs }}ms</span>
      </div>
      <a-textarea :value="formatJson(testResult.body)" :rows="15" readonly style="font-family:monospace;background:#f5f5f5;" />
      </div>
      <div v-else>
      <a-button type="primary" @click="runTest" :loading="testing">&#9654; 发送请求</a-button>
      </div>
      </a-modal>
    </div>
</template>

<script>
import { post, get, put } from '../utils/request'

export default {
  name: 'ApiBuilderView',
  components: { },
  data: function () {
    return {
      myApiList: [],
      listLoading: false,
      showMyList: false,
      showCreateModal: false,
      showTestModal: false,
      form: { apiName: '', apiPath: '', description: '', apiMode: 'VIEW', tableName: '', tablespaceName: '', pageSize: 50 },
      columnList: [],
      selectedColumns: [],
      relations: [],
      selectedRelations: [],
      queryParams: [],
      saving: false,
      editingId: null,
      testApiId: null,
      testApiName: '',
      testResult: null,
      testing: false
    }
  },
  mounted: function () {
    this.loadMyApis()
  },
  methods: {
    loadMyApis: function () {
      var self = this
      self.showMyList = true
      self.listLoading = true
      get('/api-config/mine').then(function (r) {
        self.myApiList = r.data || []
      }).catch(function () {
        self.myApiList = []
      }).then(function () {
        self.listLoading = false
      })
    },
    loadColumns: function () {
      var self = this
      if (!self.form.tableName) return
      // 使用 /schema/table/{tableName} 获取列（SchemaBrowserController）
      get('/schema/table/' + encodeURIComponent(self.form.tableName)).then(function(r) {
        self.columnList = (r.data && r.data.columns) || []
      }).catch(function() { self.columnList = [] })
      // /lineage/approved-relations-enhanced 后端不存在，使用 relation 模块获取已通过关系
      import('../data/relationService').then(function(relationModule) {
        var rs = relationModule.default
        rs.getApprovedRelations().then(function(approved) {
          self.relations = (approved || []).filter(function(rel) {
            return rel.childTable === self.form.tableName
          })
        }).catch(function() { self.relations = [] })
      })
    },
    paramChecked: function (col) {
      var self = this
      for (var i = 0; i < self.queryParams.length; i++) {
        if (self.queryParams[i].col === col) return true
      }
      return false
    },
    toggleParam: function (col) {
      var self = this
      var idx = -1
      for (var i = 0; i < self.queryParams.length; i++) {
        if (self.queryParams[i].col === col) { idx = i; break }
      }
      if (idx >= 0) {
        self.queryParams.splice(idx, 1)
      } else {
        self.queryParams.push({ col: col, param: col.toLowerCase().replace(/_/g, ''), op: 'EQ', type: 'string', required: false })
      }
    },
    saveApi: function () {
      var self = this
      self.saving = true
      var body = {
        apiName: self.form.apiName,
        apiPath: self.form.apiPath,
        description: self.form.description,
        apiMode: self.form.apiMode,
        tableName: self.form.tableName,
        tablespaceName: self.form.tablespaceName,
        selectedColumns: JSON.stringify(self.selectedColumns),
        joinConfig: JSON.stringify(self.selectedRelations),
        queryParams: JSON.stringify(self.queryParams),
        pageSize: self.form.pageSize
      }
      var promise = self.editingId ? put('/api-config/' + self.editingId, body) : post('/api-config', body)
      promise.then(function (r) {
        if (r.success) {
          self.$message.success('保存成功')
          self.showCreateModal = false
          self.loadMyApis()
          self.resetForm()
        } else {
          self.$message.error(r.message || '保存失败')
        }
      }).catch(function () {
        self.$message.error('保存失败')
      }).then(function () {
        self.saving = false
      })
    },
    editApi: function (row) {
      var self = this
      self.editingId = row.id
      self.form.apiName = row.apiName || ''
      self.form.apiPath = row.apiPath || ''
      self.form.description = row.description || ''
      self.form.apiMode = row.apiMode || 'VIEW'
      self.form.tableName = row.tableName || ''
      self.form.tablespaceName = row.tablespaceName || ''
      self.form.pageSize = row.pageSize || 50
      self.showCreateModal = true
      self.loadColumns()
    },
    submitApi: function (row) {
      var self = this
      post('/api-config/' + row.id + '/submit').then(function (r) {
        if (r.success) {
          self.$message.success('已提交审批')
          self.loadMyApis()
        } else {
          self.$message.error(r.message)
        }
      })
    },
    openTest: function (row) {
      this.testApiId = row.id
      this.testApiName = row.apiPath
      this.testResult = null
      this.showTestModal = true
    },
    runTest: function () {
      var self = this
      self.testing = true
      post('/api-config/' + self.testApiId + '/test', {}).then(function (r) {
        self.testResult = { statusCode: 200, responseMs: r.responseMs || 45, body: r }
      }).catch(function (e) {
        self.testResult = { statusCode: 500, responseMs: 0, body: { error: e.message || '请求失败' } }
      }).then(function () {
        self.testing = false
      })
    },
    resetForm: function () {
      var self = this
      self.form = { apiName: '', apiPath: '', description: '', apiMode: 'VIEW', tableName: '', tablespaceName: '', pageSize: 50 }
      self.selectedColumns = []
      self.selectedRelations = []
      self.relations = []
      self.columnList = []
      self.queryParams = []
      self.editingId = null
    },
    statusColor: function (s) {
      if (s === 'PUBLISHED') return 'green'
      if (s === 'PENDING') return 'orange'
      if (s === 'APPROVED') return 'blue'
      if (s === 'REJECTED') return 'red'
      return 'default'
    },
    statusText: function (s) {
      if (s === 'PUBLISHED') return '运行中'
      if (s === 'PENDING') return '待审批'
      if (s === 'APPROVED') return '已批准'
      if (s === 'REJECTED') return '已拒绝'
      if (s === 'DEPRECATED') return '已停用'
      return s
    },
    formatJson: function (obj) {
      try {
        return JSON.stringify(obj, null, 2)
      } catch (e) {
        return String(obj)
      }
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.api-builder-view {
  padding: 0;

  .text-primary {
    color: @brand-primary;
  }
}
</style>
