<!--
  MDM 分发配置面板
  功能：管理域的分发配置（API/Webhook/File），支持 CRUD + 测试连接 + 查看日志
  @since 2026-08-04
-->
<template>
  <a-drawer
    :visible="visible"
    title="分发配置管理"
    placement="right"
    width="900"
    @close="handleClose"
  >
    <template v-if="domain">
      <a-alert type="info" showIcon style="margin-bottom: 16px">
        <template slot="message">为「{{ domain.domainName || domain.DOMAIN_NAME }}」配置分发目标</template>
        <template slot="description">
          支持三种分发方式：API 推送、Webhook 回调、文件导出。记录生效时自动触发分发。
        </template>
      </a-alert>

      <div style="margin-bottom: 12px">
        <a-button type="primary" size="small" icon="plus" @click="showConfigModal()">新增配置</a-button>
        <a-button size="small" icon="reload" @click="loadConfigs" style="margin-left: 8px">刷新</a-button>
      </div>

      <a-table
        :columns="configColumns"
        :data-source="configs"
        row-key="id"
        :loading="loading"
        :pagination="false"
        size="small"
        style="margin-bottom: 24px"
      >
        <template slot="targetType" slot-scope="text">
          <a-tag :color="typeColor(text)">{{ typeText(text) }}</a-tag>
        </template>
        <template slot="autoSync" slot-scope="text">
          <a-tag :color="text === 1 ? 'green' : ''">{{ text === 1 ? '自动' : '手动' }}</a-tag>
        </template>
        <template slot="enabled" slot-scope="text">
          <a-tag :color="text === 1 ? 'green' : ''">{{ text === 1 ? '启用' : '停用' }}</a-tag>
        </template>
        <template slot="action" slot-scope="text, record">
          <a-button type="link" size="small" @click="testConnection(record)" :loading="record._testing">测试</a-button>
          <a-button type="link" size="small" @click="showLogModal(record)">日志</a-button>
          <a-button type="link" size="small" @click="showConfigModal(record)">编辑</a-button>
          <a-popconfirm title="确定删除？" @confirm="handleDelete(record)">
            <a-button type="link" size="small" style="color: #f5222d">删除</a-button>
          </a-popconfirm>
        </template>
      </a-table>
    </template>

    <!-- 新增/编辑配置弹窗 -->
    <a-modal
      :visible="configModalVisible"
      :title="isEdit ? '编辑分发配置' : '新增分发配置'"
      width="640px"
      @ok="handleSubmit"
      @cancel="configModalVisible = false"
      :confirmLoading="submitting"
    >
      <a-form-model :model="configForm" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-model-item label="目标名称" required>
          <a-input v-model="configForm.targetName" placeholder="如：ERP 客户主数据同步" />
        </a-form-model-item>
        <a-form-model-item label="分发方式" required>
          <a-radio-group v-model="configForm.targetType" @change="onTypeChange">
            <a-radio value="API">API 推送</a-radio>
            <a-radio value="WEBHOOK">Webhook 回调</a-radio>
            <a-radio value="FILE">文件导出</a-radio>
          </a-radio-group>
        </a-form-model-item>

        <template v-if="configForm.targetType === 'API' || configForm.targetType === 'WEBHOOK'">
          <a-form-model-item label="目标 URL" required>
            <a-input v-model="configForm.targetUrl" placeholder="https://api.example.com/mdm/sync" />
          </a-form-model-item>
          <a-form-model-item label="HTTP 方法">
            <a-radio-group v-model="configForm.httpMethod">
              <a-radio value="POST">POST</a-radio>
              <a-radio value="PUT">PUT</a-radio>
              <a-radio value="PATCH">PATCH</a-radio>
            </a-radio-group>
          </a-form-model-item>
          <a-form-model-item label="请求头">
            <a-textarea
              v-model="configForm.headersJson"
              :rows="2"
              placeholder='{"Content-Type":"application/json","X-API-Key":"xxx"}'
              style="font-family: monospace"
            />
          </a-form-model-item>
          <a-form-model-item label="认证方式">
            <a-select v-model="configForm.authType" allowClear placeholder="选择认证方式">
              <a-select-option value="NONE">无</a-select-option>
              <a-select-option value="BASIC">Basic Auth</a-select-option>
              <a-select-option value="BEARER">Bearer Token</a-select-option>
              <a-select-option value="API_KEY">API Key</a-select-option>
            </a-select>
          </a-form-model-item>
          <a-form-model-item v-if="configForm.authType && configForm.authType !== 'NONE'" label="认证配置">
            <a-textarea
              v-model="configForm.authConfig"
              :rows="2"
              :placeholder="authPlaceholder"
              style="font-family: monospace"
            />
          </a-form-model-item>
        </template>

        <template v-if="configForm.targetType === 'FILE'">
          <a-form-model-item label="文件格式" required>
            <a-select v-model="configForm.fileFormat">
              <a-select-option value="CSV">CSV</a-select-option>
              <a-select-option value="JSON">JSON</a-select-option>
              <a-select-option value="EXCEL">Excel</a-select-option>
            </a-select>
          </a-form-model-item>
          <a-form-model-item label="文件路径" required>
            <a-input v-model="configForm.filePath" placeholder="/data/mdm/export/customer_" />
            <div style="font-size: 12px; color: #999">文件名会自动追加时间戳后缀</div>
          </a-form-model-item>
        </template>

        <a-form-model-item label="自动同步">
          <a-switch v-model="configForm.autoSync" :checked-value="1" :un-checked-value="0" />
          <span style="margin-left: 8px; color: #999">开启后记录生效时自动分发</span>
        </a-form-model-item>
        <a-form-model-item label="状态">
          <a-radio-group v-model="configForm.enabled">
            <a-radio :value="1">启用</a-radio>
            <a-radio :value="0">停用</a-radio>
          </a-radio-group>
        </a-form-model-item>
      </a-form-model>
    </a-modal>

    <!-- 分发日志弹窗 -->
    <a-modal
      :visible="logModalVisible"
      title="分发日志"
      width="800px"
      :footer="null"
      @cancel="logModalVisible = false"
    >
      <a-table
        :columns="logColumns"
        :data-source="distLogs"
        row-key="id"
        :loading="logLoading"
        :pagination="{ pageSize: 5 }"
        size="small"
      >
        <template slot="status" slot-scope="text">
          <a-tag :color="text === 'SUCCESS' ? 'green' : (text === 'FAILED' ? 'red' : 'orange')">{{ text }}</a-tag>
        </template>
        <template slot="action" slot-scope="text, record">
          <a-button
            v-if="record.status === 'FAILED'"
            type="link"
            size="small"
            @click="retryLog(record)"
            :loading="record._retrying"
          >重发</a-button>
        </template>
      </a-table>
    </a-modal>
  </a-drawer>
</template>

<script>
import { mdmService } from '../data/mdmService'

export default {
  name: 'MdmDistributionPanel',
  props: {
    visible: { type: Boolean, default: false },
    domain: { type: Object, default: null }
  },
  data() {
    return {
      loading: false,
      submitting: false,
      logLoading: false,
      configs: [],
      distLogs: [],
      configModalVisible: false,
      logModalVisible: false,
      isEdit: false,
      configForm: {
        id: null, domainId: null,
        targetName: '', targetType: 'API',
        targetUrl: '', httpMethod: 'POST',
        headersJson: '{"Content-Type":"application/json"}',
        authType: 'NONE', authConfig: '',
        fileFormat: 'CSV', filePath: '',
        autoSync: 0, enabled: 1
      },
      configColumns: [
        { title: '目标名称', dataIndex: 'targetName', key: 'targetName', width: 160 },
        { title: '类型', dataIndex: 'targetType', key: 'targetType', width: 100, scopedSlots: { customRender: 'targetType' } },
        { title: '目标/路径', dataIndex: 'targetUrl', key: 'targetUrl', ellipsis: true, customRender: (t, r) => t || r.filePath },
        { title: '同步', dataIndex: 'autoSync', key: 'autoSync', width: 70, scopedSlots: { customRender: 'autoSync' } },
        { title: '状态', dataIndex: 'enabled', key: 'enabled', width: 70, scopedSlots: { customRender: 'enabled' } },
        { title: '操作', key: 'action', width: 220, scopedSlots: { customRender: 'action' } }
      ],
      logColumns: [
        { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 160 },
        { title: '记录ID', dataIndex: 'recordId', key: 'recordId', width: 80 },
        { title: '动作', dataIndex: 'action', key: 'action', width: 80 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 80, scopedSlots: { customRender: 'status' } },
        { title: '响应码', dataIndex: 'responseCode', key: 'responseCode', width: 80 },
        { title: '错误信息', dataIndex: 'errorMsg', key: 'errorMsg', ellipsis: true },
        { title: '操作', key: 'action', width: 80, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    authPlaceholder() {
      const t = this.configForm.authType
      if (t === 'BASIC') return '{"username":"xxx","password":"xxx"}'
      if (t === 'BEARER') return '{"token":"xxx"}'
      if (t === 'API_KEY') return '{"headerName":"X-API-Key","apiKey":"xxx"}'
      return ''
    }
  },
  watch: {
    visible(val) {
      if (val && this.domain) {
        this.loadConfigs()
      }
    }
  },
  methods: {
    async loadConfigs() {
      this.loading = true
      try {
        const domainId = this.domain.id || this.domain.ID
        this.configs = await mdmService.getDistConfigs(domainId)
      } catch (e) {
        this.$message.error('加载分发配置失败')
        this.configs = []
      } finally {
        this.loading = false
      }
    },

    showConfigModal(record) {
      if (record) {
        this.isEdit = true
        this.configForm = { ...record }
      } else {
        this.isEdit = false
        this.configForm = {
          id: null,
          domainId: this.domain.id || this.domain.ID,
          targetName: '', targetType: 'API',
          targetUrl: '', httpMethod: 'POST',
          headersJson: '{"Content-Type":"application/json"}',
          authType: 'NONE', authConfig: '',
          fileFormat: 'CSV', filePath: '',
          autoSync: 0, enabled: 1
        }
      }
      this.configModalVisible = true
    },

    onTypeChange() {
      // 切换类型时清空无关字段
    },

    async handleSubmit() {
      if (!this.configForm.targetName) {
        this.$message.warning('请输入目标名称')
        return
      }
      this.configForm.domainId = this.domain.id || this.domain.ID
      this.submitting = true
      try {
        if (this.isEdit) {
          await mdmService.updateDistConfig(this.configForm.id, this.configForm)
          this.$message.success('更新成功')
        } else {
          await mdmService.createDistConfig(this.configForm)
          this.$message.success('创建成功')
        }
        this.configModalVisible = false
        this.loadConfigs()
      } catch (e) {
        this.$message.error('保存失败：' + (e.message || ''))
      } finally {
        this.submitting = false
      }
    },

    async handleDelete(record) {
      try {
        await mdmService.deleteDistConfig(record.id)
        this.$message.success('删除成功')
        this.loadConfigs()
      } catch (e) {
        this.$message.error('删除失败')
      }
    },

    async testConnection(record) {
      this.$set(record, '_testing', true)
      try {
        const result = await mdmService.testDistConnection(record.id)
        if (result.success) {
          this.$message.success('连接测试成功')
        } else {
          this.$message.error('连接失败：' + (result.error || ''))
        }
      } catch (e) {
        this.$message.error('测试失败：' + (e.message || ''))
      } finally {
        this.$set(record, '_testing', false)
      }
    },

    async showLogModal(record) {
      this.logModalVisible = true
      this.logLoading = true
      try {
        this.distLogs = await mdmService.getDistLogs(record.id, null)
      } catch (e) {
        this.distLogs = []
      } finally {
        this.logLoading = false
      }
    },

    async retryLog(record) {
      this.$set(record, '_retrying', true)
      try {
        await mdmService.retryDistLog(record.id)
        this.$message.success('重发请求已提交')
        // 刷新日志
        const configId = record.configId
        this.distLogs = await mdmService.getDistLogs(configId, null)
      } catch (e) {
        this.$message.error('重发失败：' + (e.message || ''))
      } finally {
        this.$set(record, '_retrying', false)
      }
    },

    typeText(type) {
      const map = { API: 'API 推送', WEBHOOK: 'Webhook', FILE: '文件' }
      return map[type] || type
    },

    typeColor(type) {
      const map = { API: 'blue', WEBHOOK: 'cyan', FILE: 'orange' }
      return map[type] || 'default'
    },

    handleClose() {
      this.$emit('update:visible', false)
    }
  }
}
</script>

<style lang="less" scoped>
@import './mdm-table.less';
</style>
