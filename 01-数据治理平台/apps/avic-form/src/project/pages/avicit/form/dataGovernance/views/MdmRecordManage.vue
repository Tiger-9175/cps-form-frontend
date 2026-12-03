<template>
  <div class="mdm-record-manage">
    <!-- 筛选条 -->
    <div class="rm-toolbar">
      <span class="rm-label">主数据域</span>
      <a-select
        v-model="domainId"
        placeholder="请选择主数据域"
        style="width: 200px"
        show-search
        option-filter-prop="children"
        @change="onDomainChange"
      >
        <a-select-option v-for="d in domains" :key="d.id" :value="d.id">
          {{ d.domainName }}（{{ d.domainCode }}）
        </a-select-option>
      </a-select>

      <span class="rm-label">状态</span>
      <a-select v-model="status" style="width: 110px" allow-clear placeholder="全部" @change="loadRecords">
        <a-select-option value="ACTIVE">生效</a-select-option>
        <a-select-option value="DRAFT">草稿</a-select-option>
        <a-select-option value="DISABLED">停用</a-select-option>
      </a-select>

      <span class="rm-label">标签</span>
      <a-select
        v-model="tagId"
        style="width: 150px"
        allow-clear
        placeholder="全部标签"
        @change="loadRecords"
      >
        <a-select-option v-for="t in tags" :key="t.id" :value="t.id">
          {{ t.name }}
        </a-select-option>
      </a-select>

      <!-- 2026-12-03：按字段映射版次筛选（等于某版）。
           版次来自采集视图的映射变更次数，用于区分「不同映射口径采出来的数据」。 -->
      <span class="rm-label">版次</span>
      <a-input-number
        v-model="mappingVersion"
        style="width: 110px"
        :min="1"
        :precision="0"
        placeholder="等于某版"
        @change="loadRecords"
      />

      <a-input-search
        v-model="keyword"
        placeholder="编码 / 名称"
        style="width: 200px"
        allow-clear
        @search="loadRecords"
      />

      <div class="rm-actions">
        <a-button type="primary" icon="plus" :disabled="!domainId" @click="openCreate">新增</a-button>
        <a-button icon="download" :disabled="!domainId" :loading="exporting" @click="exportCsv">导出 CSV</a-button>
        <a-button icon="reload" :loading="loading" @click="loadRecords">刷新</a-button>
      </div>
    </div>

    <!-- 记录表格 -->
    <a-card :bordered="false" size="small" class="rm-card">
      <a-table
        :columns="columns"
        :data-source="records"
        :loading="loading"
        :pagination="pagination"
        :scroll="{ x: 1100 }"
        row-key="id"
        size="small"
        @change="onTableChange"
      >
        <template slot="nameCell" slot-scope="text, record">
          <span class="rm-name">{{ text }}</span>
          <a-tag v-if="record.isGolden === 'Y'" color="gold" class="rm-golden">黄金</a-tag>
        </template>
        <template slot="statusCell" slot-scope="text">
          <a-tag :color="statusColor(text)">{{ statusText(text) }}</a-tag>
        </template>
        <template slot="tagCell" slot-scope="text, record">
          <template v-if="recordTags[record.id] && recordTags[record.id].length">
            <a-tag
              v-for="t in recordTags[record.id]"
              :key="t.tagId"
              :color="t.tagColor"
              class="rm-tag"
            >{{ t.tagName }}</a-tag>
          </template>
          <span v-else class="rm-muted">—</span>
        </template>
        <!-- 审计信息：更新人 + 更新时间（未更新过则回落创建人/创建时间） -->
        <template slot="auditCell" slot-scope="text, record">
          <div class="rm-audit" :title="auditFullTitle(record)">
            <div class="rm-audit-user">{{ record.updateBy || record.createBy || '—' }}</div>
            <div class="rm-audit-time">{{ shortTime(record.updateTime || record.createTime) }}</div>
          </div>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a @click="checkDuplicate(record)">查重</a>
          <a-divider type="vertical" />
          <a @click="openVersion(record)">版本</a>
          <a-divider type="vertical" />
          <a @click="openTag(record)">打标</a>
        </template>
      </a-table>
      <a-empty v-if="!loading && !records.length && domainId" description="该域下暂无记录" />
      <a-empty v-if="!domainId" description="请先选择主数据域" />
    </a-card>

    <!-- 新增/编辑弹窗 -->
    <a-modal
      :visible="formVisible"
      :title="formMode === 'create' ? '新增记录' : '编辑记录'"
      :confirm-loading="saving"
      ok-text="保存"
      cancel-text="取消"
      width="720px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }"
      @ok="saveRecord"
      @cancel="formVisible = false"
    >
      <a-form-model ref="recordForm" :model="form" :rules="formRules" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-model-item label="编码" prop="recordCode">
          <a-input v-model="form.recordCode" placeholder="唯一编码，如 M-0001" />
        </a-form-model-item>
        <a-form-model-item label="名称" prop="recordName">
          <a-input v-model="form.recordName" placeholder="中文名称" />
        </a-form-model-item>
        <a-form-model-item label="状态">
          <a-select v-model="form.status" style="width: 100%">
            <a-select-option value="ACTIVE">生效</a-select-option>
            <a-select-option value="DRAFT">草稿</a-select-option>
            <a-select-option value="DISABLED">停用</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="是否黄金记录">
          <a-switch v-model="form.isGoldenBool" checked-children="是" un-checked-children="否" />
        </a-form-model-item>
        <a-form-model-item label="来源系统">
          <a-input v-model="form.source" placeholder="如 ERP / MES" />
        </a-form-model-item>

        <!-- 动态业务字段：只渲染 IS_VISIBLE != 0 的 -->
        <template v-for="attr in visibleAttrs">
          <a-form-model-item
            :key="attr.attrCode"
            :label="attr.attrName || attr.attrCode"
            :prop="'attrs.' + attr.attrCode"
            :rules="ruleOf(attr)"
          >
            <a-select
              v-if="attr.dataType === 'ENUM' && attr.enumValues"
              v-model="form.attrs[attr.attrCode]"
              style="width: 100%"
              allow-clear
            >
              <a-select-option v-for="opt in enumOptions(attr)" :key="opt" :value="opt">{{ opt }}</a-select-option>
            </a-select>
            <a-input
              v-else
              v-model="form.attrs[attr.attrCode]"
              :placeholder="attr.placeholder || ''"
              :disabled="attr.isEditable === 0"
            />
            <div v-if="attr.description" class="rm-field-hint">{{ attr.description }}</div>
          </a-form-model-item>
        </template>
      </a-form-model>
    </a-modal>

    <!-- 查重结果弹窗 -->
    <a-modal
      :visible="dedupVisible"
      title="查重结果"
      :footer="null"
      width="820px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }"
      @cancel="dedupVisible = false"
    >
      <a-alert
        :type="dedupResult.totalCount > 0 ? 'warning' : 'success'"
        show-icon
        :message="dedupResult.totalCount > 0 ? ('发现 ' + dedupResult.totalCount + ' 条疑似重复') : '未发现重复记录'"
        style="margin-bottom: 12px"
      />
      <template v-for="group in dedupGroups">
        <div :key="group.key" class="dd-group">
          <div class="dd-group-title">
            {{ group.title }}（{{ group.items.length }} 条）
          </div>
          <a-table
            :columns="dedupColumns"
            :data-source="group.items"
            :pagination="false"
            size="small"
            row-key="key"
          >
            <template slot="target" slot-scope="text, row">
              <a-radio :checked="mergeTargetId === row.id" @change="mergeTargetId = row.id" />
            </template>
            <template slot="action" slot-scope="text, row">
              <a-tag v-if="row.isGolden === 'Y'" color="gold">黄金</a-tag>
            </template>
          </a-table>
        </div>
      </template>
      <div v-if="dedupResult.totalCount > 0" class="dd-footer">
        <span class="dd-hint">选择一条作为黄金记录，点击「合并」把其余记录并入</span>
        <a-button type="primary" :disabled="!mergeTargetId" :loading="merging" @click="doMerge">合并</a-button>
      </div>
    </a-modal>

    <!-- 打标弹窗（2026-11-24：标签复用配置与字典的标签体系） -->
    <a-modal
      :visible="tagVisible"
      :title="'打标 - ' + (tagRecord ? (tagRecord.recordName || tagRecord.recordCode) : '')"
      :confirm-loading="tagSaving"
      ok-text="保存"
      cancel-text="取消"
      width="560px"
      :style="{ top: '40px' }"
      @ok="saveTag"
      @cancel="tagVisible = false"
    >
      <a-form-model :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-model-item label="标签">
          <a-select
            v-model="tagFormIds"
            mode="multiple"
            placeholder="选择标签（可多选，覆盖式保存）"
            allowClear
            show-search
            option-filter-prop="children"
            style="width: 100%"
          >
            <a-select-option v-for="t in tags" :key="t.id" :value="t.id">
              <a-tag :color="t.color" style="margin-right: 4px">{{ t.name }}</a-tag>
              <span style="color: #bfbfbf; font-size: 12px">{{ t.type }}</span>
            </a-select-option>
          </a-select>
          <div class="tag-hint">
            保存后为该记录的最终标签集合（原有标签会被覆盖）。
            若选项为空，请先去「配置与字典 → 标签体系」维护标签。
          </div>
        </a-form-model-item>
      </a-form-model>
    </a-modal>

    <!-- 版本历史弹窗 -->
    <a-modal
      :visible="versionVisible"
      title="版本历史"
      :footer="null"
      width="720px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }"
      @cancel="versionVisible = false"
    >
      <a-table
        :columns="versionColumns"
        :data-source="versions"
        :loading="versionLoading"
        :pagination="false"
        size="small"
        row-key="id"
      >
        <template slot="rollback" slot-scope="text, row">
          <a-popconfirm
            :title="'确定回滚到 v' + row.versionNo + ' ？'"
            :get-popup-container="popupToBody"
            @confirm="doRollback(row)"
            ok-text="确定"
            cancel-text="取消"
          >
            <a>回滚</a>
          </a-popconfirm>
        </template>
      </a-table>
    </a-modal>
  </div>
</template>

<script>
import { get, post, put } from '../utils/request'

export default {
  name: 'MdmRecordManage',
  data() {
    return {
      domains: [],
      domainId: undefined,
      currentDomain: null,
      attrs: [],
      tags: [],
      keyword: '',
      status: undefined,
      tagId: undefined,
      // 2026-12-03：按字段映射版次筛选（等于某版）
      mappingVersion: null,
      records: [],
      recordTags: {},
      loading: false,
      exporting: false,
      pageNum: 1,
      pageSize: 20,
      total: 0,
      // 表单
      formVisible: false,
      formMode: 'create',
      saving: false,
      form: { recordCode: '', recordName: '', status: 'ACTIVE', isGoldenBool: false, source: '', attrs: {} },
      formRules: {
        recordCode: [{ required: true, message: '请输入编码', trigger: 'blur' }],
        recordName: [{ required: true, message: '请输入名称', trigger: 'blur' }]
      },
      // 查重
      dedupVisible: false,
      dedupResult: {},
      mergeTargetId: null,
      merging: false,
      // 版本
      versionVisible: false,
      versionLoading: false,
      versions: [],
      currentRecord: null,
      // 打标（2026-11-24）
      tagVisible: false,
      tagSaving: false,
      tagRecord: null,
      tagFormIds: []
    }
  },
  computed: {
    /** 只渲染可见字段（IS_VISIBLE 为空视为可见） */
    visibleAttrs() {
      return (this.attrs || []).filter(a => a.isVisible === undefined || a.isVisible === null || Number(a.isVisible) !== 0)
    },
    pagination() {
      return {
        current: this.pageNum,
        pageSize: this.pageSize,
        total: this.total,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50', '100'],
        showTotal: t => '共 ' + t + ' 条'
      }
    },
    columns() {
      const cols = [
        { title: '编码', dataIndex: 'recordCode', key: 'recordCode', width: 150 },
        {
          title: '名称',
          dataIndex: 'recordName',
          key: 'recordName',
          width: 200,
          scopedSlots: { customRender: 'nameCell' }
        },
        {
          title: '状态',
          dataIndex: 'status',
          key: 'status',
          width: 90,
          scopedSlots: { customRender: 'statusCell' }
        },
        { title: '来源', dataIndex: 'source', key: 'source', width: 90 },
        {
          // 2026-12-03：字段映射版次（该数据由第几版映射采集产生）
          // 配合筛选区的「版次」条件，可定位「某次改了映射之后采出来的数据」。
          // 命名刻意用「映射版次」而不是「版次」，以区别于记录自身的「修改次数」(VERSION)，
          // 两者含义完全不同、变化原因也不同。
          title: '映射版次',
          dataIndex: 'mappingVersion',
          key: 'mappingVersion',
          width: 80,
          customRender: (t) => (t === null || t === undefined ? '-' : 'V' + t)
        },
        {
          title: '标签',
          key: 'tags',
          width: 180,
          scopedSlots: { customRender: 'tagCell' }
        },
        {
          // 2026-12-01 新增：审计信息（双行显示 更新人 / 更新时间）
          // 后端已补 CREATE_BY/UPDATE_BY 映射，这里让「谁改的」在列表上可见。
          // 未更新过的记录回落显示创建人/创建时间。
          title: '更新人',
          key: 'audit',
          width: 130,
          scopedSlots: { customRender: 'auditCell' }
        }
      ]
      // 动态加可见业务字段
      this.visibleAttrs.slice(0, 4).forEach(a => {
        cols.push({
          title: a.attrName || a.attrCode,
          key: 'attr_' + a.attrCode,
          width: 130,
          customRender: (text, record) => this.attrValue(record, a.attrCode)
        })
      })
      cols.push({
        title: '操作',
        key: 'actions',
        width: 170,
        fixed: 'right',
        scopedSlots: { customRender: 'actions' }
      })
      return cols
    },
    dedupColumns() {
      return [
        { title: '目标', key: 'target', width: 60, scopedSlots: { customRender: 'target' } },
        { title: '编码', dataIndex: 'recordCode', key: 'recordCode', width: 140 },
        { title: '名称', dataIndex: 'recordName', key: 'recordName' },
        { title: '来源', dataIndex: 'source', key: 'source', width: 90 },
        { title: '相似度', dataIndex: 'similarity', key: 'similarity', width: 90 },
        { title: '命中规则', dataIndex: 'ruleName', key: 'ruleName', width: 180 },
        { title: '标记', key: 'action', width: 80, scopedSlots: { customRender: 'action' } }
      ]
    },
    dedupGroups() {
      const r = this.dedupResult || {}
      const groups = []
      const build = (list, title, prefix) => {
        if (!list || !list.length) return
        groups.push({
          key: prefix,
          title,
          items: list.map((m, i) => ({
            key: prefix + '_' + i,
            id: m.record ? m.record.id : null,
            recordCode: m.record ? m.record.recordCode : '',
            recordName: m.record ? m.record.recordName : '',
            source: m.record ? m.record.source : '',
            isGolden: m.record ? m.record.isGolden : '',
            similarity: m.similarity,
            ruleName: m.ruleName
          }))
        })
      }
      build(r.exactMatches, '编码完全相同', 'exact')
      build(r.fuzzyMatches, '相似度命中', 'fuzzy')
      build(r.customMatches, '自定义规则命中', 'custom')
      return groups
    },
    versionColumns() {
      return [
        { title: '版本', dataIndex: 'versionNo', key: 'versionNo', width: 80 },
        { title: '变更类型', dataIndex: 'changeType', key: 'changeType', width: 110 },
        { title: '操作人', dataIndex: 'changeUser', key: 'changeUser', width: 110 },
        { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 170 },
        { title: '操作', key: 'rollback', width: 90, scopedSlots: { customRender: 'rollback' } }
      ]
    }
  },
  mounted() {
    this.loadDomains()
    this.loadTags()
  },
  methods: {
    async loadDomains() {
      try {
        const res = await get('/mdm/domains')
        this.domains = (res && res.data) || []
      } catch (e) {
        this.domains = []
      }
    },
    async loadTags() {
      try {
        const res = await get('/mdm/tags/available')
        this.tags = (res && res.data) || []
      } catch (e) {
        this.tags = []
      }
    },
    async onDomainChange(val) {
      this.currentDomain = this.domains.find(d => d.id === val) || null
      this.attrs = []
      this.records = []
      this.recordTags = {}
      this.pageNum = 1
      if (!val) return
      await this.loadAttrs()
      await this.loadRecords()
    },
    async loadAttrs() {
      if (!this.domainId) return
      try {
        const res = await get('/mdm/domains/' + this.domainId + '/attributes')
        this.attrs = (res && res.data) || []
      } catch (e) {
        this.attrs = []
      }
    },
    async loadRecords() {
      if (!this.domainId) return
      this.loading = true
      try {
        // 后端 list 不支持 tagId，先按域/关键词/状态取全量再本地按标签过滤
        const params = { domainId: this.domainId }
        if (this.keyword) params.keyword = this.keyword
        if (this.status) params.status = this.status
        // 2026-12-03：版次筛选。指定历史版次时后端会回查版本快照还原当时的数据
        if (this.mappingVersion) params.mappingVersion = this.mappingVersion
        const res = await get('/mdm/records', params)
        let list = (res && res.data) || []
        if (this.tagId) {
          list = await this.filterByTag(list)
        }
        this.total = list.length
        const from = (this.pageNum - 1) * this.pageSize
        this.records = list.slice(from, from + this.pageSize)
        this.loadRecordTags()
      } catch (e) {
        this.records = []
        this.total = 0
      } finally {
        this.loading = false
      }
    },
    /** 按标签过滤：逐个记录查标签（记录数不大时可接受） */
    async filterByTag(list) {
      const out = []
      for (const r of list) {
        try {
          const t = await get('/mdm/records/' + r.id + '/tags')
          const tags = (t && t.data) || []
          if (tags.some(x => String(x.tagId) === String(this.tagId))) {
            out.push(r)
          }
        } catch (e) {
          // 单条失败不影响整体
        }
      }
      return out
    },
    async loadRecordTags() {
      const map = {}
      for (const r of this.records) {
        try {
          const res = await get('/mdm/records/' + r.id + '/tags')
          map[r.id] = (res && res.data) || []
        } catch (e) {
          map[r.id] = []
        }
      }
      this.recordTags = map
    },
    onTableChange(pag) {
      this.pageNum = pag.current
      this.pageSize = pag.pageSize
      this.loadRecords()
    },
    attrValue(record, code) {
      if (!record || !record.attributesJson) return ''
      try {
        const obj = JSON.parse(record.attributesJson)
        return obj[code] === undefined || obj[code] === null ? '' : obj[code]
      } catch (e) {
        return ''
      }
    },
    enumOptions(attr) {
      if (!attr.enumValues) return []
      return String(attr.enumValues)
        .split(',')
        .map(x => x.trim())
        .filter(Boolean)
    },
    ruleOf(attr) {
      const rules = []
      if (Number(attr.isMandatory) === 1) {
        rules.push({ required: true, message: '请输入' + (attr.attrName || attr.attrCode), trigger: 'blur' })
      }
      if (attr.validationRule) {
        try {
          const vr = JSON.parse(attr.validationRule)
          if (vr.type === 'REGEX' && vr.pattern) {
            rules.push({
              pattern: new RegExp(vr.pattern),
              message: vr.message || attr.validationMsg || '格式不正确',
              trigger: 'blur'
            })
          }
        } catch (e) {
          // 规则非法则忽略前端校验，交给后端
        }
      }
      return rules
    },
    openCreate() {
      this.formMode = 'create'
      this.form = { recordCode: '', recordName: '', status: 'ACTIVE', isGoldenBool: false, source: '', attrs: {} }
      this.visibleAttrs.forEach(a => {
        this.$set(this.form.attrs, a.attrCode, a.defaultValue || '')
      })
      this.formVisible = true
      this.$nextTick(() => {
        if (this.$refs.recordForm) this.$refs.recordForm.clearValidate()
      })
    },
    openEdit(record) {
      this.formMode = 'edit'
      this.currentRecord = record
      let attrs = {}
      try {
        attrs = record.attributesJson ? JSON.parse(record.attributesJson) : {}
      } catch (e) {
        attrs = {}
      }
      this.form = {
        recordCode: record.recordCode,
        recordName: record.recordName,
        status: record.status || 'ACTIVE',
        isGoldenBool: record.isGolden === 'Y',
        source: record.source || '',
        attrs: attrs
      }
      this.formVisible = true
      this.$nextTick(() => {
        if (this.$refs.recordForm) this.$refs.recordForm.clearValidate()
      })
    },
    saveRecord() {
      this.$refs.recordForm.validate(async valid => {
        if (!valid) return
        this.saving = true
        try {
          const payload = {
            domainId: this.domainId,
            recordCode: this.form.recordCode,
            recordName: this.form.recordName,
            status: this.form.status,
            isGolden: this.form.isGoldenBool ? 'Y' : 'N',
            source: this.form.source,
            attributesJson: JSON.stringify(this.form.attrs || {}),
            dataSource: 'MANUAL'
          }
          if (this.formMode === 'create') {
            await post('/mdm/records', payload)
            this.$message.success('新增成功')
          } else {
            payload.id = this.currentRecord.id
            await put('/mdm/records/' + this.currentRecord.id, payload)
            this.$message.success('保存成功')
          }
          this.formVisible = false
          await this.loadRecords()
        } catch (e) {
          // 错误提示已由 request.js 统一弹出
        } finally {
          this.saving = false
        }
      })
    },
    async checkDuplicate(record) {
      try {
        const res = await post('/mdm/records/' + record.id + '/find-duplicates', {})
        this.dedupResult = (res && res.data) || {}
        this.mergeTargetId = record.id
        this.currentRecord = record
        this.dedupVisible = true
      } catch (e) {
        this.dedupResult = {}
        this.dedupVisible = true
      }
    },
    async doMerge() {
      if (!this.mergeTargetId || !this.currentRecord) return
      const sourceIds = []
      this.dedupGroups.forEach(g => {
        g.items.forEach(it => {
          if (it.id && it.id !== this.mergeTargetId) sourceIds.push(it.id)
        })
      })
      if (!sourceIds.length) {
        this.$message.warning('没有可合并的源记录')
        return
      }
      this.merging = true
      try {
        for (const sid of sourceIds) {
          await post('/mdm/records/merge', {
            sourceRecordId: sid,
            targetRecordId: this.mergeTargetId,
            mergeType: 'MERGE',
            operator: (this.$store && this.$store.state.user && this.$store.state.user.name) || 'admin'
          })
        }
        this.$message.success('已合并 ' + sourceIds.length + ' 条记录')
        this.dedupVisible = false
        await this.loadRecords()
      } catch (e) {
        // 统一提示
      } finally {
        this.merging = false
      }
    },
    /** 打开打标弹窗：回填该记录已有标签 */
    openTag(record) {
      this.tagRecord = record
      const exist = this.recordTags[record.id] || []
      this.tagFormIds = exist.map(x => x.tagId)
      this.tagVisible = true
    },
    /** 保存标签（覆盖式：后端先清空再重建） */
    async saveTag() {
      if (!this.tagRecord) return
      this.tagSaving = true
      try {
        await post('/mdm/records/' + this.tagRecord.id + '/tags', {
          tagIds: this.tagFormIds,
          taggedBy: ''
        })
        this.$message.success('标签已保存')
        this.tagVisible = false
        await this.loadRecordTags()
      } catch (e) {
        // 统一提示
      } finally {
        this.tagSaving = false
      }
    },
    async openVersion(record) {
      this.currentRecord = record
      this.versionVisible = true
      this.versionLoading = true
      try {
        const res = await get('/mdm/records/' + record.id + '/versions')
        this.versions = (res && res.data) || []
      } catch (e) {
        this.versions = []
      } finally {
        this.versionLoading = false
      }
    },
    async doRollback(row) {
      try {
        await post('/mdm/records/' + this.currentRecord.id + '/rollback?targetVersion=' + row.versionNo, {})
        this.$message.success('已回滚到 v' + row.versionNo)
        this.versionVisible = false
        await this.loadRecords()
      } catch (e) {
        // 统一提示
      }
    },
    /** 导出当前筛选结果为 CSV（浏览器直接下载） */
    exportCsv() {
      if (!this.domainId) return
      this.exporting = true
      const params = new URLSearchParams()
      params.append('domainId', this.domainId)
      if (this.keyword) params.append('keyword', this.keyword)
      if (this.status) params.append('status', this.status)
      if (this.tagId) params.append('tagId', this.tagId)
      const base = (window.__POWERED_BY_WUJIE__ && window.__INJECTED_PUBLIC_PATH_BY_QIANKUN__)
        ? ''
        : ''
      // 用 a 标签触发下载，避免 axios 处理二进制
      const url = '/api/form/mdm/records/export-file?' + params.toString()
      const a = document.createElement('a')
      a.href = url
      a.download = 'mdm_records.csv'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => {
        this.exporting = false
      }, 800)
    },
    statusText(s) {
      if (s === 'ACTIVE') return '生效'
      if (s === 'DRAFT') return '草稿'
      if (s === 'DISABLED') return '停用'
      return s || '—'
    },
    statusColor(s) {
      if (s === 'ACTIVE') return 'green'
      if (s === 'DRAFT') return ''
      if (s === 'DISABLED') return 'red'
      return ''
    },
    /**
     * 紧凑时间：2026-12-01 16:30:00 → 12-01 16:30
     * 列表列宽有限，只保留月日时分；完整值放在 title 里。
     */
    shortTime(t) {
      if (!t) return ''
      const s = String(t)
      const m = /(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(s)
      if (m) return m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5]
      return s.length > 11 ? s.slice(0, 11) : s
    },
    /** hover 提示：完整审计信息（谁创建/谁更新，各是什么时间） */
    auditFullTitle(record) {
      const cU = record.createBy || '—'
      const cT = record.createTime || '—'
      const uU = record.updateBy || '—'
      const uT = record.updateTime || '—'
      return '创建：' + cU + '  ' + cT + '\n更新：' + uU + '  ' + uT
    },
    popupToBody() {
      return document.body
    }
  }
}
</script>

<style lang="less" scoped>
@import './mdm-table.less';

.mdm-record-manage {
  padding: 12px 16px 24px;
  background: #f5f7fa;
  min-height: 100%;
}

.rm-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 12px;
  background: #fff;
  border-radius: 6px;
}
.rm-label {
  font-size: 12px;
  color: #8c8c8c;
  margin-left: 4px;
}
.rm-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.rm-card {
  background: #fff;
  border-radius: 6px;
}
.rm-name {
  color: #262626;
}
.rm-golden {
  margin-left: 6px;
}
.rm-tag {
  margin-bottom: 2px;
}
.rm-muted {
  color: #bfbfbf;
}
/* 审计信息：更新人 + 更新时间（双行，行距紧凑但不拥挤） */
.rm-audit {
  line-height: 1.5;
}
.rm-audit-user {
  font-size: 12px;
  color: #475569;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rm-audit-time {
  font-size: 11px;
  color: #94a3b8;
  font-family: monospace;
}
.rm-field-hint {
  font-size: 12px;
  color: #bfbfbf;
  line-height: 1.6;
}

.tag-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #bfbfbf;
  line-height: 1.6;
}

.dd-group {
  margin-bottom: 14px;
}
.dd-group-title {
  font-size: 13px;
  font-weight: 600;
  color: #595959;
  margin-bottom: 6px;
}
.dd-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}
.dd-hint {
  font-size: 12px;
  color: #8c8c8c;
}
</style>
