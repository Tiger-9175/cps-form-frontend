<template>
  <div class="my-permissions-page"><!-- 权限统计 -->
    <a-row :gutter="16" style="margin-top: 16px;">
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="perm-stat-card">
          <a-statistic
            title="表权限数"
            :value="permStats.tableCount"
            :value-style="{ color: '#1890ff' }"
          />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="perm-stat-card">
          <a-statistic
            title="读写权限"
            :value="permStats.readWriteCount"
            :value-style="{ color: '#52c41a' }"
          />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="perm-stat-card">
          <a-statistic
            title="即将过期"
            :value="permStats.expiringCount"
            :value-style="{ color: '#fa8c16' }"
          />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small" class="perm-stat-card">
          <a-statistic
            title="已过期"
            :value="permStats.expiredCount"
            :value-style="{ color: '#cf1322' }"
          />
        </a-card>
      </a-col>
    </a-row>

    <!-- 筛选栏 -->
    <a-card :bordered="false" style="margin-top: 16px;" class="filter-bar">
      <a-form layout="inline" :model="filters">
        <a-form-item label="权限类型">
          <a-select
            v-model="filters.permType"
            placeholder="全部"
            style="width: 130px;"
            allow-clear
          >
            <a-select-option value="READ">只读</a-select-option>
            <a-select-option value="WRITE">读写</a-select-option>
            <a-select-option value="ADMIN">管理</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="状态">
          <a-select
            v-model="filters.status"
            placeholder="全部"
            style="width: 130px;"
            allow-clear
          >
            <a-select-option value="ACTIVE">有效</a-select-option>
            <a-select-option value="EXPIRING">即将过期</a-select-option>
            <a-select-option value="EXPIRED">已过期</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 权限列表 -->
    <a-card :bordered="false" style="margin-top: 16px;" title="权限列表">
      <a-table
        :columns="columns"
        :data-source="filteredPermissions"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        size="middle"
        @change="handleTableChange"
      >
        <span slot="permType" slot-scope="text, record">
          <a-tag :color="getPermTypeColor(record.permType)">
            {{ getPermTypeLabel(record.permType) }}
          </a-tag>
        </span>
        <span slot="status" slot-scope="text, record">
          <a-tag :color="getStatusColor(record.status)">
            {{ getStatusLabel(record.status) }}
          </a-tag>
        </span>
        <span slot="validPeriod" slot-scope="text, record">
          {{ record.startDate || '-' }} ~ {{ record.endDate || '-' }}
        </span>
        <span slot="action" slot-scope="text, record">
          <a-button
            v-if="record.status === 'EXPIRING'"
            type="link"
            size="small"
            @click="handleRenew(record)"
          >
            续期
          </a-button>
        </span>
      </a-table>
    </a-card>
  </div>
</template>

<script>
import permService from '../data/permService'

export default {
  name: 'MyPermissionsView',
  components: {},

  data() {
    return {
      loading: false,
      searchText: '',
      filters: {
        permType: undefined,
        status: undefined
      },
      permissions: [],
      permStats: {
        tableCount: 0,
        readWriteCount: 0,
        expiringCount: 0,
        expiredCount: 0
      },
      pagination: {
        current: 1,
        pageSize: 20,
        total: 0,
        showSizeChanger: true,
        showTotal: (total) => `共 ${total} 条`
      },
      columns: [
        { title: '表名', dataIndex: 'tableName', key: 'tableName', width: 180, ellipsis: true },
        { title: '权限类型', key: 'permType', width: 90, scopedSlots: { customRender: 'permType' } },
        { title: '有效期', key: 'validPeriod', width: 220, scopedSlots: { customRender: 'validPeriod' } },
        { title: '授权人', dataIndex: 'grantedBy', key: 'grantedBy', width: 100 },
        { title: '状态', key: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '申请时间', dataIndex: 'applyTime', key: 'applyTime', width: 170 },
        { title: '操作', key: 'action', width: 70, scopedSlots: { customRender: 'action' } }
      ]
    }
  },

  computed: {
    /**
     * 根据筛选条件过滤权限列表
     * @returns {Array<Object>} 过滤后的权限列表
     */
    filteredPermissions() {
      let list = this.permissions
      if (this.searchText) {
        const kw = this.searchText.toLowerCase()
        list = list.filter(p => (p.tableName || '').toLowerCase().includes(kw))
      }
      if (this.filters.permType) {
        list = list.filter(p => p.permType === this.filters.permType)
      }
      if (this.filters.status) {
        list = list.filter(p => p.status === this.filters.status)
      }
      return list
    }
  },

  created() {
    this.loadPermissions()
  },

  mounted() {
  },

  methods: {
    /**
     * 加载当前用户权限
     */
    async loadPermissions() {
      this.loading = true
      try {
        const res = await permService.getMyPermissions({
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize
        })
        const data = res.data || res
        this.permissions = data.records || data.data || data || []
        this.pagination.total = data.total || this.permissions.length
        this.computeStats()
      } catch (e) {
        this.$message.error('权限数据加载失败')
      } finally {
        this.loading = false
      }
    },

    /**
     * 计算权限统计
     */
    computeStats() {
      const all = this.permissions
      this.permStats.tableCount = all.length
      this.permStats.readWriteCount = all.filter(p => p.permType === 'WRITE' || p.permType === 'ADMIN').length
      this.permStats.expiringCount = all.filter(p => p.status === 'EXPIRING').length
      this.permStats.expiredCount = all.filter(p => p.status === 'EXPIRED').length
    },

    /**
     * 刷新数据
     */
    refreshData() {
      this.loadPermissions()
    },

    /**
     * 搜索表名
     */
    handleSearch() {
      // 通过 computed filteredPermissions 自动过滤
    },

    /**
     * 表格分页变更
     * @param {Object} pag - 分页对象
     */
    handleTableChange(pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
      this.loadPermissions()
    },

    /**
     * 续期权限
     * @param {Object} record - 权限记录
     */
    handleRenew(record) {
      this.$message.info(`正在为 ${record.tableName} 发起续期申请`)
    },

    /**
     * 获取权限类型颜色
     * @param {string} type - 权限类型
     * @returns {string} 颜色名称
     */
    getPermTypeColor(type) {
      const map = { READ: 'blue', WRITE: 'orange', ADMIN: 'red' }
      return map[type] || 'default'
    },

    /**
     * 获取权限类型中文标签
     * @param {string} type - 权限类型
     * @returns {string} 中文标签
     */
    getPermTypeLabel(type) {
      const map = { READ: '只读', WRITE: '读写', ADMIN: '管理' }
      return map[type] || type || '未知'
    },

    /**
     * 获取状态颜色
     * @param {string} status - 状态
     * @returns {string} 颜色名称
     */
    getStatusColor(status) {
      const map = { ACTIVE: 'green', EXPIRING: 'orange', EXPIRED: 'red' }
      return map[status] || 'default'
    },

    /**
     * 获取状态中文标签
     * @param {string} status - 状态
     * @returns {string} 中文标签
     */
    getStatusLabel(status) {
      const map = { ACTIVE: '有效', EXPIRING: '即将过期', EXPIRED: '已过期' }
      return map[status] || status || '未知'
    }
  }
}
</script>

<style lang="less" scoped>
.my-permissions-page {
  padding: 0;

  .perm-stat-card {
    border-left: 4px solid #1890ff;
  }

  .filter-bar {
    .ant-form-item {
      margin-bottom: 0;
    }
  }
}
</style>
