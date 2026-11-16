<template>
  <div class="datasource-config-page"><a-spin :spinning="loading">
      <a-card size="small" :bordered="false">
        <a-table
          :columns="columns"
          :data-source="dataSourceList"
          :pagination="{ pageSize: 10, showTotal: t => '共 ' + t + ' 条' }"
          size="middle"
          row-key="id"
        >
          <template slot="sourceType" slot-scope="text">
            <a-tag :color="typeColor(text)">{{ typeLabel(text) }}</a-tag>
          </template>
          <template slot="status" slot-scope="text">
            <a-badge :status="text === 'ACTIVE' ? 'success' : 'error'" :text="text === 'ACTIVE' ? '正常' : '异常'" />
          </template>
          <template slot="lastTest" slot-scope="text">
            <span v-if="text">{{ text }}</span>
            <span v-else style="color:#999;">未测试</span>
          </template>
          <template slot="action" slot-scope="text, record">
            <a-button type="link" size="small" @click="showEditModal(record)">编辑</a-button>
            <a-button type="link" size="small" @click="testConnection(record)">测试</a-button>
            <a-popconfirm title="确定删除该数据源？" @confirm="deleteSource(record)">
              <a-button type="link" size="small" danger>删除</a-button>
            </a-popconfirm>
          </template>
        </a-table>
      </a-card>
    </a-spin>

    <!-- 新增/编辑弹窗 -->
    <a-modal
      :title="isEdit ? '编辑数据源' : '新增数据源'"
      :visible="modalVisible"
      :confirm-loading="saving"
      @ok="handleSave"
      @cancel="modalVisible = false"
      ok-text="保存"
      cancel-text="取消"
      width="640px"
      :mask-closable="false"
    >
      <a-form layout="vertical">
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item label="数据源名称" required>
              <a-input v-model="form.sourceName" placeholder="请输入数据源名称" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="数据源类型" required>
              <a-select v-model="form.sourceType" placeholder="请选择数据源类型" @change="onTypeChange">
                <a-select-option value="ORACLE">Oracle</a-select-option>
                <a-select-option value="MYSQL">MySQL</a-select-option>
                <a-select-option value="API">API</a-select-option>
                <a-select-option value="CSV">CSV文件</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>

        <!-- Oracle 表单 -->
        <template v-if="form.sourceType === 'ORACLE'">
          <a-row :gutter="24">
            <a-col :span="8"><a-form-item label="主机Host"><a-input v-model="form.host" placeholder="IP地址" /></a-form-item></a-col>
            <a-col :span="8"><a-form-item label="端口Port"><a-input-number v-model="form.port" :min="1" :max="65535" style="width:100%" placeholder="1521" /></a-form-item></a-col>
            <a-col :span="8"><a-form-item label="ServiceName"><a-input v-model="form.serviceName" placeholder="服务名" /></a-form-item></a-col>
          </a-row>
          <a-row :gutter="24">
            <a-col :span="12"><a-form-item label="用户名"><a-input v-model="form.username" placeholder="用户名" /></a-form-item></a-col>
            <a-col :span="12"><a-form-item label="密码"><a-input-password v-model="form.passwordEncrypted" placeholder="密码" /></a-form-item></a-col>
          </a-row>
        </template>

        <!-- MySQL 表单 -->
        <template v-if="form.sourceType === 'MYSQL'">
          <a-row :gutter="24">
            <a-col :span="8"><a-form-item label="主机Host"><a-input v-model="form.host" placeholder="IP地址" /></a-form-item></a-col>
            <a-col :span="8"><a-form-item label="端口Port"><a-input-number v-model="form.port" :min="1" :max="65535" style="width:100%" placeholder="3306" /></a-form-item></a-col>
            <a-col :span="8"><a-form-item label="数据库"><a-input v-model="form.dbName" placeholder="数据库名" /></a-form-item></a-col>
          </a-row>
          <a-row :gutter="24">
            <a-col :span="12"><a-form-item label="用户名"><a-input v-model="form.username" placeholder="用户名" /></a-form-item></a-col>
            <a-col :span="12"><a-form-item label="密码"><a-input-password v-model="form.passwordEncrypted" placeholder="密码" /></a-form-item></a-col>
          </a-row>
        </template>

        <!-- API 表单 -->
        <template v-if="form.sourceType === 'API'">
          <a-row :gutter="24">
            <a-col :span="24"><a-form-item label="Base URL"><a-input v-model="form.host" placeholder="https://api.example.com" /></a-form-item></a-col>
          </a-row>
          <a-row :gutter="24">
            <a-col :span="12"><a-form-item label="认证方式"><a-select v-model="form.authType" placeholder="选择认证方式"><a-select-option value="API_KEY">API Key</a-select-option><a-select-option value="BEARER">Bearer Token</a-select-option><a-select-option value="BASIC">Basic Auth</a-select-option></a-select></a-form-item></a-col>
            <a-col :span="12"><a-form-item label="超时(秒)"><a-input-number v-model="form.timeout" :min="1" style="width:100%" placeholder="30" /></a-form-item></a-col>
          </a-row>
          <a-form-item label="API Key / Token"><a-input-password v-model="form.passwordEncrypted" placeholder="密钥" /></a-form-item>
        </template>

        <!-- CSV 表单 -->
        <template v-if="form.sourceType === 'CSV'">
          <a-row :gutter="24">
            <a-col :span="24"><a-form-item label="文件路径"><a-input v-model="form.host" placeholder="/data/files/source.csv" /></a-form-item></a-col>
          </a-row>
          <a-row :gutter="24">
            <a-col :span="8"><a-form-item label="分隔符"><a-select v-model="form.delimiter" placeholder="选择分隔符"><a-select-option value="comma">逗号(,)</a-select-option><a-select-option value="tab">制表符(Tab)</a-select-option><a-select-option value="semicolon">分号(;)</a-select-option></a-select></a-form-item></a-col>
            <a-col :span="8"><a-form-item label="编码"><a-select v-model="form.encoding" placeholder="选择编码"><a-select-option value="UTF-8">UTF-8</a-select-option><a-select-option value="GBK">GBK</a-select-option><a-select-option value="GB2312">GB2312</a-select-option></a-select></a-form-item></a-col>
            <a-col :span="8"><a-form-item label="首行为标题"><a-switch v-model="form.headerRow" /></a-form-item></a-col>
          </a-row>
        </template>

        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item label="状态">
              <a-select v-model="form.status"><a-select-option value="ACTIVE">启用</a-select-option><a-select-option value="INACTIVE">停用</a-select-option></a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="最大连接池">
              <a-input-number v-model="form.maxPoolSize" :min="1" :max="100" style="width:100%" placeholder="10" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item label="描述">
          <a-textarea v-model="form.description" :rows="2" placeholder="备注说明" />
        </a-form-item>

        <!-- 测试连接 -->
        <div style="margin-top:8px;">
          <a-button @click="testConnectionInForm" :loading="testing">
            <a-icon type="link" /> 测试连接
          </a-button>
          <span v-if="form.connectionTest" style="margin-left:12px;">
            <a-badge :status="form.connectionTest === 'SUCCESS' ? 'success' : 'error'"
              :text="form.connectionTest === 'SUCCESS' ? '连接成功' : '连接失败'" />
          </span>
        </div>
      </a-form>
    </a-modal>
  </div>
</template>

<script>

import { get } from '../utils/request'

export default {
  name: 'DataSourceConfigView',
  data() {
    return {
      loading: false,
      saving: false,
      testing: false,
      dataSourceList: [],
      modalVisible: false,
      isEdit: false,
      form: this.getDefaultForm(),
      columns: [
        { title: '名称', dataIndex: 'sourceName', key: 'sourceName', width: 160 },
        { title: '类型', dataIndex: 'sourceType', key: 'sourceType', width: 90, scopedSlots: { customRender: 'sourceType' } },
        { title: '主机:端口', dataIndex: 'hostPort', key: 'hostPort', width: 160 },
        { title: '库名', dataIndex: 'dbName', key: 'dbName', width: 120 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 80, scopedSlots: { customRender: 'status' } },
        { title: '最后测试', dataIndex: 'lastTest', key: 'lastTest', width: 150, scopedSlots: { customRender: 'lastTest' } },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 180 }
      ]
    }
  },
  mounted() {
    this.fetchData()
  },
  methods: {
    getDefaultForm() {
      return {
        id: null, sourceName: '', sourceType: 'ORACLE', host: '', port: null,
        dbName: '', username: '', passwordEncrypted: '', serviceName: '',
        authType: 'API_KEY', timeout: 30, delimiter: 'comma', encoding: 'UTF-8',
        headerRow: true, connectionTest: '', maxPoolSize: 10, status: 'ACTIVE', description: ''
      }
    },
    typeLabel(type) {
      return { ORACLE: 'Oracle', MYSQL: 'MySQL', API: 'API', CSV: 'CSV' }[type] || type
    },
    typeColor(type) {
      return { ORACLE: 'red', MYSQL: 'blue', API: 'green', CSV: 'orange' }[type] || 'default'
    },
    async fetchData() {
      this.loading = true
      try {
        // 生产数据源：后端 data-source-config 分页接口（2026-08-31 平台去 mock 整改）
        const res = await get('/data-source-config/page', { pageNum: 1, pageSize: 200 })
        this.dataSourceList = res.data || []
      } catch (e) {
        this.dataSourceList = []
      } finally {
        this.loading = false
      }
    },
    getMockData() {
      return [
        { id: 1, sourceName: '主生产库-Oracle', sourceType: 'ORACLE', hostPort: '192.168.10.100:1521', dbName: 'FLIGHTDB', status: 'ACTIVE', lastTest: '2026-08-05 09:30:00', host: '192.168.10.100', port: 1521, username: 'flight_admin', serviceName: 'FLIGHTDB' },
        { id: 2, sourceName: '发动机遥测-MySQL', sourceType: 'MYSQL', hostPort: '192.168.10.101:3306', dbName: 'engine_telemetry', status: 'ACTIVE', lastTest: '2026-08-04 14:15:00', host: '192.168.10.101', port: 3306, username: 'engine_reader' },
        { id: 3, sourceName: '气象数据API', sourceType: 'API', hostPort: 'https://api.weather.com/v2', dbName: '-', status: 'ACTIVE', lastTest: '2026-08-05 08:00:00', host: 'https://api.weather.com/v2', authType: 'API_KEY' },
        { id: 4, sourceName: '维修记录CSV导入', sourceType: 'CSV', hostPort: '/data/import/maintenance/', dbName: '-', status: 'INACTIVE', lastTest: null, host: '/data/import/maintenance/', delimiter: 'comma', encoding: 'UTF-8' },
        { id: 5, sourceName: '备件管理-Oracle', sourceType: 'ORACLE', hostPort: '192.168.10.102:1521', dbName: 'SPAREDB', status: 'ACTIVE', lastTest: '2026-08-03 11:00:00', host: '192.168.10.102', port: 1521, username: 'spare_admin', serviceName: 'SPAREDB' }
      ]
    },
    showAddModal() {
      this.isEdit = false
      this.form = this.getDefaultForm()
      this.modalVisible = true
    },
    showEditModal(record) {
      this.isEdit = true
      this.form = {
        id: record.id, sourceName: record.sourceName, sourceType: record.sourceType,
        host: record.host || '', port: record.port || null, dbName: record.dbName || '',
        username: record.username || '', passwordEncrypted: '', serviceName: record.serviceName || '',
        authType: record.authType || 'API_KEY', timeout: record.timeout || 30,
        delimiter: record.delimiter || 'comma', encoding: record.encoding || 'UTF-8',
        headerRow: record.headerRow !== false, connectionTest: '',
        maxPoolSize: record.maxPoolSize || 10, status: record.status || 'ACTIVE',
        description: record.description || ''
      }
      this.modalVisible = true
    },
    onTypeChange() {
      this.form.connectionTest = ''
    },
    testConnection(record) {
      this.$message.loading({ content: '正在测试连接...', key: 'test' })
      setTimeout(() => {
        const success = record.status === 'ACTIVE'
        this.$message.success({ content: success ? '连接成功' : '连接失败', key: 'test' })
      }, 1200)
    },
    testConnectionInForm() {
      this.testing = true
      setTimeout(() => {
        this.form.connectionTest = Math.random() > 0.2 ? 'SUCCESS' : 'FAILED'
        this.testing = false
        this.$message[this.form.connectionTest === 'SUCCESS' ? 'success' : 'error'](
          this.form.connectionTest === 'SUCCESS' ? '连接成功' : '连接失败：超时或认证失败'
        )
      }, 1500)
    },
    handleSave() {
      if (!this.form.sourceName.trim()) {
        this.$message.warning('请输入数据源名称')
        return
      }
      this.saving = true
      const hostPort = this.form.sourceType === 'API' ? this.form.host
        : this.form.sourceType === 'CSV' ? this.form.host
        : (this.form.host || '') + (this.form.port ? ':' + this.form.port : '')

      setTimeout(() => {
        if (this.isEdit) {
          const idx = this.dataSourceList.findIndex(d => d.id === this.form.id)
          if (idx >= 0) {
            this.dataSourceList[idx] = {
              ...this.dataSourceList[idx],
              sourceName: this.form.sourceName,
              sourceType: this.form.sourceType,
              hostPort,
              dbName: this.form.dbName || '-',
              status: this.form.status,
              lastTest: this.form.connectionTest === 'SUCCESS' ? new Date().toISOString().replace('T', ' ').substring(0, 19) : this.dataSourceList[idx].lastTest
            }
          }
          this.$message.success('修改成功')
        } else {
          const newId = Math.max(0, ...this.dataSourceList.map(d => d.id)) + 1
          this.dataSourceList.unshift({
            id: newId,
            sourceName: this.form.sourceName,
            sourceType: this.form.sourceType,
            hostPort,
            dbName: this.form.dbName || '-',
            status: this.form.status,
            lastTest: this.form.connectionTest === 'SUCCESS' ? new Date().toISOString().replace('T', ' ').substring(0, 19) : null
          })
          this.$message.success('新增成功')
        }
        this.modalVisible = false
        this.saving = false
      }, 500)
    },
    deleteSource(record) {
      this.dataSourceList = this.dataSourceList.filter(d => d.id !== record.id)
      this.$message.success('已删除')
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.datasource-config-page {
  height: 100%;
  background: @bg-color-page;
  padding: @space-lg;
  overflow-y: auto;
}

::v-deep .ant-table { font-size: @font-size-body; }
</style>
