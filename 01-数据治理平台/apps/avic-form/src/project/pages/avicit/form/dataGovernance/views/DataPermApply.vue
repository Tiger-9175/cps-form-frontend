<!--
  我要用数据页面组件（业务端）
  功能：业务人员申请使用数据资产，采用业务化语言，隐藏IT术语
  V5.4 改造：UI和措辞全面业务化
-->
<template>
<div class="data-use-apply-page">
  <div class="page-section-header">
    <h3 class="page-title">
      <span class="title-bar"></span>
      我要用数据
    </h3>
  </div>

  <a-card :bordered="false" title="数据使用申请">
    <a-form layout="vertical" @submit="handleSubmit">
      <a-form-item label="数据获取方式" required>
        <a-radio-group v-model="objectType" class="type-radio-group">
          <a-radio value="TABLE">按数据资产申请</a-radio>
          <a-radio value="DOMAIN">按业务领域申请</a-radio>
        </a-radio-group>
      </a-form-item>

      <a-form-item v-if="objectType === 'TABLE'" label="数据资产" required>
        <a-input v-model="tableName" placeholder="请输入数据资产名称，如：飞行记录数据、发动机遥测数据" />
      </a-form-item>

      <a-form-item v-if="objectType === 'DOMAIN'" label="业务领域" required>
        <a-tree-select
          v-model="selectedDomainId"
          :treeData="domainTreeData"
          treeDefaultExpandAll
          placeholder="请选择需要的业务领域（如飞行运行、维修保障等）"
          style="width:100%"
          allowClear
          :replaceFields="{ title: 'domainName', key: 'id', value: 'id' }"
        />
      </a-form-item>

      <a-form-item label="使用目的" required>
        <a-select v-model="usePurpose" placeholder="请选择数据使用目的">
          <a-select-option v-for="p in purposeList" :key="p.value" :value="p.value">
            {{ p.label }}
          </a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item label="使用说明" required>
        <a-textarea v-model="reason" :rows="3" placeholder="请说明具体用途，如：用于月度安全运行分析报告、发动机健康趋势监控等" />
      </a-form-item>

      <a-form-item label="使用期限">
        <NativeDateRangePicker v-model="expireTime" :range="false" placeholder="不填写则长期有效" style="width:100%" />
      </a-form-item>

      <a-form-item label="申请人">
        <a-input v-model="applicant" placeholder="请输入您的姓名或工号" />
      </a-form-item>

      <a-form-item>
        <a-button type="primary" html-type="submit" :loading="submitting" block size="large">
          提交申请
        </a-button>
      </a-form-item>
    </a-form>
  </a-card>

  <a-card :bordered="false" title="使用说明" style="margin-top:16px">
    <a-alert type="info" showIcon>
      <template slot="message">
        <div>
          <p><strong>申请流程：</strong></p>
          <ul>
            <li>提交申请后，由数据管理员审核</li>
            <li>审批通过后即可在权限范围内使用数据</li>
            <li>可在"我的申请"中查看审批进度</li>
          </ul>
          <p><strong>温馨提示：</strong></p>
          <ul>
            <li>按业务领域申请后，该领域下的所有数据资产均可使用</li>
            <li>不填写使用期限则长期有效</li>
            <li>如不确定需要哪个数据资产，可在"数据超市"中先浏览再申请</li>
            <li>如需的数据不在列表中，可前往"我要提需求"提交需求</li>
          </ul>
        </div>
      </template>
    </a-alert>
  </a-card>

  <a-result
    v-if="submitResult === 'success'"
    status="success"
    title="申请已成功提交"
    sub-title="请等待数据管理员审核，您可在我的申请中查看进度"
  >
    <template slot="extra">
      <a-button type="primary" @click="resetForm">继续申请</a-button>
      <a-button @click="goToMyRequests">查看我的申请</a-button>
    </template>
  </a-result>
</div>
</template>

<script>
import businessDomainService from '../data/businessDomainService'
import NativeDateRangePicker from '../components/NativeDateRangePicker.vue'

export default {
  name: 'DataPermApply',
  components: { NativeDateRangePicker },
  data() {
    return {
      objectType: 'TABLE',
      tableName: '',
      selectedDomainId: undefined,
      usePurpose: undefined,
      reason: '',
      expireTime: null,
      applicant: '',
      submitting: false,
      submitResult: null,
      domainTreeData: [],
      purposeList: [
        { value: 'daily-report', label: '日常报表分析' },
        { value: 'safety-monitor', label: '安全运行监控' },
        { value: 'quality-check', label: '质量检验分析' },
        { value: 'maintenance', label: '维修保障决策' },
        { value: 'engine-health', label: '发动机健康管理' },
        { value: 'inventory', label: '备件库存管理' },
        { value: 'training', label: '培训效果评估' },
        { value: 'finance', label: '财务成本核算' },
        { value: 'other', label: '其他用途' }
      ]
    }
  },
  mounted() {
    this.loadReferenceData()
  },
  methods: {
    async loadReferenceData() {
      try {
        const domainRes = await businessDomainService.getTree()
        this.domainTreeData = this.transformDomainTree(domainRes)
      } catch (e) {
        console.error('加载业务域树失败:', e)
      }
    },
    transformDomainTree(domains) {
      if (!domains || !domains.length) return []
      return domains.map(d => ({
        id: d.id,
        domainName: d.domainName,
        children: d.children ? this.transformDomainTree(d.children) : undefined
      }))
    },
    async handleSubmit(e) {
      e.preventDefault()
      if (!this.applicant || !this.usePurpose || !this.reason) {
        this.$message.warning('请填写完整信息')
        return
      }
      if (this.objectType === 'TABLE' && !this.tableName) {
        this.$message.warning('请输入数据资产名称')
        return
      }
      if (this.objectType === 'DOMAIN' && !this.selectedDomainId) {
        this.$message.warning('请选择业务领域')
        return
      }
      this.submitting = true
      try {
        // mock: 模拟提交成功
        await new Promise(resolve => setTimeout(resolve, 800))
        this.submitResult = 'success'
      } catch (e) {
        this.$message.error('提交失败：' + (e.message || '未知错误'))
      } finally {
        this.submitting = false
      }
    },
    resetForm() {
      this.submitResult = null
      this.objectType = 'TABLE'
      this.tableName = ''
      this.selectedDomainId = undefined
      this.usePurpose = undefined
      this.reason = ''
      this.expireTime = null
    },
    goToMyRequests() {
      this.$emit('navigate', { path: 'my-perm-requests' })
    }
  }
}
</script>

<style>
.data-use-apply-page {
  max-width: 800px;
  margin: 0 auto;
}

.data-use-apply-page .ant-card {
  border-radius: 8px;
}

.data-use-apply-page .type-radio-group .ant-radio-wrapper {
  margin-right: 24px;
  font-size: 14px;
}
</style>
