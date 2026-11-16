<!--
  数据水印管理页面（Container）
  职责：数据获取、子组件协调、业务逻辑
  样式规范：航枢设计令牌（.page-section-header + .page-title + .page-section-actions）
-->
<template>
  <div class="data-watermark-page"><a-tabs v-model="activeTab" @change="onTabChange" style="margin-top: 16px;">
      <a-tab-pane key="config" tab="水印配置">
        <WatermarkConfigTable
          :watermarkList="watermarkList"
          :loading="loading"
          :pagination="pagination"
          @table-change="handleTableChange"
          @edit="openModal"
          @delete="deleteConfig"
        />
      </a-tab-pane>

      <a-tab-pane key="trace" tab="溯源记录">
        <WatermarkTraceTable
          :traceLogList="traceLogList"
          :loading="loading"
          :pagination="pagination"
          @table-change="handleTableChange"
          @view-detail="viewTraceDetail"
          @process="handleTraceProcess"
        />
      </a-tab-pane>
    </a-tabs>

    <!-- 新增/编辑水印弹窗 -->
    <WatermarkConfigModal
      :visible.sync="modalVisible"
      :form="form"
      :submitting="submitting"
      @submit="submitForm"
      @close="modalVisible = false"
    />

    <!-- 溯源详情抽屉 -->
    <WatermarkTraceDrawer
      :visible.sync="traceDetailVisible"
      :data="traceDetailData"
      @close="traceDetailVisible = false"
    />
  </div>
</template>

<script>

import securityService from '@projectPages/avicit/form/dataGovernance/data/securityService'
import WatermarkConfigTable from './watermark/WatermarkConfigTable.vue'
import WatermarkTraceTable from './watermark/WatermarkTraceTable.vue'
import WatermarkConfigModal from './watermark/WatermarkConfigModal.vue'
import WatermarkTraceDrawer from './watermark/WatermarkTraceDrawer.vue'

const { DataWatermark, WatermarkTraceLog } = securityService

export default {
  name: 'DataWatermarkView',
  components: {
    WatermarkConfigTable,
    WatermarkTraceTable,
    WatermarkConfigModal,
    WatermarkTraceDrawer
  },

  data() {
    return {
      activeTab: 'config',
      loading: false,
      submitting: false,
      watermarkList: [],
      traceLogList: [],
      pagination: {
        current: 1,
        pageSize: 15,
        total: 0,
        showSizeChanger: true,
        showTotal: (total) => `共 ${total} 条`
      },
      modalVisible: false,
      form: { id: null, tableName: '', columnName: '', watermarkType: 'TEXT', watermarkContent: '', userId: '', roleCode: '', expireDays: 30, status: 'ACTIVE', description: '' },
      traceDetailVisible: false,
      traceDetailData: null
    }
  },

  mounted() {
    this.loadData()
  },

  methods: {
    onTabChange(key) {
      this.activeTab = key
      this.pagination.current = 1
      this.loadData()
    },

    async loadData() {
      this.loading = true
      try {
        if (this.activeTab === 'config') {
          const res = await DataWatermark.list('', '', this.pagination.current, this.pagination.pageSize)
          this.watermarkList = (res.data || []).map(w => ({
            ...w,
            watermarkName: w.watermarkName || w.name || (w.tableName + '_wm'),
            status: w.status === 'ENABLED' ? 'ACTIVE' : (w.status === 'DISABLED' ? 'INACTIVE' : w.status || 'ACTIVE')
          }))
          this.pagination.total = res.total || 0
        } else {
          const res = await WatermarkTraceLog.list('', '', this.pagination.current, this.pagination.pageSize)
          this.traceLogList = (res.data || []).map(t => ({
            ...t,
            watermarkContent: t.markContent || t.watermarkContent || '',
            leakUrl: t.leakUrl || '',
            leakTime: t.leakTime || t.traceTime,
            processResult: t.processResult || (t.status === 'TRACED' ? '已溯源' : t.status === 'UNRESOLVED' ? '未解决' : '溯源中')
          }))
          this.pagination.total = res.total || 0
        }
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('数据加载失败')
        }
      } finally {
        this.loading = false
      }
    },

    handleTableChange(pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
      this.loadData()
    },

    openModal(record) {
      if (record) {
        this.form = { ...record }
      } else {
        this.form = { id: null, tableName: '', columnName: '', watermarkType: 'TEXT', watermarkContent: '', userId: '', roleCode: '', expireDays: 30, status: 'ACTIVE', description: '' }
      }
      this.modalVisible = true
    },

    async submitForm(localForm) {
      if (!localForm.tableName) { this.$message.warning('请输入数据表名'); return }
      if (!localForm.columnName) { this.$message.warning('请输入字段名称'); return }
      if (!localForm.watermarkContent) { this.$message.warning('请输入水印内容'); return }
      this.submitting = true
      try {
        const payload = {
          tableName: localForm.tableName,
          columnName: localForm.columnName,
          watermarkType: localForm.watermarkType,
          watermarkContent: localForm.watermarkContent,
          userId: localForm.userId,
          roleCode: localForm.roleCode,
          expireDays: localForm.expireDays,
          status: localForm.status,
          description: localForm.description,
          watermarkName: localForm.watermarkName || (localForm.tableName + '_wm')
        }
        if (localForm.id) {
          const res = await DataWatermark.update(localForm.id, payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '编辑失败')
            return
          }
          this.$message.success('编辑成功')
        } else {
          const res = await DataWatermark.create(payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '新增失败')
            return
          }
          this.$message.success('新增成功')
        }
        this.modalVisible = false
        await this.loadData()
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('保存失败')
        }
      } finally {
        this.submitting = false
      }
    },

    async deleteConfig(id) {
      try {
        const res = await DataWatermark.del(id)
        if (res && res.success === false) {
          this.$message.error(res.message || '删除失败')
          return
        }
        this.$message.success('删除成功')
        // 刷新列表
        const listRes = await DataWatermark.list('', '', this.pagination.current, this.pagination.pageSize)
        this.watermarkList = (listRes.data || []).map(w => ({
          ...w,
          watermarkName: w.watermarkName || w.name || (w.tableName + '_wm'),
          status: w.status === 'ENABLED' ? 'ACTIVE' : (w.status === 'DISABLED' ? 'INACTIVE' : w.status || 'ACTIVE')
        }))
        this.pagination.total = listRes.total || 0
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('删除失败')
        }
      }
    },

    async viewTraceDetail(record) {
      this.traceDetailData = record
      this.traceDetailVisible = true
      // 若仅有 ID，可补充查询完整详情
      if (record && record.id && !record.markContent && !record.watermarkContent) {
        try {
          const detail = await WatermarkTraceLog.getById(record.id)
          if (detail) {
            this.traceDetailData = { ...record, ...detail }
          }
        } catch (e) {
          // 静默处理，使用现有数据
        }
      }
    },

    handleTraceProcess(record) {
      this.$message.info('处理溯源记录: ' + record.id)
    }
  }
}
</script>

<style lang="less" scoped>
.data-watermark-page {
  padding: 0;
}
</style>
