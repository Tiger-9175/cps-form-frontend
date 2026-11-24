<!--
  MDM 域新建/编辑弹窗
  @since 2026-08-06
-->
<template>
  <a-modal
    :visible="visible"
    :title="isEdit ? '编辑主数据域' : '新建主数据域'"
    width="560px"
    :confirm-loading="submitting"
    @ok="handleOk"
    @cancel="$emit('close')"
  >
    <a-form-model :model="localForm" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
      <a-form-model-item label="域编码" required>
        <a-input v-model="localForm.domainCode" placeholder="如 CUSTOMER / SUPPLIER / ORG" :disabled="isEdit" />
      </a-form-model-item>
      <a-form-model-item label="域名称" required>
        <a-input v-model="localForm.domainName" placeholder="如 客户主数据" />
      </a-form-model-item>
      <a-form-model-item label="所属数据架构">
        <a-tree-select
          v-model="localForm.businessDomainCode"
          :tree-data="businessDomainTree"
          :dropdown-style="{ maxHeight: '300px', overflow: 'auto' }"
          placeholder="选择归属数据架构（树形选择）"
          allow-clear
          show-search
          tree-node-filter-prop="title"
          tree-default-expand-all
          :loading="businessDomainLoading"
          style="width: 100%"
          @change="onBusinessDomainChange"
        />
      </a-form-model-item>
      <a-form-model-item label="安全分级">
        <a-select
          v-model="localForm.securityGradeCode"
          placeholder="选择数据安全分级"
          allowClear
          show-search
          option-filter-prop="label"
          :loading="securityGradeLoading"
          @change="onSecurityGradeChange"
        >
          <a-select-option v-for="item in securityGradeOptions" :key="item.gradeCode" :value="item.gradeCode" :label="item.gradeName">
            <a-tag :color="item.color" style="margin-right: 4px">{{ item.gradeName }}</a-tag>
            <span style="color: #999">L{{ item.gradeLevel }}</span>
          </a-select-option>
        </a-select>
      </a-form-model-item>
      <!-- 2026-11-24：标签复用【配置与字典 → 标签体系】，一个域可打多个 -->
      <a-form-model-item label="标签">
        <a-select
          v-model="localForm.tagIds"
          mode="multiple"
          placeholder="选择标签（可多选）"
          allowClear
          show-search
          option-filter-prop="children"
          :loading="tagLoading"
          style="width: 100%"
        >
          <a-select-option v-for="t in tagOptions" :key="t.id" :value="t.id">
            <a-tag :color="t.color" style="margin-right: 4px">{{ t.name }}</a-tag>
            <span style="color: #bfbfbf; font-size: 12px">{{ t.type }}</span>
          </a-select-option>
        </a-select>
        <div class="dm-hint">标签来自「配置与字典 → 标签体系」，若选项为空请先去那里维护</div>
      </a-form-model-item>
      <a-form-model-item label="描述">
        <a-textarea v-model="localForm.description" :rows="3" placeholder="域用途描述" />
      </a-form-model-item>
      <a-form-model-item label="关联元数据表（选填）" :extra="'与「属性定义」互不依赖，两者为独立配置。若选择了元数据表，保存后系统会自动将该表的全部字段导入到「属性定义」中，后续仍可单独增改。'">
        <a-select
          v-model="localForm.metaTableId"
          placeholder="选择关联的元数据表（可选）"
          allowClear
          show-search
          option-filter-prop="label"
          :loading="metaTableLoading"
        >
          <a-select-option v-for="item in metaTableOptions" :key="item.id" :value="item.id" :label="item.tableName">
            {{ item.tableName }}（{{ item.businessName || item.tableName }}）
          </a-select-option>
        </a-select>
      </a-form-model-item>
      <a-form-model-item label="资产分类目录">
        <a-tree-select
          v-model="localForm.assetCatalogId"
          :tree-data="assetCategoryTree"
          :dropdown-style="{ maxHeight: '300px', overflow: 'auto' }"
          placeholder="选择 GB/T 47949 资产分类目录（可选）"
          allow-clear
          tree-default-expand-all
          style="width: 100%"
          @change="onAssetCatalogChange"
        />
      </a-form-model-item>
      <a-form-model-item label="图标">
        <a-input v-model="localForm.icon" placeholder="Ant Design 图标名，如 database" />
      </a-form-model-item>
      <a-form-model-item label="排序">
        <a-input-number v-model="localForm.sortOrder" :min="0" />
      </a-form-model-item>
      <a-form-model-item label="状态">
        <a-radio-group v-model="localForm.status">
          <a-radio value="ENABLED">启用</a-radio>
          <a-radio value="DISABLED">停用</a-radio>
        </a-radio-group>
      </a-form-model-item>
    </a-form-model>
  </a-modal>
</template>

<script>
import { get, post } from '../../utils/request'

const EMPTY_FORM = {
  domainCode: '', domainName: '', description: '', icon: '', sortOrder: 0, status: 'ENABLED',
  businessDomainCode: undefined, businessDomainName: '',
  securityGradeCode: undefined, securityGradeName: '',
  metaTableId: null, assetCatalogId: null, assetCatalogName: '',
  tagIds: []
}

export default {
  name: 'MdmDomainModal',
  props: {
    visible: { type: Boolean, default: false },
    domain: { type: Object, default: null },
    submitting: { type: Boolean, default: false },
    businessDomainTree: { type: Array, default: () => [] },
    businessDomainLoading: { type: Boolean, default: false },
    securityGradeOptions: { type: Array, default: () => [] },
    securityGradeLoading: { type: Boolean, default: false },
    metaTableOptions: { type: Array, default: () => [] },
    metaTableLoading: { type: Boolean, default: false },
    assetCategoryTree: { type: Array, default: () => [] }
  },
  data() {
    return {
      localForm: { ...EMPTY_FORM },
      tagOptions: [],
      tagLoading: false
    }
  },
  created() {
    this.loadTagOptions()
  },
  computed: {
    isEdit() {
      return !!(this.domain && (this.domain.domainCode || this.domain.DOMAIN_CODE))
    }
  },
  watch: {
    domain: {
      immediate: true,
      handler(val) {
        if (val && (val.domainCode || val.DOMAIN_CODE)) {
          this.localForm = {
            domainCode: val.domainCode || val.DOMAIN_CODE,
            domainName: val.domainName || val.DOMAIN_NAME,
            description: val.description || val.DESCRIPTION || '',
            icon: val.icon || val.ICON || '',
            sortOrder: val.sortOrder || val.SORT_ORDER || 0,
            status: val.status || val.STATUS || 'ENABLED',
            businessDomainCode: val.businessDomainCode || undefined,
            businessDomainName: val.businessDomainName || '',
            securityGradeCode: val.securityGradeCode || undefined,
            securityGradeName: val.securityGradeName || '',
            metaTableId: val.metaTableId || null,
            assetCatalogId: val.assetCatalogId || null,
            assetCatalogName: val.assetCatalogName || '',
            tagIds: []
          }
          // 编辑态：拉取该域已打的标签回填
          const id = val.id || val.ID
          if (id) {
            this.loadDomainTags(id)
          }
        } else {
          this.localForm = { ...EMPTY_FORM }
        }
      }
    }
  },
  methods: {
    async loadTagOptions() {
      this.tagLoading = true
      try {
        const res = await get('/mdm/tags/available')
        this.tagOptions = (res && res.data) || []
      } catch (e) {
        this.tagOptions = []
      } finally {
        this.tagLoading = false
      }
    },
    async loadDomainTags(domainId) {
      try {
        const res = await get('/mdm/domains/' + domainId + '/tags')
        const list = (res && res.data) || []
        this.localForm.tagIds = list.map(x => x.tagId)
      } catch (e) {
        this.localForm.tagIds = []
      }
    },
    onBusinessDomainChange(value) {
      let name = ''
      const find = (nodes) => {
        for (const n of nodes) {
          if (String(n.value) === String(value)) { name = n.title; return true }
          if (n.children && n.children.length && find(n.children)) return true
        }
        return false
      }
      find(this.businessDomainTree || [])
      this.localForm.businessDomainName = value ? name : ''
    },
    onSecurityGradeChange(value) {
      const item = this.securityGradeOptions.find(g => g.gradeCode === value)
      this.localForm.securityGradeName = item ? item.gradeName : ''
    },
    onAssetCatalogChange(value) {
      // name resolution handled by parent via assetCategoryFlat
      this.$emit('asset-catalog-change', value)
    },
    handleOk() {
      this.$emit('save', { ...this.localForm })
    }
  }
}
</script>

<style lang="less" scoped>
.dm-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #bfbfbf;
  line-height: 1.6;
}
</style>
