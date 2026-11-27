<template>
  <div class="next-datasets">
    <div class="next-head">
      <div>
        <div class="next-title">语义数据集</div>
        <div class="next-sub">新平台只在这个范围内生成 SQL；支持查看、新增、编辑、删除。</div>
      </div>
      <div class="next-head-actions">
        <span class="next-count">{{ datasets.length }} datasets</span>
        <a-button size="small" icon="reload" :loading="loading" @click="refresh">刷新</a-button>
        <a-button size="small" type="primary" icon="plus" @click="openCreate">新增数据集</a-button>
      </div>
    </div>

    <div class="next-tabs">
      <div class="next-tab" :class="{ active: activeTab === 'datasets' }" @click="switchTab('datasets')">
        数据集
      </div>
      <div class="next-tab" :class="{ active: activeTab === 'relations' }" @click="switchTab('relations')">
        关系管理
        <span class="next-tab-count">{{ relations.length }}</span>
      </div>
      <div class="next-tab" :class="{ active: activeTab === 'versions' }" @click="switchTab('versions')">
        版本发布
        <span class="next-tab-count">{{ versions.length }}</span>
      </div>
      <div class="next-tab" :class="{ active: activeTab === 'audit' }" @click="switchTab('audit')">
        字段审计
      </div>
    </div>

    <div v-if="activeTab === 'datasets'">
    <div class="next-draft-banner">
      <span>当前是草稿工作区，编辑不会立即影响问数；发布后生效。</span>
      <a @click="switchTab('versions')">去提交/发布 →</a>
    </div>
    <div v-if="loading" class="next-loading">加载语义模型…</div>
    <div v-else class="next-grid">
      <div
        v-for="ds in datasets"
        :key="ds.code"
        class="next-card"
        :class="domainClass(ds.domain)"
        @click="openDetail(ds)"
      >
        <div class="next-card-top">
          <div>
            <div class="next-card-name">{{ ds.name }}</div>
            <div class="next-card-code">{{ ds.code }} · {{ ds.schema }}.{{ ds.table }}</div>
          </div>
          <span class="next-domain">{{ ds.domain || 'GENERAL' }}</span>
        </div>
        <div class="next-card-desc">{{ ds.description }}</div>
        <div class="next-keywords">
          <a-tag v-for="k in ds.keywords" :key="k">{{ k }}</a-tag>
        </div>
        <div class="next-cols">
          <div class="next-cols-label">字段 {{ (ds.columns || []).length }}</div>
          <div class="next-col-list">
            <span v-for="c in (ds.columns || []).slice(0, 8)" :key="c.name" class="next-col">
              {{ c.businessName || c.name }}
              <small>{{ c.role }}</small>
            </span>
          </div>
        </div>
        <div class="next-card-actions" @click.stop>
          <a @click="openDetail(ds)">详情</a>
          <a-divider type="vertical" />
          <a @click="openEdit(ds)">编辑</a>
          <a-divider type="vertical" />
          <a class="danger" @click="remove(ds)">删除</a>
        </div>
      </div>
    </div>
    </div>

    <div v-else-if="activeTab === 'relations'" class="next-relations">
      <div class="next-relation-head">
        <div>
          <div class="next-relation-title">数据集关系</div>
          <div class="next-sub">关系用于跨表查询；删除数据集会自动清理关联关系。</div>
        </div>
        <a-button size="small" type="primary" icon="plus" @click="openRelationCreate">新增关系</a-button>
      </div>
      <a-table
        size="small"
        :columns="relationColumns"
        :data-source="relationRows"
        :pagination="false"
        :loading="relationsLoading"
        :scroll="{ x: 760 }"
      >
        <template slot="joinType" slot-scope="text">
          <a-tag color="blue">{{ text }}</a-tag>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openRelationEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a class="danger-link" @click="removeRelation(record)">删除</a>
        </template>
      </a-table>
      <a-empty v-if="!relationsLoading && !relations.length" description="还没有数据集关系" />
    </div>

    <div v-else-if="activeTab === 'versions'" class="next-relations">
      <div class="next-relation-head">
        <div>
          <div class="next-relation-title">版本发布</div>
          <div class="next-sub">编辑先保存为工作副本；发布后生成不可变版本，可回滚。</div>
        </div>
        <div class="next-publish">
          <a-input v-model="publishNote" size="small" placeholder="提交说明（可选）" style="width: 180px" />
          <a-button size="small" type="primary" :loading="publishing" @click="submitDraft">提交审批</a-button>
        </div>
      </div>
      <a-table
        size="small"
        :columns="versionColumns"
        :data-source="versions"
        :pagination="false"
        :loading="versionsLoading"
      >
        <template slot="status" slot-scope="text">
          <a-tag :color="text === 'PUBLISHED' ? 'green' : 'default'">{{ text }}</a-tag>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openDiff(record)">差异</a>
          <template v-if="record.status === 'PENDING'">
            <a-divider type="vertical" />
            <a class="approve-link" @click="approveVersion(record)">审批通过</a>
          </template>
          <template v-else-if="record.status === 'APPROVED'">
            <a-divider type="vertical" />
            <a class="publish-link" @click="publishVersionRecord(record)">发布</a>
          </template>
          <template v-else>
            <a-divider type="vertical" />
            <a class="danger-link" @click="rollbackVersion(record)">回滚</a>
          </template>
        </template>
      </a-table>
      <a-empty v-if="!versionsLoading && !versions.length" description="还没有发布版本" />
    </div>

    <div v-else class="next-relations">
      <div class="next-relation-head">
        <div>
          <div class="next-relation-title">字段级审计</div>
          <div class="next-sub">记录数据集、关系和版本状态的字段变更。</div>
        </div>
        <a-button size="small" icon="reload" :loading="auditLoading" @click="loadAudit">刷新</a-button>
      </div>
      <a-table
        size="small"
        :columns="auditColumns"
        :data-source="auditRows"
        :pagination="false"
        :loading="auditLoading"
        :scroll="{ x: 900 }"
      />
      <a-empty v-if="!auditLoading && !auditRows.length" description="暂无字段审计记录" />
    </div>

    <a-modal
      title="版本差异"
      :visible="diffVisible"
      :width="820"
      :footer="null"
      @cancel="diffVisible = false"
    >
      <div v-if="diffLoading" class="next-loading">加载差异…</div>
      <div v-else-if="diffData">
        <div class="next-diff-summary">
          数据集：新增 {{ diffData.datasetAdded }}，删除 {{ diffData.datasetRemoved }}，
          修改 {{ diffData.datasetUpdated }}；
          关系：新增 {{ diffData.relationAdded }}，删除 {{ diffData.relationRemoved }}，
          修改 {{ diffData.relationUpdated }}
        </div>
        <pre class="next-diff-json">{{ JSON.stringify(diffData, null, 2) }}</pre>
      </div>
      <a-empty v-else description="暂无差异" />
    </a-modal>

    <a-modal
      :title="relationEditingId ? '编辑数据集关系' : '新增数据集关系'"
      :visible="relationVisible"
      :width="720"
      :confirm-loading="relationSaving"
      ok-text="保存"
      cancel-text="取消"
      @ok="saveRelation"
      @cancel="relationVisible = false"
    >
      <div class="next-form">
        <div class="next-form-grid">
          <div class="next-field">
            <label>左数据集 *</label>
            <a-select v-model="relationForm.leftDataset" style="width: 100%" @change="onLeftDatasetChange">
              <a-select-option v-for="ds in datasets" :key="ds.code" :value="ds.code">
                {{ ds.name }}（{{ ds.code }}）
              </a-select-option>
            </a-select>
          </div>
          <div class="next-field">
            <label>左字段 *</label>
            <a-select v-model="relationForm.leftColumn" style="width: 100%">
              <a-select-option v-for="c in leftColumns" :key="c.name" :value="c.name">
                {{ c.businessName || c.name }}（{{ c.name }}）
              </a-select-option>
            </a-select>
          </div>
          <div class="next-field">
            <label>右数据集 *</label>
            <a-select v-model="relationForm.rightDataset" style="width: 100%" @change="onRightDatasetChange">
              <a-select-option v-for="ds in datasets" :key="ds.code" :value="ds.code">
                {{ ds.name }}（{{ ds.code }}）
              </a-select-option>
            </a-select>
          </div>
          <div class="next-field">
            <label>右字段 *</label>
            <a-select v-model="relationForm.rightColumn" style="width: 100%">
              <a-select-option v-for="c in rightColumns" :key="c.name" :value="c.name">
                {{ c.businessName || c.name }}（{{ c.name }}）
              </a-select-option>
            </a-select>
          </div>
          <div class="next-field">
            <label>关联类型</label>
            <a-select v-model="relationForm.joinType" style="width: 100%">
              <a-select-option value="LEFT JOIN">LEFT JOIN</a-select-option>
              <a-select-option value="JOIN">JOIN</a-select-option>
              <a-select-option value="INNER JOIN">INNER JOIN</a-select-option>
            </a-select>
          </div>
          <div class="next-field">
            <label>基数</label>
            <a-select v-model="relationForm.cardinality" style="width: 100%">
              <a-select-option value="MANY_TO_ONE">MANY_TO_ONE（多对一）</a-select-option>
              <a-select-option value="ONE_TO_MANY">ONE_TO_MANY（一对多）</a-select-option>
              <a-select-option value="ONE_TO_ONE">ONE_TO_ONE（一对一）</a-select-option>
              <a-select-option value="MANY_TO_MANY">MANY_TO_MANY（多对多）</a-select-option>
            </a-select>
          </div>
        </div>
        <div class="next-relation-tip">
          示例：rs_record.CATEGORY_ID → rs_category.ID
        </div>
      </div>
    </a-modal>

    <a-modal
      :title="modalTitle"
      :visible="editorVisible"
      :width="820"
      :confirm-loading="saving"
      ok-text="保存"
      cancel-text="取消"
      @ok="save"
      @cancel="editorVisible = false"
    >
      <div class="next-form">
        <div class="next-form-grid">
          <div class="next-field">
            <label>数据集编码 *</label>
            <a-input v-model="form.code" :disabled="mode === 'edit'" placeholder="如 dg_object" />
          </div>
          <div class="next-field">
            <label>数据集名称 *</label>
            <a-input v-model="form.name" placeholder="如 数据治理业务对象" />
          </div>
          <div class="next-field">
            <label>业务域</label>
            <a-select v-model="form.domain" style="width: 100%">
              <a-select-option value="数据治理">数据治理</a-select-option>
              <a-select-option value="成果共享">成果共享</a-select-option>
              <a-select-option value="通用">通用</a-select-option>
            </a-select>
          </div>
          <div class="next-field">
            <label>物理 Schema</label>
            <a-input v-model="form.schema" placeholder="LCQD" />
          </div>
          <div class="next-field">
            <label>物理表 *</label>
            <div class="next-table-input">
              <a-input v-model="form.table" placeholder="如 DG_BUSINESS_OBJECT" />
              <a-button size="small" :loading="detecting" @click="detectColumns">探测字段</a-button>
            </div>
          </div>
          <div class="next-field">
            <label>关键词</label>
            <a-input v-model="form.keywordsText" placeholder="逗号分隔，如 业务对象,数据资产" />
          </div>
        </div>
        <div class="next-field">
          <label>描述</label>
          <a-textarea v-model="form.description" :rows="2" placeholder="这个数据集代表什么" />
        </div>
        <div class="next-field">
          <label>默认展示列</label>
          <a-input v-model="form.defaultColumnsText" placeholder="逗号分隔，如 BUSINESS_CODE,BUSINESS_NAME" />
        </div>

        <div class="next-cols-editor">
          <div class="next-cols-editor-head">
            <span>字段定义 *</span>
            <a-button size="small" icon="plus" @click="addColumn">添加字段</a-button>
          </div>
          <div v-for="(col, idx) in form.columns" :key="idx" class="next-col-edit-row">
            <a-input v-model="col.name" placeholder="物理列名" class="col-name" />
            <a-input v-model="col.businessName" placeholder="业务名" class="col-biz" />
            <a-input v-model="col.type" placeholder="类型" class="col-type" />
            <a-select v-model="col.role" class="col-role">
              <a-select-option value="ID">ID</a-select-option>
              <a-select-option value="NAME">NAME</a-select-option>
              <a-select-option value="DIMENSION">DIMENSION</a-select-option>
              <a-select-option value="MEASURE">MEASURE</a-select-option>
              <a-select-option value="TIME">TIME</a-select-option>
              <a-select-option value="FOREIGN_KEY">FOREIGN_KEY</a-select-option>
              <a-select-option value="DESCRIPTION">DESCRIPTION</a-select-option>
            </a-select>
            <a-input v-model="col.aliasesText" placeholder="别名，逗号分隔" class="col-alias" />
            <a-icon type="delete" class="col-remove" @click="removeColumn(idx)" />
          </div>
          <div v-if="!form.columns.length" class="next-empty-cols">至少添加一个字段</div>
        </div>
      </div>
    </a-modal>

    <a-modal
      title="数据集详情"
      :visible="detailVisible"
      :width="760"
      :footer="null"
      @cancel="detailVisible = false"
    >
      <div v-if="detailDataset" class="next-detail">
        <div class="next-detail-grid">
          <div><span>编码</span><b>{{ detailDataset.code }}</b></div>
          <div><span>名称</span><b>{{ detailDataset.name }}</b></div>
          <div><span>业务域</span><b>{{ detailDataset.domain || '-' }}</b></div>
          <div><span>物理表</span><b>{{ detailDataset.schema }}.{{ detailDataset.table }}</b></div>
        </div>
        <div class="next-detail-desc">{{ detailDataset.description }}</div>
        <div class="next-detail-label">关键词</div>
        <div>
          <a-tag v-for="k in detailDataset.keywords" :key="k">{{ k }}</a-tag>
        </div>
        <div class="next-detail-label">默认列</div>
        <div class="next-detail-default">{{ (detailDataset.defaultColumns || []).join(' / ') || '-' }}</div>
        <div class="next-detail-label">字段（{{ (detailDataset.columns || []).length }}）</div>
        <a-table
          size="small"
          :columns="detailColumns"
          :data-source="detailColumnsData"
          :pagination="false"
          :scroll="{ x: 620 }"
        />
      </div>
    </a-modal>
  </div>
</template>

<script>
import {
  fetchNextDatasets,
  createNextDataset,
  updateNextDataset,
  deleteNextDataset,
  fetchSchemaColumns,
  fetchRelations,
  createRelation,
  updateRelation,
  deleteRelationById,
  fetchSemanticVersions,
  submitSemanticDraft,
  approveSemanticVersion,
  publishSemanticVersion,
  fetchSemanticDiff,
  fetchAuditFields,
  rollbackSemanticVersion
} from '../data/nextApi'

function emptyDataset() {
  return {
    code: '',
    name: '',
    domain: '数据治理',
    schema: 'LCQD',
    table: '',
    description: '',
    keywordsText: '',
    defaultColumnsText: '',
    columns: []
  }
}

export default {
  name: 'NextDatasetsPage',
  data() {
    return {
      datasets: [],
      loading: false,
      saving: false,
      detecting: false,
      activeTab: 'datasets',
      mode: 'create',
      editorVisible: false,
      detailVisible: false,
      detailDataset: null,
      form: emptyDataset(),
      relations: [],
      relationsLoading: false,
      relationVisible: false,
      relationSaving: false,
      relationEditingId: null,
      versions: [],
      versionsLoading: false,
      publishing: false,
      publishNote: '',
      diffVisible: false,
      diffLoading: false,
      diffData: null,
      auditRows: [],
      auditLoading: false,
      auditColumns: [
        { title: '时间', dataIndex: 'CREATED_AT', key: 'CREATED_AT', width: 150 },
        { title: '用户', dataIndex: 'USER_ID', key: 'USER_ID', width: 90 },
        { title: '动作', dataIndex: 'ACTION', key: 'ACTION', width: 130 },
        { title: '对象', dataIndex: 'TARGET_ID', key: 'TARGET_ID', width: 150 },
        { title: '字段', dataIndex: 'FIELD_NAME', key: 'FIELD_NAME', width: 110 },
        { title: '旧值', dataIndex: 'OLD_VALUE', key: 'OLD_VALUE', ellipsis: true },
        { title: '新值', dataIndex: 'NEW_VALUE', key: 'NEW_VALUE', ellipsis: true }
      ],
      versionColumns: [
        { title: '版本', dataIndex: 'versionNo', key: 'versionNo', width: 70 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '说明', dataIndex: 'note', key: 'note' },
        { title: '创建人', dataIndex: 'createdBy', key: 'createdBy', width: 90 },
        { title: '审批人', dataIndex: 'approvedBy', key: 'approvedBy', width: 90 },
        { title: '发布时间', dataIndex: 'publishedAt', key: 'publishedAt', width: 150 },
        { title: '操作', key: 'actions', width: 150, scopedSlots: { customRender: 'actions' } }
      ],
      relationForm: {
        leftDataset: '',
        leftColumn: '',
        rightDataset: '',
        rightColumn: '',
        joinType: 'LEFT JOIN',
        cardinality: 'MANY_TO_ONE'
      },
      relationColumns: [
        { title: '左数据集', dataIndex: 'leftName', key: 'leftName' },
        { title: '左字段', dataIndex: 'leftColumn', key: 'leftColumn', width: 130 },
        { title: '右数据集', dataIndex: 'rightName', key: 'rightName' },
        { title: '右字段', dataIndex: 'rightColumn', key: 'rightColumn', width: 130 },
        { title: '类型', dataIndex: 'joinType', key: 'joinType', width: 110, scopedSlots: { customRender: 'joinType' } },
        { title: '基数', dataIndex: 'cardinality', key: 'cardinality', width: 120 },
        { title: '操作', key: 'actions', width: 110, scopedSlots: { customRender: 'actions' } }
      ],
      detailColumns: [
        { title: '物理列', dataIndex: 'name', key: 'name', width: 150 },
        { title: '业务名', dataIndex: 'businessName', key: 'businessName', width: 140 },
        { title: '类型', dataIndex: 'type', key: 'type', width: 110 },
        { title: '角色', dataIndex: 'role', key: 'role', width: 120 },
        { title: '别名', dataIndex: 'aliasesText', key: 'aliasesText' }
      ]
    }
  },
  computed: {
    modalTitle() {
      return this.mode === 'create' ? '新增语义数据集' : '编辑语义数据集'
    },
    detailColumnsData() {
      return ((this.detailDataset && this.detailDataset.columns) || []).map(c => ({
        key: c.name,
        name: c.name,
        businessName: c.businessName,
        type: c.type,
        role: c.role,
        aliasesText: (c.aliases || []).join(', ')
      }))
    },
    leftColumns() {
      return this.columnsOf(this.relationForm.leftDataset)
    },
    rightColumns() {
      return this.columnsOf(this.relationForm.rightDataset)
    },
    relationRows() {
      return this.relations.map(r => {
        const left = this.datasets.find(d => d.code === r.leftDataset)
        const right = this.datasets.find(d => d.code === r.rightDataset)
        return Object.assign({}, r, {
          key: (r.leftDataset || '') + '|' + (r.leftColumn || '') + '|'
            + (r.rightDataset || '') + '|' + (r.rightColumn || ''),
          leftName: left ? left.name : r.leftDataset,
          rightName: right ? right.name : r.rightDataset,
          cardinality: r.cardinality || 'MANY_TO_ONE'
        })
      })
    }
  },
  mounted() { this.refresh() },
  methods: {
    async refresh() {
      this.loading = true
      try {
        const [datasets, relations] = await Promise.all([
          fetchNextDatasets(),
          fetchRelations()
        ])
        this.datasets = datasets
        this.relations = relations
      } catch (e) {
        this.$message.error('语义数据集加载失败: ' + this.errorText(e))
      } finally {
        this.loading = false
      }
    },
    switchTab(tab) {
      this.activeTab = tab
      if (tab === 'relations' && !this.relations.length) {
        this.loadRelations()
      }
      if (tab === 'versions') {
        this.loadVersions()
      }
      if (tab === 'audit') {
        this.loadAudit()
      }
    },
    async loadAudit() {
      this.auditLoading = true
      try {
        this.auditRows = await fetchAuditFields(100)
      } catch (e) {
        this.$message.error('审计加载失败: ' + this.errorText(e))
      } finally {
        this.auditLoading = false
      }
    },
    async loadRelations() {
      this.relationsLoading = true
      try {
        this.relations = await fetchRelations()
      } catch (e) {
        this.$message.error('关系加载失败: ' + this.errorText(e))
      } finally {
        this.relationsLoading = false
      }
    },
    async loadVersions() {
      this.versionsLoading = true
      try {
        this.versions = await fetchSemanticVersions()
      } catch (e) {
        this.$message.error('版本加载失败: ' + this.errorText(e))
      } finally {
        this.versionsLoading = false
      }
    },
    async submitDraft() {
      this.publishing = true
      try {
        const result = await submitSemanticDraft(this.publishNote)
        this.$message.success('已提交审批 v' + result.versionNo)
        this.publishNote = ''
        await this.loadVersions()
      } catch (e) {
        this.$message.error('提交审批失败: ' + this.errorText(e))
      } finally {
        this.publishing = false
      }
    },
    async approveVersion(version) {
      try {
        await approveSemanticVersion(version.id)
        this.$message.success('已审批通过 v' + version.versionNo)
        await this.loadVersions()
      } catch (e) {
        this.$message.error('审批失败: ' + this.errorText(e))
      }
    },
    async publishVersionRecord(version) {
      try {
        await publishSemanticVersion(version.id)
        this.$message.success('已发布 v' + version.versionNo)
        await this.refresh()
        await this.loadVersions()
      } catch (e) {
        this.$message.error('发布失败: ' + this.errorText(e))
      }
    },
    async openDiff(version) {
      this.diffVisible = true
      this.diffLoading = true
      this.diffData = null
      try {
        this.diffData = await fetchSemanticDiff(version.id)
      } catch (e) {
        this.$message.error('差异加载失败: ' + this.errorText(e))
      } finally {
        this.diffLoading = false
      }
    },
    rollbackVersion(version) {
      this.$confirm({
        title: '回滚语义模型',
        content: '回滚到 v' + version.versionNo + '？当前工作副本会被覆盖。',
        okText: '回滚',
        okType: 'danger',
        cancelText: '取消',
        onOk: async () => {
          try {
            await rollbackSemanticVersion(version.id)
            this.$message.success('已回滚到 v' + version.versionNo)
            await this.refresh()
            await this.loadVersions()
          } catch (e) {
            this.$message.error('回滚失败: ' + this.errorText(e))
          }
        }
      })
    },
    async detectColumns() {
      if (!this.form.table.trim()) {
        this.$message.warning('请先填写物理表名')
        return
      }
      this.detecting = true
      try {
        const columns = await fetchSchemaColumns(this.form.table.trim(), this.form.schema.trim() || 'LCQD')
        if (!columns.length) {
          this.$message.warning('物理表没有字段，或表不存在')
          return
        }
        const old = {}
        this.form.columns.forEach(c => {
          if (c.name) old[String(c.name).toUpperCase()] = c
        })
        this.form.columns = columns.map(c => {
          const previous = old[String(c.name).toUpperCase()]
          return {
            name: c.name,
            businessName: (previous && previous.businessName) || c.comment || c.name,
            type: c.type,
            role: (previous && previous.role) || c.suggestedRole || 'DIMENSION',
            description: c.comment || '',
            aliasesText: previous ? previous.aliasesText : ''
          }
        })
        if (!this.form.defaultColumnsText.trim()) {
          this.form.defaultColumnsText = columns.slice(0, 5).map(c => c.name).join(', ')
        }
        this.$message.success('已探测 ' + columns.length + ' 个字段，可继续调整业务名/角色')
      } catch (e) {
        this.$message.error('字段探测失败: ' + this.errorText(e))
      } finally {
        this.detecting = false
      }
    },
    columnsOf(code) {
      const ds = this.datasets.find(d => d.code === code)
      return (ds && ds.columns) || []
    },
    openRelationCreate() {
      if (this.datasets.length < 2) {
        this.$message.warning('至少需要两个数据集才能建立关系')
        return
      }
      const left = this.datasets[0]
      const right = this.datasets.find(d => d.code !== left.code) || this.datasets[1]
      this.relationEditingId = null
      this.relationForm = {
        leftDataset: left.code,
        leftColumn: (left.columns[0] || {}).name || '',
        rightDataset: right.code,
        rightColumn: (right.columns[0] || {}).name || '',
        joinType: 'LEFT JOIN',
        cardinality: 'MANY_TO_ONE'
      }
      this.relationVisible = true
    },
    openRelationEdit(record) {
      this.relationEditingId = record.id
      this.relationForm = {
        leftDataset: record.leftDataset,
        leftColumn: record.leftColumn,
        rightDataset: record.rightDataset,
        rightColumn: record.rightColumn,
        joinType: record.joinType,
        cardinality: record.cardinality || 'MANY_TO_ONE'
      }
      this.relationVisible = true
    },
    onLeftDatasetChange() {
      this.relationForm.leftColumn = (this.columnsOf(this.relationForm.leftDataset)[0] || {}).name || ''
    },
    onRightDatasetChange() {
      this.relationForm.rightColumn = (this.columnsOf(this.relationForm.rightDataset)[0] || {}).name || ''
    },
    async saveRelation() {
      const r = this.relationForm
      if (!r.leftDataset || !r.leftColumn || !r.rightDataset || !r.rightColumn) {
        this.$message.warning('左右数据集和字段都不能为空')
        return
      }
      this.relationSaving = true
      try {
        const payload = {
          leftDataset: r.leftDataset,
          leftColumn: r.leftColumn,
          rightDataset: r.rightDataset,
          rightColumn: r.rightColumn,
          joinType: r.joinType,
          cardinality: r.cardinality
        }
        if (this.relationEditingId) {
          await updateRelation(this.relationEditingId, payload)
          this.$message.success('关系已更新')
        } else {
          await createRelation(payload)
          this.$message.success('关系已新增')
        }
        this.relationVisible = false
        await this.loadRelations()
      } catch (e) {
        this.$message.error('关系保存失败: ' + this.errorText(e))
      } finally {
        this.relationSaving = false
      }
    },
    removeRelation(record) {
      this.$confirm({
        title: '删除数据集关系',
        content: '确认删除 ' + record.leftName + '.' + record.leftColumn
          + ' → ' + record.rightName + '.' + record.rightColumn + '？',
        okText: '删除',
        okType: 'danger',
        cancelText: '取消',
        onOk: async () => {
          try {
            await deleteRelationById(record.id)
            this.$message.success('关系已删除')
            await this.loadRelations()
          } catch (e) {
            this.$message.error('删除失败: ' + this.errorText(e))
          }
        }
      })
    },
    errorText(e) {
      return (e && e.response && e.response.data && e.response.data.message)
        || (e && e.message) || '未知错误'
    },
    domainClass(domain) {
      if (domain === '数据治理') return 'is-dg'
      if (domain === '成果共享') return 'is-rs'
      return ''
    },
    openDetail(ds) {
      this.detailDataset = ds
      this.detailVisible = true
    },
    openCreate() {
      this.mode = 'create'
      this.form = emptyDataset()
      this.addColumn()
      this.editorVisible = true
    },
    openEdit(ds) {
      this.mode = 'edit'
      this.form = {
        code: ds.code,
        name: ds.name,
        domain: ds.domain,
        schema: ds.schema,
        table: ds.table,
        description: ds.description,
        keywordsText: (ds.keywords || []).join(', '),
        defaultColumnsText: (ds.defaultColumns || []).join(', '),
        columns: (ds.columns || []).map(c => ({
          name: c.name,
          businessName: c.businessName,
          type: c.type,
          role: c.role,
          description: c.description,
          aliasesText: (c.aliases || []).join(', ')
        }))
      }
      this.editorVisible = true
    },
    addColumn() {
      this.form.columns.push({
        name: '',
        businessName: '',
        type: 'VARCHAR2',
        role: 'DIMENSION',
        description: '',
        aliasesText: ''
      })
    },
    removeColumn(idx) {
      this.form.columns.splice(idx, 1)
    },
    splitList(text) {
      return (text || '').split(/[,，、]/).map(s => s.trim()).filter(Boolean)
    },
    payload() {
      return {
        code: this.form.code.trim(),
        name: this.form.name.trim(),
        domain: this.form.domain,
        schema: this.form.schema.trim(),
        table: this.form.table.trim(),
        description: this.form.description,
        keywords: this.splitList(this.form.keywordsText),
        defaultColumns: this.splitList(this.form.defaultColumnsText),
        columns: this.form.columns.map(c => ({
          name: c.name.trim(),
          businessName: c.businessName,
          type: c.type,
          role: c.role,
          description: c.description,
          aliases: this.splitList(c.aliasesText)
        }))
      }
    },
    validateForm() {
      if (!this.form.code.trim()) return '数据集编码不能为空'
      if (!this.form.name.trim()) return '数据集名称不能为空'
      if (!this.form.table.trim()) return '物理表不能为空'
      if (!this.form.columns.length) return '至少需要一个字段'
      for (let i = 0; i < this.form.columns.length; i++) {
        if (!this.form.columns[i].name.trim()) return '第 ' + (i + 1) + ' 个字段缺少物理列名'
      }
      return ''
    },
    async save() {
      const error = this.validateForm()
      if (error) {
        this.$message.warning(error)
        return
      }
      this.saving = true
      try {
        if (this.mode === 'create') {
          await createNextDataset(this.payload())
          this.$message.success('数据集已新增')
        } else {
          await updateNextDataset(this.form.code, this.payload())
          this.$message.success('数据集已更新')
        }
        this.editorVisible = false
        await this.refresh()
      } catch (e) {
        this.$message.error('保存失败: ' + this.errorText(e))
      } finally {
        this.saving = false
      }
    },
    remove(ds) {
      this.$confirm({
        title: '删除语义数据集',
        content: '确认删除「' + ds.name + '」？关联关系也会被清理。',
        okText: '删除',
        okType: 'danger',
        cancelText: '取消',
        onOk: async () => {
          try {
            await deleteNextDataset(ds.code)
            this.$message.success('数据集已删除')
            await this.refresh()
          } catch (e) {
            this.$message.error('删除失败: ' + this.errorText(e))
          }
        }
      })
    }
  }
}
</script>

<style scoped>
.next-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.next-title { font-size: 18px; font-weight: 700; color: #111827; }
.next-sub { margin-top: 5px; font-size: 12px; color: #7c8599; }
.next-head-actions { display: flex; align-items: center; gap: 8px; }
.next-count { font-size: 11px; color: #4f46e5; background: #eef2ff; border-radius: 11px; padding: 4px 9px; }
.next-loading { padding: 30px; color: #8b93a7; font-size: 12px; }
.next-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px; }
.next-card {
  background: #fff; border: 1px solid #e7ebf3; border-radius: 11px;
  padding: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, .03);
  cursor: pointer; transition: box-shadow .15s, transform .15s;
}
.next-card:hover { box-shadow: 0 6px 18px rgba(15, 23, 42, .08); transform: translateY(-1px); }
.next-card.is-dg { border-top: 3px solid #6366f1; }
.next-card.is-rs { border-top: 3px solid #06b6d4; }
.next-card-top { display: flex; justify-content: space-between; gap: 10px; }
.next-card-name { font-size: 14px; font-weight: 700; color: #111827; }
.next-card-code { font-size: 10px; color: #94a3b8; margin-top: 3px; }
.next-domain { height: 20px; font-size: 9px; color: #4f46e5; background: #eef2ff; border-radius: 10px; padding: 3px 7px; white-space: nowrap; }
.next-card-desc { min-height: 32px; margin-top: 10px; color: #64748b; font-size: 11px; line-height: 1.6; }
.next-keywords { margin: 8px 0; }
.next-keywords .ant-tag { font-size: 10px; margin-bottom: 3px; }
.next-cols { border-top: 1px dashed #e2e8f0; padding-top: 8px; }
.next-cols-label { font-size: 10px; color: #94a3b8; margin-bottom: 5px; }
.next-col-list { display: flex; gap: 5px; flex-wrap: wrap; }
.next-col { font-size: 10px; color: #475569; background: #f8fafc; border-radius: 5px; padding: 2px 5px; }
.next-col small { color: #94a3b8; margin-left: 3px; }
.next-card-actions { border-top: 1px solid #f1f5f9; margin-top: 10px; padding-top: 9px; font-size: 11px; }
.next-card-actions a { color: #4f46e5; }
.next-card-actions a.danger { color: #dc2626; }
.next-form { font-size: 12px; }
.next-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 14px; }
.next-field { margin-bottom: 9px; }
.next-field label { display: block; color: #64748b; font-size: 11px; margin-bottom: 5px; }
.next-cols-editor { margin-top: 8px; padding-top: 10px; border-top: 1px solid #e2e8f0; }
.next-cols-editor-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; color: #334155; font-weight: 600; }
.next-col-edit-row { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.col-name { width: 150px; }
.col-biz { width: 130px; }
.col-type { width: 100px; }
.col-role { width: 120px; }
.col-alias { flex: 1; min-width: 110px; }
.col-remove { color: #dc2626; cursor: pointer; }
.next-empty-cols { color: #94a3b8; font-size: 11px; }
.next-detail-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 18px; margin-bottom: 12px; }
.next-detail-grid span { display: block; color: #94a3b8; font-size: 10px; }
.next-detail-grid b { color: #1f2937; font-size: 12px; }
.next-detail-desc { padding: 9px 11px; background: #f8fafc; border-radius: 7px; color: #475569; font-size: 12px; line-height: 1.6; }
.next-detail-label { color: #94a3b8; font-size: 10px; margin: 12px 0 5px; }
.next-detail-default { color: #334155; font-size: 12px; }

.next-tabs { display: flex; gap: 18px; border-bottom: 1px solid #e7ebf3; margin-bottom: 14px; }
.next-tab { padding: 6px 0 9px; font-size: 12px; color: #8b93a7; cursor: pointer; border-bottom: 2px solid transparent; }
.next-tab.active { color: #4f46e5; border-bottom-color: #4f46e5; font-weight: 600; }
.next-tab-count { margin-left: 4px; font-size: 9px; color: #64748b; background: #f1f5f9; border-radius: 8px; padding: 1px 5px; }
.next-table-input { display: flex; gap: 6px; }
.next-table-input .ant-input { flex: 1; }
.next-relations { background: #fff; border: 1px solid #e7ebf3; border-radius: 10px; padding: 14px; }
.next-relation-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
.next-relation-title { font-size: 14px; font-weight: 700; color: #111827; }
.next-relation-tip { margin-top: 8px; padding: 8px 10px; background: #eef2ff; color: #4f46e5; border-radius: 7px; font-size: 11px; }
.danger-link { color: #dc2626; }
.publish-link { color: #059669; }
.approve-link { color: #2563eb; }
.next-publish { display: flex; gap: 6px; align-items: center; }
.next-draft-banner {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 12px; padding: 9px 12px; border-radius: 8px;
  background: #fffbeb; color: #92400e; font-size: 11px;
}
.next-draft-banner a { color: #b45309; }
.next-diff-summary {
  margin-bottom: 10px; padding: 9px 11px; border-radius: 7px;
  background: #f8fafc; color: #334155; font-size: 12px; line-height: 1.7;
}
.next-diff-json {
  max-height: 460px; overflow: auto; padding: 10px; border-radius: 7px;
  background: #0f172a; color: #dbeafe; font-size: 11px; line-height: 1.6;
}
</style>
