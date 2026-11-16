<!--
  资产权属登记页面视图组件
  功能：
    1. 登记每个资产的权属信息（持有权 / 加工使用权 / 经营权），三权分置管理
    2. 筛选区：按资产名/负责人/部门关键词 + 权属状态筛选
    3. vxe-table 展示权属列表，支持分页
    4. 编辑弹窗：维护三权部门/责任人、权属状态及权属说明
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="asset-ownership-view">
    <!-- 页面标题栏 --><!-- 筛选区 -->
    <a-card :bordered="false" size="small" class="filter-card">
      <a-row type="flex" align="middle" :gutter="12">
        <a-col>
          <span class="filter-label">搜索：</span>
          <a-input
            v-model="filters.keyword"
            placeholder="资产名 / 负责人 / 部门"
            style="width: 240px;"
            allow-clear
            @pressEnter="onFilterChange"
          >
            <a-icon slot="prefix" type="search" />
          </a-input>
        </a-col>
        <a-col>
          <span class="filter-label">权属状态：</span>
          <a-select
            v-model="filters.ownershipStatus"
            placeholder="全部"
            style="width: 140px;"
            allowClear
            @change="onFilterChange"
          >
            <a-select-option value="PENDING">待登记</a-select-option>
            <a-select-option value="REGISTERED">已登记</a-select-option>
            <a-select-option value="CONFIRMED">已确认</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <a-space>
            <a-button type="primary" size="small" @click="onFilterChange">查询</a-button>
            <a-button size="small" @click="handleReset">重置</a-button>
          </a-space>
        </a-col>
        <a-col flex="auto" style="text-align:right;">
          <span class="result-count">共 {{ filteredList.length }} 条记录</span>
        </a-col>
      </a-row>
    </a-card>

    <!-- 表格区 -->
    <a-card :bordered="false" size="small" class="table-card">
      <vxe-table
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        show-overflow="title"
        :row-config="{ isHover: true, keyField: 'id' }"
      >
        <vxe-column field="businessObjectName" title="业务对象名称" min-width="180" show-overflow="title">
          <template #default="{ row }">{{ row.businessObjectName || '-' }}</template>
        </vxe-column>
        <vxe-column field="holdingDeptName" title="持有权部门" width="140" show-overflow="title">
          <template #default="{ row }">{{ row.holdingDeptName || '-' }}</template>
        </vxe-column>
        <vxe-column field="holdingUserName" title="持有权责任人" width="100">
          <template #default="{ row }">{{ row.holdingUserName || '-' }}</template>
        </vxe-column>
        <vxe-column field="processingDeptName" title="加工使用权部门" width="140" show-overflow="title">
          <template #default="{ row }">{{ row.processingDeptName || '-' }}</template>
        </vxe-column>
        <vxe-column field="processingUserName" title="加工使用权责任人" width="100">
          <template #default="{ row }">{{ row.processingUserName || '-' }}</template>
        </vxe-column>
        <vxe-column field="operatingDeptName" title="经营权部门" width="140" show-overflow="title">
          <template #default="{ row }">{{ row.operatingDeptName || '-' }}</template>
        </vxe-column>
        <vxe-column field="operatingUserName" title="经营权责任人" width="100">
          <template #default="{ row }">{{ row.operatingUserName || '-' }}</template>
        </vxe-column>
        <vxe-column field="ownershipStatus" title="权属状态" width="90" align="center">
          <template #default="{ row }">
            <a-tag :color="getStatusColor(row.ownershipStatus)">
              {{ getStatusLabel(row.ownershipStatus) }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="updateTime" title="更新时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.updateTime) }}
          </template>
        </vxe-column>
        <vxe-column title="操作" width="220" fixed="right" align="center">
          <template #default="{ row }">
            <a-space>
              <a-button size="small" type="link" @click="showEdit(row)">
                <a-icon type="edit" />编辑
              </a-button>
              <a-button size="small" type="link" @click="showEdit(row, true)">
                <a-icon type="eye" />查看
              </a-button>
            </a-space>
          </template>
        </vxe-column>
      </vxe-table>

      <!-- 分页器 -->
      <a-pagination
        :current="pageNum"
        :page-size="pageSize"
        :total="filteredList.length"
        :page-size-options="['10', '20', '50', '100']"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="(total, range) => `共 ${total} 条`"
        @change="onPageChange"
        @showSizeChange="onSizeChange"
        style="margin-top: 16px; text-align: right;"
      />
    </a-card>

    <!-- 编辑弹窗 -->
    <a-modal
      :visible="editVisible"
      :title="editReadOnly ? '权属详情' : '编辑权属信息'"
      width="720px"
      :ok-text="editReadOnly ? '关闭' : '保存'"
      :cancel-text="editReadOnly ? undefined : '取消'"
      :ok-button-props="{ props: { type: editReadOnly ? 'default' : 'primary' } }"
      @ok="handleEditSubmit"
      @cancel="editVisible = false"
    >
      <a-form-model :model="editForm" :label-col="{ span: 7 }" :wrapper-col="{ span: 16 }">
        <a-divider orientation="left" style="font-size:13px;margin-top:0;">持有权</a-divider>
        <a-row :gutter="8">
          <a-col :span="12">
            <a-form-model-item label="持有权部门">
              <a-input v-model="editForm.holdingDeptName" :disabled="editReadOnly" placeholder="请输入持有权部门" />
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="持有权责任人">
              <a-input v-model="editForm.holdingUserName" :disabled="editReadOnly" placeholder="请输入责任人" />
            </a-form-model-item>
          </a-col>
        </a-row>

        <a-divider orientation="left" style="font-size:13px;">加工使用权</a-divider>
        <a-row :gutter="8">
          <a-col :span="12">
            <a-form-model-item label="加工使用权部门">
              <a-input v-model="editForm.processingDeptName" :disabled="editReadOnly" placeholder="请输入加工使用权部门" />
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="加工使用权责任人">
              <a-input v-model="editForm.processingUserName" :disabled="editReadOnly" placeholder="请输入责任人" />
            </a-form-model-item>
          </a-col>
        </a-row>

        <a-divider orientation="left" style="font-size:13px;">经营权</a-divider>
        <a-row :gutter="8">
          <a-col :span="12">
            <a-form-model-item label="经营权部门">
              <a-input v-model="editForm.operatingDeptName" :disabled="editReadOnly" placeholder="请输入经营权部门" />
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="经营权责任人">
              <a-input v-model="editForm.operatingUserName" :disabled="editReadOnly" placeholder="请输入责任人" />
            </a-form-model-item>
          </a-col>
        </a-row>

        <a-divider orientation="left" style="font-size:13px;">权属状态与说明</a-divider>
        <a-row :gutter="8">
          <a-col :span="12">
            <a-form-model-item label="权属状态">
              <a-select v-model="editForm.ownershipStatus" :disabled="editReadOnly" placeholder="请选择权属状态">
                <a-select-option value="PENDING">待登记</a-select-option>
                <a-select-option value="REGISTERED">已登记</a-select-option>
                <a-select-option value="CONFIRMED">已确认</a-select-option>
              </a-select>
            </a-form-model-item>
          </a-col>
        </a-row>
        <a-form-model-item label="权属说明" :label-col="{ span: 7 }" :wrapper-col="{ span: 16 }">
          <a-textarea
            v-model="editForm.ownershipDesc"
            :disabled="editReadOnly"
            :rows="3"
            placeholder="请输入权属说明"
          />
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import { formatDate as formatDateUtil } from '../utils/format'
import { get, post, put } from '../utils/request'
import { normalizePage } from '../utils/pageResult'
import businessObjectService from '../data/businessObjectService'

export default {
  name: 'AssetOwnershipView',
  components: {},
  data() {
    return {
      loading: true,
      saving: false,
      ownershipList: [],
      // 业务对象ID → 名称（权属表只存ID，列表需要展示名称）
      businessObjectNameMap: {},
      filters: { keyword: '', ownershipStatus: undefined },
      pageNum: 1,
      pageSize: 10,
      editVisible: false,
      editReadOnly: false,
      editForm: {}
    }
  },
  computed: {
    /**
     * 按筛选条件过滤后的权属列表（未分页）
     */
    filteredList() {
      let list = [...this.ownershipList]
      if (this.filters.keyword) {
        const kw = this.filters.keyword.toLowerCase()
        list = list.filter(item => {
          const fields = [
            item.businessObjectName, item.holdingDeptName, item.holdingUserName,
            item.processingDeptName, item.processingUserName,
            item.operatingDeptName, item.operatingUserName
          ]
          return fields.some(f => (f || '').toLowerCase().includes(kw))
        })
      }
      if (this.filters.ownershipStatus) {
        list = list.filter(item => item.ownershipStatus === this.filters.ownershipStatus)
      }
      return list
    },
    /**
     * 当前页展示的权属列表
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadOwnerships()
  },
  methods: {
    /**
     * 权属列表：GET /asset-ownership/list（一次取全，前端筛选 + 分页）
     */
    async loadOwnerships() {
      this.loading = true
      try {
        const res = await get('/asset-ownership/list', { pageNum: 1, pageSize: 500 })
        const page = normalizePage(res)
        await this.ensureBusinessObjectNames()
        this.ownershipList = (page.data || []).map(o => ({
          ...o,
          businessObjectName: this.businessObjectNameMap[o.businessObjectId]
            || ('对象#' + o.businessObjectId)
        }))
      } catch (e) {
        this.ownershipList = []
        this.$message.error('权属列表加载失败，请稍后重试')
      } finally {
        this.loading = false
      }
    },
    /**
     * 业务对象名称字典（整页只取一次；失败时降级显示「对象#ID」）
     */
    async ensureBusinessObjectNames() {
      if (Object.keys(this.businessObjectNameMap || {}).length) return
      try {
        const list = await businessObjectService.getCatalog()
        const map = {}
        ;(list || []).forEach(b => {
          if (b && b.id != null) map[b.id] = b.businessName || b.businessCode || ''
        })
        this.businessObjectNameMap = map
      } catch (e) {
        // 名称缺失不阻断列表展示
      }
    },
    /**
     * 筛选条件变化时重置页码
     */
    onFilterChange() {
      this.pageNum = 1
    },
    /**
     * 重置筛选条件
     */
    handleReset() {
      this.filters = { keyword: '', ownershipStatus: undefined }
      this.pageNum = 1
    },
    /**
     * 分页页码变化
     */
    onPageChange(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    /**
     * 分页每页条数变化
     */
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    /**
     * 打开编辑弹窗
     * @param {Object} record 当前行数据
     * @param {Boolean} readOnly 是否只读查看
     */
    showEdit(record, readOnly) {
      this.editReadOnly = !!readOnly
      this.editForm = { ...record }
      this.editVisible = true
    },
    /**
     * 提交编辑：调用后端登记/更新接口（原来只改本地数组，刷新后恢复原样）
     */
    async handleEditSubmit() {
      if (this.editReadOnly) {
        this.editVisible = false
        return
      }
      const form = this.editForm || {}
      // 确权前必须已有持有权信息，否则「已确权」没有责任主体
      if (form.ownershipStatus === 'CONFIRMED'
          && !form.holdingDeptName && !form.holdingUserName) {
        this.$message.warning('确权前请先填写持有权部门与责任人')
        return
      }
      const payload = {
        businessObjectId: form.businessObjectId,
        holdingDeptId: form.holdingDeptId || null,
        holdingDeptName: form.holdingDeptName || '',
        holdingUserId: form.holdingUserId || null,
        holdingUserName: form.holdingUserName || '',
        processingDeptId: form.processingDeptId || null,
        processingDeptName: form.processingDeptName || '',
        processingUserId: form.processingUserId || null,
        processingUserName: form.processingUserName || '',
        operatingDeptId: form.operatingDeptId || null,
        operatingDeptName: form.operatingDeptName || '',
        operatingUserId: form.operatingUserId || null,
        operatingUserName: form.operatingUserName || '',
        ownershipStatus: form.ownershipStatus || 'PENDING',
        ownershipDesc: form.ownershipDesc || ''
      }
      this.saving = true
      try {
        if (form.id) {
          await put('/asset-ownership/' + form.id, payload)
        } else {
          await post('/asset-ownership', payload)
        }
        this.$message.success('权属信息保存成功')
        this.editVisible = false
        this.loadOwnerships()
      } catch (e) {
        // 请求层已弹出具体错误，这里不伪造成功
      } finally {
        this.saving = false
      }
    },
    /**
     * 获取权属状态对应颜色
     * PENDING→orange, REGISTERED→blue, CONFIRMED→green
     */
    getStatusColor(status) {
      const map = { PENDING: 'orange', REGISTERED: 'blue', CONFIRMED: 'green' }
      return map[status] || 'default'
    },
    /**
     * 获取权属状态标签
     * 待登记 / 已登记 / 已确认
     */
    getStatusLabel(status) {
      const map = { PENDING: '待登记', REGISTERED: '已登记', CONFIRMED: '已确认' }
      return map[status] || status || '未知'
    },
    /**
     * 通用日期格式化，兼容 Date/字符串/时间戳
     */
    formatDate(val, pattern) {
      return formatDateUtil(val, pattern)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.asset-ownership-view {
  padding: @space-lg;
}

/* 筛选工具栏 */
.filter-card {
  margin-bottom: @space-md;
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.filter-label {
  color: @text-color-secondary;
  font-size: @font-size-body;
  margin-right: @space-xs;
}

.result-count {
  color: @text-color-muted;
  font-size: @font-size-body;
  font-weight: @font-weight-semibold;
}

/* 表格卡片 */
.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

/* vxe-table 表头样式（设计令牌） */
.asset-ownership-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.asset-ownership-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.asset-ownership-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
