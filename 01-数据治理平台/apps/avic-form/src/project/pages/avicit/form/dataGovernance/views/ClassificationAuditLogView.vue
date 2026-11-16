<!--
  分类分级审计日志页面组件
  功能：
    1. 展示分类分级变更操作日志
    2. 支持时间范围和操作类型筛选
    3. 分级变更可视化展示
--><template>
  <SubPageLayout group="classification" title="审计日志" icon="audit">
    <template #filter>
      <div class="filter-row">
        <span class="filter-label">时间范围：</span>
        <NativeDateRangePicker
          v-model="dateRange"
          :placeholder="['开始时间', '结束时间']"
          @change="onFilterChange"
          style="width: 300px;"
        />
        <span class="filter-label" style="margin-left: 12px;">操作类型：</span>
        <a-select v-model="filterType" style="width: 150px;" @change="onFilterChange" placeholder="全部" allow-clear>
          <a-select-option value="ASSIGN_GRADE">分级指定</a-select-option>
          <a-select-option value="CHANGE_GRADE">分级变更</a-select-option>
          <a-select-option value="ASSIGN_CATEGORY">分类指定</a-select-option>
          <a-select-option value="CHANGE_CATEGORY">分类变更</a-select-option>
          <a-select-option value="SCAN_CONFIRM">扫描确认</a-select-option>
        </a-select>
        <span class="result-count" style="margin-left: auto;">共 {{ filteredList.length }} 条记录</span>
      </div>
    </template>

    <!-- 审计日志列表 -->
    <a-card :bordered="false" size="small" class="content-card">
      <vxe-table
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        show-overflow="title"
        :row-config="{ isHover: true }"
      >
        <vxe-column field="createTime" title="时间" width="160" />
        <vxe-column field="operationType" title="操作类型" width="120" align="center">
          <template #default="{ row }">
            <a-tag :color="getOpColor(row.operationType)">{{ getOpLabel(row.operationType) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="tableName" title="表名" width="160" show-overflow="title" />
        <vxe-column field="columnName" title="列名" width="140" show-overflow="title" />
        <vxe-column field="gradeChange" title="分级变更" width="200" align="center">
          <template #default="{ row }">
            <span v-if="row.oldGrade">
              <a-tag :color="getGradeColor(row.oldGrade)">{{ row.oldGradeName || row.oldGrade }}</a-tag>
              <a-icon type="arrow-right" style="margin: 0 4px;" />
            </span>
            <a-tag v-if="row.newGrade" :color="getGradeColor(row.newGrade)">{{ row.newGradeName || row.newGrade }}</a-tag>
            <span v-else>-</span>
          </template>
        </vxe-column>
        <vxe-column field="changeReason" title="原因" min-width="220" show-overflow="title" />
        <vxe-column field="operator" title="操作人" width="100" />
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
  </SubPageLayout>
</template>

<script>
import SubPageLayout from './SubPageLayout.vue'
import { formatDate as formatDateUtil } from '../utils/format'
import classificationService from '../data/classificationService'
import NativeDateRangePicker from '../components/NativeDateRangePicker.vue'

export default {
  name: 'ClassificationAuditLogView',
  components: { SubPageLayout, NativeDateRangePicker },
  data() {
    return {
      loading: false,
      allData: [],
      filterType: null,
      dateRange: [],
      pageNum: 1,
      pageSize: 10
    }
  },
  computed: {
    filteredList() {
      let list = [...this.allData]
      if (this.filterType) {
        list = list.filter(l => l.operationType === this.filterType)
      }
      if (this.dateRange && this.dateRange.length === 2) {
        const start = this.formatDate(this.dateRange[0], 'YYYY-MM-DD HH:mm:ss')
        const end = this.formatDate(this.dateRange[1], 'YYYY-MM-DD HH:mm:ss')
        list = list.filter(l => {
          const t = String(l.createTime || '')
          return t >= start && t <= end
        })
      }
      return list.sort((a, b) => {
        const ta = a.createTime || ''
        const tb = b.createTime || ''
        return tb.localeCompare(ta)
      })
    },
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadData()
  },
  methods: {
    formatDate(val, pattern) {
      return formatDateUtil(val, pattern)
    },
    async loadData() {
      this.loading = true
      try {
        if (this.filterType) {
          this.allData = await classificationService.getAuditLogByTarget(this.filterType, 0)
        } else if (this.dateRange && this.dateRange.length === 2) {
          const start = this.formatDate(this.dateRange[0], 'YYYY-MM-DD HH:mm:ss')
          const end = this.formatDate(this.dateRange[1], 'YYYY-MM-DD HH:mm:ss')
          this.allData = await classificationService.getAuditLogByRange(start, end)
        } else {
          this.allData = await classificationService.getAuditLogList()
        }
      } catch (e) {
        this.$message.warning('加载审计日志失败')
      } finally {
        this.loading = false
      }
    },
    onFilterChange() {
      this.pageNum = 1
      this.loadData()
    },
    onPageChange(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    getOpLabel(type) {
      const map = {
        ASSIGN_GRADE: '分级指定',
        CHANGE_GRADE: '分级变更',
        ASSIGN_CATEGORY: '分类指定',
        CHANGE_CATEGORY: '分类变更',
        SCAN_CONFIRM: '扫描确认'
      }
      return map[type] || type
    },
    getOpColor(type) {
      const map = {
        ASSIGN_GRADE: 'blue',
        CHANGE_GRADE: 'orange',
        ASSIGN_CATEGORY: 'green',
        CHANGE_CATEGORY: 'purple',
        SCAN_CONFIRM: 'cyan'
      }
      return map[type] || 'default'
    },
    getGradeColor(g) {
      const map = {
        PUBLIC: '#52c41a',
        INTERNAL: '#1890ff',
        SECRET: '#faad14',
        CONFIDENTIAL: '#ff4d4f',
        TOP_SECRET: '#8b0000'
      }
      return map[g] || '#ccc'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
.filter-label {
  font-size: 13px;
  color: @text-color-secondary;
}
.result-count {
  color: @text-color-muted;
  font-size: @font-size-body;
  font-weight: @font-weight-semibold;
}
.content-card {
  box-shadow: @shadow-sm;
  border-radius: @card-radius;
}
</style>
