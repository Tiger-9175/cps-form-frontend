<template>
  <div class="system-settings-view">
    <!-- 页面标题栏 -->
    <h2 class="settings-title">系统设置</h2>
    <a-tabs v-model="activeTab" type="card">
      <!-- 调度管理 -->
      <a-tab-pane key="schedule" tab="调度管理">
        <a-card :bordered="false" title="定时任务调度" style="margin-top:16px">
          <a-table
            :columns="schedColumns"
            :data-source="schedules"
            row-key="jobName"
            :pagination="false"
          >
            <span slot="enabled" slot-scope="text, record">
              <a-switch
                :checked="text"
                size="small"
                @change="val => onToggleSchedule(record, val)"
              />
            </span>
            <span slot="action" slot-scope="_, record">
              <a-button
                size="small"
                icon="thunderbolt"
                @click="onTriggerJob(record)"
              >手动触发</a-button>
            </span>
          </a-table>
        </a-card>
      </a-tab-pane>

      <!-- 权重配置 -->
      <a-tab-pane key="weight" tab="权重配置">
        <a-card :bordered="false" title="治理评分权重" style="margin-top:16px">
          <a-descriptions :column="1" bordered size="small">
            <a-descriptions-item v-for="w in weightConfigs" :key="w.configKey" :label="w.description">
              <a-input-number
                v-model="w.configValue"
                :min="0"
                :max="1"
                :step="0.05"
                :precision="2"
                style="width:120px"
              />
              <a-button size="small" type="primary" style="margin-left:8px" @click="onSaveConfig(w)">保存</a-button>
            </a-descriptions-item>
          </a-descriptions>
          <div style="margin-top:16px;color:#8c8c8c">
            合计：{{ weightTotal }}（需等于 1.00）
            <a-tag v-if="weightTotal !== 1.00" color="red">权重需合计为 1.00</a-tag>
            <a-tag v-else color="green">✓</a-tag>
          </div>
        </a-card>
      </a-tab-pane>

      <!-- 全局参数 -->
      <a-tab-pane key="global" tab="全局参数">
        <a-card :bordered="false" title="全局配置项" style="margin-top:16px">
          <a-form :label-col="{span:6}" :wrapper-col="{span:12}">
            <a-form-item v-for="c in globalConfigs" :key="c.configKey" :label="c.description">
              <a-input v-model="c.configValue" style="width:200px" />
              <a-button size="small" type="primary" style="margin-left:8px" @click="onSaveConfig(c)">保存</a-button>
            </a-form-item>
          </a-form>
        </a-card>
      </a-tab-pane>

      <!-- 入口管理 -->
      <a-tab-pane key="entry" tab="入口管理">
        <a-card :bordered="false" title="快捷入口配置" style="margin-top:16px">
          <a-row :gutter="24">
            <a-col :span="12">
              <h4>管理端入口</h4>
              <a-checkbox-group v-model="adminEntries" style="display:flex;flex-direction:column;gap:8px">
                <a-checkbox value="dashboard">总览仪表盘</a-checkbox>
                <a-checkbox value="governance-score">治理评分</a-checkbox>
                <a-checkbox value="data-standard">数据标准</a-checkbox>
                <a-checkbox value="quality-check">质量检查</a-checkbox>
                <a-checkbox value="api-management">API管理</a-checkbox>
                <a-checkbox value="asset-catalog">资产目录</a-checkbox>
                <a-checkbox value="audit-log">审计日志</a-checkbox>
              </a-checkbox-group>
            </a-col>
            <a-col :span="12">
              <h4>业务端入口</h4>
              <a-checkbox-group v-model="bizEntries" style="display:flex;flex-direction:column;gap:8px">
                <a-checkbox value="data-catalog">数据资产目录</a-checkbox>
                <a-checkbox value="table-detail">表详情浏览</a-checkbox>
                <a-checkbox value="classification-label">分类分级标注</a-checkbox>
                <a-checkbox value="governance-events">治理事件</a-checkbox>
                <a-checkbox value="data-preview">数据预览</a-checkbox>
                <a-checkbox value="smart-query">智能查询</a-checkbox>
              </a-checkbox-group>
            </a-col>
          </a-row>
          <a-button type="primary" style="margin-top:24px" @click="onSaveEntries">保存入口配置</a-button>
        </a-card>
      </a-tab-pane>

      <!-- 日志管理（V3.9.7新增） -->
      <a-tab-pane key="log" tab="日志管理">
        <a-card :bordered="false" title="审计日志清理" style="margin-top:16px">
          <a-alert
            type="warning"
            message="清理操作不可撤销，系统会先将日志备份为 CSV 文件后再删除数据库记录。"
            show-icon
            style="margin-bottom:16px"
          />
          <a-form :label-col="{span:6}" :wrapper-col="{span:12}">
            <a-form-item label="清理截止日期">
              <NativeDateRangePicker
                v-model="cleanupDate"
                :range="false"
                placeholder="选择日期，清理此日期之前的日志"
                style="width:240px"
              />
            </a-form-item>
            <a-form-item>
              <a-space>
                <a-button
                  icon="search"
                  :loading="previewLoading"
                  @click="onPreviewCleanup"
                  :disabled="!cleanupDate"
                >预览待清理数量</a-button>
                <a-button
                  type="danger"
                  icon="delete"
                  :loading="cleanupLoading"
                  @click="onExecuteCleanup"
                  :disabled="!cleanupDate || previewCount === 0"
                >备份并清理</a-button>
              </a-space>
            </a-form-item>
          </a-form>

          <!-- 预览结果 -->
          <a-card v-if="previewChecked" :bordered="true" size="small" style="margin-top:8px;background:#F8FAFC">
            <a-descriptions :column="2" size="small">
              <a-descriptions-item label="截止日期">{{ cleanupDateStr }}</a-descriptions-item>
              <a-descriptions-item label="待清理数量">
                <a-tag :color="previewCount > 10000 ? 'red' : previewCount > 0 ? 'orange' : 'green'">
                  {{ previewCount }} 条
                </a-tag>
              </a-descriptions-item>
            </a-descriptions>
          </a-card>

          <!-- 清理结果 -->
          <a-card v-if="cleanupResult" :bordered="true" size="small" style="margin-top:8px;background:#F0FDF4">
            <a-result
              status="success"
              title="日志清理完成"
              :sub-title="cleanupResult.message"
            >
              <template #extra>
                <a-descriptions :column="3" size="small" bordered>
                  <a-descriptions-item label="备份文件">{{ cleanupResult.backupPath }}</a-descriptions-item>
                  <a-descriptions-item label="导出条数">{{ cleanupResult.exportedCount }}</a-descriptions-item>
                  <a-descriptions-item label="删除条数">{{ cleanupResult.deletedCount }}</a-descriptions-item>
                </a-descriptions>
              </template>
            </a-result>
            <a-button type="link" @click="cleanupResult = null; previewChecked = false; previewCount = 0" style="margin-top:8px">清除结果</a-button>
          </a-card>
        </a-card>
      </a-tab-pane>
    </a-tabs>
  </div>
</template>

<script>
import { getSchedules, updateSchedule, triggerJob, getConfig, updateConfig, getEntries, updateEntries } from '../data/systemSettingsService'
import { formatDate as formatDateUtil } from '../utils/format'
import axios from 'axios'
import NativeDateRangePicker from '../components/NativeDateRangePicker.vue'

export default {
  name: 'SystemSettingsView',
  components: { NativeDateRangePicker },
  data() {
    return {
      activeTab: 'schedule',
      schedules: [],
      weightConfigs: [],
      globalConfigs: [],
      adminEntries: [],
      bizEntries: [],
      // 日志清理相关
      cleanupDate: null,
      cleanupDateStr: '',
      previewCount: 0,
      previewChecked: false,
      previewLoading: false,
      cleanupLoading: false,
      cleanupResult: null,
      schedColumns: [
        { title: '任务名称', dataIndex: 'jobName', width: 140 },
        { title: '描述', dataIndex: 'jobDesc' },
        { title: '状态', dataIndex: 'enabled', width: 80, scopedSlots: { customRender: 'enabled' } },
        { title: '上次运行', dataIndex: 'lastRunTime', width: 160 },
        { title: '下次运行', dataIndex: 'nextRunTime', width: 160 },
        { title: '操作', width: 120, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    weightTotal() {
      let sum = 0
      this.weightConfigs.forEach(w => { sum += parseFloat(w.configValue) || 0 })
      return parseFloat(sum.toFixed(2))
    }
  },
  created() { this.loadAll() },
  // keep-alive 激活时重新加载数据
  activated() { this.loadAll() },
  methods: {
    async loadAll() {
      try {
        const [schedRes, configRes, entryRes] = await Promise.all([getSchedules(), getConfig(), getEntries()])
        // 平台 ApiResponse 只有 success/message/data（无 code）；请求层已在 success=false 时 reject，
        // 因此拿到响应即成功。原判断 res.code === 0 永远不成立 → 整页数据从不加载。
        this.schedules = (schedRes && schedRes.data && schedRes.data.list) || []
        if (configRes) {
          const allConfigs = (configRes.data && configRes.data.list) || []
          this.weightConfigs = allConfigs.filter(c => c.configGroup === 'WEIGHT')
          this.globalConfigs = allConfigs.filter(c => c.configGroup === 'GLOBAL')
        }
        if (entryRes) {
          const entryData = entryRes.data || {}
          this.adminEntries = entryData.admin || []
          this.bizEntries = entryData.business || []
        }
      } catch (_) { console.error('加载系统配置失败:', _) }
    },
    async onToggleSchedule(record, val) {
      try {
        const res = await updateSchedule(record.jobName, val)
        if (res) { record.enabled = val; record.nextRunTime = res.data && res.data.nextRunTime }
      } catch (_) { console.error('切换定时任务失败:', _) }
    },
    async onTriggerJob(record) {
      try {
        const res = await triggerJob(record.jobName)
        if (res) {
          const d = res.data || {}
          record.lastRunTime = d.lastRunTime
          record.nextRunTime = d.nextRunTime
          this.$message.success('已触发')
        }
      } catch (_) { console.error('触发任务失败:', _) }
    },
    async onSaveConfig(config) {
      try {
        const res = await updateConfig({ configKey: config.configKey, configValue: String(config.configValue) })
        if (res) this.$message.success('已保存')
      } catch (_) { console.error('保存配置失败:', _) }
    },
    async onSaveEntries() {
      try {
        await updateEntries({ admin: this.adminEntries, business: this.bizEntries })
        this.$message.success('入口配置已保存')
      } catch (_) { console.error('保存入口配置失败:', _) }
    },

    // ===== 日志清理（V3.9.7新增） =====

    /** 通用日期格式化（统一实现见 utils/format.js；本页默认只到日，供日志清理接口使用） */
    formatDate(val, pattern) {
      return formatDateUtil(val, pattern || 'YYYY-MM-DD')
    },

    /** 预览待清理的日志数量 */
    async onPreviewCleanup() {
      this.previewLoading = true
      this.cleanupResult = null
      this.cleanupDateStr = this.formatDate(this.cleanupDate)
      try {
        const res = await axios.get('/api/form/audit/logs/cleanup-preview', {
          params: { beforeDate: this.cleanupDateStr }
        })
        // 这里走裸 axios，不做响应拦截：ApiResponse 只有 success/message/data（无 code），
        // 原判断 res.data.code === 0 恒为 false → 预览数量永远不出来。
        if (res.data && res.data.success !== false) {
          this.previewCount = (res.data.data && res.data.data.count) || 0
          this.previewChecked = true
          if (this.previewCount === 0) {
            this.$message.info('该日期之前没有需要清理的日志')
          } else {
            this.$message.success(`共 ${this.previewCount} 条日志待清理`)
          }
        }
      } catch (e) {
        console.error('预览清理失败:', e)
        this.$message.error('预览失败，请稍后重试')
      } finally {
        this.previewLoading = false
      }
    },

    /** 执行备份+清理 */
    async onExecuteCleanup() {
      const dateStr = this.formatDate(this.cleanupDate)
      this.$confirm({
        title: '确认清理审计日志？',
        content: `将备份并删除 ${dateStr} 之前的所有审计日志（约 ${this.previewCount} 条），备份文件保存为 CSV。此操作不可撤销！`,
        okText: '确认清理',
        okType: 'danger',
        cancelText: '取消',
        onOk: async () => {
          this.cleanupLoading = true
          try {
            const res = await axios.post('/api/form/audit/logs/cleanup', null, {
              params: { beforeDate: dateStr }
            })
            if (res.data && res.data.success !== false) {
              this.cleanupResult = res.data.data
              this.$message.success('日志清理完成')
            } else {
              this.$message.error((res.data && res.data.message) || '日志清理失败')
            }
          } catch (e) {
            console.error('日志清理失败:', e)
            this.$message.error('清理失败，请检查日志后重试')
          } finally {
            this.cleanupLoading = false
          }
        }
      })
    }
  }
}
</script>

<style scoped>
.system-settings-view { padding: 0; padding-top: 16px; }
.settings-title {
  margin: 12px 16px;
  font-size: 20px;
  font-weight: 600;
}
</style>
