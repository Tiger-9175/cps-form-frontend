<!--
  GB/T 43697 安全分类分级打标组件
  功能：基于「配置与字典 → 安全分类字典」维护的 GB/T 43697 分类/分级字典，对数据表执行表级安全分类分级打标
  数据来源：字典选项通过 labelDictService.getOptions() 加载；打标结果通过 tableMetaService.updateLabels 回写
-->
<template>
  <div class="gbt43697-view">
    <!-- 页面标题 --><!-- 定位说明 -->
    <a-alert type="info" show-icon style="margin: 8px 0;">
      <template slot="message">
        <strong>③ 安全分类分级</strong> · 标准依据：GB/T 43697 数据分类分级国家标准
      </template>
      <template slot="description">
        <div><b>维度含义：</b>数据内容的安全分类（4大类：个人信息/组织经营/公共/法定）× 安全级别（3级），回答"数据涉及什么内容+多敏感"</div>
        <div><b>适用层级：</b>表级</div>
        <div><b>落地字段：</b>TABLE_BUSINESS_META.SECURITY_CATEGORY + SECURITY_LEVEL</div>
        <div><b>下游消费：</b>数据安全合规检查 + 资产目录安全标签展示</div>
        <div><b>与其他Tab关系：</b>与①密级正交（密级=保密法合规，安全分类分级=内容敏感性），与②行业业务分类正交（业务领域 vs 安全内容）</div>
        <div><b>字典维护：</b>分类/分级字典的定义与增删改，请前往「元数据管理 → 配置与字典 → 安全分类字典」</div>
        <div><b>本视图定位：</b>基于字典对数据表执行安全分类分级打标</div>
      </template>
    </a-alert>

    <!-- 表级安全分类分级打标 -->
    <a-row :gutter="16">
      <a-col :span="24">
        <a-card title="表级安全分类分级打标" size="small" :bordered="false">
          <a-row :gutter="12">
            <a-col :span="8">
              <span class="label">目标表：</span>
              <a-select
                v-model="markingForm.tableId"
                placeholder="选择数据表"
                show-search
                option-filter-prop="children"
                style="width: 100%"
                @change="onMarkingTableChange"
              >
                <a-select-option v-for="t in tableList" :key="t.id" :value="t.id">
                  {{ t.tableName }}
                </a-select-option>
              </a-select>
            </a-col>
            <a-col :span="6">
              <span class="label">安全分类：</span>
              <a-select v-model="markingForm.securityCategory" placeholder="选择分类" style="width: 100%" @change="onSecurityCategoryChange">
                <a-select-option v-for="c in securityCategories" :key="c.code" :value="c.code">{{ c.name }}</a-select-option>
              </a-select>
            </a-col>
            <a-col :span="6">
              <span class="label">安全级别：</span>
              <a-select v-model="markingForm.securityLevel" placeholder="选择级别" style="width: 100%" :disabled="!markingForm.securityCategory">
                <a-select-option v-for="lv in currentLevels" :key="lv.code" :value="lv.code">{{ lv.name }}</a-select-option>
              </a-select>
            </a-col>
            <a-col :span="4">
              <a-button type="primary" block icon="safety-certificate" :disabled="!markingForm.tableId" @click="applySecurityMarking">
                应用分级
              </a-button>
            </a-col>
          </a-row>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script>
import labelDictService from '../data/labelDictService'
import tableMetaService from '../data/tableMetaService'

export default {
  name: 'ClassificationGbt43697View',
  data() {
    return {
      loading: false,
      securityCategories: [],
      securityLevelsMap: {},
      tableList: [],
      markingForm: { tableId: undefined, securityCategory: undefined, securityLevel: undefined }
    }
  },
  computed: {
    currentLevels() {
      if (!this.markingForm.securityCategory) return []
      return this.securityLevelsMap[this.markingForm.securityCategory] || []
    }
  },
  mounted() {
    this.loadData()
    this.loadTableList()
  },
  methods: {
    async loadData() {
      this.loading = true
      try {
        const options = await labelDictService.getOptions()
        this.securityCategories = options.securityCategories || []
        this.securityLevelsMap = options.securityLevels || {}
      } catch (e) {
        // 2026-09-01 移除"mock 模式回退"：
        //   原实现在接口异常时静默塞入硬编码的分类/级别字典，页面显示正常但数据并非来自 Oracle，
        //   会导致按错误的 GB/T 43697 分类定级。现改为置空并明确报错，让故障可见。
        console.error('[ClassificationGbt43697View] 分类字典加载失败', e)
        this.securityCategories = []
        this.securityLevelsMap = {}
        this.$message.error('数据分类字典加载失败，请检查后端服务')
      } finally {
        this.loading = false
      }
    },
    // 注：loadMockData() 已于 2026-09-01 删除——原为接口异常时的硬编码分类/级别字典兜底，
    //   会掩盖故障并展示非 Oracle 来源的定级依据。现接口异常一律置空并报错（见 loadData 的 catch）。
    async loadTableList() {
      try {
        const res = await tableMetaService.getList({ pageSize: 200 })
        this.tableList = res.data || []
      } catch (e) {
        this.tableList = []
      }
    },
    onMarkingTableChange() {
      this.markingForm.securityCategory = undefined
      this.markingForm.securityLevel = undefined
    },
    onSecurityCategoryChange() {
      this.markingForm.securityLevel = undefined
    },
    async applySecurityMarking() {
      if (!this.markingForm.tableId || !this.markingForm.securityCategory || !this.markingForm.securityLevel) {
        this.$message.warning('请完整选择数据表、安全分类与安全级别')
        return
      }
      try {
        await tableMetaService.updateLabels(this.markingForm.tableId, {
          securityCategory: this.markingForm.securityCategory,
          securityLevel: this.markingForm.securityLevel
        })
        this.$message.success('安全分类分级已应用并回写元数据')
        this.markingForm = { tableId: undefined, securityCategory: undefined, securityLevel: undefined }
      } catch (e) {
        this.$message.error('安全分级应用失败')
      }
    }
  }
}
</script>

<style lang="less" scoped>
.gbt43697-view {
  padding: 16px;
  height: 100%;
  overflow: auto;
}

.gbt43697-view .label {
  display: block;
  margin-bottom: 4px;
  color: #666;
  font-size: 13px;
}
</style>
