<!--
  数据标准条目管理页面视图组件
  功能：左侧标准目录树 + 右侧标准条目列表（合并原「标准目录」与「标准条目」两个 TAB）
  目录管理：新增根目录/子目录、编辑、删除（树节点 hover 操作按钮组）
  条目管理：列表查询、新增编辑、状态流转、类型/严重程度过滤、统计概览
  @since 2026-07-22
-->
<template>
  <div class="standard-item-list-view">
    <a-row :gutter="16">
      <!-- 左侧：标准目录树 -->
      <a-col :span="6">
        <a-card class="catalog-tree-card panel-card" :bordered="false" size="small">
          <div slot="title" class="card-header">
            <span class="card-header-title">标准目录</span>
            <a-button type="link" size="small" class="card-header-action" @click="showAddRootModal">
              <a-icon type="plus" />根目录
            </a-button>
          </div>
          <a-spin :spinning="catalogLoading">
            <div class="tree-wrapper">
              <a-tree
                v-if="treeData && treeData.length > 0"
                :tree-data="treeData"
                :default-expand-all="true"
                :selected-keys="selectedKeys"
                block-node
                class="catalog-tree"
                @select="handleTreeSelect"
              >
                <template slot="title" slot-scope="node">
                  <div class="tree-node">
                    <span class="node-folder-zone">
                      <a-icon :type="node.children && node.children.length > 0 ? 'folder' : 'folder-open'" class="node-folder-icon" />
                      <span class="node-name-text">{{ node.title }}</span>
                    </span>
                    <a-tag v-if="node.STATUS || node.status" :color="statusColorOf(node)" size="small" class="node-tag">
                      {{ statusLabelOf(node) }}
                    </a-tag>
                    <span class="node-actions">
                      <a-button type="link" size="small" @click.stop="handleCatalogEdit(node)">编辑</a-button>
                      <a-button type="link" size="small" @click.stop="openAddChildModal(node.key)">
                        <a-icon type="plus" />子目录
                      </a-button>
                      <a-popconfirm title="确定删除该目录？子目录需先删除" @confirm="handleCatalogDelete(node)" ok-text="确定" cancel-text="取消">
                        <a-button type="link" size="danger" @click.stop>删除</a-button>
                      </a-popconfirm>
                    </span>
                  </div>
                </template>
              </a-tree>
              <a-empty v-else description="暂无目录" />
            </div>
          </a-spin>
        </a-card>
      </a-col>

      <!-- 右侧：标准条目列表 -->
      <a-col :span="18">
        <a-card class="panel-card" :bordered="false" size="small">
          <!-- 操作栏 -->
          <div class="page-section-actions item-toolbar">
            <a-button type="primary" size="small" @click="showAddModal">
              <a-icon type="plus" />新增标准条目
            </a-button>
            <a-button type="default" size="small" @click="handleSearch">
              <a-icon type="reload" />刷新
            </a-button>
            <a-input-search
              v-model="keyword"
              placeholder="搜索条目编码/名称/描述"
              class="item-search"
              allow-clear
              @search="handleSearch"
              @change="handleSearch"
            />
          </div>

          <!-- 过滤条件（目录筛选由左侧树承担） -->
          <a-card class="filter-card" :bordered="false" size="small">
            <a-row type="flex" align="middle" :gutter="16">
              <a-col>
                <span class="filter-label">类型：</span>
                <a-select v-model="filters.standardType" placeholder="全部类型" allow-clear class="filter-select-m" @change="handleFilterChange">
                  <a-select-option value="">全部</a-select-option>
                  <a-select-option v-for="opt in TYPE_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
                </a-select>
              </a-col>
              <a-col>
                <span class="filter-label">严重程度：</span>
                <a-select v-model="filters.severity" placeholder="全部" allow-clear class="filter-select-s" @change="handleFilterChange">
                  <a-select-option value="">全部</a-select-option>
                  <a-select-option value="MANDATORY">强制</a-select-option>
                  <a-select-option value="RECOMMENDED">推荐</a-select-option>
                  <a-select-option value="SUGGESTED">建议</a-select-option>
                </a-select>
              </a-col>
              <a-col>
                <span class="filter-label">状态：</span>
                <a-select v-model="filters.status" placeholder="全部" allow-clear class="filter-select-s" @change="handleFilterChange">
                  <a-select-option value="">全部</a-select-option>
                  <a-select-option value="DRAFT">草稿</a-select-option>
                  <a-select-option value="REVIEW">审批中</a-select-option>
                  <a-select-option value="APPROVED">已审批</a-select-option>
                  <a-select-option value="EFFECTIVE">已生效</a-select-option>
                  <a-select-option value="DEPRECATED">已废止</a-select-option>
                  <a-select-option value="REVOKED">已撤销</a-select-option>
                </a-select>
              </a-col>
              <a-col :flex="'auto'">
                <div class="filter-summary">
                  <span v-if="filters.catalogId">
                    <a-icon type="folder" />
                    <span class="filter-summary-label">当前目录：</span>
                    <span class="filter-summary-value">
                      {{ selectedCatalog ? (selectedCatalog.CATALOG_NAME || selectedCatalog.catalogName || selectedCatalog.title || '') : '' }}
                    </span>
                  </span>
                  <span v-else>
                    <a-icon type="cluster" />
                    <span class="filter-summary-label">展示范围：</span>
                    <span class="filter-summary-value">全部目录</span>
                  </span>
                </div>
              </a-col>
            </a-row>
          </a-card>

          <!-- 表格 -->
          <a-table
            class="item-table"
            :columns="columns"
            :data-source="items"
            :loading="loading"
            :pagination="pagination"
            :scroll="{ x: 2190 }"
            row-key="id"
            size="middle"
            @change="handleTableChange"
          >
            <!-- 标准类型 -->
            <template slot="standardType" slot-scope="text, record">
              <a-tag :color="typeColor(text)" size="small">
                <a-icon :type="typeIcon(text)" style="margin-right: 2px" />
                {{ TYPE_LABELS[text] || text }}
              </a-tag>
            </template>
            <!-- 编码（带 tooltip） -->
            <template slot="itemCodeCell" slot-scope="text, record">
              <a-tooltip placement="topLeft" :title="record.ITEM_CODE || record.itemCode || ''">
                <span class="col-mono">{{ record.ITEM_CODE || record.itemCode || '' }}</span>
              </a-tooltip>
            </template>
            <!-- 名称（带 tooltip） -->
            <template slot="itemNameCell" slot-scope="text, record">
              <a-tooltip placement="topLeft" :title="record.ITEM_NAME || record.itemName || ''">
                <span class="col-name">{{ record.ITEM_NAME || record.itemName || '' }}</span>
              </a-tooltip>
            </template>
            <!-- 标准值 -->
            <template slot="standardValueCell" slot-scope="text, record">
              <a-tooltip placement="topLeft" :title="record.STANDARD_VALUE || record.standardValue || ''">
                <span>{{ record.STANDARD_VALUE || record.standardValue || '-' }}</span>
              </a-tooltip>
            </template>
            <!-- 正则表达式 -->
            <template slot="regexPatternCell" slot-scope="text, record">
              <a-tooltip placement="topLeft" :title="record.REGEX_PATTERN || record.regexPattern || ''">
                <span class="col-mono" style="color:#1f2937">{{ record.REGEX_PATTERN || record.regexPattern || '-' }}</span>
              </a-tooltip>
            </template>
            <!-- 描述 -->
            <template slot="descriptionCell" slot-scope="text, record">
              <a-tooltip placement="topLeft" :title="record.DESCRIPTION || record.description || ''">
                <span>{{ record.DESCRIPTION || record.description || '-' }}</span>
              </a-tooltip>
            </template>
            <!-- 示例 -->
            <template slot="examplesCell" slot-scope="text, record">
              <a-tooltip placement="topLeft" :title="record.EXAMPLES || record.examples || ''">
                <span style="color:#4b5563">{{ record.EXAMPLES || record.examples || '-' }}</span>
              </a-tooltip>
            </template>
            <!-- 严重程度 -->
            <template slot="severity" slot-scope="text">
              <a-tag :color="severityColor(text)" size="small">{{ SEVERITY_LABELS[text] || text }}</a-tag>
            </template>
            <!-- 状态 -->
            <template slot="status" slot-scope="text">
              <a-tag :color="statusColor(text)" size="small">{{ STATUS_LABELS[text] || text }}</a-tag>
            </template>
            <!-- 挂接关系（数据元 / 术语 / 参考数据锚点） -->
            <template slot="anchorBinding" slot-scope="text, record">
              <span v-if="record.elementId || record.termId || record.dictCode" class="anchor-binding">
                <a-tag v-if="record.elementId" color="blue" size="small">
                  <a-icon type="database" style="margin-right: 2px" />
                  {{ record.elementName }}
                </a-tag>
                <a-tag v-if="record.termId" color="purple" size="small">
                  <a-icon type="file-text" style="margin-right: 2px" />
                  {{ record.termName }}
                </a-tag>
                <a-tag v-if="record.dictCode" color="orange" size="small">
                  <a-icon type="book" style="margin-right: 2px" />
                  {{ record.dictName }}
                </a-tag>
              </span>
              <span v-else class="anchor-unbound">
                <a-icon type="minus-circle" />未挂接
              </span>
            </template>
            <!-- 操作列 -->
            <template slot="action" slot-scope="text, record">
              <a-button type="link" size="small" @click="handleViewDetail(record)">详情</a-button>
              <a-button type="link" size="small" @click="showEditModal(record)">编辑</a-button>
              <a-dropdown>
                <a-button type="link" size="small">
                  状态<a-icon type="down" />
                </a-button>
                <a-menu slot="overlay" @click="({ key }) => handleStatusChange(record, key)">
                  <a-menu-item key="DRAFT" :disabled="(record.STATUS || record.status) === 'DRAFT'">草稿</a-menu-item>
                  <a-menu-item key="REVIEW" :disabled="(record.STATUS || record.status) === 'REVIEW'">审批中</a-menu-item>
                  <a-menu-item key="APPROVED" :disabled="(record.STATUS || record.status) === 'APPROVED'">已审批</a-menu-item>
                  <a-menu-item key="EFFECTIVE" :disabled="(record.STATUS || record.status) === 'EFFECTIVE'">生效</a-menu-item>
                  <a-menu-item key="DEPRECATED" :disabled="(record.STATUS || record.status) === 'DEPRECATED'">废止</a-menu-item>
                </a-menu>
              </a-dropdown>
              <a-popconfirm title="确定要删除该条目吗？" @confirm="handleDelete(record)" ok-text="确定" cancel-text="取消">
                <a-button type="link" size="small" class="link-danger">删除</a-button>
              </a-popconfirm>
            </template>
          </a-table>
        </a-card>
      </a-col>
    </a-row>

    <!-- 新增/编辑条目弹窗 -->
    <a-modal
      v-model="editModalVisible"
      :title="editModalTitle"
      width="640px"
      @ok="handleEditSubmit"
      @cancel="editModalVisible = false"
      :confirm-loading="submitting"
    >
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="条目编码">
              <a-input v-model="editFormData.itemCode" placeholder="如 NAMING_TABLE_PREFIX" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="条目名称">
              <a-input v-model="editFormData.itemName" placeholder="如 业务表前缀规则" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="标准类型">
              <a-select v-model="editFormData.standardType" placeholder="选择标准类型">
                <a-select-option v-for="(label, key) in TYPE_LABELS" :key="key" :value="key">{{ label }}</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="所属目录">
              <a-tree-select
                v-model="editFormData.catalogId"
                :tree-data="catalogTreeSelectData"
                :tree-default-expand-all="true"
                placeholder="选择目录"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-alert
          v-if="currentTypeExample"
          :message="'填写示例：' + currentTypeExample"
          type="info"
          show-icon
          style="margin-bottom: 16px"
        />
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="严重程度">
              <a-select v-model="editFormData.severity" placeholder="选择严重程度">
                <a-select-option value="MANDATORY">强制 (M)</a-select-option>
                <a-select-option value="RECOMMENDED">推荐 (R)</a-select-option>
                <a-select-option value="SUGGESTED">建议 (S)</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="状态">
              <a-select v-model="editFormData.status" placeholder="选择状态">
                <a-select-option value="DRAFT">草稿</a-select-option>
                <a-select-option value="REVIEW">审批中</a-select-option>
                <a-select-option value="APPROVED">已审批</a-select-option>
                <a-select-option value="EFFECTIVE">已生效</a-select-option>
                <a-select-option value="DEPRECATED">已废止</a-select-option>
                <a-select-option value="REVOKED">已撤销</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="标准值" v-if="typeHas('standardValue')">
          <a-input v-model="editFormData.standardValue" :placeholder="typeHint('standardValue')" />
        </a-form-item>

        <a-form-item label="值类型" v-if="typeHas('valueType')">
          <a-select v-model="editFormData.valueType" :placeholder="typeHint('valueType')" allow-clear>
            <a-select-option v-for="opt in VALUE_TYPE_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
          </a-select>
        </a-form-item>

        <a-form-item label="枚举值" v-if="typeHas('enumValues')">
          <a-input v-model="editFormData.enumValues" :placeholder="typeHint('enumValues')" />
        </a-form-item>

        <a-row :gutter="16" v-if="typeHas('minValue') || typeHas('maxValue')">
          <a-col :span="12">
            <a-form-item label="最小值" v-if="typeHas('minValue')">
              <a-input-number v-model="editFormData.minValue" :placeholder="typeHint('minValue')" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="最大值" v-if="typeHas('maxValue')">
              <a-input-number v-model="editFormData.maxValue" :placeholder="typeHint('maxValue')" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item label="正则表达式" v-if="typeHas('regexPattern')">
          <a-input v-model="editFormData.regexPattern" :placeholder="typeHint('regexPattern')" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="editFormData.description" placeholder="详细说明该条标准" :rows="3" />
        </a-form-item>
        <a-form-item label="示例">
          <a-textarea v-model="editFormData.examples" placeholder="合规示例 / 不合规示例" :rows="2" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 详情弹窗 -->
    <a-modal
      v-model="detailVisible"
      title="标准条目详情"
      width="640px"
      :footer="null"
    >
      <div v-if="currentItem" class="detail-content">
        <a-descriptions :column="2" bordered size="small">
          <a-descriptions-item label="条目编码">{{ currentItem.ITEM_CODE || currentItem.itemCode }}</a-descriptions-item>
          <a-descriptions-item label="条目名称">{{ currentItem.ITEM_NAME || currentItem.itemName }}</a-descriptions-item>
          <a-descriptions-item label="标准类型">
            <a-tag :color="typeColor(currentItem.STANDARD_TYPE || currentItem.standardType)">
              {{ TYPE_LABELS[currentItem.STANDARD_TYPE || currentItem.standardType] || (currentItem.STANDARD_TYPE || currentItem.standardType) }}
            </a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="严重程度">
            <a-tag :color="severityColor(currentItem.SEVERITY || currentItem.severity)">
              {{ SEVERITY_LABELS[currentItem.SEVERITY || currentItem.severity] || (currentItem.SEVERITY || currentItem.severity) }}
            </a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="状态">
            <a-tag :color="statusColor(currentItem.STATUS || currentItem.status)">
              {{ STATUS_LABELS[currentItem.STATUS || currentItem.status] || (currentItem.STATUS || currentItem.status) }}
            </a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="创建时间">{{ currentItem.CREATE_TIME || currentItem.createTime || '-' }}</a-descriptions-item>
          <a-descriptions-item label="挂接关系" :span="2">
            <span v-if="currentItem.elementId || currentItem.termId || currentItem.dictCode" class="anchor-binding">
              <a-tag v-if="currentItem.elementId" color="blue">数据元 {{ currentItem.elementId }} {{ currentItem.elementName }}</a-tag>
              <a-tag v-if="currentItem.termId" color="purple">术语 {{ currentItem.termName }}</a-tag>
              <a-tag v-if="currentItem.dictCode" color="orange">码表 {{ currentItem.dictCode }} {{ currentItem.dictName }}</a-tag>
            </span>
            <span v-else class="anchor-unbound">未挂接</span>
          </a-descriptions-item>
        </a-descriptions>

        <div class="detail-section">
          <h4 class="detail-section-title">标准值</h4>
          <div class="detail-section-body">
            <pre class="detail-pre">{{ currentItem.STANDARD_VALUE || currentItem.standardValue || '暂无' }}</pre>
          </div>
        </div>

        <div class="detail-section" v-if="currentItem.REGEX_PATTERN || currentItem.regexPattern">
          <h4 class="detail-section-title">正则表达式</h4>
          <div class="detail-section-body">
            <pre class="detail-pre">{{ currentItem.REGEX_PATTERN || currentItem.regexPattern }}</pre>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="detail-section-title">描述</h4>
          <div class="detail-section-body">
            <p class="detail-text">{{ currentItem.DESCRIPTION || currentItem.description || '暂无' }}</p>
          </div>
        </div>

        <div class="detail-section" v-if="currentItem.EXAMPLES || currentItem.examples">
          <h4 class="detail-section-title">示例</h4>
          <div class="detail-section-body">
            <pre class="detail-pre">{{ currentItem.EXAMPLES || currentItem.examples }}</pre>
          </div>
        </div>
      </div>
    </a-modal>

    <!-- 目录新增/编辑弹窗 -->
    <a-modal
      v-model="catalogModalVisible"
      :title="catalogModalTitle"
      wrap-class-name="standard-catalog-modal"
      @ok="handleCatalogSubmit"
      @cancel="catalogModalVisible = false"
      :confirm-loading="catalogSubmitting"
    >
      <a-form layout="vertical">
        <a-form-item label="目录编码">
          <a-input v-model="catalogFormData.catalogCode" placeholder="如 NAMING_STANDARD" />
        </a-form-item>
        <a-form-item label="目录名称">
          <a-input v-model="catalogFormData.catalogName" placeholder="如 命名规范" />
        </a-form-item>
        <a-form-item label="父目录">
          <template v-if="parentLocked">
            <a-input :value="parentLockedName" disabled />
            <div class="parent-locked-hint">新增子目录的父目录已锁定，不可修改</div>
          </template>
          <a-tree-select
            v-else
            v-model="catalogFormData.parentId"
            :tree-data="catalogTreeSelectData"
            :tree-default-expand-all="true"
            placeholder="选择父目录（留空为根目录）"
            allow-clear
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="catalogFormData.description" placeholder="目录描述" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { catalogService, itemService } from '../data/standardService'
import { TYPE_LABELS, TYPE_COLORS, TYPE_ICONS, TYPE_FIELDS, TYPE_OPTIONS,
         VALUE_TYPE_OPTIONS, STANDARD_TYPE_META, fieldsOf, hintOf }
from '../data/standardTypes'

export default {
  name: 'StandardItemList',
  components: {},
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      loading: false,
      submitting: false,
      keyword: '',
      filters: {
        catalogId: null,
        standardType: '',
        severity: '',
        status: ''
      },
      items: [],
      allItems: [],
      pagination: {
        current: 1,
        pageSize: 20,
        total: 0,
        showSizeChanger: true,
        showTotal: (total, range) => `共 ${total} 条，当前 ${range[0]}-${range[1]}`
      },
      // 目录树
      treeData: [],
      flatCatalogs: [],
      selectedKeys: [],
      selectedCatalog: null,
      catalogLoading: false,
      catalogSubmitting: false,
      catalogModalVisible: false,
      catalogModalTitle: '新增根目录',
      catalogIsEdit: false,
      parentLocked: false,
      parentLockedName: '',
      catalogFormData: {
        catalogCode: '',
        catalogName: '',
        parentId: null,
        description: ''
      },
      catalogTreeSelectData: [],
      typeStats: [],
      editModalVisible: false,
      editModalTitle: '新增标准条目',
      isEdit: false,
      editingItem: null,
      detailVisible: false,
      currentItem: null,
      editFormData: {
        itemCode: '',
        itemName: '',
        standardType: undefined,
        catalogId: null,
        severity: 'RECOMMENDED',
        status: 'DRAFT',
        standardValue: '',
        regexPattern: '',
        description: '',
        examples: ''
      },
      columns: [
        { title: '编码', dataIndex: 'ITEM_CODE', key: 'itemCode', width: 180, ellipsis: true, scopedSlots: { customRender: 'itemCodeCell' } },
        { title: '名称', dataIndex: 'ITEM_NAME', key: 'itemName', width: 200, ellipsis: true, scopedSlots: { customRender: 'itemNameCell' } },
        { title: '标准类型', dataIndex: 'standardType', key: 'standardType', width: 140, scopedSlots: { customRender: 'standardType' } },
        { title: '严重程度', dataIndex: 'severity', key: 'severity', width: 110, scopedSlots: { customRender: 'severity' } },
        { title: '状态', dataIndex: 'status', key: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '标准值', dataIndex: 'STANDARD_VALUE', key: 'standardValue', width: 220, ellipsis: true, scopedSlots: { customRender: 'standardValueCell' } },
        { title: '正则表达式', dataIndex: 'REGEX_PATTERN', key: 'regexPattern', width: 240, ellipsis: true, scopedSlots: { customRender: 'regexPatternCell' } },
        { title: '描述', dataIndex: 'DESCRIPTION', key: 'description', width: 280, ellipsis: true, scopedSlots: { customRender: 'descriptionCell' } },
        { title: '示例', dataIndex: 'EXAMPLES', key: 'examples', width: 200, ellipsis: true, scopedSlots: { customRender: 'examplesCell' } },
        { title: '挂接关系', dataIndex: 'elementId', key: 'anchorBinding', width: 260, scopedSlots: { customRender: 'anchorBinding' } },
        { title: '操作', key: 'action', fixed: 'right', width: 260, scopedSlots: { customRender: 'action' } }
      ],
      TYPE_LABELS,
      TYPE_COLORS,
      TYPE_ICONS,
      TYPE_FIELDS,
      TYPE_OPTIONS,
      VALUE_TYPE_OPTIONS,
      STAT_PALETTE: [
        { color: '#2563EB', icon: 'book', variantClass: 'stat-card--blue' },
        { color: '#0891B2', icon: 'safety', variantClass: 'stat-card--cyan' },
        { color: '#7C3AED', icon: 'bar-chart', variantClass: 'stat-card--purple' },
        { color: '#059669', icon: 'check-circle', variantClass: 'stat-card--green' },
        { color: '#D97706', icon: 'exclamation-circle', variantClass: 'stat-card--orange' },
        { color: '#DC2626', icon: 'stop', variantClass: 'stat-card--red' },
        { color: '#4F46E5', icon: 'cluster', variantClass: 'stat-card--gray' }
      ],
      SEVERITY_LABELS: { MANDATORY: '强制(M)', RECOMMENDED: '推荐(R)', SUGGESTED: '建议(S)' },
      STATUS_LABELS: {
        DRAFT: '草稿', REVIEW: '审批中', APPROVED: '已审批',
        EFFECTIVE: '已生效', DEPRECATED: '已废止', REVOKED: '已撤销'
      }
    }
  },
  computed: {
    /** 当前选中类型的填写示例说明 */
    currentTypeExample() {
      const meta = STANDARD_TYPE_META[this.editFormData.standardType]
      return meta ? meta.example : ''
    }
  },
  mounted() {
    this.loadCatalogs()
    this.loadItems()
  },
  methods: {
    // ==================== 目录树 ====================

    /** 加载目录树（同时构建目录树与树选择器数据） */
    async loadCatalogs() {
      this.catalogLoading = true
      try {
        const tree = await catalogService.getTree()
        this.flatCatalogs = this.flattenTree(tree)
        this.treeData = this.buildTreeData(this.flatCatalogs)
        this.catalogTreeSelectData = this.buildTreeSelectData(this.treeData)
      } catch (e) {
        this.$message.error('加载标准目录失败')
      } finally {
        this.catalogLoading = false
      }
    },

    /** 递归展开树为扁平列表（剥离 children，避免后端嵌套结构混入重建逻辑） */
    flattenTree(nodes, result = []) {
      for (const node of nodes || []) {
        result.push({ ...node, children: undefined })
        const children = node.children || []
        if (children.length > 0) {
          this.flattenTree(children, result)
        }
      }
      return result
    },

    /** 构建 Antd Tree 数据（每个节点只生成一次，children 重新装配） */
    buildTreeData(list) {
      const map = {}
      const roots = []
      for (const item of list) {
        const id = item.ID || item.id
        map[id] = {
          ...item,
          key: '' + id,
          title: item.CATALOG_NAME || item.catalogName || '',
          scopedSlots: { title: 'title' },
          children: []
        }
      }
      for (const item of list) {
        const pid = item.PARENT_ID || item.parentId
        const node = map[item.ID || item.id]
        if (!pid || !map[pid]) {
          roots.push(node)
        } else {
          map[pid].children.push(node)
        }
      }
      return roots
    },

    /** 查找节点 */
    findNode(list, id) {
      for (const item of list) {
        if (String(item.ID || item.id) === String(id)) return item
        if (item.children) {
          const found = this.findNode(item.children, id)
          if (found) return found
        }
      }
      return null
    },

    /** 构建树形选择器数据 */
    buildTreeSelectData(list) {
      return list.map(item => ({
        key: '' + (item.ID || item.id),
        value: '' + (item.ID || item.id),
        title: item.CATALOG_NAME || item.catalogName || item.title,
        children: (item.children || []).length > 0 ? this.buildTreeSelectData(item.children) : undefined
      }))
    },

    /** 树节点状态标签颜色 */
    statusColorOf(node) {
      const s = node.STATUS || node.status
      return s === 'ACTIVE' ? 'green' : s === 'INACTIVE' ? 'orange' : 'geekblue'
    },
    /** 树节点状态标签文本 */
    statusLabelOf(node) {
      const s = node.STATUS || node.status
      return s === 'ACTIVE' ? '启用' : s === 'INACTIVE' ? '停用' : s === 'ARCHIVED' ? '归档' : '启用'
    },

    /** 选中目录树节点 → 过滤右侧条目列表 */
    handleTreeSelect(selectedKeys) {
      if (!selectedKeys || selectedKeys.length === 0) return
      const id = selectedKeys[0]
      this.selectedKeys = selectedKeys
      this.selectedCatalog = this.findNode(this.treeData, id)
      this.filters.catalogId = id
      this.pagination.current = 1
      this.loadItems()
    },

    /** 新增根目录弹窗 */
    showAddRootModal() {
      this.catalogIsEdit = false
      this.catalogModalTitle = '新增根目录'
      this.catalogFormData = { catalogCode: '', catalogName: '', parentId: null, description: '' }
      this.parentLocked = false
      this.parentLockedName = ''
      this.catalogModalVisible = true
    },

    /** 新增子目录弹窗（parentId 指定父目录） */
    openAddChildModal(parentId) {
      this.catalogIsEdit = false
      this.catalogModalTitle = '新增子目录'
      const parent = this.findNode(this.treeData, parentId)
      this.parentLockedName = parent ? (parent.CATALOG_NAME || parent.catalogName || parent.title || '') : ''
      this.catalogFormData = { catalogCode: '', catalogName: '', parentId: parentId, description: '' }
      this.parentLocked = true
      this.catalogModalVisible = true
    },

    /** 编辑目录 */
    handleCatalogEdit(node) {
      if (node) {
        this.selectedCatalog = node
        this.selectedKeys = [node.key]
      }
      if (!this.selectedCatalog) return
      this.catalogIsEdit = true
      this.catalogModalTitle = '编辑目录'
      const cat = this.selectedCatalog
      this.catalogFormData = {
        catalogCode: cat.CATALOG_CODE || cat.catalogCode || '',
        catalogName: cat.CATALOG_NAME || cat.catalogName || '',
        parentId: cat.PARENT_ID || cat.parentId || null,
        description: cat.DESCRIPTION || cat.description || ''
      }
      this.parentLocked = false
      this.parentLockedName = ''
      this.catalogModalVisible = true
    },

    /** 提交目录新增/编辑 */
    async handleCatalogSubmit() {
      if (!this.catalogFormData.catalogCode || !this.catalogFormData.catalogName) {
        this.$message.warn('请填写目录编码和名称')
        return
      }
      this.catalogSubmitting = true
      try {
        const data = {
          catalogCode: this.catalogFormData.catalogCode,
          catalogName: this.catalogFormData.catalogName,
          parentId: this.catalogFormData.parentId,
          description: this.catalogFormData.description,
          status: 'ACTIVE'
        }
        if (this.catalogIsEdit) {
          const id = this.selectedCatalog.ID || this.selectedCatalog.id
          await catalogService.update(id, data)
          this.$message.success('目录更新成功')
        } else {
          await catalogService.create(data)
          this.$message.success('目录创建成功')
        }
        this.catalogModalVisible = false
        await this.loadCatalogs()
        // 保持当前选中态，刷新右侧条目列表
        if (this.filters.catalogId) {
          const node = this.findNode(this.treeData, this.filters.catalogId)
          this.selectedCatalog = node
          this.selectedKeys = node ? [node.key] : []
        }
        await this.loadItems()
      } catch (e) {
        this.$message.error('操作失败: ' + (e.message || '未知错误'))
      } finally {
        this.catalogSubmitting = false
      }
    },

    /** 删除目录 */
    async handleCatalogDelete(node) {
      if (node) {
        this.selectedCatalog = node
        this.selectedKeys = [node.key]
      }
      if (!this.selectedCatalog) return
      const id = this.selectedCatalog.ID || this.selectedCatalog.id
      try {
        await catalogService.delete(id)
        this.$message.success('目录删除成功')
        this.selectedCatalog = null
        this.selectedKeys = []
        this.filters.catalogId = null
        await this.loadCatalogs()
        await this.loadItems()
      } catch (e) {
        this.$message.error('删除失败: ' + (e.message || '未知错误'))
      }
    },

    // ==================== 标准条目 ====================

    /** 加载标准条目 */
    async loadItems(typeStatsOnly) {
      if (typeStatsOnly) {
        try {
          this.typeStats = await itemService.countByType()
        } catch (e) { console.error('统计类型数量失败:', e) }
        return
      }
      this.loading = true
      try {
        const { data, total } = await itemService.getList({
          keyword: this.keyword,
          catalogId: this.filters.catalogId,
          standardType: this.filters.standardType,
          severity: this.filters.severity,
          status: this.filters.status,
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize
        })
        this.items = data || []
        this.pagination.total = total || 0
      } catch (e) {
        this.$message.error('加载数据失败')
      } finally {
        this.loading = false
      }
      // 异步加载统计，避免并发请求响应交错
      this.loadTypeStats()
    },

    /** 加载类型统计 */
    async loadTypeStats() {
      try {
        this.typeStats = await itemService.countByType()
      } catch (e) { console.error('统计类型数量失败:', e) }
    },

    handleSearch() {
      this.pagination.current = 1
      this.loadItems()
    },
    handleFilterChange() {
      this.pagination.current = 1
      this.loadItems()
    },
    handleTableChange(pagination) {
      this.pagination.current = pagination.current
      this.pagination.pageSize = pagination.pageSize
      this.loadItems()
    },

    /** 获取标准类型颜色 */
    typeColor(type) {
      return this.TYPE_COLORS[type] || 'geekblue'
    },
    typeIcon(type) {
      return this.TYPE_ICONS[type] || 'star'
    },
    /** 当前标准类型需要展示的填写字段 */
    typeFields() {
      return fieldsOf(this.editFormData.standardType)
    },
    /** 当前类型是否包含某填写字段 */
    typeHas(field) {
      return this.typeFields().includes(field)
    },
    /** 当前类型下某字段的 placeholder 示例 */
    typeHint(field) {
      return hintOf(this.editFormData.standardType, field)
    },
    /** 切换标准类型时清空约束字段，避免残留上一个类型的值 */
    handleTypeChange() {
      this.editFormData.valueType = ''
      this.editFormData.enumValues = ''
      this.editFormData.minValue = null
      this.editFormData.maxValue = null
      this.editFormData.standardValue = ''
      this.editFormData.regexPattern = ''
    },
    severityColor(s) {
      return s === 'MANDATORY' ? 'red' : s === 'RECOMMENDED' ? 'orange' : 'geekblue'
    },
    statusColor(s) {
      const map = { DRAFT: 'geekblue', REVIEW: 'blue', APPROVED: 'geekblue', EFFECTIVE: 'green',
        DEPRECATED: 'orange', REVOKED: 'red' }
      return map[s] || 'geekblue'
    },

    showAddModal() {
      this.isEdit = false
      this.editModalTitle = '新增标准条目'
      this.editingItem = null
      this.editFormData = {
        itemCode: '',
        itemName: '',
        standardType: 'NAMING',   // 默认给第一个，避免 @NotNull 校验出错
        catalogId: this.filters.catalogId || null,  // 自动带入当前选中目录
        severity: 'RECOMMENDED',
        status: 'DRAFT',
        standardValue: '',
        regexPattern: '',
        description: '',
        examples: ''
      }
      this.editModalVisible = true
    },
    showEditModal(record) {
      this.isEdit = true
      this.editModalTitle = '编辑标准条目'
      this.editingItem = record
      this.editFormData = {
        itemCode: record.ITEM_CODE || record.itemCode || '',
        itemName: record.ITEM_NAME || record.itemName || '',
        standardType: record.STANDARD_TYPE || record.standardType,
        catalogId: record.CATALOG_ID || record.catalogId,
        severity: record.SEVERITY || record.severity || 'RECOMMENDED',
        status: record.STATUS || record.status || 'DRAFT',
        standardValue: record.STANDARD_VALUE || record.standardValue || '',
        regexPattern: record.REGEX_PATTERN || record.regexPattern || '',
        description: record.DESCRIPTION || record.description || '',
        examples: record.EXAMPLES || record.examples || ''
      }
      this.editModalVisible = true
    },
    async handleEditSubmit() {
      if (!this.editFormData.itemCode || !this.editFormData.itemCode.trim()) {
        this.$message.warn('请填写条目编码')
        return
      }
      if (!this.editFormData.itemName || !this.editFormData.itemName.trim()) {
        this.$message.warn('请填写条目名称')
        return
      }
      if (!this.editFormData.standardType) {
        this.$message.warn('请选择标准类型')
        return
      }
      if (!this.editFormData.catalogId) {
        this.$message.warn('请选择所属目录（可在左侧先选中目录后再点击新增，或在此弹窗中选择）')
        return
      }
      this.submitting = true
      try {
        if (this.isEdit) {
          const id = this.editingItem.ID || this.editingItem.id
          await itemService.update(id, this.editFormData)
          this.$message.success('更新成功')
        } else {
          await itemService.create(this.editFormData)
          this.$message.success('创建成功')
        }
        this.editModalVisible = false
        this.loadItems()
      } catch (e) {
        this.$message.error('操作失败')
      } finally {
        this.submitting = false
      }
    },
    async handleStatusChange(record, status) {
      const id = record.ID || record.id
      try {
        await itemService.updateStatus(id, status)
        this.$message.success('状态更新成功')
        this.loadItems()
      } catch (e) {
        this.$message.error('状态更新失败')
      }
    },
    async handleDelete(record) {
      const id = record.ID || record.id
      try {
        await itemService.delete(id)
        this.$message.success('删除成功')
        this.loadItems()
      } catch (e) {
        this.$message.error('删除失败')
      }
    },
    handleViewDetail(record) {
      this.currentItem = record
      this.detailVisible = true
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.standard-item-list-view {
  padding: @space-lg;

  .panel-card {
    background: #fff;
    border-radius: @card-radius;
    box-shadow: @shadow-sm;
    border: 1px solid @border-color;
    transition: box-shadow @animation-duration @animation-ease;
    height: 100%;
  }
}

/* ============== 左：目录树卡片 ============== */
.catalog-tree-card {
  ::v-deep .ant-card-body {
    padding: 12px 10px 12px 10px;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
  .card-header-title {
    font-weight: 600;
    font-size: 14px;
    color: @text-color;
  }
  .card-header-action {
    margin-left: 8px;
  }
  .tree-wrapper {
    max-height: calc(100vh - 280px);
    overflow-y: auto;
    overflow-x: hidden;
  }
  .catalog-tree {
    ::v-deep .ant-tree-node-content-wrapper {
      height: 32px;
      line-height: 32px;
      padding: 0 8px;
      border-radius: 4px;
      font-size: 13px;
      transition: background @animation-duration @animation-ease;
      min-width: 0;      /* 配合 flex truncate，允许子元素收缩到内容以下 */
      max-width: 100%;
    }
    ::v-deep .ant-tree-node-content-wrapper:hover {
      background: #f0f7ff;
    }
    ::v-deep .ant-tree-node-selected .ant-tree-node-content-wrapper {
      background: #e6f4ff;
      color: @brand-primary;
      font-weight: 500;
    }
    ::v-deep .ant-tree-title {
      display: block;      /* inline-block 会把 .tree-node 的 flex 容器撑出一行，改 block + width 100% */
      width: 100%;
      height: 100%;
      overflow: hidden;
      min-width: 0;        /* 允许省略号真正生效 */
    }
    ::v-deep .ant-tree li {
      padding: 2px 0;
    }
  }
}

.tree-node {
  display: flex;
  align-items: center;
  height: 32px;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;

  .node-folder-zone {
    display: inline-flex;
    align-items: center;
    min-width: 0;
    flex: 1 1 0;           /* 关键：允许文字区在空间不足时收缩 */
    overflow: hidden;
    margin-right: 4px;
  }
  .node-folder-icon {
    margin-right: 4px;
    color: #faad14;
    flex-shrink: 0;
    font-size: 14px;
  }
  .node-name-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    min-width: 0;          /* 最终截断生效的关键 */
    flex: 1 1 0;
  }
  .node-tag {
    margin-right: 6px;
    flex-shrink: 0;
    max-width: 64px;
  }
  .node-actions {
    margin-left: auto;      /* 推到最右 */
    display: none;
    white-space: nowrap;
    flex-shrink: 0;         /* 绝不能被压缩 */
    align-items: center;
    padding: 0;
  }
  .node-actions ::v-deep .ant-btn {
    padding: 0 2px;
    line-height: 20px;
    height: auto;
    font-size: 12px;
    margin-left: 2px;
  }
  .node-actions ::v-deep .ant-btn-link {
    padding: 0 2px !important;
    height: auto !important;
  }
}

::v-deep .ant-tree li:hover .node-actions {
  display: inline-flex;
  align-items: center;
}

/* ============== 右：条目清单卡片 ============== */
.item-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid @border-color;
  margin-bottom: 16px;

  .item-search {
    width: 320px;
  }
}

.filter-card {
  margin-bottom: 16px;
  border-radius: @card-radius !important;
  box-shadow: none !important;
  background: @bg-color-light;
  border: 1px solid @border-color;

  ::v-deep .ant-card-body {
    padding: 12px 16px;
  }
  .filter-label {
    color: @text-color-secondary;
    font-size: 13px;
    margin-right: 4px;
  }
  .filter-select-m {
    width: 160px;
  }
  .filter-select-s {
    width: 130px;
  }
  .filter-summary {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    font-size: 12px;
    color: @text-color-secondary;
    gap: 4px;
    padding-left: 16px;
    border-left: 1px solid @border-color;
    margin-left: 8px;
    min-height: 24px;
  }
  .filter-summary-label {
    color: @text-color-muted;
  }
  .filter-summary-value {
    color: @text-color;
    font-weight: 500;
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: inline-block;
  }
}

/* 条目表格 */
.item-table {
  ::v-deep .ant-table-thead > tr > th {
    background: #fafafa;
    font-weight: 600;
    color: @text-color;
    padding: 10px 12px;
    border-bottom: 1px solid @border-color;
  }
  ::v-deep .ant-table-tbody > tr > td {
    padding: 10px 12px;
    vertical-align: middle;
    font-size: 13px;
  }
  ::v-deep .ant-table-tbody > tr:hover > td {
    background: #f5faff;
  }
  ::v-deep .ant-tag {
    border-radius: 2px;
  }
  .col-mono {
    font-family: @font-family-data;
    font-size: 12.5px;
    color: @text-color;
  }
  .col-name {
    color: @text-color;
    font-weight: 500;
  }
  .link-danger {
    color: @error-color;
  }
  .link-danger:hover {
    color: darken(@error-color, 10%);
  }
}

.anchor-binding {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
}
.anchor-unbound {
  color: @text-color-muted;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.detail-content {
  .detail-section {
    margin-top: @space-lg;

    &:first-child {
      margin-top: @space-md;
    }
  }
  .detail-section-title {
    font-size: @font-size-h3;
    font-weight: @font-weight-semibold;
    color: @text-color;
    margin: 0 0 @space-sm 0;
    padding-left: @space-sm;
    border-left: 3px solid @brand-primary;
  }
  .detail-section-body {
    padding-left: @space-md;
  }
  .detail-pre {
    margin: 0;
    padding: @space-md;
    background: @bg-color-light;
    border-radius: 6px;
    font-family: @font-family-data;
    font-size: @font-size-sm;
    color: @text-color;
    white-space: pre-wrap;
    word-break: break-all;
  }
  .detail-text {
    margin: 0;
    font-size: @font-size-body;
    color: @text-color-secondary;
    line-height: 1.6;
  }
}
</style>

<style lang="less">
/* 标准目录弹窗（渲染在 body，需非 scoped 样式） */
.standard-catalog-modal {
  .parent-locked-hint {
    margin-top: 4px;
    font-size: 12px;
    color: #8c8c8c;
  }
}
</style>
