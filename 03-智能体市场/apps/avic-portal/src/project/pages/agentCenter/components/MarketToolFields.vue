<template>
  <section class="tool-settings" aria-label="超市应用配置">
    <h3>登录方式</h3>
    <a-form-item>
      <a-radio-group :value="loginMode" button-style="solid" @change="$emit('login-mode', $event.target.value)">
        <a-radio-button value="direct">直接打开</a-radio-button>
        <a-radio-button value="oidc">CPS 免密登录</a-radio-button>
      </a-radio-group>
    </a-form-item>
    <a-form-item
      v-if="loginMode === 'oidc'"
      label="CPS 免密客户端 ID"
      required
      :validate-status="clientError ? 'error' : ''"
      :help="clientError"
    >
      <a-input :value="clientId" :max-length="128" placeholder="填写 IdP 中登记的客户端 ID" @input="$emit('client-id', $event.target.value)" />
    </a-form-item>

    <h3>性能监控</h3>
    <a-spin :spinning="loading">
      <a-alert v-if="error" type="error" show-icon>
        <template slot="message">未能加载超市运行配置，请<a @click="$emit('reload')">重试</a>。</template>
      </a-alert>
      <template v-else>
        <div class="setting-line">
          <label>入口和负载监控</label>
          <a-switch :checked="value.monitorEnabled" @change="patch('monitorEnabled', $event)" />
        </div>
        <div v-if="value.monitorEnabled" class="monitor-fields">
          <a-form-item label="监控模型" extra="留空时只检查应用入口。">
            <a-select
              mode="multiple"
              :value="value.capacityModels"
              placeholder="选择应用使用的模型"
              option-filter-prop="children"
              @change="patch('capacityModels', $event)"
            >
              <a-select-option v-for="model in models" :key="model" :value="model">{{ model }}</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="槽位上限" extra="填 0 由监控按模型配置计算。">
            <a-input-number :value="value.capacitySlots" :min="0" :max="2147483647" :precision="0"
              @change="patch('capacitySlots', $event == null || $event === '' ? 0 : $event)" />
          </a-form-item>
        </div>
        <h3>用户提示</h3>
        <div class="setting-line">
          <label>打开时提示较忙、排队或入口异常</label>
          <a-switch :checked="value.noticeEnabled" :disabled="!value.monitorEnabled"
            @change="patch('noticeEnabled', $event)" />
        </div>
      </template>
    </a-spin>
  </section>
</template>

<script>
export default {
  name: 'MarketToolFields',
  props: {
    value: { type: Object, required: true },
    loginMode: { type: String, required: true },
    clientId: { type: String, default: '' },
    clientError: { type: String, default: '' },
    models: { type: Array, default: () => [] },
    loading: Boolean,
    error: Boolean
  },
  methods: {
    patch(key, value) {
      this.$emit('input', { ...this.value, [key]: value })
    }
  }
}
</script>

<style scoped>
.tool-settings { padding: 18px 20px; margin: 8px 0 20px; border: 1px solid #dbe5ef; border-radius: 12px; background: #f7fafc; }
.tool-settings h3 { font-size: 14px; font-weight: 650; color: #152c42; margin: 0 0 14px; }
.setting-line { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
.setting-line label { font-size: 13px; color: #345168; }
.monitor-fields { display: grid; grid-template-columns: minmax(0, 1fr) 170px; gap: 14px; }
@media (max-width: 560px) { .monitor-fields { grid-template-columns: minmax(0, 1fr); gap: 0; } }
</style>
