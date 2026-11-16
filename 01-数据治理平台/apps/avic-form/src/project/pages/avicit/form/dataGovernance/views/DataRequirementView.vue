<!--
  我要提需求页面组件（业务端）
  功能：业务人员提交数据相关需求，包括新数据资产、报表、分析指标等
  V5.4 新增
-->
<template>
<div class="data-requirement-page">
  <!-- 页面标题栏 --><a-card :bordered="false" title="提交数据需求">
    <a-form layout="vertical" @submit="handleSubmit">
      <!-- 需求类型 -->
      <a-form-item label="需求类型" required>
        <a-select v-model="reqType" placeholder="请选择需求类型">
          <a-select-option value="new-data">新增数据资产</a-select-option>
          <a-select-option value="report">新增业务报表</a-select-option>
          <a-select-option value="metric">新增分析指标</a-select-option>
          <a-select-option value="api">新增数据接口</a-select-option>
          <a-select-option value="quality">数据质量改进</a-select-option>
          <a-select-option value="other">其他需求</a-select-option>
        </a-select>
      </a-form-item>

      <!-- 业务场景 -->
      <a-form-item label="所属业务场景" required>
        <a-select v-model="businessScene" placeholder="请选择对应的业务场景">
          <a-select-option value="flight">飞行运行</a-select-option>
          <a-select-option value="engine">发动机监控</a-select-option>
          <a-select-option value="maintenance">维修保障</a-select-option>
          <a-select-option value="production">生产制造</a-select-option>
          <a-select-option value="hr">人力培训</a-select-option>
          <a-select-option value="finance">财务管理</a-select-option>
          <a-select-option value="other">其他</a-select-option>
        </a-select>
      </a-form-item>

      <!-- 需求标题 -->
      <a-form-item label="需求标题" required>
        <a-input v-model="title" placeholder="请简要描述需求，如：新增发动机振动频谱趋势报表" :maxLength="100" />
      </a-form-item>

      <!-- 需求描述 -->
      <a-form-item label="需求详情" required>
        <a-textarea
          v-model="description"
          :rows="5"
          placeholder="请详细描述您的需求，包括：&#13;&#10;1. 需要什么样的数据或报表&#13;&#10;2. 需要包含哪些指标/字段&#13;&#10;3. 使用的目的和场景&#13;&#10;4. 期望的频率（实时/每日/每周等）&#13;&#10;5. 其他补充说明"
        />
      </a-form-item>

      <!-- 优先级 -->
      <a-form-item label="紧急程度">
        <a-radio-group v-model="priority">
          <a-radio value="normal">普通</a-radio>
          <a-radio value="urgent">紧急</a-radio>
        </a-radio-group>
      </a-form-item>

      <!-- 联系人 -->
      <a-form-item label="联系人" required>
        <a-input v-model="contact" placeholder="请输入您的姓名或联系方式" />
      </a-form-item>

      <!-- 提交 -->
      <a-form-item>
        <a-button type="primary" html-type="submit" :loading="submitting" block size="large">
          提交需求
        </a-button>
      </a-form-item>
    </a-form>
  </a-card>

  <!-- 说明 -->
  <a-card :bordered="false" title="需求处理说明" style="margin-top:16px">
    <a-alert type="info" showIcon>
      <template slot="message">
        <div>
          <p><strong>需求受理流程：</strong></p>
          <ul>
            <li>提交后由数据管理员统一受理和评估</li>
            <li>需求评审通过后进入开发排期</li>
            <li>处理完成后会通知您结果</li>
          </ul>
          <p><strong>温馨提示：</strong></p>
          <ul>
            <li>需求描述越详细，处理效率越高</li>
            <li>如已有现成的类似数据，管理员会直接指引您使用</li>
            <li>也可先在"数据超市"中查看是否已有需要的数据资产</li>
            <li>紧急需求请标注优先级并说明原因</li>
          </ul>
        </div>
      </template>
    </a-alert>
  </a-card>

  <!-- 提交成功 -->
  <a-result
    v-if="submitResult === 'success'"
    status="success"
    title="需求已成功提交"
    sub-title="数据管理员将尽快评估您的需求，请留意消息通知"
  >
    <template #extra>
      <a-button type="primary" @click="resetForm">继续提交</a-button>
    </template>
  </a-result>
</div>
</template>

<script>

export default {
  name: 'DataRequirementView',
  components: {},
  data() {
    return {
      reqType: undefined,
      businessScene: undefined,
      title: '',
      description: '',
      priority: 'normal',
      contact: '',
      submitting: false,
      submitResult: null
    }
  },
  mounted() {
  },
  methods: {
    async handleSubmit(e) {
      e.preventDefault()
      if (!this.reqType || !this.businessScene || !this.title || !this.description || !this.contact) {
        this.$message.warning('请填写完整信息')
        return
      }
      this.submitting = true
      try {
        // Mock提交
        await new Promise(resolve => setTimeout(resolve, 1000))
        this.submitResult = 'success'
      } catch (e) {
        this.$message.error('提交失败：' + (e.message || '未知错误'))
      } finally {
        this.submitting = false
      }
    },
    resetForm() {
      this.submitResult = null
      this.reqType = undefined
      this.businessScene = undefined
      this.title = ''
      this.description = ''
      this.priority = 'normal'
    }
  }
}
</script>

<style>
.data-requirement-page {
  max-width: 800px;
  margin: 0 auto;

  .ant-card {
    border-radius: 8px;
  }
}
</style>
