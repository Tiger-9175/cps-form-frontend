<template>
  <div class="alert-page">
    <div class="alert-head">
      <div>
        <div class="alert-title">阈值告警</div>
        <div class="alert-desc">
          对已登记指标的查询结果设置阈值；命中后写入告警事件并在回答卡片提示。
          同一规则 10 分钟内只触发一次，当前为站内提醒。
        </div>
      </div>
      <a-button type="primary" icon="plus" @click="openCreate">新建规则</a-button>
    </div>

    <div class="alert-card">
      <div class="card-head">
        <span>告警规则</span>
        <a-button size="small" icon="reload" :loading="loading" @click="loadRules" />
      </div>
      <a-table
        :columns="ruleColumns"
        :data-source="rules"
        :loading="loading"
        row-key="id"
        size="middle"
        :pagination="false"
      >
        <template slot="operator" slot-scope="text, record">
          <span class="cond">{{ operatorLabel(text) }} {{ record.threshold }}</span>
        </template>
        <template slot="enabled" slot-scope="text">
          <a-tag :color="text === '1' ? 'green' : 'default'">{{ text === '1' ? '启用' : '停用' }}</a-tag>
        </template>
        <template slot="lastTriggerTime" slot-scope="text">{{ fmtTime(text) }}</template>
        <template slot="actions" slot-scope="text, record">
          <a class="op-link" @click="openEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a class="op-link danger" @click="remove(record)">删除</a>
        </template>
      </a-table>
    </div>

    <div class="alert-card">
      <div class="card-head">
        <span>最近告警事件</span>
        <a-button size="small" icon="reload" :loading="eventsLoading" @click="loadEvents" />
      </div>
      <a-table
        :columns="eventColumns"
        :data-source="events"
        :loading="eventsLoading"
        row-key="id"
        size="middle"
        :pagination="false"
      >
        <template slot="operator" slot-scope="text, record">
          <span class="cond">{{ operatorLabel(text) }} {{ record.threshold }}</span>
        </template>
        <template slot="createTime" slot-scope="text">{{ fmtTime(text) }}</template>
      </a-table>
    </div>

    <a-modal
      :title="editing ? '编辑告警规则' : '新建告警规则'"
      :visible="modalVisible"
      :confirm-loading="saving"
      :width="620"
      centered
      @ok="save"
      @cancel="modalVisible = false"
    >
      <a-form layout="vertical">
        <a-form-item label="指标" required>
          <a-select
            v-model="form.metricCode"
            placeholder="选择已登记的 API 指标"
            show-search
            option-filter-prop="children"
            @change="onMetricChange"
          >
            <a-select-option v-for="m in metrics" :key="m.metricCode" :value="m.metricCode">
              {{ m.metricName }}（{{ m.metricCode }}）
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="指标列">
          <a-input v-model="form.columnName" placeholder="留空 = 第一个数值列；如：刚性计划完成率" :maxlength="100" />
        </a-form-item>
        <div class="rule-row">
          <a-form-item label="条件" required>
            <a-select v-model="form.operator" style="width: 100%">
              <a-select-option value="gt">大于 &gt;</a-select-option>
              <a-select-option value="gte">大于等于 ≥</a-select-option>
              <a-select-option value="lt">小于 &lt;</a-select-option>
              <a-select-option value="lte">小于等于 ≤</a-select-option>
              <a-select-option value="eq">等于 =</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="阈值" required>
            <a-input-number v-model="form.threshold" style="width: 100%" placeholder="如：95" />
          </a-form-item>
        </div>
        <a-form-item label="触发问题（可选）">
          <a-input v-model="form.question" placeholder="如：各车间刚性计划完成率；留空表示该指标任意查询都检查" :maxlength="500" />
        </a-form-item>
        <a-form-item label="状态">
          <a-switch
            :checked="form.enabled === '1'"
            checked-children="启用"
            un-checked-children="停用"
            @change="v => (form.enabled = v ? '1' : '0')"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { fetchAlertRules, saveAlertRule, deleteAlertRule, fetchAlertEvents } from '../data/chatbiAlertService'
import { fetchMetrics } from '../data/chatbiMetaService'

export default {
  name: 'AlertPage',
  data() {
    return {
      loading: false,
      eventsLoading: false,
      saving: false,
      modalVisible: false,
      editing: false,
      rules: [],
      events: [],
      metrics: [],
      form: this.emptyForm(),
      ruleColumns: [
        { title: '指标', dataIndex: 'metricName', key: 'metricName', ellipsis: true },
        { title: '列', dataIndex: 'columnName', key: 'columnName', width: 140, ellipsis: true },
        { title: '条件', key: 'operator', width: 130, scopedSlots: { customRender: 'operator' } },
        { title: '状态', dataIndex: 'enabled', key: 'enabled', width: 80, scopedSlots: { customRender: 'enabled' } },
        { title: '最近触发', dataIndex: 'lastTriggerTime', key: 'lastTriggerTime', width: 150, scopedSlots: { customRender: 'lastTriggerTime' } },
        { title: '操作', key: 'actions', width: 110, scopedSlots: { customRender: 'actions' } }
      ],
      eventColumns: [
        { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 150, scopedSlots: { customRender: 'createTime' } },
        { title: '指标', dataIndex: 'metricName', key: 'metricName', width: 150, ellipsis: true },
        { title: '列', dataIndex: 'columnName', key: 'columnName', width: 130, ellipsis: true },
        { title: '条件', key: 'operator', width: 120, scopedSlots: { customRender: 'operator' } },
        { title: '实际值', dataIndex: 'actualValue', key: 'actualValue', width: 100 },
        { title: '消息', dataIndex: 'message', key: 'message', ellipsis: true }
      ]
    }
  },
  mounted() {
    this.loadRules()
    this.loadEvents()
    this.loadMetrics()
  },
  methods: {
    emptyForm() {
      return {
        id: null,
        metricCode: undefined,
        metricName: '',
        columnName: '',
        operator: 'gt',
        threshold: null,
        question: '',
        enabled: '1'
      }
    },
    async loadRules() {
      this.loading = true
      try {
        this.rules = await fetchAlertRules()
      } catch (e) {
        this.$message.error('规则加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    async loadEvents() {
      this.eventsLoading = true
      try {
        this.events = await fetchAlertEvents(50)
      } catch (e) {
        this.$message.error('事件加载失败: ' + e.message)
      } finally {
        this.eventsLoading = false
      }
    },
    async loadMetrics() {
      try {
        const list = await fetchMetrics()
        this.metrics = (list || []).filter(m => m.source === 'API' && m.metricCode)
      } catch (e) {
        // 指标加载失败不影响规则列表
      }
    },
    openCreate() {
      this.editing = false
      this.form = this.emptyForm()
      this.modalVisible = true
    },
    openEdit(record) {
      this.editing = true
      this.form = { ...this.emptyForm(), ...record }
      this.modalVisible = true
    },
    onMetricChange(code) {
      const m = this.metrics.find(x => x.metricCode === code)
      if (m) this.form.metricName = m.metricName
    },
    async save() {
      if (!this.form.metricCode) {
        this.$message.warning('请选择指标')
        return
      }
      if (this.form.threshold === null || this.form.threshold === '') {
        this.$message.warning('请填写阈值')
        return
      }
      this.saving = true
      try {
        await saveAlertRule(this.form)
        this.$message.success('规则已保存')
        this.modalVisible = false
        this.loadRules()
      } catch (e) {
        this.$message.error('保存失败: ' + e.message)
      } finally {
        this.saving = false
      }
    },
    remove(record) {
      this.$confirm({
        title: `删除规则「${record.metricName}」？`,
        content: '删除后不再触发该阈值检查。',
        okType: 'danger',
        onOk: async () => {
          try {
            await deleteAlertRule(record.id)
            this.$message.success('已删除')
            this.loadRules()
          } catch (e) {
            this.$message.error('删除失败: ' + e.message)
          }
        }
      })
    },
    operatorLabel(op) {
      const map = { gt: '>', gte: '≥', lt: '<', lte: '≤', eq: '=' }
      return map[op] || op || ''
    },
    fmtTime(v) {
      return v ? String(v).replace('T', ' ').slice(0, 19) : '—'
    }
  }
}
</script>

<style scoped>
.alert-page {
  max-width: 1280px;
}

.alert-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 16px;
}

.alert-title {
  font-size: 18px;
  font-weight: 700;
  color: #1f2337;
}

.alert-desc {
  margin-top: 4px;
  max-width: 760px;
  font-size: 12.5px;
  line-height: 1.7;
  color: #8b8fa3;
}

.alert-card {
  margin-bottom: 16px;
  padding: 10px 12px 4px;
  background: #fff;
  border: 1px solid #e9ebf3;
  border-radius: 14px;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 700;
  color: #3a3f57;
}

.rule-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.cond {
  color: #d97706;
  font-weight: 600;
}

.op-link.danger {
  color: #e11d48;
}
</style>
