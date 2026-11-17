<!--
  数据架构管理页面视图组件
  功能：提供数据架构的树形结构管理，支持数据架构的增删改查操作，包含左侧架构树和右侧详情面板
-->
<template>
<div class="business-domain-view">
  <!-- 页面标题栏 --><!-- 主内容区域：左右两栏布局 -->
  <div class="content-body">
    <!-- 左侧：数据架构树面板 -->
    <div class="domain-tree-panel">
      <!-- 树面板头部：标题和新增根架构按钮 -->
      <div class="panel-header">
        <span class="panel-title">数据架构树</span>
        <a-button type="primary" size="small" @click="showAddRootModal">
          <a-icon type="plus" />
          新增根架构
        </a-button>
      </div>
      <!-- 树组件包装器 -->
      <div class="tree-wrapper">
        <a-spin :spinning="loading">
        <!-- 数据架构树形组件 -->
        <a-tree
          :tree-data="treeData"
          :default-expanded-keys="defaultExpandedKeys"
          :selected-keys="selectedKeys"
          @select="handleSelect"
          >
          <!-- 自定义树节点标题模板 -->
          <template slot="title" slot-scope="node">
            <span class="tree-node-title">
              <component :is="getNodeIconComponent(node.nodeType)" class="tree-icon" />
              <span>{{ node.title }}</span>
              <a-tag v-if="node.nodeType" :color="getNodeTypeColor(node.nodeType)" class="tree-node-tag">
                {{ getNodeTypeLabel(node.nodeType) }}
              </a-tag>
            </span>
          </template>
      </a-tree>
      </a-spin>
      </div>
      </div>
      <!-- 右侧：域详情面板 -->
      <div class="domain-detail-panel">
      <!-- 详情面板头部：标题和操作按钮 -->
      <div class="panel-header">
      <span class="panel-title">架构详情</span>
      <div v-if="selectedDomain" class="panel-actions">
      <a-button v-if="!isLeafNode(selectedDomain.nodeType)" size="small" @click="showAddChildModal">
      <a-icon type="plus" />
      新增子架构
      </a-button>
      <a-button size="small" style="margin-left: 8px" @click="handleEdit">
      <a-icon type="edit" />
      编辑
      </a-button>
      <a-button v-if="canBindTable(selectedDomain.nodeType)" type="primary" size="small" style="margin-left: 8px" @click="showBindTableModal">
      <a-icon type="link" />
      绑定表
      </a-button>
      <a-popconfirm :get-popup-container="popupToBody" title="确定要删除该数据架构吗？" @confirm="handleDelete" ok-text="确定" cancel-text="取消">
      <a-button size="small" type="danger" style="margin-left: 8px">
      <a-icon type="delete" />
      删除
      </a-button>
      </a-popconfirm>
      </div>
      </div>
      <!-- 详情内容加载状态 -->
      <a-spin :spinning="detailLoading">
      <!-- 选中数据架构时显示详情 -->
      <div v-if="selectedDomain" class="detail-content">
      <!-- Tabs：基本信息 / 子域列表 / 关联数据资产 -->
      <a-tabs v-model="activeTab" @change="handleTabChange">
      <!-- Tab 1：基本信息 -->
      <a-tab-pane key="basic" tab="基本信息">
      <a-form layout="vertical">
      <a-row :gutter="24">
      <a-col :span="12">
      <a-form-item label="架构编码">
      <a-input :value="selectedDomain.code" disabled />
      </a-form-item>
      </a-col>
      <a-col :span="12">
      <a-form-item label="架构名称">
      <a-input :value="selectedDomain.name" disabled />
      </a-form-item>
      </a-col>
      </a-row>
      <a-row :gutter="24">
      <a-col :span="12">
      <a-form-item label="节点类型">
      <a-tag :color="getNodeTypeColor(selectedDomain.nodeType)">
      {{ getNodeTypeLabel(selectedDomain.nodeType) }}
      </a-tag>
      </a-form-item>
      </a-col>
      <a-col :span="12">
      <a-form-item label="轨道类型">
      <a-tag :color="getTrackTypeColor(selectedDomain.trackType)">
      {{ getTrackTypeLabel(selectedDomain.trackType) }}
      </a-tag>
      </a-form-item>
      </a-col>
      </a-row>
      <a-form-item label="架构描述">
      <a-textarea :rows="3" :value="selectedDomain.description" disabled />
      </a-form-item>
      <a-row :gutter="24">
      <a-col :span="12">
      <a-form-item label="排序号">
      <a-input :value="selectedDomain.sortOrder || 0" disabled />
      </a-form-item>
      </a-col>
      </a-row>
      <!-- 权责划分：业务 / IT / 数据 三条责任线（与元数据工作台「编辑标签」一致） -->
      <a-divider orientation="left" class="detail-divider">权责划分</a-divider>
      <a-row :gutter="24">
      <a-col :span="8">
      <a-form-item label="业务负责单位">
      <a-input :value="selectedDomain.bizOwnerDept || '未设置'" disabled />
      </a-form-item>
      </a-col>
      <a-col :span="8">
      <a-form-item label="业务负责领导">
      <a-input :value="selectedDomain.bizOwnerLeader || '未设置'" disabled />
      </a-form-item>
      </a-col>
      <a-col :span="8">
      <a-form-item label="业务责任人">
      <a-input :value="selectedDomain.bizOwnerUser || '未设置'" disabled />
      </a-form-item>
      </a-col>
      </a-row>
      <a-row :gutter="24">
      <a-col :span="8">
      <a-form-item label="IT负责单位">
      <a-input :value="selectedDomain.itOwnerDept || '未设置'" disabled />
      </a-form-item>
      </a-col>
      <a-col :span="8">
      <a-form-item label="IT负责领导">
      <a-input :value="selectedDomain.itOwnerLeader || '未设置'" disabled />
      </a-form-item>
      </a-col>
      <a-col :span="8">
      <a-form-item label="IT责任人">
      <a-input :value="selectedDomain.itOwnerUser || '未设置'" disabled />
      </a-form-item>
      </a-col>
      </a-row>
      <a-row :gutter="24">
      <a-col :span="8">
      <a-form-item label="数据负责单位">
      <a-input :value="selectedDomain.dataOwnerDept || '未设置'" disabled />
      </a-form-item>
      </a-col>
      <a-col :span="8">
      <a-form-item label="数据负责领导">
      <a-input :value="selectedDomain.dataOwnerLeader || '未设置'" disabled />
      </a-form-item>
      </a-col>
      <a-col :span="8">
      <a-form-item label="数据负责人">
      <a-input :value="selectedDomain.owner || '未设置'" disabled />
      </a-form-item>
      </a-col>
      </a-row>
      </a-form>
      </a-tab-pane>
      <!-- Tab 2：子域列表 -->
      <a-tab-pane key="children" :tab="'子域列表 (' + childDomains.length + ')'">
      <!-- 2026-11-17：补分页（原来 pagination=false，子架构一多就整页拉长），
           并把 size 由 middle 提到 default —— middle 的行高只有约 47px，
           子架构名称/编码挤在一行里可读性差 -->
      <a-table
      :columns="childColumns"
      :data-source="childDomains"
      :pagination="{
        pageSize: 10,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50'],
        showTotal: t => '共 ' + t + ' 个子架构'
      }"
      :loading="detailLoading"
      row-key="id"
      size="default"
      >
      <template slot="action" slot-scope="text, record">
      <a-button type="link" size="small" @click.stop="handleSelectChild(record)">
      查看
      </a-button>
      <a-button type="link" size="small" @click.stop="handleEditChild(record)">
      编辑
      </a-button>
      <!-- 同样挂到 body：子域列表本身也在滚动表格内，弹层会被裁剪 -->
      <a-popconfirm :get-popup-container="popupToBody" title="确定删除？" @confirm="handleDeleteChild(record)" ok-text="确定" cancel-text="取消">
      <a-button type="link" size="small" danger>
      删除
      </a-button>
      </a-popconfirm>
      </template>
      </a-table>
      </a-tab-pane>
      <!-- Tab 3：关联数据资产 -->
      <a-tab-pane key="tables" :tab="'关联数据资产 (' + domainTables.length + ')'">
      <!-- 域统计概览 -->
      <a-row :gutter="16" class="stats-row">
      <a-col :span="6">
      <div class="stat-card">
      <div class="stat-value">{{ domainTables.length }}</div>
      <div class="stat-label">数据表数量</div>
      </div>
      </a-col>
      <a-col :span="6">
      <div class="stat-card">
      <div class="stat-value">{{ domainTotalFields }}</div>
      <div class="stat-label">字段总数</div>
      </div>
      </a-col>
      <a-col :span="6">
      <div class="stat-card">
      <div class="stat-value">{{ domainSensitiveCount }}</div>
      <div class="stat-label">敏感/机密表</div>
      </div>
      </a-col>
      <a-col :span="6">
      <div class="stat-card">
      <div class="stat-value">{{ domainDataVolume }}</div>
      <div class="stat-label">数据量级</div>
      </div>
      </a-col>
      </a-row>
      <!-- 操作栏：搜索 + 批量绑定 -->
      <div class="table-toolbar">
      <a-input-search
      v-model="tableSearchKeyword"
      placeholder="搜索表名/中文名"
      style="width: 280px"
      @search="handleTableSearch"
      />
      <a-button type="primary" style="margin-left: 12px" @click="showBindTableModal">
      <a-icon type="plus" />
      批量绑定表
      </a-button>
      </div>
      <!-- 关联表列表 -->
      <a-table
      class="domain-asset-table"
      :columns="domainTableColumns"
      :data-source="pagedDomainTables"
      :pagination="false"
      :loading="tablesLoading"
      row-key="id"
      size="middle"
      >
      <template slot="securityLevel" slot-scope="text">
      <a-tag :color="getSecurityLevelColor(text)">
      {{ text }}
      </a-tag>
      </template>
      <!-- 中文名：/table-meta/list 返回的是 tableAlias，兼容历史 tableCnName 字段 -->
      <template slot="tableCnName" slot-scope="text, record">
      {{ record.tableCnName || record.tableAlias || '-' }}
      </template>
      <template slot="action" slot-scope="text, record">
      <!-- 2026-11-17：显式指定弹层挂载到 body。
           内网以微前端方式集成时，全局 getPopupContainer 曾把弹层挂到 node.parentNode，
           于是这个「移出架构」的确认框落进 a-table 的滚动容器内部，
           被容器的 overflow 裁剪 —— 表现为「卡在报表区域里」，z-index 再高也无效。 -->
      <a-popconfirm
      :title="'确定将 ' + getTableDisplayName(record) + ' 移出该数据架构？'"
      :get-popup-container="popupToBody"
      @confirm="handleUnbindTable(record)"
      ok-text="确定"
      cancel-text="取消"
      >
      <a-button type="link" size="small" danger>
      移出架构
      </a-button>
      </a-popconfirm>
      </template>
      </a-table>
      <!-- 分页：显式渲染（Table 内置分页在定高滚动容器内不显示，改用独立分页器） -->
      <div v-if="filteredDomainTables.length" class="domain-asset-pager">
      <a-pagination
      :current="domainTableCurrent"
      :page-size="domainTablePageSize"
      :total="filteredDomainTables.length"
      :page-size-options="domainTablePageSizeOptions"
      show-size-changer
      show-quick-jumper
      :show-total="showDomainTableTotal"
      @change="onDomainTablePageChange"
      @showSizeChange="onDomainTablePageChange"
      />
      </div>
      </a-tab-pane>
      </a-tabs>
      </div>
      <!-- 未选中数据架构时显示空状态 -->
      <div v-else class="empty-detail">
      <a-empty description="请选择左侧数据架构查看详情" />
      </div>
      </a-spin>
      </div>
    </div>

    <!-- 新增/编辑数据架构弹窗 -->
    <a-modal
      :title="modalTitle"
      :visible="modalVisible"
      :confirm-loading="saving"
      @ok="handleModalOk"
      @cancel="handleModalCancel"
      ok-text="确定"
      cancel-text="取消"
      width="760px"
      wrap-class-name="domain-form-modal"
    >
      <a-form :form="modalForm" layout="vertical">
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item label="架构编码" required>
              <a-input v-model="modalForm.code" placeholder="请输入架构编码" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="架构名称" required>
              <a-input v-model="modalForm.name" placeholder="请输入架构名称" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item label="节点类型" required>
              <a-select v-model="modalForm.nodeType" :placeholder="modalType === 'add' ? '请选择节点类型' : '节点类型'" :disabled="modalType === 'edit'">
              <!-- 2026-11-17：选项带层级标识，让用户明确当前在建第几层；
                   名称由后端 NodeTypeEnum 提供（主题域分组/主题域/业务对象/逻辑数据实体） -->
              <a-select-option v-for="opt in allowedNodeTypeOptions" :key="opt.code" :value="opt.code">
                {{ opt.displayName }}<span class="node-type-level">（L{{ opt.level }}）</span>
              </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="轨道类型">
              <a-select v-model="modalForm.trackType" placeholder="自动推导（可修改）" :disabled="modalForm.nodeType === 'DOMAIN'">
                <a-select-option value="UNDEFINED">未指定（顶层）</a-select-option>
                <a-select-option value="PROCESS">流程化轨道</a-select-option>
                <a-select-option value="SUBJECT">非流程化轨道</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="架构描述">
          <a-textarea v-model="modalForm.description" :rows="3" placeholder="请输入架构描述" />
        </a-form-item>
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item label="排序号">
              <a-input-number v-model="modalForm.sortOrder" :min="0" style="width: 100%" placeholder="请输入排序号" />
            </a-form-item>
          </a-col>
        </a-row>
        <!-- 权责划分：业务 / IT / 数据 三条责任线 -->
        <a-divider orientation="left" class="detail-divider">权责划分</a-divider>
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item label="业务负责单位">
              <a-input v-model="modalForm.bizOwnerDept" placeholder="请输入业务负责单位" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="业务负责领导">
              <a-input v-model="modalForm.bizOwnerLeader" placeholder="请输入业务负责领导" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="业务责任人">
              <a-input v-model="modalForm.bizOwnerUser" placeholder="请输入业务责任人" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item label="IT负责单位">
              <a-input v-model="modalForm.itOwnerDept" :placeholder="itOwnerDeptPlaceholder" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="IT负责领导">
              <a-input v-model="modalForm.itOwnerLeader" placeholder="请输入IT负责领导" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="IT责任人">
              <a-input v-model="modalForm.itOwnerUser" placeholder="请输入IT责任人" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item label="数据负责单位">
              <a-input v-model="modalForm.dataOwnerDept" :placeholder="dataOwnerDeptPlaceholder" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="数据负责领导">
              <a-input v-model="modalForm.dataOwnerLeader" placeholder="请输入数据负责领导" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="数据负责人">
              <a-input v-model="modalForm.owner" placeholder="请输入数据负责人" />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-modal>

    <!-- 批量绑定表弹窗 -->
    <a-modal
      title="批量绑定表到数据架构"
      :visible="bindTableModalVisible"
      :confirm-loading="bindingTables"
      @ok="handleBindTableOk"
      @cancel="handleBindTableCancel"
      ok-text="确定绑定"
      cancel-text="取消"
      width="720px"
      wrap-class-name="bind-table-modal"
    >
      <div class="bind-table-tip">
        <a-icon type="info-circle" style="color: #1890ff; margin-right: 6px" />
        选中的表将被绑定到「<b>{{ selectedDomain && selectedDomain.name }}</b>」数据架构。已属于其他架构的表会被移动到当前域。
        清单与【元数据工作台】左侧树同源（按表空间分组、含未纳管物理表）；未纳管的表在绑定时会自动建档。
      </div>
      <a-input-search
        v-model="bindTableSearchKeyword"
        placeholder="搜索表名/中文名"
        allow-clear
        style="margin: 12px 0 8px; width: 100%"
      />
      <div class="bind-tree-summary">
        共 {{ allTables.length }} 张物理表 / {{ bindTableSpaceCount }} 个表空间，已选 <b>{{ bindSelectedTableKeys.length }}</b> 张
      </div>
      <a-spin :spinning="tablesLoading">
        <div class="bind-tree-wrapper">
          <a-tree
            v-if="bindTreeData.length"
            checkable
            :tree-data="bindTreeData"
            :checked-keys="bindCheckedKeys"
            :expanded-keys="bindExpandedKeys"
            :selectable="false"
            @check="onBindCheck"
            @expand="onBindExpand"
          >
            <template slot="title" slot-scope="node">
              <span v-if="!node.isLeaf" class="bind-ts-node">
                <a-icon type="database" style="color:#8c8c8c" />
                {{ node.title }}
                <span class="bind-ts-count">（{{ node.tableCount }} 张表）</span>
              </span>
              <span v-else class="bind-table-node">
                <span class="bind-tb-name">{{ node.title }}</span>
                <span v-if="node.tableCnName" class="bind-tb-cn">{{ node.tableCnName }}</span>
                <a-tag v-if="node.isCurrentDomain" color="green">当前域</a-tag>
                <a-tag v-else-if="node.domainName" color="orange">{{ node.domainName }}</a-tag>
                <a-tag v-else>未归属</a-tag>
              </span>
            </template>
          </a-tree>
          <a-empty v-else-if="!tablesLoading" description="未获取到物理表清单" />
        </div>
      </a-spin>
    </a-modal>
  </div>
</template>

<script>
import businessDomainService from '../data/businessDomainService'
import tableMetaService from '../data/tableMetaService'
// 物理表清单来源：与【元数据工作台】左侧树同一个接口（/schema/table-summaries）
import schemaService from '../data/schemaService'
// 本地注册 SvgIcon 组件（替代原 db-monitor-main.js 的全局注册）
import SvgIcon from '../components/SvgIcon.vue'
import { normalizePage } from '../utils/pageResult'
import { get, post, put } from '../utils/request'

// 权责划分默认值（与元数据工作台「编辑标签」保持一致）
const DEFAULT_IT_OWNER_DEPT = '流程与数字化部-数字化工程办'
const DEFAULT_DATA_OWNER_DEPT = '流程与数字化部-数据治理办'

export default {
  // 组件名称
  name: 'BusinessDomainView',
  // 本地注册组件
  components: { SvgIcon },
  // 组件数据
  data() {
    return {
      // 树数据加载状态
      loading: false,
      // 详情加载状态
      detailLoading: false,
      // 保存中状态
      saving: false,
      // 树节点数据
      treeData: [],
      // 默认展开的节点key数组
      defaultExpandedKeys: [],
      // 当前选中的节点key数组
      selectedKeys: [],
      // 当前选中的数据架构对象
      selectedDomain: null,
      // 子域列表数据
      childDomains: [],
      // 弹窗是否可见
      modalVisible: false,
      // 弹窗类型：add-新增，edit-编辑
      modalType: 'add',
      // 父域ID（新增子架构时使用）
      parentId: null,
      // 编辑的数据架构ID
      editId: null,
      // 弹窗表单数据
      modalForm: {
        // 架构编码
        code: '',
        // 架构名称
        name: '',
        // 架构描述
        description: '',
        // 负责人
        owner: '',
        // 排序号
        sortOrder: 0,
        // 节点类型
        nodeType: '',
        // 轨道类型
        trackType: ''
      },
      // ====== 节点类型配置 ======
      domainConfig: {
        nodeTypes: [],
        trackTypes: []
      },
      // 子域表格列配置
      childColumns: [
        { title: '架构编码', dataIndex: 'code', key: 'code', width: 120 },
        { title: '架构名称', dataIndex: 'name', key: 'name' },
        { title: '负责人', dataIndex: 'owner', key: 'owner', width: 100 },
        { title: '排序号', dataIndex: 'sortOrder', key: 'sortOrder', width: 80 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 180 }
      ],
      // ====== 关联数据资产相关 ======
      // 当前激活的 tab
      activeTab: 'basic',
      // 当前域下的表列表
      domainTables: [],
      // 关联数据资产列表分页：数据一次取全、前端分页渲染，默认每页 10 条
      domainTablePage: 1,
      domainTablePageSize: 10,
      domainTablePageSizeOptions: ['10', '20', '50', '100'],
      // 物理表注释缓存（大写表名 → 注释），与表清单同源，整页只取一次
      schemaCommentMap: null,
      // 物理表字段数缓存（大写表名 → columnCount），用于「字段总数」真实统计
      schemaColumnCountMap: null,
      // 物理表清单（与【元数据工作台】左侧树同源：/schema/table-summaries，
      // 已合并 /table-meta/list 的归属域信息，未纳管表 meta 为 null）
      allTables: [],
      // 表搜索关键字
      tableSearchKeyword: '',
      // 表列表加载状态
      tablesLoading: false,
      // 批量绑定表弹窗
      bindTableModalVisible: false,
      // 绑定中状态
      bindingTables: false,
      // 绑定弹窗搜索关键字
      bindTableSearchKeyword: '',
      // 绑定弹窗：树勾选的 key（表节点为「表空间::表名」，表空间节点为「TS::表空间」）
      bindCheckedKeys: [],
      // 绑定弹窗：树展开的 key
      bindExpandedKeys: [],
      // 关联表列表列配置
      domainTableColumns: [
        { title: '表名', dataIndex: 'tableName', key: 'tableName', width: 200 },
        { title: '中文名', dataIndex: 'tableCnName', key: 'tableCnName', scopedSlots: { customRender: 'tableCnName' } },
        { title: '负责人', dataIndex: 'ownerUser', key: 'ownerUser', width: 100 },
        { title: '安全级别', dataIndex: 'securityLevel', key: 'securityLevel', width: 110, scopedSlots: { customRender: 'securityLevel' } },
        { title: '数据量级', dataIndex: 'dataVolume', key: 'dataVolume', width: 120 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 100 }
      ]
    }
  },
  // 计算属性
  computed: {
    // 弹窗标题：根据弹窗类型和是否有父域动态计算
    modalTitle() {
      if (this.modalType === 'add') {
        return this.parentId ? '新增子架构' : '新增根架构'
      }
      return '编辑数据架构'
    },
    // 根据父节点类型，计算当前允许创建的子节点类型选项
    allowedNodeTypeOptions() {
      // 2026-11-17 修复「编辑时节点类型显示英文」：
      // 原逻辑不论新增还是编辑都在算 parentType，编辑态因 modalType!=='add' 得到 null，
      // 于是选项只剩 ['DOMAIN'] 一个；而 a-select 若找不到与当前值（如 SUBJECT / TOPIC）
      // 匹配的 option，会把 value 原样显示 —— 用户看到的就是英文 code。
      // 编辑态下拉是 disabled（不允许改类型），这里给出**全量类型**只为正确回显中文名。
      if (this.modalType === 'edit') {
        return this.domainConfig.nodeTypes || []
      }

      const parentType = this.parentId
        ? (this.selectedDomain && this.selectedDomain.nodeType)
        : null
      // 2026-11-17：按 DCMM L1→L2→L3(→L4) 单线收敛。
      // 原映射是双轨道（DOMAIN → FLOW_GROUP|SUBJECT → FLOW|TOPIC → ENTITY），
      // 第一层子架构会同时给出「业务域 / 主题域」两个语义重叠的选项，用户无法判断该选哪个。
      // 现在新增时只给非流程化主线：主题域分组 → 主题域 → 业务对象 → 逻辑数据实体。
      // FLOW_GROUP / FLOW 仍保留在枚举中（兼容存量数据与编辑），只是新建时不再提供。
      const map = {
        null: ['DOMAIN'],          // L1 主题域分组
        'DOMAIN': ['SUBJECT'],     // L2 主题域
        'SUBJECT': ['TOPIC'],      // L3 业务对象
        'TOPIC': ['ENTITY'],       // L4 逻辑数据实体（叶子，可挂表）
        'ENTITY': [],
        // 存量双轨节点：保留子级映射，避免已有 FLOW_GROUP 无法继续加子节点
        'FLOW_GROUP': ['FLOW'],
        'FLOW': []
      }
      const allowed = map[String(parentType)] || []
      return (this.domainConfig.nodeTypes || []).filter(n => allowed.includes(n.code))
    },
    // 过滤后的域表列表（按搜索关键字）
    filteredDomainTables() {
      const kw = (this.tableSearchKeyword || '').trim().toLowerCase()
      if (!kw) return this.domainTables
      return this.domainTables.filter(t =>
        (t.tableName || '').toLowerCase().includes(kw) ||
        (t.tableCnName || '').toLowerCase().includes(kw) ||
        (t.tableAlias || '').toLowerCase().includes(kw)
      )
    },
    // 当前页码（自动钳制：搜索/切换域后总数变少不会停在空白页）
    domainTableCurrent() {
      const total = (this.filteredDomainTables || []).length
      const maxPage = Math.max(1, Math.ceil(total / this.domainTablePageSize))
      return Math.min(this.domainTablePage, maxPage)
    },
    // 当前页数据（前端分页，默认每页 10 条）
    pagedDomainTables() {
      const list = this.filteredDomainTables || []
      const start = (this.domainTableCurrent - 1) * this.domainTablePageSize
      return list.slice(start, start + this.domainTablePageSize)
    },
    /**
     * 绑定弹窗的「表空间 → 表」树（层级/分组规则与【元数据工作台】左侧树一致：
     * 一级为表空间，二级为表；搜索时只保留命中的表及其所属表空间）
     */
    bindTreeData() {
      const kw = (this.bindTableSearchKeyword || '').trim().toLowerCase()
      const rows = kw
        ? (this.allTables || []).filter(t =>
            (t.tableName || '').toLowerCase().includes(kw) ||
            (t.tableCnName || '').toLowerCase().includes(kw))
        : (this.allTables || [])
      const currentDomainId = this.selectedDomain ? this.selectedDomain.id : null
      const order = []
      const group = {}
      rows.forEach(t => {
        const ts = t.tablespace || 'DEFAULT'
        if (!group[ts]) {
          group[ts] = []
          order.push(ts)
        }
        group[ts].push({
          key: t.key,
          title: t.tableName,
          isLeaf: true,
          tableName: t.tableName,
          tablespace: ts,
          tableCnName: t.tableCnName,
          domainName: t.domainName,
          isCurrentDomain: currentDomainId != null && t.domainId != null &&
            String(t.domainId) === String(currentDomainId)
        })
      })
      return order.map(ts => ({
        key: 'TS::' + ts,
        title: ts,
        isLeaf: false,
        tablespace: ts,
        tableCount: group[ts].length,
        children: group[ts]
      }))
    },
    // 已勾选的表 key（排除表空间节点，表 key 前缀为 TB::）
    bindSelectedTableKeys() {
      return (this.bindCheckedKeys || []).filter(k => String(k).indexOf('TB::') === 0)
    },
    itOwnerDeptPlaceholder() { return `默认：${DEFAULT_IT_OWNER_DEPT}` },
    dataOwnerDeptPlaceholder() { return `默认：${DEFAULT_DATA_OWNER_DEPT}` },
    // 表空间数量
    bindTableSpaceCount() {
      const set = {}
      ;(this.allTables || []).forEach(t => { set[t.tablespace || 'DEFAULT'] = 1 })
      return Object.keys(set).length
    },
    // 域内字段总数：取物理表摘要的 columnCount（真实列数）；
    // 原实现用 fieldCount || 12 估算，后端并无 fieldCount 字段，导致恒为「表数 × 12」。
    domainTotalFields() {
      const counts = this.schemaColumnCountMap || {}
      return this.domainTables.reduce((sum, t) =>
        sum + (counts[String(t.tableName || '').toUpperCase()] || 0), 0)
    },
    // 敏感/机密表数量
    domainSensitiveCount() {
      return this.domainTables.filter(t =>
        t.securityLevel && t.securityLevel.indexOf('L2') === 0 || (t.securityLevel && t.securityLevel.indexOf('L3') === 0)
      ).length
    },
    // 域数据量级汇总（估算：表行数之和，单位万）
    domainDataVolume() {
      const total = this.domainTables.reduce((sum, t) => sum + (t.rowCount || 0), 0)
      if (total >= 100000000) return (total / 100000000).toFixed(1) + '亿'
      if (total >= 10000) return (total / 10000).toFixed(1) + '万'
      return total + ''
    },
  },
  // 监听：绑定弹窗搜索时自动展开命中的表空间；关联资产搜索时回到第 1 页
  watch: {
    bindTableSearchKeyword(kw) {
      this.bindExpandedKeys = (kw || '').trim() ? this.bindTreeData.map(n => n.key) : []
    },
    tableSearchKeyword() {
      this.domainTablePage = 1
    }
  },
  // 组件创建完成生命周期钩子
  created() {
    // 加载数据架构树数据
    this.loadTreeData()
    // 加载节点类型配置
    this.loadDomainConfig()
  },
  // keep-alive 激活时重新加载数据
  activated() {
    this.loadTreeData()
  },
  // 组件方法
  methods: {
    /**
     * 加载数据架构树数据
     * @returns {Promise<void>} 无返回值
     */
    async loadTreeData() {
      this.loading = true
      try {
        const data = await businessDomainService.getTree()
        this.treeData = this.buildTreeData(data)
      } catch (e) {
        // 生产数据源：接口异常时保持空态，不再回退演示数据（2026-08-31 平台去 mock 整改）
        this.treeData = this.buildTreeData([])
      } finally {
        this.loading = false
      }
    },
    /**
     * 加载数据架构节点类型与轨道类型配置
     */
    async loadDomainConfig() {
      try {
        const config = await businessDomainService.getConfig()
        this.domainConfig = config
      } catch (e) {
        // fallback：使用内置默认配置
        this.domainConfig = {
          nodeTypes: [
            // DCMM 分层术语（2026-11-13 对齐后端 NodeTypeEnum）
            // L1 主题域分组 → L2 业务域/主题域 → L3 业务过程/业务对象 → L4 逻辑数据实体
            { code: 'DOMAIN', displayName: '主题域分组', level: 1, isLeaf: false, canBindTable: false },
            { code: 'FLOW_GROUP', displayName: '业务域', level: 2, isLeaf: false, canBindTable: false },
            { code: 'FLOW', displayName: '业务过程', level: 3, isLeaf: true, canBindTable: true },
            { code: 'SUBJECT', displayName: '主题域', level: 2, isLeaf: false, canBindTable: false },
            { code: 'TOPIC', displayName: '业务对象', level: 3, isLeaf: false, canBindTable: false },
            { code: 'ENTITY', displayName: '逻辑数据实体', level: 4, isLeaf: true, canBindTable: true }
          ],
          trackTypes: [
            { code: 'UNDEFINED', displayName: '未指定（顶层）' },
            { code: 'PROCESS', displayName: '流程化轨道' },
            { code: 'SUBJECT', displayName: '非流程化轨道' }
          ]
        }
      }
    },
    /**
     * 构建树节点数据格式（透传 nodeType/trackType 给模板使用）
     * @param {Array} data - 原始数据架构数据数组
     * @returns {Array} 转换后的树节点数据数组
     */
    buildTreeData(data) {
      // 统一收敛到 businessDomainService.toTreeData（id→key、name→title，其余字段原样保留）
      return businessDomainService.toTreeData(data)
    },
    /**
     * 根据ID递归查找数据架构
     * @param {number|string} id - 数据架构ID
     * @param {Array} list - 数据列表（默认使用模拟数据）
     * @returns {Object|null} 找到的数据架构对象，未找到返回null
     */
    findDomainById(id, list) {
      const data = list || []
      for (const item of data) {
        if (item.id === id) return item
        if (item.children && item.children.length) {
          const found = this.findDomainById(id, item.children)
          if (found) return found
        }
      }
      return null
    },
    /**
     * 处理树节点选中事件
     * @param {Array} selectedKeys - 选中的节点key数组
     * @returns {void} 无返回值
     */
    handleSelect(selectedKeys) {
      this.selectedKeys = selectedKeys
      if (selectedKeys && selectedKeys.length) {
        this.loadDomainDetail(selectedKeys[0])
      }
    },
    /**
     * 加载数据架构详情
     * @param {number|string} id - 数据架构ID
     * @returns {Promise<void>} 无返回值
     */
    async loadDomainDetail(id) {
      this.detailLoading = true
      try {
        const data = await businessDomainService.getDetail(id)
        this.selectedDomain = data
        this.childDomains = data.children || []
      } catch (e) {
        const domain = this.findDomainById(id)
        this.selectedDomain = domain
        this.childDomains = domain && domain.children ? domain.children : []
      } finally {
        this.detailLoading = false
      }
      // 加载该域下的表列表
      this.loadDomainTables(id)
    },
    /**
     * 权责划分字段：新增时的默认值（IT / 数据负责单位带默认）
     * @returns {Object} 权责字段对象
     */
    emptyResponsibility() {
      return {
        bizOwnerDept: '', bizOwnerLeader: '', bizOwnerUser: '',
        itOwnerDept: DEFAULT_IT_OWNER_DEPT, itOwnerLeader: '', itOwnerUser: '',
        dataOwnerDept: DEFAULT_DATA_OWNER_DEPT, dataOwnerLeader: ''
      }
    },
    /**
     * 权责划分字段：从已有节点回填（为空时落默认单位）
     * @param {Object} src - 数据架构/子域对象
     * @returns {Object} 权责字段对象
     */
    responsibilityOf(src) {
      const s = src || {}
      return {
        bizOwnerDept: s.bizOwnerDept || '',
        bizOwnerLeader: s.bizOwnerLeader || '',
        bizOwnerUser: s.bizOwnerUser || '',
        itOwnerDept: s.itOwnerDept || DEFAULT_IT_OWNER_DEPT,
        itOwnerLeader: s.itOwnerLeader || '',
        itOwnerUser: s.itOwnerUser || '',
        dataOwnerDept: s.dataOwnerDept || DEFAULT_DATA_OWNER_DEPT,
        dataOwnerLeader: s.dataOwnerLeader || ''
      }
    },
    /**
     * 显示新增根架构弹窗
     * @returns {void} 无返回值
     */
    showAddRootModal() {
      this.modalType = 'add'
      this.parentId = null
      this.editId = null
      this.modalForm = { code: '', name: '', description: '', owner: '', sortOrder: 0, nodeType: 'DOMAIN', trackType: 'UNDEFINED', ...this.emptyResponsibility() }
      this.modalVisible = true
    },
    /**
     * 显示新增子架构弹窗
     * @returns {void} 无返回值
     */
    showAddChildModal() {
      this.modalType = 'add'
      this.parentId = this.selectedDomain.id
      this.editId = null
      const defaultNodeType = this.allowedNodeTypeOptions.length === 1 ? this.allowedNodeTypeOptions[0].code : ''
      const defaultTrackType = this.selectedDomain.trackType === 'UNDEFINED' ? '' : this.selectedDomain.trackType
      this.modalForm = { code: '', name: '', description: '', owner: '', sortOrder: 0, nodeType: defaultNodeType, trackType: defaultTrackType, ...this.emptyResponsibility() }
      this.modalVisible = true
    },
    /**
     * 编辑当前选中的数据架构
     * @returns {void} 无返回值
     */
    handleEdit() {
      this.modalType = 'edit'
      this.editId = this.selectedDomain.id
      // 同 handleEditChild：编辑必须沿用原父级，否则会被后端全量赋值打成根节点
      this.parentId = this.selectedDomain.parentId != null ? this.selectedDomain.parentId : null
      this.modalForm = {
        code: this.selectedDomain.code,
        name: this.selectedDomain.name,
        description: this.selectedDomain.description || '',
        owner: this.selectedDomain.owner || '',
        sortOrder: this.selectedDomain.sortOrder || 0,
        nodeType: this.selectedDomain.nodeType || 'DOMAIN',
        trackType: this.selectedDomain.trackType || 'UNDEFINED',
        ...this.responsibilityOf(this.selectedDomain)
      }
      this.modalVisible = true
    },
    /**
     * 编辑子域
     * @param {Object} record - 子域数据对象
     * @returns {void} 无返回值
     */
    handleEditChild(record) {
      this.modalType = 'edit'
      this.editId = record.id
      // 2026-11-17 修复「编辑子架构后跳到根层级」：
      // 原来这里写的是 this.parentId = null，而 handleModalOk 会把它作为 parentId 提交，
      // 后端 update 的 SQL 对 PARENT_ID 是全量赋值 → 子节点被打成根节点。
      // 编辑必须沿用节点原有的父级。
      this.parentId = record.parentId != null ? record.parentId : null
      this.modalForm = {
        code: record.code,
        name: record.name,
        description: record.description || '',
        owner: record.owner || '',
        sortOrder: record.sortOrder || 0,
        nodeType: record.nodeType || 'DOMAIN',
        trackType: record.trackType || 'UNDEFINED',
        ...this.responsibilityOf(record)
      }
      this.modalVisible = true
    },
    /**
     * 选中并查看子域详情
     * @param {Object} record - 子域数据对象
     * @returns {void} 无返回值
     */
    handleSelectChild(record) {
      this.selectedKeys = [record.id]
      this.loadDomainDetail(record.id)
    },
    /**
     * 处理弹窗确认按钮
     * @returns {Promise<void>} 无返回值
     */
    async handleModalOk() {
      if (!this.modalForm.code || !this.modalForm.name) {
        this.$message.warning('请填写必填项')
        return
      }
      this.saving = true
      try {
        const data = { ...this.modalForm, parentId: this.parentId }
        if (this.modalType === 'add') {
          await businessDomainService.create(data)
          this.$message.success('新增成功')
        } else {
          await businessDomainService.update(this.editId, data)
          this.$message.success('修改成功')
        }
        this.modalVisible = false
        // 2026-11-17 修复「新增第一个子架构后子域列表不显示，新增第二个才显示前一个」：
        // 原实现没 await —— loadTreeData 是异步的，紧接着的 loadDomainDetail
        // 读到的仍是旧树里的 children，于是列表总是慢一拍（显示上一个新增的）。
        await this.loadTreeData()
        if (this.selectedKeys.length) {
          await this.loadDomainDetail(this.selectedKeys[0])
        }
      } catch (e) {
        // 请求层已弹出具体错误信息，此处保持弹窗打开，便于用户修正后重试
      } finally {
        this.saving = false
      }
    },
    /**
     * 处理弹窗取消按钮
     * @returns {void} 无返回值
     */
    handleModalCancel() {
      this.modalVisible = false
    },
    /**
     * 删除当前选中的数据架构
     * @returns {Promise<void>} 无返回值
     */
    async handleDelete() {
      try {
        await businessDomainService.delete(this.selectedDomain.id)
      } catch (e) {
        // 请求层已弹出具体原因（存在子节点或关联表时后端拒绝删除），
        // 此处不能提示成功，也不能清空当前选中状态，否则用户会误以为删除成功。
        return
      }
      this.$message.success('删除成功')
      this.selectedKeys = []
      this.selectedDomain = null
      this.loadTreeData()
    },
    /**
     * 删除子域
     * @param {Object} record - 子域数据对象
     * @returns {Promise<void>} 无返回值
     */
    async handleDeleteChild(record) {
      try {
        await businessDomainService.delete(record.id)
        this.$message.success('删除成功')
      } catch (e) {
        // 请求层已提示错误
      }
      this.loadTreeData()
      if (this.selectedKeys.length) {
        this.loadDomainDetail(this.selectedKeys[0])
      }
    },
    // ====== 关联数据资产相关方法 ======
    /**
     * 加载指定域下的表列表（自动翻页取全，避免只显示首页 20 条）
     * @param {number|string} domainId - 数据架构ID
     */
    async loadDomainTables(domainId) {
      this.tablesLoading = true
      this.tableSearchKeyword = ''
      this.domainTablePage = 1
      try {
        const rows = await this.fetchAllTableMetas({ domainId })
        // 中文名兜底：元数据 TABLE_ALIAS 为空时取物理表注释（只用于展示，不写库）
        const comments = await this.ensureSchemaCommentMap().catch(() => ({}))
        this.domainTables = rows.map(r => ({
          ...r,
          tableCnName: r.tableAlias || comments[String(r.tableName || '').toUpperCase()] || ''
        }))
      } catch (e) {
        this.domainTables = []
      } finally {
        this.tablesLoading = false
      }
    },
    /**
     * 物理表注释缓存（大写表名 → 注释），用于列表/绑定弹窗的表中文名兜底
     * 整页只拉一次 /schema/table-summaries；接口异常返回空时不缓存，便于重试
     */
    async ensureSchemaCommentMap() {
      if (this.schemaCommentMap) return this.schemaCommentMap
      return this.cacheSchemaComments(await schemaService.getTableSummaries())
    },
    /**
     * 用一次摘要结果刷新注释缓存（绑定弹窗已拉到摘要时复用，避免重复查询）
     * @param {Array} summaries - /schema/table-summaries 结果
     * @returns {Object} 大写表名 → 表注释
     */
    cacheSchemaComments(summaries) {
      const map = {}
      const counts = {}
      ;(summaries || []).forEach(s => {
        if (!s || !s.tableName) return
        const key = String(s.tableName).toUpperCase()
        map[key] = s.tableComment || ''
        counts[key] = s.columnCount || 0
      })
      if (Object.keys(map).length) {
        this.schemaCommentMap = map
        this.schemaColumnCountMap = counts
      }
      return map
    },
    /**
     * 拉取全部表元数据（自动翻页）
     * 背景：/table-meta/list 默认 pageSize=20，原先只取首页 ⇒ 关联资产与绑定清单被截断，
     *       与【元数据工作台】左侧树的表数量对不上。
     * @param {Object} params - 过滤条件（domainId / keyword）
     * @returns {Promise<Array>} 全部记录
     */
    async fetchAllTableMetas(params = {}) {
      const pageSize = 500
      let pageNum = 1
      let all = []
      let total = 0
      do {
        const res = await get('/table-meta/list', { ...params, pageNum, pageSize })
        const page = normalizePage(res)
        const rows = page.data || []
        total = page.total || 0
        all = all.concat(rows)
        if (!rows.length) break
        pageNum += 1
      } while (all.length < total && pageNum <= 100)
      return all
    },
    /**
     * 关联表分页：页码 / 每页条数变化
     * @param {number} page - 新页码
     * @param {number} pageSize - 新每页条数
     */
    onDomainTablePageChange(page, pageSize) {
      const size = Number(pageSize) || this.domainTablePageSize
      if (size !== this.domainTablePageSize) {
        this.domainTablePageSize = size
        this.domainTablePage = 1
        return
      }
      this.domainTablePage = page
    },
    /**
     * 关联表分页：总数文案
     * @param {number} total - 总条数
     * @returns {string} 文案
     */
    showDomainTableTotal(total) {
      return `共 ${total} 张表`
    },
    /**
     * Tab 切换事件
     */
    handleTabChange(key) {
      this.activeTab = key
    },
    /**
     * 域表搜索
     */
    handleTableSearch() {
      // filteredDomainTables 计算属性已自动处理
    },
    /**
     * 表的展示名：优先中文名，其次中文名别名，最后表名
     * （/table-meta/list 返回 tableAlias；历史/mock 数据用 tableCnName）
     */
    getTableDisplayName(record) {
      if (!record) return ''
      return record.tableCnName || record.tableAlias || record.tableName || ''
    },
    /**
     * 获取安全级别颜色
     */
    getSecurityLevelColor(level) {
      if (!level) return 'default'
      if (level.indexOf('L1') === 0) return 'green'
      if (level.indexOf('L2') === 0) return 'orange'
      if (level.indexOf('L3') === 0) return 'red'
      return 'default'
    },
    // ====== 节点类型/轨道类型辅助函数 ======
    getNodeTypeLabel(nodeType) {
      const map = {
        'DOMAIN': '主题域分组',
        'FLOW_GROUP': '业务域',
        'FLOW': '业务过程',
        'SUBJECT': '主题域',
        'TOPIC': '业务对象',
        'ENTITY': '逻辑数据实体'
      }
      return map[nodeType] || nodeType || '-'
    },
    getNodeTypeColor(nodeType) {
      const map = {
        'DOMAIN': 'purple',
        'FLOW_GROUP': 'cyan',
        'FLOW': 'blue',
        'SUBJECT': 'geekblue',
        'TOPIC': 'gold',
        'ENTITY': 'green'
      }
      return map[nodeType] || 'default'
    },
    getTrackTypeLabel(trackType) {
      const map = {
        'UNDEFINED': '未指定（顶层）',
        'PROCESS': '流程化轨道',
        'SUBJECT': '非流程化轨道'
      }
      return map[trackType] || trackType || '-'
    },
    getTrackTypeColor(trackType) {
      const map = {
        'UNDEFINED': 'default',
        'PROCESS': 'cyan',
        'SUBJECT': 'purple'
      }
      return map[trackType] || 'default'
    },
    isLeafNode(nodeType) {
      return nodeType === 'ENTITY' || nodeType === 'FLOW'
    },
    canBindTable(nodeType) {
      return nodeType === 'ENTITY' || nodeType === 'FLOW'
    },
    getNodeIconComponent(nodeType) {
      const iconMap = {
        'DOMAIN': { name: 'apartment', color: '#722ed1' },
        'FLOW_GROUP': { name: 'share-alt', color: '#13c2c2' },
        'FLOW': { name: 'fork', color: '#1890ff' },
        'SUBJECT': { name: 'cluster', color: '#2f54eb' },
        'TOPIC': { name: 'folder-open', color: '#faad14' },
        'ENTITY': { name: 'table', color: '#52c41a' }
      }
      const cfg = iconMap[nodeType] || iconMap['DOMAIN']
      // 动态返回带样式的图标组件
      return {
        functional: true,
        render: (h) => h('a-icon', {
          attrs: { type: cfg.name },
          style: { color: cfg.color, fontSize: '14px' }
        })
      }
    },
    /**
     * 显示批量绑定表弹窗
     * 数据源与【元数据工作台】左侧树保持一致：
     *   物理表清单 = /schema/table-summaries（表空间 → 表，全库、无分页）
     *   归属信息   = /table-meta/list（已纳管记录，按表名合并，用于展示「当前所属域」）
     */
    async showBindTableModal() {
      this.bindTableSearchKeyword = ''
      this.bindCheckedKeys = []
      this.bindExpandedKeys = []
      this.allTables = []
      this.bindTableModalVisible = true
      this.tablesLoading = true
      try {
        const [summaries, metas] = await Promise.all([
          schemaService.getTableSummaries(),
          this.fetchAllTableMetas()
        ])
        this.buildBindTables(summaries, metas)
        // 同一次摘要结果顺带刷新注释缓存，后续列表加载无需重复请求
        this.cacheSchemaComments(summaries)
      } catch (e) {
        this.allTables = []
      } finally {
        this.tablesLoading = false
      }
    },
    /**
     * 合并物理表摘要与表元数据，生成绑定候选清单（每个物理表一条）
     * @param {Array} summaries - /schema/table-summaries 结果
     * @param {Array} metas - /table-meta/list 结果
     */
    buildBindTables(summaries, metas) {
      const metaMap = {}
      ;(metas || []).forEach(m => {
        if (m && m.tableName) metaMap[String(m.tableName).toUpperCase()] = m
      })
      const rows = []
      ;(summaries || []).forEach(s => {
        const tableName = s.tableName || ''
        if (!tableName) return
        const meta = metaMap[String(tableName).toUpperCase()] || null
        rows.push({
          key: 'TB::' + (s.tablespace || 'DEFAULT') + '::' + tableName,
          tableName: tableName,
          tablespace: s.tablespace || 'DEFAULT',
          // 中文名：元数据别名优先，其次物理表注释（s.tableComment，来自 ALL_TAB_COMMENTS）
          tableCnName: (meta && meta.tableAlias) || s.tableComment || '',
          domainId: meta ? meta.domainId : null,
          domainName: meta ? meta.domainName : '',
          meta: meta
        })
      })
      // 摘要接口异常（返回空）时退化为「仅已纳管表」，避免弹窗完全空白
      if (!rows.length) {
        ;(metas || []).forEach(m => {
          if (!m || !m.tableName) return
          rows.push({
            key: 'TB::' + (m.tablespace || 'DEFAULT') + '::' + m.tableName,
            tableName: m.tableName,
            tablespace: m.tablespace || 'DEFAULT',
            tableCnName: m.tableAlias || '',
            domainId: m.domainId,
            domainName: m.domainName,
            meta: m
          })
        })
      }
      this.allTables = rows
      // 只有一个表空间时默认展开，省去一次点击
      const tsKeys = this.bindTreeData.map(n => n.key)
      if (tsKeys.length === 1) this.bindExpandedKeys = tsKeys
    },
    /**
     * 绑定弹窗树勾选：只记录 key，提交时再筛出表节点
     */
    onBindCheck(checkedKeys) {
      this.bindCheckedKeys = Array.isArray(checkedKeys)
        ? checkedKeys
        : ((checkedKeys && checkedKeys.checked) || [])
    },
    /**
     * 绑定弹窗树展开（受控展开）
     */
    onBindExpand(expandedKeys) {
      this.bindExpandedKeys = expandedKeys || []
    },
    /**
     * 确认绑定表
     */
    async handleBindTableOk() {
      const keys = this.bindSelectedTableKeys
      if (!keys.length) {
        this.$message.warning('请选择要绑定的表')
        return
      }
      const rows = (this.allTables || []).filter(t => keys.indexOf(t.key) >= 0)
      const domainId = this.selectedDomain.id
      const domainPath = this.buildDomainPath(domainId)
      this.bindingTables = true
      try {
        const results = await Promise.all(
          rows.map(r => this.bindSingleTable(r, domainId, domainPath).then(() => true).catch(() => false))
        )
        const okCount = results.filter(Boolean).length
        const failCount = results.length - okCount
        if (okCount) {
          this.$message.success('成功绑定 ' + okCount + ' 张表' + (failCount ? '，' + failCount + ' 张失败' : ''))
        }
        if (failCount) {
          this.$message.error(failCount + ' 张表绑定失败，请重试')
        }
        if (okCount) {
          this.bindTableModalVisible = false
          this.loadDomainTables(domainId)
        }
      } finally {
        this.bindingTables = false
      }
    },
    /**
     * 绑定单张物理表
     * 已纳管表走 PUT（后端 update 为全量赋值，必须带整条记录，避免清空标签/权责字段）；
     * 未纳管表走 POST 按表名建档（后端以 tableName upsert），否则关联资产列表查不到该表。
     * @param {Object} row - allTables 中的行
     * @param {number|string} domainId - 数据架构ID
     * @param {string} domainPath - 数据架构完整路径
     */
    async bindSingleTable(row, domainId, domainPath) {
      // 中文名：已有别名优先，其次取物理表注释（/schema/table-summaries 的 tableComment）
      const tableAlias = (row.meta && row.meta.tableAlias) || row.tableCnName || ''
      if (row.meta && row.meta.id) {
        // 已纳管但中文名为空时，用表注释回填 TABLE_ALIAS
        await put('/table-meta/' + row.meta.id, { ...row.meta, tableAlias, domainId, domainPath })
        // 打标接力链：回写业务归属标签（同时失效前端 detail 缓存）
        await tableMetaService.updateLabels(row.meta.id, { domainId, domainPath }).catch(() => {})
        return
      }
      await post('/table-meta', { tableName: row.tableName, tableAlias, domainId, domainPath })
    },
    /**
     * 取消绑定弹窗
     */
    handleBindTableCancel() {
      this.bindTableModalVisible = false
    },
    /**
     * 根据数据架构ID构建完整归属路径（如：飞行数据域/飞行参数/飞行记录）
     * @param {number|string} domainId - 数据架构节点ID
     * @returns {string} 完整路径
     */
    buildDomainPath(domainId) {
      const findPath = (list, targetId, path) => {
        for (const item of list) {
          const currentPath = path ? path + '/' + item.title : item.title
          if (String(item.key) === String(targetId)) return currentPath
          if (item.children && item.children.length) {
            const found = findPath(item.children, targetId, currentPath)
            if (found) return found
          }
        }
        return null
      }
      return findPath(this.treeData, domainId, '') || (this.selectedDomain ? this.selectedDomain.name : '')
    },
    /**
     * 弹层统一挂到 document.body（2026-11-17）。
     *
     * <p>内网以微前端方式集成时，全局 getPopupContainer 曾把弹层挂到 node.parentNode，
     * popconfirm 因此落进 a-table 的滚动容器内部，被祖先的 overflow 裁剪 ——
     * z-index 无法突破祖先的绘制裁剪，表现为「确认框卡在报表区域里」。</p>
     *
     * <p>本方法供页内弹层显式指定挂载点，与 App.vue 中 formatPop 恒返回 body 保持一致。</p>
     */
    popupToBody() {
      return document.body
    },

    /**
     * 单张表移出架构
     */
    async handleUnbindTable(record) {
      try {
        await put('/table-meta/' + record.id, {
          ...record,
          domainId: null,
          domainName: null,
          domainCode: null
        })
        // 打标接力链：移出数据架构后清除 domainPath 标签
        await tableMetaService.updateLabels(record.id, {
          domainId: null,
          domainPath: ''
        }).catch(() => {})
        this.$message.success('已移出该数据架构')
      } catch (e) {
        // 请求层已提示错误：不伪造成功，也不在本地改写行数据（否则刷新后会"复活"）
        return
      }
      this.loadDomainTables(this.selectedDomain.id)
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

/* 节点类型下拉的层级标识（L1/L2/L3/L4） */
.node-type-level {
  color: #bfbfbf;
  font-size: 12px;
}

.business-domain-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: @bg-color-page;
  padding: @space-lg;
}

.content-body {
  flex: 1;
  display: flex;
  gap: @space-lg;
  min-height: 0;
}

.domain-tree-panel,
.domain-detail-panel {
  background: @bg-color;
  border-radius: @card-radius;
  box-shadow: @shadow-sm;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid @border-color;
}

.domain-tree-panel {
  width: 300px;
  flex-shrink: 0;
}

.domain-detail-panel {
  flex: 1;
  min-width: 0;
}

.panel-header {
  padding: 14px 16px;
  border-bottom: 1px solid @border-color-split;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;

  .panel-title {
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @text-color;
    padding-left: @space-sm;
    border-left: 3px solid @brand-primary;
    letter-spacing: @letter-spacing-h2;
  }

  .panel-actions {
    display: flex;
    align-items: center;
  }
}

.tree-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: @space-md;
}

.tree-node-title {
  display: inline-flex;
  align-items: center;
  gap: @space-sm;

  .tree-icon {
    font-size: 14px;
    color: @brand-primary;
  }
}

.tree-node-tag {
  font-size: 11px;
  line-height: 16px;
  padding: 0 6px;
  margin-left: 2px;
}

.detail-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: @space-xl @space-2xl;
}

/* a-spin 包裹层要把高度透传给 .detail-content：
   否则 .detail-content 的 flex:1 + overflow-y:auto 不生效，
   Tab 内容会被 .domain-detail-panel 的 overflow:hidden 直接裁掉
   （表现为「关联数据资产」列表底部、分页按钮看不到且无法滚动） */
.domain-detail-panel > .ant-spin-nested-loading,
.domain-detail-panel > .ant-spin-nested-loading > .ant-spin-container {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* 关联数据资产：独立分页条吸底，列表滚动时始终可见 */
.domain-asset-pager {
  position: sticky;
  bottom: 0;
  z-index: 2;
  margin-top: 12px;
  padding: 8px 0;
  background: #fff;
  text-align: right;
}


/* ===== 新增/编辑数据架构弹窗：随视口高度自适应，底部按钮始终可见 ===== */
.domain-form-modal {
  .ant-modal {
    top: 24px;
    padding-bottom: 24px;
  }
  .ant-modal-content {
    display: flex;
    flex-direction: column;
    max-height: calc(100vh - 88px);
  }
  .ant-modal-header,
  .ant-modal-footer {
    flex: 0 0 auto;
  }
  /* 表单区域自适应高度并内部滚动，footer 不会被顶出视口 */
  .ant-modal-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
  }
}

/* 基本信息/编辑弹窗内的「权责划分」分隔标题 */
.detail-divider {
  margin: 4px 0 16px;
  font-size: 13px;
  color: #595959;
}

.detail-section {
  margin-bottom: @space-2xl;

  &:last-child {
    margin-bottom: 0;
  }
}

.section-title {
  font-size: @font-size-h3;
  font-weight: @font-weight-semibold;
  color: @text-color;
  margin: 0 0 @space-md 0;
  padding-left: @space-sm;
  border-left: 3px solid @brand-primary;
}

.section-count {
  font-size: @font-size-body;
  color: @text-color-muted;
}

.empty-detail {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ====== 关联数据资产样式 ====== */
.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  background: linear-gradient(135deg, #f0f5ff 0%, #e6f7ff 100%);
  border: 1px solid #d6e4ff;
  border-radius: 8px;
  padding: 16px 20px;
  text-align: center;

  .stat-value {
    font-size: 28px;
    font-weight: 600;
    color: #1890ff;
    line-height: 1.2;
    margin-bottom: 6px;
  }

  .stat-label {
    font-size: 13px;
    color: #8c8c8c;
  }
}

.table-toolbar {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.bind-table-tip {
  background: #e6f7ff;
  border: 1px solid #91d5ff;
  border-radius: 4px;
  padding: 10px 12px;
  font-size: 13px;
  color: #0050b3;
}

/* ===== 批量绑定表弹窗：随视口高度自适应，底部「确定绑定」始终可见 ===== */
.bind-table-modal {
  .ant-modal {
    top: 24px;
    padding-bottom: 24px;
  }
  .ant-modal-content {
    display: flex;
    flex-direction: column;
    max-height: calc(100vh - 88px);
  }
  .ant-modal-header,
  .ant-modal-footer {
    flex: 0 0 auto;
  }
  .ant-modal-body {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    /* 视口极小时退化为弹窗体内部滚动，footer 仍固定可见 */
    overflow-y: auto;
  }
  /* 提示条/搜索框/统计行保持原高，不被压缩 */
  .ant-modal-body > .bind-table-tip,
  .ant-modal-body > .ant-input-search,
  .ant-modal-body > .bind-tree-summary {
    flex: 0 0 auto;
  }
  /* a-spin 的包裹层把剩余高度继续往下传 */
  .ant-modal-body > .ant-spin-nested-loading,
  .ant-modal-body > .ant-spin-nested-loading > .ant-spin-container {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  /* 树区域吃满剩余高度并内部滚动，不再固定 380px 把 footer 顶出屏幕 */
  .bind-tree-wrapper {
    flex: 1 1 auto;
    min-height: 80px;
    max-height: none;
    overflow: auto;
  }
}

/* 矮屏压缩内边距与提示条，尽量把高度让给表清单 */
@media (max-height: 560px) {
  .bind-table-modal {
    .ant-modal-body {
      padding: 12px 16px;
    }
    .bind-table-tip {
      padding: 6px 10px;
      font-size: 12px;
      line-height: 18px;
    }
  }
}

/* ===== 批量绑定表：表空间 → 表 树 ===== */
.bind-tree-summary {
  font-size: 12px;
  color: #8c8c8c;
  margin-bottom: 8px;
}
.bind-tree-summary b {
  color: #1890ff;
}
.bind-tree-wrapper {
  max-height: 380px;
  overflow: auto;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  padding: 8px;
}
.bind-ts-node {
  font-size: 13px;
  color: #333;
  font-weight: 600;
}
.bind-ts-count {
  font-weight: 400;
  font-size: 12px;
  color: #8c8c8c;
}
.bind-table-node {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.bind-tb-name {
  font-family: 'SF Mono', 'Consolas', monospace;
  font-size: 12px;
  color: #1a1a1a;
}
.bind-tb-cn {
  font-size: 12px;
  color: #8c8c8c;
}

::v-deep .ant-tabs-bar {
  margin-bottom: 20px;
}

::v-deep .ant-tree {
  background: transparent;
}
</style>
