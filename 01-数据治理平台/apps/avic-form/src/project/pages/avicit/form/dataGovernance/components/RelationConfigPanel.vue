<!--
  关系配置管理面板组件
  功能：
    1. 展示和管理所有表关系配置（支持跨表空间）
    2. 支持按状态、表空间筛选关系列表
    3. 支持新增、编辑、删除、恢复关系
    4. 支持批量新增、批量删除、批量恢复操作
    5. 支持修复模式（从质量问题跳转过来时预填子表信息）
    6. 自动检测字段类型兼容性和重复配置
--><template>
  <!-- 关系配置面板容器 -->
  <div class="relation-config-panel glass-effect">
    <!-- 面板头部 -->
    <div class="panel-header">
      <a-icon type="apartment" class="panel-icon" />
      <span>关系配置管理</span>
      <a-tag color="cyan" style="margin-left: 8px;">支持跨表空间</a-tag>
    </div>

    <div class="config-content">
      <!-- 顶部操作栏：单行紧凑布局，新增类操作收纳到下拉，批量和日志移到右侧 -->
      <div class="toolbar">
        <!-- 左侧：数据录入 + 筛选 + 搜索 -->
        <div class="toolbar-left">
          <!-- 新增类操作合并为下拉按钮，减少视觉负担 -->
          <a-dropdown>
            <a-menu slot="overlay" @click="handleAddMenuClick">
              <a-menu-item key="single">
                <a-icon type="plus" />新增关系
              </a-menu-item>
              <a-menu-item key="batch">
                <a-icon type="team" />批量新增
              </a-menu-item>
              <a-menu-item key="import">
                <a-icon type="import" />批量导入
              </a-menu-item>
              <a-menu-item key="sql">
                <a-icon type="code" />SQL识别
              </a-menu-item>
              <a-menu-item key="sql-lineage">
                <a-icon type="share-alt" />ETL血缘解析
              </a-menu-item>
            </a-menu>
            <a-button type="primary">
              <a-icon type="plus" />新增关系 <a-icon type="down" />
            </a-button>
          </a-dropdown>
          <!-- 状态筛选下拉框 -->
          <a-select
            v-model="statusFilter"
            style="width: 130px;"
            placeholder="按状态过滤"
            allow-clear
            @change="handleStatusFilterChange"
          >
            <a-select-option value="">全部状态</a-select-option>
            <a-select-option value="APPROVED">已通过</a-select-option>
            <a-select-option value="PENDING">待审查</a-select-option>
            <a-select-option value="REJECTED">已拒绝</a-select-option>
            <a-select-option value="DELETED">已删除</a-select-option>
          </a-select>
          <!-- 表空间筛选下拉框 -->
          <a-select
            v-model="tablespaceFilter"
            style="width: 160px;"
            placeholder="按表空间过滤"
            allow-clear
            @change="handleTablespaceFilterChange"
          >
            <a-select-option value="">全部表空间</a-select-option>
            <a-select-option value="cross">仅跨表空间</a-select-option>
            <a-select-option value="same">仅同表空间</a-select-option>
            <a-select-option v-for="ts in allTablespaces" :key="ts" :value="ts">{{ ts }}</a-select-option>
          </a-select>
          <!-- 关键词搜索框 -->
          <a-input-search
            v-model="keyword"
            style="width: 200px;"
            placeholder="搜索表名/字段名"
            allow-clear
            @search="handleSearch"
          />
          <!-- 刷新按钮 -->
          <a-button @click="loadList" :loading="loading">
            <a-icon type="reload" />刷新
          </a-button>
        </div>
        <!-- 右侧：操作日志 + 关系统计 -->
        <div class="toolbar-right">
          <!-- 关系数量统计 -->
          <span class="relation-count">
            共 {{ filteredList.length }} 条
            <a-tag v-if="crossCount > 0" color="orange" style="margin-left: 6px;">
              跨表空间 {{ crossCount }}
            </a-tag>
          </span>
          <!-- 操作日志按钮 -->
          <a-button @click="showOperationLogsModal">
            <a-icon type="history" />操作日志
          </a-button>
        </div>
      </div>

      <!-- 批量操作浮动条：勾选行后才显示，避免误操作 -->
      <transition name="slide-down">
        <div v-if="selectedRelations.length > 0" class="batch-bar">
          <div class="batch-bar-left">
            <a-icon type="check-circle" class="batch-icon" />
            <span class="batch-text">已选择 <strong>{{ selectedRelations.length }}</strong> 项</span>
            <a-button type="link" size="small" @click="clearSelection">清空选择</a-button>
          </div>
          <div class="batch-bar-right">
            <a-button type="primary" @click="batchRestore">
              <a-icon type="undo" />批量恢复
            </a-button>
            <a-button type="danger" @click="batchDelete">
              <a-icon type="delete" />批量删除
            </a-button>
          </div>
        </div>
      </transition>

      <!-- 关系配置列表表格 -->
      <vxe-table
        ref="relationTable"
        :data="filteredList"
        border
        stripe
        :row-config="{ isHover: true }"
        :row-class-name="rowClassName"
        height="480"
        :scroll-y="{ enabled: true, gt: 50 }"
        :scroll-x="{ enabled: true, gt: 60 }"
        @checkbox-all="handleCheckboxChange"
        @checkbox-change="handleCheckboxChange"
      >
        <vxe-column type="checkbox" width="60" />
        <vxe-column field="childTable" title="子表" min-width="130">
          <template v-slot="{ row }">
            <span class="table-name-cell">{{ row.childTable }}</span>
            <br>
            <a-tag :color="getTablespaceColor(row.childTablespace)">{{ row.childTablespace }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="childColumn" title="子表字段" min-width="110"></vxe-column>
        <!-- 关系方向图标列 -->
        <vxe-column title="" width="40" align="center">
          <template v-slot="{ row }">
            <a-icon
              :type="isCrossTablespace(row) ? 'swap' : 'arrow-right'"
              :style="{ color: isCrossTablespace(row) ? '#fa8c16' : '#8c8c8c' }"
            />
          </template>
        </vxe-column>
        <vxe-column field="parentTable" title="主表" min-width="130">
          <template v-slot="{ row }">
            <span class="table-name-cell">{{ row.parentTable }}</span>
            <br>
            <a-tag :color="getTablespaceColor(row.parentTablespace)">{{ row.parentTablespace }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="parentColumn" title="主表字段" min-width="110"></vxe-column>
        <!-- 关系类型列（跨表空间/同表空间） -->
        <vxe-column title="类型" width="90">
          <template v-slot="{ row }">
            <a-tag v-if="isCrossTablespace(row)" color="orange">跨表空间</a-tag>
            <a-tag v-else color="blue">同表空间</a-tag>
          </template>
        </vxe-column>
        <!-- 置信度进度条列 -->
        <vxe-column field="confidence" title="置信度" width="140">
          <template v-slot="{ row }">
            <a-progress
              :percent="Math.round((row.confidence || 0) * 100)"
              :strokeColor="getConfidenceColor(row.confidence)"
              :format="() => (row.confidence || 0).toFixed(2)"
              size="small"
            />
          </template>
        </vxe-column>
        <!-- 来源列（自动/手动） -->
        <vxe-column field="source" title="来源" width="100">
          <template v-slot="{ row }">
            <a-tag :color="row.source === 'AUTO' ? 'purple' : 'blue'">
              <a-icon :type="row.source === 'AUTO' ? 'robot' : 'user'" style="margin-right: 2px;" />
              {{ row.source === 'AUTO' ? '自动' : '手动' }}
            </a-tag>
          </template>
        </vxe-column>
        <!-- 状态列 -->
        <vxe-column field="status" title="状态" width="110">
          <template v-slot="{ row }">
            <a-tag :color="getStatusColor(row.status)">
              <a-icon :type="getStatusIcon(row.status)" style="margin-right: 2px;" />
              {{ getStatusText(row.status) }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="relationType" title="关系类型" width="80">
          <template v-slot="{ row }">
            <span v-if="row.relationType">{{ row.relationType }}</span>
            <span v-else style="color: #999;">-</span>
          </template>
        </vxe-column>
        <vxe-column field="description" title="备注" min-width="120">
          <template v-slot="{ row }">
            <span v-if="row.description">{{ row.description }}</span>
            <span v-else style="color: #999;">-</span>
          </template>
        </vxe-column>
        <!-- 操作按钮列 -->
        <vxe-column title="操作" width="160" fixed="right">
          <template v-slot="{ row }">
            <a-space>
              <a-button v-if="row.status !== 'DELETED' && row.status !== 'REJECTED' && row.status !== 'PENDING'" size="small" type="link" @click="showEditModal(row)">
                <a-icon type="edit" />编辑
              </a-button>
              <a-button v-if="row.status !== 'DELETED' && row.status !== 'REJECTED' && row.status !== 'PENDING'" size="small" type="link" style="color: #ff4d4f;" @click="handleDelete(row.id)">
                <a-icon type="delete" />删除
              </a-button>
              <a-button v-if="row.status === 'DELETED'" size="small" type="link" style="color: #52c41a;" @click="handleRestore(row.id)">
                <a-icon type="undo" />恢复
              </a-button>
              <a-button v-if="row.status === 'REJECTED'" size="small" type="link" style="color: #faad14;" @click="handleRestoreToPending(row.id)">
                <a-icon type="redo" />恢复至待审查
              </a-button>
            </a-space>
          </template>
        </vxe-column>
      </vxe-table>

      <!-- 分页组件 -->
      <div class="pagination-wrapper">
        <a-pagination
          v-model="pageNum"
          :total="total"
          :page-size="pageSize"
          :page-size-options="['10', '20', '50', '100']"
          show-size-changer
          show-quick-jumper
          :show-total="total => `共 ${total} 条`"
          @change="handlePageChange"
          @showSizeChange="handlePageSizeChange"
        />
      </div>
    </div>

    <!-- 新增/编辑弹窗
         2026-11-12：内容区限高 + 内部滚动。
         原实现未限制 body 高度，表单 21 个字段纵向排下来约 1500px，
         在 100% 缩放的 1080p 屏上会把「保存/取消」挤出视口，用户只能缩小浏览器。
         a-modal 的 footer 位于 body 之外，body 滚动时按钮始终可见。 -->
    <a-modal
      :visible="modalVisible"
      :title="modalTitle"
      @cancel="modalVisible = false"
      @ok="handleSave"
      :confirm-loading="saving"
      okText="保存"
      cancelText="取消"
      width="720px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto', paddingRight: '16px' }"
    >
      <a-form-model
        :model="formData"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <!-- 子表部分 -->
        <a-divider orientation="left" style="font-size: 13px;">子表（引用方）</a-divider>
        <!-- 修复模式提示 -->
        <a-alert
          v-if="isFixMode"
          message="来自质量问题修复，子表信息已锁定"
          type="info"
          showIcon
          style="margin-bottom: 16px;"
        />
        <a-form-model-item label="子表表空间">
          <a-select
            v-model="formData.childTablespace"
            placeholder="选择子表表空间"
            show-search
            allow-clear
            :disabled="isEdit || isFixMode"
            @change="onChildTablespaceChange"
          >
            <a-select-option v-for="ts in allTablespaces" :key="ts" :value="ts">{{ ts }}</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="子表">
          <a-select
            v-model="formData.childTable"
            placeholder="选择子表"
            show-search
            allow-clear
            :disabled="isEdit || isFixMode || !formData.childTablespace"
            @change="onChildTableChange"
          >
            <a-select-option
              v-for="t in tablesForChildTablespace"
              :key="t.tableName"
              :value="t.tableName"
            >
              {{ t.tableName }}
            </a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="子表字段">
          <a-select
            v-model="formData.childColumn"
            placeholder="选择子表字段"
            show-search
            allow-clear
            :disabled="isEdit || (isFixMode && !!formData.childColumn) || (!isFixMode && !formData.childTable) || loadingChildColumns"
            :loading="loadingChildColumns"
            @change="onChildColumnChange"
          >
            <a-select-option
              v-for="col in childTableColumns"
              :key="col.columnName"
              :value="col.columnName"
            >
              {{ col.columnName }} ({{ col.dataType }}){{ isChildColumnConfigured(col.columnName) ? ' — (已配置)' : (isChildColumnDeleted(col.columnName) ? ' — (曾配置-已删除)' : '') }}
            </a-select-option>
          </a-select>
        </a-form-model-item>
        <!-- 字段类型提示 -->
        <div v-if="formData.childColumn && childColumnDataType" style="margin-top: -8px; font-size: 12px; color: #8c8c8c; padding-left: 25%;">
          当前字段类型：{{ childColumnDataType }}，主表字段仅显示同类型
        </div>

        <!-- 主表部分 -->
        <a-divider orientation="left" style="font-size: 13px;">主表（被引用方）</a-divider>
        <a-form-model-item label="主表表空间">
          <a-select
            v-model="formData.parentTablespace"
            placeholder="选择主表表空间"
            show-search
            allow-clear
            :disabled="isEdit"
            @change="onParentTablespaceChange"
          >
            <a-select-option v-for="ts in allTablespaces" :key="ts" :value="ts">{{ ts }}</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="主表">
          <a-select
            v-model="formData.parentTable"
            placeholder="选择主表"
            show-search
            allow-clear
            :disabled="isEdit || !formData.parentTablespace"
            @change="onParentTableChange"
          >
            <a-select-option
              v-for="t in tablesForParentTablespace"
              :key="t.tableName"
              :value="t.tableName"
            >
              {{ t.tableName }}
            </a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="主表字段">
          <a-select
            v-model="formData.parentColumn"
            placeholder="选择主表字段"
            show-search
            allow-clear
            :disabled="isEdit || !formData.parentTable || loadingParentColumns"
            :loading="loadingParentColumns"
          >
            <a-select-option
              v-for="col in filteredParentTableColumns"
              :key="col.columnName"
              :value="col.columnName"
            >
              {{ col.columnName }} ({{ col.dataType }}){{ isParentColumnConfigured(col.columnName) ? ' — (已配置)' : (isParentColumnDeleted(col.columnName) ? ' — (曾配置-已删除)' : '') }}
            </a-select-option>
          </a-select>
        </a-form-model-item>

        <!-- 新增时：自动属性（固定值） -->
        <template v-if="!isEdit">
          <a-divider orientation="left" style="font-size: 13px;">自动属性</a-divider>
          <!-- 跨表空间标识 -->
          <a-form-model-item label="跨表空间">
            <a-tag v-if="isFormCrossTablespace" color="orange">
              <a-icon type="swap" /> 跨表空间关系（{{ formData.childTablespace }} -> {{ formData.parentTablespace }}）
            </a-tag>
            <a-tag v-else-if="formData.childTablespace && formData.parentTablespace" color="blue">
              同表空间关系（{{ formData.childTablespace }}）
            </a-tag>
            <span v-else style="color: #999;">请先选择子表和主表的表空间</span>
          </a-form-model-item>
          <!-- 数仓分层流向合规校验 -->
          <a-form-model-item label="分层流向">
            <a-spin v-if="flowCheckLoading" size="small" />
            <template v-else-if="flowCheckResult">
              <a-tag :color="getFlowCheckColor(flowCheckResult.overallStatus)">
                <a-icon :type="getFlowCheckIcon(flowCheckResult.overallStatus)" style="margin-right: 2px;" />
                {{ getFlowCheckLabel(flowCheckResult.overallStatus) }}
              </a-tag>
              <span style="color: #595959; margin-left: 8px; font-size: 12px;">
                {{ flowCheckResult.summary }}
              </span>
            </template>
            <span v-else style="color: #999;">选择子表和主表后自动校验分层流向</span>
          </a-form-model-item>
          <!-- 只读属性条：置信度 / 来源 / 状态
               原为 3 个 a-form-model-item，纵向各占一行（约 180px）；
               这些是系统自动值、用户不可改，改为一行内联，省 2 行高度 -->
          <div class="auto-meta-row">
            <span class="am-item">
              <span class="am-k">置信度</span>
              <span class="am-v am-v--strong">1.00</span>
              <span class="am-hint">人工配置，固定值</span>
            </span>
            <span class="am-item">
              <span class="am-k">来源</span>
              <a-tag v-if="isFixMode" color="orange">
                <a-icon type="tool" style="margin-right: 2px;" />质量问题修复
              </a-tag>
              <a-tag v-else color="blue">人工配置</a-tag>
            </span>
            <span class="am-item">
              <span class="am-k">状态</span>
              <a-tag color="green">已通过</a-tag>
            </span>
          </div>
          <!-- 可选属性 -->
          <a-divider orientation="left" style="font-size: 13px;">可选属性</a-divider>
          <a-form-model-item label="关系类型">
            <a-select v-model="formData.relationType" placeholder="选择关系类型（可选）" allow-clear>
              <a-select-option value="1:1">1:1 (一对一)</a-select-option>
              <a-select-option value="1:N">1:N (一对多)</a-select-option>
              <a-select-option value="M:N">M:N (多对多)</a-select-option>
            </a-select>
          </a-form-model-item>
          <a-form-model-item label="备注描述">
            <a-input v-model="formData.description" placeholder="输入备注描述（可选）" allow-clear />
          </a-form-model-item>
        </template>

        <!-- 编辑时：锁定属性（不可改） + 可编辑属性 -->
        <template v-else>
          <a-divider orientation="left" style="font-size: 13px;">锁定属性（不可修改）</a-divider>
          <a-form-model-item label="来源">
            <a-tag :color="formData.source === 'AUTO' ? 'purple' : 'blue'">
              <a-icon :type="formData.source === 'AUTO' ? 'robot' : 'user'" style="margin-right: 2px;" />
              {{ formData.source === 'AUTO' ? '自动发现' : '人工配置' }}
            </a-tag>
          </a-form-model-item>
          <a-form-model-item label="状态">
            <a-tag :color="getStatusColor(formData.status)">
              <a-icon :type="getStatusIcon(formData.status)" style="margin-right: 2px;" />
              {{ getStatusText(formData.status) }}
            </a-tag>
          </a-form-model-item>
          <a-divider orientation="left" style="font-size: 13px;">可编辑属性</a-divider>
          <a-form-model-item label="置信度">
            <span style="font-size: 18px; font-weight: 700; color: #52c41a;">{{ formData.confidence.toFixed(2) }}</span>
            <span style="color: #999; margin-left: 8px;">不可修改（仅抽样检查可升级为1.0）</span>
          </a-form-model-item>
          <a-form-model-item label="关系类型">
            <a-select v-model="formData.relationType" placeholder="选择关系类型" allow-clear>
              <a-select-option value="1:1">1:1</a-select-option>
              <a-select-option value="1:N">1:N</a-select-option>
              <a-select-option value="M:N">M:N</a-select-option>
            </a-select>
          </a-form-model-item>
          <a-form-model-item label="备注描述">
            <a-input v-model="formData.description" placeholder="输入备注描述" allow-clear />
          </a-form-model-item>
        </template>
      </a-form-model>
    </a-modal>

    <!-- 批量新增弹窗 -->
    <!-- 批量新增弹窗：字段对可动态增删，内容高度不设上限会撑出视口 -->
    <a-modal
      :visible="batchModalVisible"
      title="批量新增关系"
      @cancel="batchModalVisible = false"
      @ok="handleBatchSave"
      :confirm-loading="saving"
      okText="批量保存"
      cancelText="取消"
      width="1200px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto', paddingRight: '16px' }"
    >
      <a-form-model :label-col="{ span: 4 }" :wrapper-col="{ span: 20 }">
        <!-- 共享子表 -->
        <a-divider orientation="left">子表（共享，所有字段对共用）</a-divider>
        <a-form-model-item label="子表空间">
          <a-select v-model="batchFormData.childTablespace" placeholder="选择子表表空间" show-search allow-clear @change="onBatchChildTablespaceChange">
            <a-select-option v-for="ts in allTablespaces" :key="ts" :value="ts">{{ ts }}</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="子表">
          <a-select v-model="batchFormData.childTable" placeholder="选择子表" show-search allow-clear :disabled="!batchFormData.childTablespace" @change="onBatchChildTableChange">
            <a-select-option v-for="t in getTablesForTablespace(batchFormData.childTablespace)" :key="t.tableName" :value="t.tableName">{{ t.tableName }}</a-select-option>
          </a-select>
        </a-form-model-item>

        <!-- 字段配对列表 -->
        <a-divider orientation="left">字段配对（每行可指向不同主表）</a-divider>
        <!-- 列标头 -->
        <a-row :gutter="8" style="margin-bottom: 4px; padding: 4px 8px; background: #fafafa; border-radius: 4px;">
          <a-col :span="1" style="text-align:center;"><span style="font-size:12px;color:#8c8c8c;">启用</span></a-col>
          <a-col :span="6" style="text-align:center;"><span style="font-size:12px;color:#8c8c8c;">子表字段</span></a-col>
          <a-col :span="5" style="text-align:center;"><span style="font-size:12px;color:#8c8c8c;">主表空间</span></a-col>
          <a-col :span="5" style="text-align:center;"><span style="font-size:12px;color:#8c8c8c;">主表</span></a-col>
          <a-col :span="5" style="text-align:center;"><span style="font-size:12px;color:#8c8c8c;">主表字段</span></a-col>
          <a-col :span="1" style="text-align:center;"><span style="font-size:12px;color:#8c8c8c;">类型</span></a-col>
          <a-col :span="1"></a-col>
        </a-row>
        <!-- 配对行列表（限制最大高度 + 滚动，避免大量配对行撑爆弹窗） -->
        <div style="max-height: 320px; overflow-y: auto; padding-right: 4px;">
        <div v-for="(pair, index) in batchFormData.pairs" :key="pair._uid" style="margin-bottom: 8px; padding: 6px 8px; border: 1px solid #f0f0f0; border-radius: 4px;">
          <a-row :gutter="8" align="middle">
            <a-col :span="1" style="text-align:center;">
              <a-switch v-model="pair.enabled" size="small" />
            </a-col>
            <a-col :span="6">
              <a-select v-model="pair.childColumn" placeholder="子表字段" show-search size="small" :disabled="!batchFormData.childTable || !pair.enabled || loadingBatchChildColumns" :loading="loadingBatchChildColumns" @change="onBatchChildColumnChange(index)">
                <a-select-option v-for="col in batchChildTableColumns" :key="col.columnName" :value="col.columnName">
                  {{ col.columnName }}{{ isBatchChildColumnConfigured(col.columnName, pair.parentTable) ? ' (已配置)' : (isBatchChildColumnDeleted(col.columnName, pair.parentTable) ? ' (曾配置-已删除)' : '') }}
                </a-select-option>
              </a-select>
            </a-col>
            <a-col :span="5">
              <a-select v-model="pair.parentTablespace" placeholder="主表空间" show-search size="small" :disabled="!pair.enabled" @change="onBatchParentTablespaceChange(index)">
                <a-select-option v-for="ts in allTablespaces" :key="ts" :value="ts">{{ ts }}</a-select-option>
              </a-select>
            </a-col>
            <a-col :span="5">
              <a-select v-model="pair.parentTable" placeholder="主表" show-search size="small" :disabled="!pair.parentTablespace || !pair.enabled" @change="onBatchParentTableChange(index)">
                <a-select-option v-for="t in getTablesForTablespace(pair.parentTablespace)" :key="t.tableName" :value="t.tableName">{{ t.tableName }}</a-select-option>
              </a-select>
            </a-col>
            <a-col :span="5">
              <a-select v-model="pair.parentColumn" placeholder="主表字段" show-search size="small" :disabled="!pair.parentTable || !pair.enabled">
                <a-select-option v-for="col in getBatchFilteredParentColumns(pair)" :key="col.columnName" :value="col.columnName">
                  {{ col.columnName }}{{ isBatchParentColumnConfigured(col.columnName, batchFormData.childTable, pair.childColumn) ? ' (已配置)' : (isBatchParentColumnDeleted(col.columnName, batchFormData.childTable, pair.childColumn) ? ' (曾配置-已删除)' : '') }}
                </a-select-option>
              </a-select>
            </a-col>
            <a-col :span="1">
              <a-select v-model="pair.relationType" placeholder="类型" size="small" allow-clear :disabled="!pair.enabled">
                <a-select-option value="1:1">1:1</a-select-option>
                <a-select-option value="1:N">1:N</a-select-option>
                <a-select-option value="M:N">M:N</a-select-option>
              </a-select>
            </a-col>
            <a-col :span="1" style="text-align:center;">
              <a-button size="small" type="link" style="color: #ff4d4f;" @click="removeBatchPair(index)" :disabled="batchFormData.pairs.length <= 1">
                <a-icon type="delete" />
              </a-button>
            </a-col>
          </a-row>
        </div>
        </div>
        <!-- 添加配对按钮 -->
        <a-button type="dashed" block @click="addBatchPair" :disabled="!batchFormData.childTable">
          <a-icon type="plus" />添加一对字段
        </a-button>

        <!-- 自动属性 -->
        <a-divider orientation="left">自动属性（所有字段对共享）</a-divider>
        <a-form-model-item label="置信度">
          <span style="font-size: 18px; font-weight: 700; color: #52c41a;">1.00</span>
          <span style="color: #999; margin-left: 8px;">人工配置，固定值</span>
        </a-form-model-item>
        <a-form-model-item label="来源">
          <a-tag color="blue"><a-icon type="user" style="margin-right: 2px;" />人工配置</a-tag>
        </a-form-model-item>
        <a-form-model-item label="状态">
          <a-tag color="green"><a-icon type="check-circle" style="margin-right: 2px;" />已通过</a-tag>
        </a-form-model-item>
      </a-form-model>
    </a-modal>

    <!-- 操作日志弹窗（已拆分为独立子组件 RelationOperationLogModal） -->
    <relation-operation-log-modal
      :visible="operationLogsVisible"
      @close="operationLogsVisible = false"
    />
    <import-relation-modal
      :visible.sync="showImportModal"
      @import-success="loadList"
    />
    <!-- SQL 识别关联关系弹窗 -->
    <sql-relation-detect-modal
      :visible.sync="showSqlDetect"
      @detect-success="onDetectSuccess"
    />
    <!-- ETL血缘解析弹窗 -->
    <a-modal
      :visible="showSqlLineage"
      title="ETL SQL 血缘解析"
      width="720px"
      :footer="null"
      @cancel="showSqlLineage = false"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 160px)', overflowY: 'auto', paddingRight: '16px' }"
    >
      <a-alert type="info" show-icon style="margin-bottom: 12px;">
        <template slot="message">粘贴 ETL 的 INSERT INTO ... SELECT ... FROM ... JOIN ... 语句，系统自动提取源表→目标表的血缘关系并入库（置信度0.9，来源SQL_PARSE）</template>
      </a-alert>
      <a-textarea
        v-model="sqlLineageText"
        :rows="10"
        placeholder="INSERT INTO dwd_trade_order_detail SELECT ... FROM ods_trade_order o JOIN dim_user u ON ..."
      />
      <div style="margin-top: 12px; text-align: right;">
        <a-button style="margin-right: 8px;" @click="sqlLineageText = sqlLineageExample">载入示例</a-button>
        <a-button style="margin-right: 8px;" @click="sqlLineageText = ''">清空</a-button>
        <a-button type="primary" :loading="sqlLineageLoading" :disabled="!sqlLineageText.trim()" @click="doSqlLineageImport">
          <a-icon type="share-alt" />解析并导入
        </a-button>
      </div>
    </a-modal>
  </div>
</template>

<script>
import schemaService from '../data/schemaService'
import relationService from '../data/relationService'
import qualityService from '../data/qualityService'
import ImportRelationModal from './ImportRelationModal.vue'
import RelationOperationLogModal from './RelationOperationLogModal.vue'
import SqlRelationDetectModal from './SqlRelationDetectModal.vue'
import {
  RELATION_STATUS_MAP,
  getTablespaceTagColor,
  getStatusVisual,
  getStatusColor as getStatusColorFromMap,
  getStatusText as getStatusTextFromMap,
  getConfidenceColor as getConfidenceColorFromUtil
} from '../utils/status-visual'

/** 操作类型文本映射（模块级常量，避免每次渲染创建新对象） */
const OP_TYPE_TEXT = {
  'ADD': '新增', 'UPDATE': '编辑', 'DELETE': '删除', 'RESTORE': '恢复',
  'BATCH_ADD': '批量新增', 'BATCH_DELETE': '批量删除', 'BATCH_RESTORE': '批量恢复',
  'BATCH_APPROVE': '批量审批', 'BATCH_REJECT': '批量拒绝',
  'CONFIRM_REVIEW_APPROVE': '审核通过', 'CONFIRM_REVIEW_REJECT': '审核拒绝',
  'IMPORT_FK': '导入外键'
}

/** 操作类型颜色映射（模块级常量） */
const OP_TYPE_COLOR = {
  'ADD': 'blue', 'UPDATE': 'orange', 'DELETE': 'red', 'RESTORE': 'green',
  'BATCH_ADD': 'blue', 'BATCH_DELETE': 'red', 'BATCH_RESTORE': 'green',
  'BATCH_APPROVE': 'green', 'BATCH_REJECT': 'red',
  'CONFIRM_REVIEW_APPROVE': 'green', 'CONFIRM_REVIEW_REJECT': 'red',
  'IMPORT_FK': 'purple'
}

export default {
  components: {
    ImportRelationModal,
    RelationOperationLogModal,
    SqlRelationDetectModal
  },
  name: 'RelationConfigPanel',
  props: {
    pageParams: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      relationList: [],        // 关系配置列表数据
      loading: false,          // 列表加载状态
      saving: false,           // 保存中状态
      modalVisible: false,     // 新增/编辑弹窗显示状态
      modalTitle: '新增关系',  // 弹窗标题
      isEdit: false,           // 是否为编辑模式
      isFixMode: false,        // 是否为修复模式（从质量问题跳转）
      fixIssueId: null,        // 修复模式对应的问题ID
      statusFilter: 'APPROVED', // 默认显示已生效(APPROVED)关系：手动+自动入库（SOURCE=MANUAL/AUTO，STATUS=APPROVED）；STATUS=DELETED/PENDING 被后端/前端默认排除，避免软删除与待审查混入
      tablespaceFilter: '',    // 表空间筛选条件
      allTablespaces: [],      // 所有表空间列表
      tablesForSpace: {},       // 按表空间缓存的表名列表 {tablespace: [{tableName, tablespace}]}
      loadingTables: {},        // 表加载状态 {tablespace: boolean}
      allColumns: {},          // 字段缓存（${tablespace}::${tableName} -> 字段数组）
      loadingColumns: {},      // 字段加载状态（${tablespace}::${tableName} -> true/false）
      formData: this.getEmptyForm(), // 表单数据
      flowCheckResult: null,         // 数仓分层流向校验结果
      flowCheckLoading: false,       // 流向校验加载中
      batchModalVisible: false,      // 批量新增弹窗显示状态
      batchFormData: {               // 批量新增表单数据
        childTablespace: '',         // 共享子表表空间
        childTable: '',              // 共享子表
        pairs: []                    // 字段配对列表
      },
      selectedRelations: [],    // 已选中的关系列表（批量操作使用）
      // 分页相关
      pageNum: 1,              // 当前页码
      pageSize: 20,            // 每页条数
      total: 0,                // 总记录数
      keyword: '',             // 搜索关键词
        childTableRelations: null,   // 当前子表的关系列表（按需加载，用于重复校验）
        childTableRelationsKey: '',  // 上述关系列表对应的子表名
        loadingRelations: false,     // 关系列表加载中状态
        // 操作日志弹窗显隐（状态已迁移至子组件 RelationOperationLogModal）
        operationLogsVisible: false,
        // 批量导入弹窗显隐
        showImportModal: false,
        // SQL 识别弹窗显隐
        showSqlDetect: false,
        showSqlLineage: false,
        sqlLineageText: '',
        sqlLineageLoading: false,
        sqlLineageExample: `INSERT INTO dwd_trade_order_detail
SELECT
    o.order_id, o.user_id, o.product_id, o.amount,
    u.user_name, p.product_name
FROM ods_trade_order o
JOIN dim_user u ON o.user_id = u.user_id
JOIN dim_product p ON o.product_id = p.product_id;

INSERT INTO dws_trade_user_daily
SELECT
    user_id, COUNT(*) as order_cnt, SUM(amount) as total_amount
FROM dwd_trade_order_detail
GROUP BY user_id;`,
    }
  },
  /**
   * 计算属性
   */
  computed: {
    /**
     * 过滤后的关系列表
     * 分页模式下直接返回当前页数据（后端已按状态、关键词过滤）
     */
    filteredList() {
      return this.relationList || []
    },
    /**
     * 跨表空间关系总数
     */
    crossCount() {
      return this.relationList.filter(r => r.childTablespace !== r.parentTablespace).length
    },
    /**
     * 子表表空间下的表列表
     */
    tablesForChildTablespace() {
      if (!this.formData.childTablespace) return []
      return this.tablesForSpace[this.formData.childTablespace] || []
    },
    /**
     * 主表表空间下的表列表
     */
    tablesForParentTablespace() {
      if (!this.formData.parentTablespace) return []
      return this.tablesForSpace[this.formData.parentTablespace] || []
    },
    /**
     * 子表的字段列表
     */
    childTableColumns() {
      const key = this.formData.childTablespace && this.formData.childTable 
        ? `${this.formData.childTablespace}::${this.formData.childTable}` 
        : ''
      return this.allColumns[key] || []
    },
    /**
     * 子表字段加载状态
     */
    loadingChildColumns() {
      const key = this.formData.childTablespace && this.formData.childTable 
        ? `${this.formData.childTablespace}::${this.formData.childTable}` 
        : ''
      return this.loadingColumns[key] || false
    },
    /**
     * 主表的字段列表
     */
    parentTableColumns() {
      const key = this.formData.parentTablespace && this.formData.parentTable 
        ? `${this.formData.parentTablespace}::${this.formData.parentTable}` 
        : ''
      return this.allColumns[key] || []
    },
    /**
     * 主表字段加载状态
     */
    loadingParentColumns() {
      const key = this.formData.parentTablespace && this.formData.parentTable 
        ? `${this.formData.parentTablespace}::${this.formData.parentTable}` 
        : ''
      return this.loadingColumns[key] || false
    },
    /**
     * 子表当前选中字段的数据类型
     */
    childColumnDataType() {
      if (!this.formData.childColumn || !this.formData.childTable) return null
      const key = this.formData.childTablespace && this.formData.childTable 
        ? `${this.formData.childTablespace}::${this.formData.childTable}` 
        : ''
      const cols = this.allColumns[key] || []
      const col = cols.find(c => c.columnName === this.formData.childColumn)
      return col ? col.dataType : null
    },
    /**
     * 过滤后的主表字段列表
     * 如果已选子表字段，只显示同类型的主表字段
     */
    filteredParentTableColumns() {
      const key = this.formData.parentTablespace && this.formData.parentTable 
        ? `${this.formData.parentTablespace}::${this.formData.parentTable}` 
        : ''
      const allCols = this.allColumns[key] || []
      // 如果已选子表字段，只显示同类型的主表字段
      if (this.childColumnDataType) {
        return allCols.filter(col => col.dataType === this.childColumnDataType)
      }
      // 未选子表字段时显示全部
      return allCols
    },
    /**
     * 当前表单是否为跨表空间关系
     */
    isFormCrossTablespace() {
      return this.formData.childTablespace && this.formData.parentTablespace && this.formData.childTablespace !== this.formData.parentTablespace
    },
    /**
     * 已配置的字段组合集合
     * 当子表和主表都选定后，计算已配置的字段组合（排除已删除）
     */
    configuredFieldKeys() {
      // 当子表和主表都选定后，计算已配置的字段组合
      if (!this.formData.childTable || !this.formData.parentTable) return new Set()
      const keys = new Set()
      for (const r of this.relationList) {
        if (r.status === 'DELETED') continue // DELETED不算已配置（恢复后可能重新使用）
        if (r.childTable === this.formData.childTable && r.parentTable === this.formData.parentTable) {
          keys.add(`${r.childColumn}→${r.parentColumn}`)
        }
      }
      return keys
    },
    /**
     * 批量模式下子表的字段列表
     */
    batchChildTableColumns() {
      const key = this.batchFormData.childTablespace && this.batchFormData.childTable 
        ? `${this.batchFormData.childTablespace}::${this.batchFormData.childTable}` 
        : ''
      return this.allColumns[key] || []
    },
    /**
     * 批量模式下子表字段加载状态
     */
    loadingBatchChildColumns() {
      const key = this.batchFormData.childTablespace && this.batchFormData.childTable 
        ? `${this.batchFormData.childTablespace}::${this.batchFormData.childTable}` 
        : ''
      return this.loadingColumns[key] || false
    },
    /**
     * 关系重复校验索引（预构建 Map，消除每个字段 option 的 O(N) 全量扫描）
     * 依赖 childTableRelations（按子表按需加载），仅在数据变化时重算一次，之后 isXxxConfigured/Deleted 查询 O(1)
     * 结构：
     *   byTablePair  : childTable::parentTable -> { configuredChild/DeletedChild/configuredParent/deletedParent: Set }
     *   byChildColumn: childTable::childColumn  -> { configuredParent/deletedParent: Set }
     */
    relationIndex() {
      const list = this.childTableRelations || []
      const byTablePair = new Map()
      const byChildColumn = new Map()

      for (const r of list) {
        const isDeleted = r.status === 'DELETED'

        // 表对维度（单条新增 + 批量子表字段标记）
        if (r.childTable && r.parentTable) {
          const pairKey = `${r.childTable}::${r.parentTable}`
          let pair = byTablePair.get(pairKey)
          if (!pair) {
            pair = { configuredChild: new Set(), deletedChild: new Set(), configuredParent: new Set(), deletedParent: new Set() }
            byTablePair.set(pairKey, pair)
          }
          if (isDeleted) {
            pair.deletedChild.add(r.childColumn)
            pair.deletedParent.add(r.parentColumn)
          } else {
            pair.configuredChild.add(r.childColumn)
            pair.configuredParent.add(r.parentColumn)
          }
        }

        // 子字段维度（批量主表字段标记）
        if (r.childTable && r.childColumn) {
          const childKey = `${r.childTable}::${r.childColumn}`
          let child = byChildColumn.get(childKey)
          if (!child) {
            child = { configuredParent: new Set(), deletedParent: new Set() }
            byChildColumn.set(childKey, child)
          }
          if (isDeleted) {
            child.deletedParent.add(r.parentColumn)
          } else {
            child.configuredParent.add(r.parentColumn)
          }
        }
      }

      return { byTablePair, byChildColumn }
    }
  },
  methods: {
    /**
     * 复选框变化事件处理
     * 更新已选中的关系列表
     * @returns {void} 无返回值
     */
    handleCheckboxChange() {
      const table = this.$refs.relationTable
      if (table) {
        this.selectedRelations = table.getCheckboxRecords()
      }
    },

    /**
     * 批量删除关系
     * 弹出确认框，确认后调用批量删除接口
     * @returns {Promise<void>} 无返回值
     */
    async batchDelete() {
      if (this.selectedRelations.length === 0) return
      const ids = this.selectedRelations.map(r => r.id)
      this.$confirm({
        title: '批量删除',
        content: `确定要批量删除选中的 ${ids.length} 条关系吗？删除后这些关系将标记为"已删除"，不会再次被自动发现。`,
        okType: 'danger',
        okText: '确认删除',
        cancelText: '取消',
        onOk: async () => {
          try {
            const res = await relationService.batchDelete(ids)
            if (!res.success) {
              this.$message.error(res.message || '批量删除失败')
              return
            }
            this.$message.success(`批量删除成功，共 ${ids.length} 条`)
            this.selectedRelations = []
            relationService.refresh()
            this.loadList()
          } catch {
            this.$message.error('批量删除失败')
          }
        }
      })
    },

    /**
     * 批量恢复关系
     * 弹出确认框，确认后调用批量恢复接口
     * @returns {Promise<void>} 无返回值
     */
    async batchRestore() {
      if (this.selectedRelations.length === 0) return
      const ids = this.selectedRelations.map(r => r.id)
      this.$confirm({
        title: '批量恢复',
        content: `确定要批量恢复选中的 ${ids.length} 条关系吗？恢复后这些关系将变为已通过状态。`,
        okText: '确认恢复',
        cancelText: '取消',
        onOk: async () => {
          try {
            const res = await relationService.batchRestore(ids)
            if (!res.success) {
              this.$message.error(res.message || '批量恢复失败')
              return
            }
            this.$message.success(`批量恢复成功，共 ${ids.length} 条`)
            this.selectedRelations = []
            relationService.refresh()
            this.loadList()
          } catch {
            this.$message.error('批量恢复失败')
          }
        }
      })
    },

    /**
     * 修复模式专用：子表表空间变化处理（不清空字段）
     * @returns {Promise<void>} 无返回值
     */
    async onChildTablespaceChangeForFixMode() {
      // 修复模式下不清空已预填的字段
    },

    /**
     * 修复模式专用：子表变化处理（不清空字段）
     * @returns {Promise<void>} 无返回值
     */
    async onChildTableChangeForFixMode() {
      // 修复模式下不清空已预填的字段
    },

    /**
     * 点击"新增关系"按钮时退出修复模式并打开新增弹窗
     * @returns {void} 无返回值
     */
    exitFixModeThenAdd() {
      this.isFixMode = false
      this.fixIssueId = null
      this.showAddModal()
    },

    /**
     * 新增类操作下拉菜单点击处理
     * 统一入口，根据 key 分发到对应弹窗
     * @param {Object} param - { key: 'single'|'batch'|'import'|'sql' }
     */
    handleAddMenuClick({ key }) {
      switch (key) {
        case 'single':
          this.exitFixModeThenAdd()
          break
        case 'batch':
          this.showBatchModal()
          break
        case 'import':
          this.showImportModal = true
          break
        case 'sql':
          this.showSqlDetect = true
          break
        case 'sql-lineage':
          this.showSqlLineage = true
          break
      }
    },

    /**
     * 清空表格勾选
     * @returns {void} 无返回值
     */
    clearSelection() {
      const table = this.$refs.relationTable
      if (table) {
        table.clearCheckboxRow()
      }
      this.selectedRelations = []
    },

    /**
     * 从后端加载表空间列表
     * @returns {Promise<void>} 无返回值
     */
    async loadTablespaces() {
      try {
        const list = await schemaService.getTablespaces()
        this.allTablespaces = (list || []).map(ts => ts.name || ts)
      } catch {
        this.allTablespaces = ['USERS'] // 降级默认值
      }
    },

    /**
     * 获取空的表单数据对象
     * @returns {Object} 空的表单数据对象
     */
    getEmptyForm() {
      return {
        id: null,
        childTablespace: '',
        childTable: '',
        childColumn: '',
        parentTablespace: '',
        parentTable: '',
        parentColumn: '',
        confidence: 1.00,   // 人工配置固定1.00
        source: 'MANUAL',   // 人工配置固定MANUAL
        status: 'APPROVED', // 人工配置固定APPROVED
        relationType: '',   // 新增字段
        description: ''     // 新增字段
      }
    },

    /**
     * 加载关系配置列表（分页模式）
     * @returns {Promise<void>} 无返回值
     */
    async loadList() {
      this.loading = true
      try {
        const result = await relationService.getList({
          status: this.statusFilter || '',
          keyword: this.keyword || '',
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        this.relationList = result.data
        this.total = result.total
      } catch {
        // 接口失败时保留 Mock 数据，不清空列表
      } finally {
        this.loading = false
      }
    },

    /**
     * 按子表按需加载关系列表（用于重复校验）
     * 替代 ensureAllRelationList 的 pageSize=9999 全量拉取：
     * 只拉取当前子表（含软删除记录），构建重复标记索引。
     * @param {string} childTable - 子表名
     * @returns {Promise<Array>} 该子表的关系列表
     */
    async ensureRelationsForChildTable(childTable) {
      if (!childTable) return []
      // 命中当前子表缓存直接返回
      if (this.childTableRelations && this.childTableRelationsKey === childTable) {
        return this.childTableRelations
      }
      // 竞态防护：请求序号，旧请求返回后序号不匹配则丢弃，防止快速切换子表时旧响应覆盖新结果
      const seq = (this._relationsSeq = (this._relationsSeq || 0) + 1)
      this.loadingRelations = true
      try {
        const list = await relationService.getRelationsByChildTable(childTable)
        if (seq !== this._relationsSeq) return this.childTableRelations || []
        this.childTableRelations = list
        this.childTableRelationsKey = childTable
        return list
      } catch {
        if (seq === this._relationsSeq) {
          this.childTableRelations = []
          this.childTableRelationsKey = childTable
        }
        return this.childTableRelations || []
      } finally {
        if (seq === this._relationsSeq) {
          this.loadingRelations = false
        }
      }
    },

    /**
     * 重置子表关系缓存（打开弹窗时调用，避免上一次写入后残留过期数据）
     * @returns {void} 无返回值
     */
    resetChildTableRelations() {
      this.childTableRelations = null
      this.childTableRelationsKey = ''
      this.loadingRelations = false
      // 作废在途的旧子表关系请求
      this._relationsSeq = (this._relationsSeq || 0) + 1
    },

    /**
     * 搜索关键词变化时重置页码并重新加载
     * @returns {void} 无返回值
     */
    handleSearch() {
      this.pageNum = 1
      this.loadList()
    },

    /**
     * 状态筛选变化处理
     * @returns {void} 无返回值
     */
    handleStatusFilterChange() {
      this.pageNum = 1
      this.loadList()
    },

    /**
     * 表空间筛选变化处理
     * 表空间筛选在前端进行（配合分页数据）
     * @returns {void} 无返回值
     */
    handleTablespaceFilterChange() {
      this.pageNum = 1
      this.loadList()
    },

    /**
     * 页码变化处理
     * @param {number} page - 新页码
     * @returns {void} 无返回值
     */
    handlePageChange(page) {
      this.pageNum = page
      this.loadList()
    },

    /**
     * 每页条数变化处理
     * 注意：ant-design-vue 1.x showSizeChange 回调签名为 (current, size)，
     * 第一个参数是当前页码而非条数——此处曾误用单参数导致 pageSize 被赋成页码（每页 1 条）。
     * @param {number} current - 当前页码
     * @param {number} size - 新的每页条数
     * @returns {void} 无返回值
     */
    handlePageSizeChange(current, size) {
      this.pageSize = size
      this.pageNum = 1
      this.loadList()
    },

    /**
     * 按需加载指定表空间下的表名列表（轻量：不加载 PK/FK）
     * @param {string} tablespace - 表空间
     * @returns {Promise<void>}
     */
    async loadTablesForTablespace(tablespace) {
      if (!tablespace || this.tablesForSpace[tablespace]) return
      this.$set(this.loadingTables, tablespace, true)
      try {
        const list = await schemaService.getTableNames(tablespace)
        this.$set(this.tablesForSpace, tablespace, list)
      } catch {
        console.error('加载表列表失败:', tablespace)
        this.$set(this.tablesForSpace, tablespace, [])
      } finally {
        this.$set(this.loadingTables, tablespace, false)
      }
    },

    /**
     * 按需加载指定表的字段名列表（轻量：不加载 FK/RelationConfig）
     * @param {string} tableName - 表名
     * @param {string} tablespace - 表空间
     * @returns {Promise<Array>} 字段列表
     */
    async ensureColumnsForTable(tableName, tablespace) {
      if (!tableName || !tablespace) return []
      const cacheKey = `${tablespace}::${tableName}`

      if (this.allColumns[cacheKey]) return this.allColumns[cacheKey]

      if (this.loadingColumns[cacheKey]) {
        return new Promise(resolve => {
          const check = setInterval(() => {
            if (this.allColumns[cacheKey] !== undefined) {
              clearInterval(check)
              resolve(this.allColumns[cacheKey] || [])
            }
          }, 100)
        })
      }

      this.$set(this.loadingColumns, cacheKey, true)
      try {
        const cols = await schemaService.getColumnNames(tableName, tablespace)
        this.$set(this.allColumns, cacheKey, cols)
        return cols
      } catch {
        console.warn(`加载表 ${tableName} 字段失败`)
        this.$set(this.allColumns, cacheKey, [])
        return []
      } finally {
        this.$set(this.loadingColumns, cacheKey, false)
      }
    },

    /**
     * 子表表空间变化处理
     * 清空子表选择，按需加载该空间下的表列表
     */
    onChildTablespaceChange() {
      this.formData.childTable = ''
      this.formData.childColumn = ''
      if (this.formData.childTablespace) {
        this.loadTablesForTablespace(this.formData.childTablespace)
      }
    },

    /**
     * 子表变化处理
     * 清空子表字段和主表字段，并异步加载子表字段
     * @returns {Promise<void>} 无返回值
     */
    async onChildTableChange() {
      this.formData.childColumn = ''
      this.formData.parentColumn = ''
      if (this.formData.childTable) {
        await this.ensureColumnsForTable(this.formData.childTable, this.formData.childTablespace)
        // 按需加载该子表关系，供字段下拉「已配置/曾配置」标记
        this.ensureRelationsForChildTable(this.formData.childTable)
      }
      this.checkFlowDirection()
    },

    /**
     * 子表字段变化处理
     * 如果当前主表字段的类型不兼容，清空主表字段
     * @returns {void} 无返回值
     */
    onChildColumnChange() {
      // 子表字段变更后，如果当前主表字段的类型不兼容，清空主表字段
      if (this.formData.parentColumn) {
        const key = this.formData.parentTablespace && this.formData.parentTable 
          ? `${this.formData.parentTablespace}::${this.formData.parentTable}` 
          : ''
        const parentCols = this.allColumns[key] || []
        const parentCol = parentCols.find(c => c.columnName === this.formData.parentColumn)
        if (parentCol && parentCol.dataType !== this.childColumnDataType) {
          this.formData.parentColumn = ''
        }
      }
    },

    /**
     * 主表表空间变化处理
     * 清空主表和主表字段，并预加载该表空间下所有表的字段
     * @returns {void} 无返回值
     */
    onParentTablespaceChange() {
      this.formData.parentTable = ''
      this.formData.parentColumn = ''
      if (this.formData.parentTablespace) {
        this.loadTablesForTablespace(this.formData.parentTablespace)
      }
    },

    /**
     * 主表变化处理
     * 清空主表字段，并异步加载主表字段
     * @returns {Promise<void>} 无返回值
     */
    async onParentTableChange() {
      this.formData.parentColumn = ''
      if (this.formData.parentTable) {
        await this.ensureColumnsForTable(this.formData.parentTable, this.formData.parentTablespace)
      }
      this.checkFlowDirection()
    },

    /**
     * 判断子表字段是否已配置（非删除状态）—— O(1) 索引查询
     * @param {string} colName - 字段名
     * @returns {boolean} 是否已配置
     */
    isChildColumnConfigured(colName) {
      if (!this.formData.childTable || !this.formData.parentTable) return false
      const pair = this.relationIndex.byTablePair.get(`${this.formData.childTable}::${this.formData.parentTable}`)
      return !!pair && pair.configuredChild.has(colName)
    },

    /**
     * 判断子表字段是否曾配置（已删除状态）—— O(1) 索引查询
     * @param {string} colName - 字段名
     * @returns {boolean} 是否已删除
     */
    isChildColumnDeleted(colName) {
      if (!this.formData.childTable || !this.formData.parentTable) return false
      const pair = this.relationIndex.byTablePair.get(`${this.formData.childTable}::${this.formData.parentTable}`)
      return !!pair && pair.deletedChild.has(colName)
    },

    /**
     * 判断主表字段是否已配置（非删除状态）—— O(1) 索引查询
     * @param {string} colName - 字段名
     * @returns {boolean} 是否已配置
     */
    isParentColumnConfigured(colName) {
      if (!this.formData.childTable || !this.formData.parentTable) return false
      const pair = this.relationIndex.byTablePair.get(`${this.formData.childTable}::${this.formData.parentTable}`)
      return !!pair && pair.configuredParent.has(colName)
    },

    /**
     * 判断主表字段是否曾配置（已删除状态）—— O(1) 索引查询
     * @param {string} colName - 字段名
     * @returns {boolean} 是否已删除
     */
    isParentColumnDeleted(colName) {
      if (!this.formData.childTable || !this.formData.parentTable) return false
      const pair = this.relationIndex.byTablePair.get(`${this.formData.childTable}::${this.formData.parentTable}`)
      return !!pair && pair.deletedParent.has(colName)
    },

    /**
     * 从 SchemaBrowser 跳转过来的预填模式（也用于 keep-alive 二次进入）
     * @param {string} childTs - 子表表空间
     * @param {string} childTb - 子表名
     */
    openAddModal(childTs, childTb) {
      this.showAddModal()
      this.formData.childTablespace = childTs
      this.formData.childTable = childTb
      this.formData.source = 'SCHEMA_BROWSER'
      this.loadTablesForTablespace(childTs)
      // 预填子表后按需加载该子表关系（用于字段重复标记）
      this.ensureRelationsForChildTable(childTb)
    },

    /**
     * 打开新增弹窗
     * @returns {void} 无返回值
     */
    async showAddModal() {
      this.isEdit = false
      this.modalTitle = this.isFixMode ? '修复问题 - 新增关系' : '新增关系'
      if (!this.isFixMode) {
        this.formData = this.getEmptyForm()
      }
      this.flowCheckResult = null
      // 打开弹窗时重置子表关系缓存，关系在选定子表后按需加载
      this.resetChildTableRelations()
      this.modalVisible = true
    },

    /**
     * 打开编辑弹窗
     * @param {Object} record - 关系记录对象
     * @returns {void} 无返回值
     */
    async showEditModal(record) {
      this.isEdit = true
      this.modalTitle = '编辑关系'
      this.formData = { ...this.getEmptyForm(), ...record }
      // 重置子表关系缓存，并按当前子表按需加载（用于重复校验）
      this.resetChildTableRelations()
      await this.ensureRelationsForChildTable(record.childTable)
      // 预加载子表和主表的字段（用于显示已选字段信息）
      await Promise.all([
        this.ensureColumnsForTable(record.childTable, record.childTablespace),
        this.ensureColumnsForTable(record.parentTable, record.parentTablespace)
      ])
      this.modalVisible = true
    },

    /**
     * 检测 pageParams.openAdd 并自动打开新增关系弹窗
     * 用于 SchemaBrowser 的"配置关联关系"按钮跳转（首次挂载 + keep-alive 恢复）
     */
    checkAutoOpenFromParams() {
      const params = this.pageParams || {}
      if (params.openAdd === true || params.openAdd === 'true') {
        const childTs = params.childTablespace || ''
        const childTb = params.childTable || ''
        if (childTs && childTb) {
          this.$nextTick(() => {
            this.openAddModal(childTs, childTb)
          })
        }
      }
    },

    /**
     * 保存关系（新增或编辑）
     * 包含必填校验、类型兼容性校验、重复检测
     * @returns {Promise<void>} 无返回值
     */
    async handleSave() {
      if (!this.formData.childTable || !this.formData.parentTable) {
        this.$message.warning('请选择子表和主表')
        return
      }
      if (this.formData.childTable === this.formData.parentTable) {
        this.$message.warning('子表与主表不能相同')
        return
      }
      if (!this.formData.childTablespace || !this.formData.parentTablespace) {
        this.$message.warning('请选择子表和主表的表空间')
        return
      }
      // 字段必填校验
      if (!this.formData.childColumn) {
        this.$message.warning('请选择子表字段')
        return
      }
      if (!this.formData.parentColumn) {
        this.$message.warning('请选择主表字段')
        return
      }
      // 新增时校验字段组合是否已存在（所有状态都校验，给出精准状态提示）
      if (!this.isEdit) {
        // 数据类型兼容性校验（childColumn/parentColumn 经上方校验后一定有值）
        const childCol = this.childTableColumns.find(c => c.columnName === this.formData.childColumn)
        const parentCol = this.parentTableColumns.find(c => c.columnName === this.formData.parentColumn)
        if (childCol && parentCol && childCol.dataType !== parentCol.dataType) {
          this.$message.warning(`子表字段类型(${childCol.dataType})与主表字段类型(${parentCol.dataType})不兼容，无法建立外键关系`)
          return
        }
        // 查找所有状态的重复记录（包括DELETED/REJECTED/PENDING/APPROVED）
        const allList = this.childTableRelations || []
        const duplicate = allList.find(r =>
          r.childTable === this.formData.childTable &&
          r.childColumn === this.formData.childColumn &&
          r.parentTable === this.formData.parentTable &&
          r.parentColumn === this.formData.parentColumn
        )
        if (duplicate) {
          // 根据重复记录的当前状态给出精准提示和操作建议
          if (duplicate.status === 'DELETED') {
            // 已删除：建议恢复原记录而非重新新增
            this.$confirm({
              title: '该关系曾配置',
              content: `该父子关系曾配置（当前状态：已删除）。建议通过"恢复"操作恢复原记录，而非重新新增。点击"恢复原记录"将直接恢复为已通过状态。`,
              okText: '恢复原记录',
              cancelText: '取消',
              onOk: async () => {
                try {
                  await put(`/relation/restore/${duplicate.id}`)
                  this.$message.success('已恢复为已通过状态')
                  this.loadList()
                } catch {
                  this.$message.error('恢复失败')
                }
              }
            })
            return
          } else if (duplicate.status === 'REJECTED') {
            this.$message.warning('该关系已存在（当前状态：已拒绝❌），如需重新配置请先通过"恢复至待审查"恢复该记录')
            return
          } else if (duplicate.status === 'PENDING') {
            this.$message.warning('该关系已存在（当前状态：待审查⏳），请通过审查模块处理')
            return
          } else {
            // APPROVED
            this.$message.warning('该关系已存在（当前状态：已通过✅），请勿重复配置')
            return
          }
        }
      }
      this.saving = true
      try {
        if (this.isEdit) {
          await relationService.update(this.formData)
          this.$message.success('更新成功')
        } else {
          // 修复模式下 source 标记为 ISSUE_FIX
          const saveData = { ...this.formData }
          if (this.isFixMode) {
            saveData.source = 'ISSUE_FIX'
          }
          await relationService.add(saveData)
          this.$message.success('新增成功')
        }
        relationService.refresh()
        this.modalVisible = false
        this.loadList()

        // 修复模式：保存成功后自动标记质量问题为 FIXED
        if (this.isFixMode && this.fixIssueId) {
          try {
            await qualityService.resolveIssue(this.fixIssueId, { status: 'FIXED' })
            this.$message.success('关系配置成功，质量问题已自动标记为已修复')
            // 清除修复模式标识
            this.isFixMode = false
            this.fixIssueId = null
          } catch {
            this.$message.warning('关系配置成功，但自动标记质量问题为已修复失败，请手动标记')
          }
        }
      } catch {
        this.$message.error('保存失败')
      } finally {
        this.saving = false
      }
    },

    /**
     * 删除关系（软删除）
     * @param {number} id - 关系ID
     * @returns {void} 无返回值
     */
    handleDelete(id) {
      this.$confirm({
        title: '确认删除',
        content: '确定要删除该关系吗？删除后该关系将标记为"已删除"，不会再次被自动发现。如需恢复，可在状态过滤中选择"已删除"进行恢复操作。',
        okType: 'danger',
        okText: '确认删除',
        cancelText: '取消',
        onOk: async () => {
          try {
            await relationService.delete(id)
            this.$message.success('删除成功（软删除）')
            relationService.refresh()
            this.loadList()
          } catch {
            this.$message.error('删除失败')
          }
        }
      })
    },

    /**
     * 恢复已删除的关系（DELETED → APPROVED）
     * @param {number} id - 关系ID
     * @returns {Promise<void>} 无返回值
     */
    async handleRestore(id) {
      // DELETED → APPROVED
      try {
        await relationService.restore(id)
        this.$message.success('已恢复为已通过状态')
        relationService.refresh()
        this.loadList()
      } catch {
        this.$message.error('恢复失败')
      }
    },

    /**
     * 恢复至待审查状态（REJECTED → PENDING）
     * @param {number} id - 关系ID
     * @returns {Promise<void>} 无返回值
     */
    async handleRestoreToPending(id) {
      // REJECTED → PENDING (重新进入审查)
      try {
        await relationService.restore(id)
        this.$message.success('已恢复至待审查状态')
        relationService.refresh()
        this.loadList()
      } catch {
        this.$message.error('恢复失败')
      }
    },

    /**
     * 判断是否为跨表空间关系
     * @param {Object} row - 行数据对象
     * @returns {boolean} 是否跨表空间
     */
    isCrossTablespace(row) {
      return row.childTablespace !== row.parentTablespace
    },

    /**
     * 获取行的样式类名
     * 跨表空间行添加特殊背景色
     * @param {Object} row - 行数据对象
     * @returns {string} 样式类名
     */
    rowClassName({ row }) {
      return this.isCrossTablespace(row) ? 'cross-tablespace-row' : ''
    },

    /**
     * 获取表空间标签颜色（桥接工具函数）
     * @param {string} tablespace - 表空间名称
     * @returns {string} 标签颜色
     */
    getTablespaceColor(tablespace) {
      return getTablespaceTagColor(tablespace)
    },

    /**
     * 数仓分层流向合规校验
     * 当子表（childTable/下游）和主表（parentTable/上游）都选完后，
     * 调用后端预检接口校验分层流向是否合规。
     * mock 模式下使用本地模拟结果。
     */
    checkFlowDirection() {
      if (!this.formData.childTable || !this.formData.parentTable) {
        this.flowCheckResult = null
        this.flowCheckLoading = false
        if (this._flowCheckTimer) {
          clearTimeout(this._flowCheckTimer)
          this._flowCheckTimer = null
        }
        return
      }
      // 防抖：快速连续切换表时只保留最后一次请求，避免频繁打 /check-flow
      if (this._flowCheckTimer) {
        clearTimeout(this._flowCheckTimer)
      }
      this._flowCheckTimer = setTimeout(() => {
        this._doCheckFlow()
      }, 300)
    },

    async _doCheckFlow() {
      if (!this.formData.childTable || !this.formData.parentTable) {
        this.flowCheckResult = null
        this.flowCheckLoading = false
        return
      }
      // 竞态防护：请求序号，旧请求返回后序号不匹配则丢弃，防止慢响应覆盖新表结果
      const seq = (this._flowCheckSeq = (this._flowCheckSeq || 0) + 1)
      this.flowCheckLoading = true
      try {
        const res = await relationService.checkFlow(this.formData.parentTable, this.formData.childTable)
        if (seq !== this._flowCheckSeq) return
        this.flowCheckResult = res.data || res
      } catch (e) {
        if (seq !== this._flowCheckSeq) return
        // 2026-09-01 移除"本地模拟流向校验"降级（原 mockCheckFlow）：
        //   该模拟仅按表名前缀（ODS_/DWD_/DWS_...）猜测分层来判断流向是否合法，
        //   完全不查 Oracle 中真实的表分层与血缘配置。接口异常时静默启用它，
        //   会把"猜测结果"当成校验结论展示，可能导致错误血缘关系通过校验并入库。
        //   现改为：置空并明确报错，让故障可见。
        console.error('[RelationConfigPanel] 流向校验接口调用失败', e)
        this.flowCheckResult = null
        this.$message.error('流向校验失败，请检查后端服务')
      } finally {
        if (seq === this._flowCheckSeq) {
          this.flowCheckLoading = false
        }
      }
    },

    getFlowCheckColor(status) {
      var map = { ALLOW: 'green', REVIEW: 'orange', DENY: 'red', UNKNOWN: 'default', SKIP: 'default' }
      return map[status] || 'default'
    },

    getFlowCheckIcon(status) {
      var map = { ALLOW: 'check-circle', REVIEW: 'exclamation-circle', DENY: 'close-circle', UNKNOWN: 'question-circle', SKIP: 'minus-circle' }
      return map[status] || 'question-circle'
    },

    getFlowCheckLabel(status) {
      var map = { ALLOW: '流向合法', REVIEW: '需评审', DENY: '禁止流向', UNKNOWN: '未知', SKIP: '跳过' }
      return map[status] || status
    },

    /**
     * 获取置信度颜色（桥接工具函数）
     * @param {number} confidence - 置信度值
     * @returns {string} 颜色值
     */
    getConfidenceColor(confidence) {
      return getConfidenceColorFromUtil(confidence)
    },

    /**
     * 获取状态标签颜色（桥接工具函数）
     * @param {string} status - 状态值
     * @returns {string} 标签颜色
     */
    getStatusColor(status) {
      return getStatusColorFromMap(status, RELATION_STATUS_MAP)
    },

    /**
     * 获取状态文本（桥接工具函数）
     * @param {string} status - 状态值
     * @returns {string} 状态中文文本
     */
    getStatusText(status) {
      return getStatusTextFromMap(status, RELATION_STATUS_MAP)
    },

    /**
     * 获取状态图标名称（桥接工具函数）
     * @param {string} status - 状态值
     * @returns {string} 图标名称
     */
    getStatusIcon(status) {
      return getStatusVisual(status, RELATION_STATUS_MAP).icon
    },

    // ===== 批量新增相关方法 =====

    /**
     * 通用方法：根据表空间过滤表列表
     * @param {string} ts - 表空间名称
     * @returns {Array} 表列表
     */
    getTablesForTablespace(ts) {
      if (!ts) return []
      return this.tablesForSpace[ts] || []
    },

    /**
     * 获取批量配对中子表字段的数据类型
     * @param {Object} pair - 配对对象
     * @returns {string|null} 字段数据类型
     */
    getPairChildDataType(pair) {
      if (!pair.childColumn || !this.batchFormData.childTable) return null
      const key = this.batchFormData.childTablespace && this.batchFormData.childTable 
        ? `${this.batchFormData.childTablespace}::${this.batchFormData.childTable}` 
        : ''
      const cols = this.allColumns[key] || []
      const col = cols.find(c => c.columnName === pair.childColumn)
      return col ? col.dataType : null
    },

    /**
     * 创建空配对对象（确保Vue 2响应式追踪所有属性）
     * @returns {Object} 空配对对象
     */
    getEmptyBatchPair() {
      return {
        _uid: Date.now() + Math.random(),
        childColumn: '',
        parentTablespace: '',
        parentTable: '',
        parentColumn: '',
        relationType: '',
        description: '',
        enabled: true
      }
    },

    /**
     * 打开批量新增弹窗
     * @returns {void} 无返回值
     */
    showBatchModal() {
      this.batchFormData = {
        childTablespace: '',
        childTable: '',
        pairs: [this.getEmptyBatchPair()]
      }
      // 打开弹窗时重置子表关系缓存，关系在选定子表后按需加载
      this.resetChildTableRelations()
      this.batchModalVisible = true
    },

    /**
     * 添加一对字段配对
     * @returns {void} 无返回值
     */
    addBatchPair() {
      this.batchFormData.pairs.push(this.getEmptyBatchPair())
    },

    /**
     * 删除指定行配对
     * @param {number} index - 配对索引
     * @returns {void} 无返回值
     */
    removeBatchPair(index) {
      if (this.batchFormData.pairs.length <= 1) return
      this.batchFormData.pairs.splice(index, 1)
    },

    /**
     * 批量子表空间变更 → 清空子表 + 所有配对的子表字段
     * @returns {void} 无返回值
     */
    onBatchChildTablespaceChange() {
      this.batchFormData.childTable = ''
      this.batchFormData.pairs.forEach(pair => {
        pair.childColumn = ''
      })
      if (this.batchFormData.childTablespace) {
        this.loadTablesForTablespace(this.batchFormData.childTablespace)
      }
    },

    /**
     * 批量子表变更 → 清空所有配对的子表字段，并加载子表字段缓存
     * @returns {Promise<void>} 无返回值
     */
    async onBatchChildTableChange() {
      this.batchFormData.pairs.forEach(pair => {
        pair.childColumn = ''
      })
      if (this.batchFormData.childTable) {
        await this.ensureColumnsForTable(this.batchFormData.childTable, this.batchFormData.childTablespace)
        // 按需加载该子表关系，供批量字段下拉「已配置/曾配置」标记
        this.ensureRelationsForChildTable(this.batchFormData.childTable)
      }
    },

    /**
     * 配对子表字段变更 → 如果主表字段类型不兼容，清空主表字段
     * @param {number} index - 配对索引
     * @returns {void} 无返回值
     */
    onBatchChildColumnChange(index) {
      const pair = this.batchFormData.pairs[index]
      if (pair.parentColumn) {
        const childType = this.getPairChildDataType(pair)
        const key = pair.parentTablespace && pair.parentTable 
          ? `${pair.parentTablespace}::${pair.parentTable}` 
          : ''
        const parentCols = this.allColumns[key] || []
        const parentCol = parentCols.find(c => c.columnName === pair.parentColumn)
        if (parentCol && parentCol.dataType !== childType) {
          pair.parentColumn = ''
        }
      }
    },

    /**
     * 配对主表空间变更 → 清空该配对的主表+主表字段
     * @param {number} index - 配对索引
     * @returns {void} 无返回值
     */
    onBatchParentTablespaceChange(index) {
      const pair = this.batchFormData.pairs[index]
      pair.parentTable = ''
      pair.parentColumn = ''
      if (pair.parentTablespace) {
        this.loadTablesForTablespace(pair.parentTablespace)
      }
    },

    /**
     * 配对主表变更 → 清空该配对的主表字段，并加载主表字段缓存
     * @param {number} index - 配对索引
     * @returns {Promise<void>} 无返回值
     */
    async onBatchParentTableChange(index) {
      const pair = this.batchFormData.pairs[index]
      pair.parentColumn = ''
      if (pair.parentTable) {
        await this.ensureColumnsForTable(pair.parentTable, pair.parentTablespace)
      }
    },

    /**
     * 判断子表字段是否已配置（批量版本）—— O(1) 索引查询
     * @param {string} colName - 子表字段名
     * @param {string} parentTable - 主表名
     * @returns {boolean} 是否已配置
     */
    isBatchChildColumnConfigured(colName, parentTable) {
      if (!this.batchFormData.childTable || !parentTable) return false
      const pair = this.relationIndex.byTablePair.get(`${this.batchFormData.childTable}::${parentTable}`)
      return !!pair && pair.configuredChild.has(colName)
    },

    /**
     * 判断子表字段是否DELETED状态（批量版本）—— O(1) 索引查询
     * @param {string} colName - 子表字段名
     * @param {string} parentTable - 主表名
     * @returns {boolean} 是否已删除
     */
    isBatchChildColumnDeleted(colName, parentTable) {
      if (!this.batchFormData.childTable || !parentTable) return false
      const pair = this.relationIndex.byTablePair.get(`${this.batchFormData.childTable}::${parentTable}`)
      return !!pair && pair.deletedChild.has(colName)
    },

    /**
     * 判断主表字段是否已配置（批量版本）—— O(1) 索引查询
     * @param {string} colName - 主表字段名
     * @param {string} childTable - 子表名
     * @param {string} childColumn - 子表字段名
     * @returns {boolean} 是否已配置
     */
    isBatchParentColumnConfigured(colName, childTable, childColumn) {
      if (!childTable || !childColumn) return false
      const child = this.relationIndex.byChildColumn.get(`${childTable}::${childColumn}`)
      return !!child && child.configuredParent.has(colName)
    },

    /**
     * 判断主表字段是否DELETED状态（批量版本）—— O(1) 索引查询
     * @param {string} colName - 主表字段名
     * @param {string} childTable - 子表名
     * @param {string} childColumn - 子表字段名
     * @returns {boolean} 是否已删除
     */
    isBatchParentColumnDeleted(colName, childTable, childColumn) {
      if (!childTable || !childColumn) return false
      const child = this.relationIndex.byChildColumn.get(`${childTable}::${childColumn}`)
      return !!child && child.deletedParent.has(colName)
    },

    /**
     * 根据配对的子表字段dataType过滤主表字段列表
     * @param {Object} pair - 配对对象
     * @returns {Array} 过滤后的主表字段列表
     */
    getBatchFilteredParentColumns(pair) {
      const key = pair.parentTablespace && pair.parentTable 
        ? `${pair.parentTablespace}::${pair.parentTable}` 
        : ''
      const allCols = this.allColumns[key] || []
      const childType = this.getPairChildDataType(pair)
      if (childType) {
        return allCols.filter(col => col.dataType === childType)
      }
      return allCols
    },

    /**
     * 批量保存关系
     * 包含必填校验、类型兼容性校验、重复检测、批量内重复检测
     * @returns {Promise<void>} 无返回值
     */
    async handleBatchSave() {
      // 1. 校验子表表空间+子表必选
      if (!this.batchFormData.childTablespace) {
        this.$message.warning('请选择子表表空间')
        return
      }
      if (!this.batchFormData.childTable) {
        this.$message.warning('请选择子表')
        return
      }

      // 2. 获取启用的配对
      const enabledPairs = this.batchFormData.pairs.filter(p => p.enabled)
      if (enabledPairs.length === 0) {
        this.$message.warning('至少需要一对启用的字段配置')
        return
      }

      // 3. 每行必填校验
      for (let i = 0; i < enabledPairs.length; i++) {
        const pair = enabledPairs[i]
        const originalIndex = this.batchFormData.pairs.indexOf(pair)
        if (!pair.childColumn) {
          this.$message.warning(`第${originalIndex + 1}行：请选择子表字段`)
          return
        }
        if (!pair.parentTablespace) {
          this.$message.warning(`第${originalIndex + 1}行：请选择主表空间`)
          return
        }
        if (!pair.parentTable) {
          this.$message.warning(`第${originalIndex + 1}行：请选择主表`)
          return
        }
        if (!pair.parentColumn) {
          this.$message.warning(`第${originalIndex + 1}行：请选择主表字段`)
          return
        }
      }

      // 4. 数据类型兼容性校验
      for (let i = 0; i < enabledPairs.length; i++) {
        const pair = enabledPairs[i]
        const childKey = this.batchFormData.childTablespace && this.batchFormData.childTable 
          ? `${this.batchFormData.childTablespace}::${this.batchFormData.childTable}` 
          : ''
        const parentKey = pair.parentTablespace && pair.parentTable 
          ? `${pair.parentTablespace}::${pair.parentTable}` 
          : ''
        const childCol = (this.allColumns[childKey] || []).find(c => c.columnName === pair.childColumn)
        const parentCol = (this.allColumns[parentKey] || []).find(c => c.columnName === pair.parentColumn)
        if (childCol && parentCol && childCol.dataType !== parentCol.dataType) {
          const originalIndex = this.batchFormData.pairs.indexOf(pair)
          this.$message.warning(`第${originalIndex + 1}行：子表字段类型(${childCol.dataType})与主表字段类型(${parentCol.dataType})不兼容，无法建立外键关系`)
          return
        }
      }

      // 5. 重复检测（搜索全部状态的 childTableRelations）
      const deletedDuplicates = []
      const otherDuplicates = []
      const allList = this.childTableRelations || []
      for (let i = 0; i < enabledPairs.length; i++) {
        const pair = enabledPairs[i]
        const duplicate = allList.find(r =>
          r.childTable === this.batchFormData.childTable &&
          r.childColumn === pair.childColumn &&
          r.parentTable === pair.parentTable &&
          r.parentColumn === pair.parentColumn
        )
        if (duplicate) {
          if (duplicate.status === 'DELETED') {
            deletedDuplicates.push({ pair, duplicate, index: this.batchFormData.pairs.indexOf(pair) })
          } else {
            otherDuplicates.push({ pair, duplicate, index: this.batchFormData.pairs.indexOf(pair) })
          }
        }
      }

      // 5c. 批量内重复检测
      const pairKeys = new Map()
      for (let i = 0; i < enabledPairs.length; i++) {
        const pair = enabledPairs[i]
        const key = `${pair.childColumn}→${pair.parentTable}.${pair.parentColumn}`
        const originalIndex = this.batchFormData.pairs.indexOf(pair)
        if (pairKeys.has(key)) {
          this.$message.warning(`第${originalIndex + 1}行与第${pairKeys.get(key) + 1}行配置相同，请勿重复`)
          return
        }
        pairKeys.set(key, originalIndex)
      }

      // 5a. 如果有非DELETED状态的重复，显示精准提示并阻止提交
      if (otherDuplicates.length > 0) {
        const messages = otherDuplicates.map(d => {
          const statusMap = {
            APPROVED: '已通过✅',
            PENDING: '待审查⏳',
            REJECTED: '已拒绝❌'
          }
          const statusText = statusMap[d.duplicate.status] || d.duplicate.status
          let suggestion = ''
          if (d.duplicate.status === 'APPROVED') {
            suggestion = '请勿重复配置'
          } else if (d.duplicate.status === 'PENDING') {
            suggestion = '请通过审查模块处理'
          } else if (d.duplicate.status === 'REJECTED') {
            suggestion = '如需重新配置请先通过"恢复至待审查"恢复该记录'
          }
          return `第${d.index + 1}行：${d.pair.childColumn} → ${d.pair.parentColumn}（当前状态：${statusText}，${suggestion}）`
        })
        this.$notification.warning({
          message: '存在重复关系配置',
          description: messages.join('\n'),
          duration: 6
        })
        return
      }

      // 5b. 如果有DELETED状态的重复，显示恢复确认框
      if (deletedDuplicates.length > 0) {
        const deletedMessages = deletedDuplicates.map(d =>
          `第${d.index + 1}行：${d.pair.childColumn} → ${d.pair.parentColumn}`
        )
        this.$confirm({
          title: '以下关系曾配置（已删除状态）',
          content: `${deletedMessages.join('；')}。建议通过"恢复"操作恢复原记录，而非重新新增。恢复后这些关系将直接变为已通过状态。点击"恢复原记录"将恢复所有已删除的重复关系，其余配对将继续批量新增。`,
          okText: '恢复原记录并继续新增其余',
          cancelText: '取消',
          onOk: async () => {
            // 恢复所有DELETED重复记录
            for (const d of deletedDuplicates) {
              try {
                await relationService.restore(d.duplicate.id)
              } catch {
                // 忽略单个恢复失败
              }
            }
            this.$message.success(`已恢复 ${deletedDuplicates.length} 条已删除关系`)

            // 从批量提交中移除DELETED重复的配对
            const remainingPairs = enabledPairs.filter(p => !deletedDuplicates.some(d => d.pair === p))
            if (remainingPairs.length === 0) {
              // 所有配对都是DELETED重复，恢复后无需再新增
              this.batchModalVisible = false
              this.loadList()
              return
            }

            // 提交剩余配对
            this.saving = true
            try {
              const res = await relationService.batchAdd({
                childTablespace: this.batchFormData.childTablespace,
                childTable: this.batchFormData.childTable,
                pairs: remainingPairs.map(p => ({
                  childColumn: p.childColumn,
                  parentTablespace: p.parentTablespace,
                  parentTable: p.parentTable,
                  parentColumn: p.parentColumn,
                  relationType: p.relationType || '',
                  description: p.description || ''
                }))
              })
              // Bug#5: mock模式下success=false不触发catch，需手动检查
              if (!res.success) {
                this.$message.error(res.message || '批量新增失败')
                return
              }
              // Bug#2: 检查部分失败
              if (res.data && res.data.failCount > 0) {
                this.$message.warning(`批量新增完成：成功 ${res.data.successCount} 条，失败 ${res.data.failCount} 条`)
              } else {
                this.$message.success(`批量新增成功，共添加 ${res.data.successCount} 条关系`)
              }
              relationService.refresh()
              this.batchModalVisible = false
              this.loadList()
            } catch {
              this.$message.error('批量新增失败')
            } finally {
              this.saving = false
            }
          }
        })
        return
      }

      // 6. 无重复，直接提交
      this.saving = true
      try {
        const res = await relationService.batchAdd({
          childTablespace: this.batchFormData.childTablespace,
          childTable: this.batchFormData.childTable,
          pairs: enabledPairs.map(p => ({
            childColumn: p.childColumn,
            parentTablespace: p.parentTablespace,
            parentTable: p.parentTable,
            parentColumn: p.parentColumn,
            relationType: p.relationType || '',
            description: p.description || ''
          }))
        })
        // Bug#5: mock模式下success=false不触发catch，需手动检查
        if (!res.success) {
          this.$message.error(res.message || '批量新增失败')
          return
        }
        // Bug#2: 检查部分失败
        if (res.data && res.data.failCount > 0) {
          this.$message.warning(`批量新增完成：成功 ${res.data.successCount} 条，失败 ${res.data.failCount} 条`)
        } else {
          this.$message.success(`批量新增成功，共添加 ${res.data.successCount} 条关系`)
        }
        relationService.refresh()
        this.batchModalVisible = false
        this.loadList()
      } catch {
        this.$message.error('批量新增失败')
      } finally {
        this.saving = false
      }
    },

    // ===== 操作日志相关方法 =====
    // 注：操作日志的列表加载、筛选、分页逻辑已迁移至子组件
    //      RelationOperationLogModal，父组件仅控制弹窗显隐。

    showOperationLogsModal() {
      this.operationLogsVisible = true
    },

    /**
     * SQL 识别导入成功回调
     * 刷新关系列表以展示新导入的待审查关系
     */
    onDetectSuccess() {
      this.loadList()
    },

    /**
     * ETL SQL血缘解析导入
     */
    async doSqlLineageImport() {
      if (!this.sqlLineageText.trim()) return
      this.sqlLineageLoading = true
      try {
        const res = await relationService.importSqlLineage(this.sqlLineageText)
        const data = res.data || res
        this.$message.success(data.message || '解析导入完成')
        this.showSqlLineage = false
        this.sqlLineageText = ''
        this.loadList()
      } catch (e) {
        this.$message.error('解析失败：' + (e.message || e))
      } finally {
        this.sqlLineageLoading = false
      }
    },

    getOperationTypeText(type) {
      return OP_TYPE_TEXT[type] || type
    },

    getOperationTypeColor(type) {
      return OP_TYPE_COLOR[type] || 'default'
    }
  },
  beforeDestroy() {
    // 清理流向校验防抖定时器，避免组件销毁后回调触发无效请求
    if (this._flowCheckTimer) {
      clearTimeout(this._flowCheckTimer)
      this._flowCheckTimer = null
    }
  },
  /**
   * 组件挂载时执行：加载基础数据并检测修复模式
   */
  async mounted() {
    await this.loadTablespaces()
    this.loadList()

    // 修复模式检测：优先从 pageParams（IssuesView 导航透传），回退到 $route.query
    const params = this.pageParams || {}
    var query = (this.$route && this.$route.query) ? this.$route.query : {}
    const fromIssue = params.fromIssue || query.fromIssue
    if (fromIssue === 'true' || fromIssue === true) {
      this.isFixMode = true
      this.fixIssueId = parseInt(params.issueId || query.issueId) || null
      // 自动打开新增弹窗，预填子表信息
      this.showAddModal()
      this.formData.childTablespace = params.childTablespace || query.childTablespace || ''
      this.formData.childTable = params.childTable || query.childTable || ''
      this.formData.childColumn = params.childColumn || query.childColumn || ''
      this.formData.source = 'ISSUE_FIX'
      // 预加载修复模式下的子表字段缓存
      if (this.formData.childTable) {
        await this.ensureColumnsForTable(this.formData.childTable, this.formData.childTablespace)
      }
    }
  },
  /**
   * keep-alive 激活时（首次挂载 + 缓存恢复均触发）
   * 处理从 SchemaBrowser 跳转的 openAdd 预填逻辑
   * 注：放在 activated 而非 mounted，因为 keep-alive 缓存恢复时 mounted 不执行
   */
  activated() {
    this.checkAutoOpenFromParams()
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

/* 自动属性内联条：置信度 / 来源 / 状态（只读信息，替代 3 个 form-item） */
.auto-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 24px;
  margin: 0 0 16px 0;
  padding: 8px 12px;
  background: #fafafa;
  border-radius: 4px;
  line-height: 22px;
}
.auto-meta-row .am-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.auto-meta-row .am-k {
  color: #8c8c8c;
}
.auto-meta-row .am-v--strong {
  font-size: 15px;
  font-weight: 700;
  color: #52c41a;
}
.auto-meta-row .am-hint {
  color: #bfbfbf;
  font-size: 12px;
}

.relation-config-panel {
  border: 1px solid @border-color;
  border-radius: @card-radius;
  background: @bg-color;
  box-shadow: @shadow-sm;
  margin-bottom: @space-md;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: @space-sm;
  padding: 12px 16px;
  border-bottom: 1px solid @border-color-split;
  font-size: @font-size-h2;
  font-weight: @font-weight-semibold;
  color: @text-color;
  background: @bg-color-light;
  border-radius: @card-radius @card-radius 0 0;

  span:first-of-type {
    padding-left: @space-sm;
    border-left: 3px solid @accent-purple;
  }
}
.panel-icon {
  color: @accent-purple;
  font-size: 18px;
}
.config-content {
  padding: @space-lg;
}
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: @space-sm;
  margin-bottom: @space-lg;
}
.toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: @space-sm;
}
.toolbar-right {
  display: flex;
  align-items: center;
  gap: @space-md;
  margin-left: auto;
}
/* 批量操作浮动条：仅在勾选时显示 */
.batch-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: @space-sm @space-md;
  margin-bottom: @space-md;
  background: @brand-primary-light;
  border: 1px solid @brand-primary;
  border-radius: @card-radius;
  box-shadow: @shadow-sm;

  .batch-bar-left {
    display: flex;
    align-items: center;
    gap: @space-sm;
  }

  .batch-icon {
    color: @brand-primary;
    font-size: 16px;
  }

  .batch-text {
    font-size: @font-size-body;
    color: @text-color;

    strong {
      color: @brand-primary;
      font-weight: @font-weight-semibold;
    }
  }

  .batch-bar-right {
    display: flex;
    gap: @space-sm;
  }
}
/* 批量条入场动画 */
.slide-down-enter-active, .slide-down-leave-active {
  transition: all 0.25s ease;
  overflow: hidden;
}
.slide-down-enter, .slide-down-leave-to {
  opacity: 0;
  max-height: 0;
  margin-bottom: 0;
  padding-top: 0;
  padding-bottom: 0;
}
.slide-down-enter-to, .slide-down-leave {
  opacity: 1;
  max-height: 80px;
}
.relation-count {
  font-size: @font-size-body;
  color: @text-color-muted;
}
.confidence-value {
  display: inline-block;
  margin-left: @space-sm;
  color: @accent-purple;
  font-weight: @font-weight-semibold;
}
.table-name-cell {
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}
.cross-tablespace-row {
  background-color: rgba(250, 140, 22, 0.04) !important;
}
.batch-label {
  font-size: @font-size-body;
  color: @text-color-secondary;
}
.selected-count {
  margin-left: @space-sm;
  font-size: @font-size-sm;
  color: @accent-purple;
}
.pagination-wrapper {
  margin-top: @space-md;
  display: flex;
  justify-content: flex-end;
}
</style>
