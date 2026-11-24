<template>
  <div class="contract-page">
    <div class="contract-head">
      <div>
        <div class="contract-title">数据源契约</div>
        <div class="contract-desc">登记 API/SQL 模板的参数、字段、维度、时效和执行边界，供路由与查询计划使用。</div>
      </div>
      <div class="contract-actions">
        <a-button icon="sync" :loading="syncing" @click="sync">从指标同步</a-button>
        <a-button type="primary" icon="plus" @click="openCreate">新建契约</a-button>
      </div>
    </div>

    <a-alert
      v-if="coverage.total"
      type="warning"
      show-icon
      style="margin-bottom: 12px"
      :message="`可信完整 ${coverage.complete}/${coverage.total}，缺 Owner ${coverage.missingOwner}，缺时效 ${coverage.missingFreshness}`"
      description="补齐 Owner 和时效后，结果卡的可信信息才会完整。"
    />

    <a-table
      :columns="columns"
      :data-source="rows"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="false"
    >
      <template slot="source" slot-scope="text, record">
        <a-tag :color="record.sourceType === 'API' ? 'blue' : 'purple'">{{ record.sourceType }}</a-tag>
        <b>{{ record.sourceRef }}</b>
        <div class="muted">{{ record.sourceName || '-' }}</div>
      </template>
      <template slot="status" slot-scope="text">
        <a-tag :color="text === 'VALID' ? 'green' : text === 'INVALID' ? 'red' : 'default'">{{ text || 'DRAFT' }}</a-tag>
      </template>
      <template slot="recall" slot-scope="text, record">
        <a-tooltip :title="capabilityOf(record).reason || '可进入召回'">
          <a-tag :color="capabilityOf(record).executable === false ? 'red' : 'green'">
            {{ capabilityOf(record).executable === false ? '不可召回' : '可召回' }}
          </a-tag>
        </a-tooltip>
      </template>
      <template slot="actions" slot-scope="text, record">
        <a class="op-link" @click="validate(record)">校验</a>
        <a-divider type="vertical" />
        <a v-if="record.sourceType === 'API'" class="op-link" @click="testContract(record)">测试</a>
        <a-divider v-if="record.sourceType === 'API'" type="vertical" />
        <a class="op-link" @click="showDataset(record)">数据集</a>
        <a-divider type="vertical" />
        <a class="op-link" @click="openEdit(record)">编辑</a>
        <a-divider type="vertical" />
        <a-popconfirm title="删除该契约？" @confirm="remove(record)">
          <a class="danger-link">删除</a>
        </a-popconfirm>
      </template>
    </a-table>

    <a-drawer
      title="数据源契约"
      :visible="drawerVisible"
      :width="620"
      @close="drawerVisible = false"
    >
      <a-form layout="vertical">
        <a-form-item label="来源类型">
          <a-select v-model="form.sourceType" :disabled="!!form.id">
            <a-select-option value="API">API</a-select-option>
            <a-select-option value="SQL">SQL 模板</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="来源标识 / 指标编码">
          <a-input v-model="form.sourceRef" :disabled="!!form.id" placeholder="例如 PLAN_BALANCE" />
        </a-form-item>
        <a-form-item label="来源名称">
          <a-input v-model="form.sourceName" placeholder="例如 计划均衡明细" />
        </a-form-item>
        <a-form-item v-if="form.sourceType === 'API'" label="API Endpoint">
          <a-input v-model="form.endpoint" placeholder="https://.../{month}" />
        </a-form-item>
        <a-form-item v-if="form.sourceType === 'SQL'" label="数据源">
          <a-input v-model="form.datasource" placeholder="例如 lcqd" />
        </a-form-item>
        <a-form-item v-if="form.sourceType === 'SQL'" label="SQL 模板">
          <a-textarea v-model="form.templateSql" :rows="5" placeholder="SELECT ... WHERE OWNER = :owner" />
        </a-form-item>
        <a-form-item label="响应字段 JSON">
          <a-textarea v-model="form.responseSchema" :rows="5"
            placeholder='[{"name":"责任人","type":"STRING","role":"DIMENSION"}]' />
        </a-form-item>
        <a-form-item label="维度 JSON">
          <a-textarea v-model="form.dimensionsJson" :rows="3"
            placeholder='[{"name":"责任人","role":"NAME"}]' />
        </a-form-item>
        <div class="form-grid">
          <a-form-item label="时间字段"><a-input v-model="form.timeField" /></a-form-item>
          <a-form-item label="粒度"><a-input v-model="form.grain" /></a-form-item>
          <a-form-item label="数据时效"><a-input v-model="form.freshness" /></a-form-item>
          <a-form-item label="Owner"><a-input v-model="form.owner" /></a-form-item>
          <a-form-item label="最大行数"><a-input-number v-model="form.maxRows" :min="1" :max="100000" style="width:100%" /></a-form-item>
          <a-form-item label="超时 ms"><a-input-number v-model="form.timeoutMs" :min="1000" :max="120000" style="width:100%" /></a-form-item>
        </div>
        <a-button type="primary" block :loading="saving" @click="save">保存契约</a-button>
      </a-form>
    </a-drawer>

    <a-modal title="Canonical Dataset" :visible="datasetVisible" :footer="null" :width="760" @cancel="datasetVisible = false">
      <pre class="dataset-json">{{ datasetText }}</pre>
    </a-modal>
  </div>
</template>

<script>
import {
  fetchSourceContracts,
  saveSourceContract,
  deleteSourceContract,
  syncSourceContracts,
  validateSourceContract,
  fetchSourceDataset,
  fetchMetricCapabilities,
  fetchTrustCoverage,
  runApiContractTest
} from '../data/chatbiSourceContractService'

const blank = () => ({
  id: null,
  sourceType: 'API',
  sourceRef: '',
  sourceName: '',
  endpoint: '',
  datasource: '',
  templateSql: '',
  paramSchema: '{}',
  responseSchema: '[]',
  dimensionsJson: '[]',
  timeField: '',
  grain: '',
  freshness: '',
  owner: '',
  maxRows: 5000,
  timeoutMs: 15000,
  version: 'v1',
  status: 'DRAFT'
})

export default {
  name: 'SourceContractPage',
  data() {
    return {
      loading: false,
      syncing: false,
      saving: false,
      rows: [],
      capabilityMap: {},
      coverage: { total: 0, complete: 0, missingOwner: 0, missingFreshness: 0 },
      drawerVisible: false,
      datasetVisible: false,
      datasetText: '',
      form: blank(),
      columns: [
        { title: '来源', key: 'source', scopedSlots: { customRender: 'source' } },
        { title: 'Owner', dataIndex: 'owner', key: 'owner', width: 120 },
        { title: '时效', dataIndex: 'freshness', key: 'freshness', width: 100 },
        { title: '行数上限', dataIndex: 'maxRows', key: 'maxRows', width: 90 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '召回能力', key: 'recall', width: 100, scopedSlots: { customRender: 'recall' } },
        { title: '操作', key: 'actions', width: 220, scopedSlots: { customRender: 'actions' } }
      ]
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    async load() {
      this.loading = true
      try {
        const [rows, capabilities, coverage] = await Promise.all([
          fetchSourceContracts(),
          fetchMetricCapabilities(),
          fetchTrustCoverage()
        ])
        this.rows = rows
        this.coverage = coverage
        const map = {}
        capabilities.forEach(c => { map[c.metricCode] = c })
        this.capabilityMap = map
      } catch (e) {
        this.$message.error('契约加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    capabilityOf(record) {
      return this.capabilityMap[record.sourceRef] || { executable: false, reason: '暂无能力信息' }
    },
    openCreate() {
      this.form = blank()
      this.drawerVisible = true
    },
    openEdit(record) {
      this.form = Object.assign(blank(), record)
      this.drawerVisible = true
    },
    async save() {
      this.saving = true
      try {
        await saveSourceContract(this.form)
        this.$message.success('契约已保存')
        this.drawerVisible = false
        await this.load()
      } catch (e) {
        this.$message.error('保存失败: ' + e.message)
      } finally {
        this.saving = false
      }
    },
    async validate(record) {
      try {
        const data = await validateSourceContract(record.id)
        if (data.valid) this.$message.success('校验通过')
        else this.$message.error((data.errors || []).join('；'))
        await this.load()
      } catch (e) {
        this.$message.error('校验失败: ' + e.message)
      }
    },
    async testContract(record) {
      try {
        const data = await runApiContractTest(record.id)
        if (data.status === 'PASS') {
          this.$message.success('契约测试通过')
        } else {
          this.$message.warning(`${data.status || 'FAIL'}：${data.message || '契约与返回不一致'}`)
        }
      } catch (e) {
        this.$message.error('契约测试失败: ' + e.message)
      }
    },
    async showDataset(record) {
      try {
        const data = await fetchSourceDataset(record.id)
        this.datasetText = JSON.stringify(data, null, 2)
        this.datasetVisible = true
      } catch (e) {
        this.$message.error('数据集读取失败: ' + e.message)
      }
    },
    async remove(record) {
      try {
        await deleteSourceContract(record.id)
        await this.load()
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async sync() {
      this.syncing = true
      try {
        const data = await syncSourceContracts()
        this.$message.success(`同步完成：新增 ${data.inserted || 0}，更新 ${data.updated || 0}`)
        await this.load()
      } catch (e) {
        this.$message.error('同步失败: ' + e.message)
      } finally {
        this.syncing = false
      }
    }
  }
}
</script>

<style scoped>
.contract-page { padding: 4px; }
.contract-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; }
.contract-title { font-size: 17px; font-weight: 600; color: #1f2340; }
.contract-desc { margin-top: 4px; color: #8b8fa3; font-size: 12px; }
.contract-actions { display: flex; gap: 8px; }
.muted { color: #8b8fa3; font-size: 12px; margin-top: 2px; }
.op-link { margin-right: 2px; }
.danger-link { color: #ff4d4f; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; }
.dataset-json { max-height: 60vh; overflow: auto; background: #f7f8fc; padding: 12px; border-radius: 6px; font-size: 12px; }
</style>
