<template>
  <div class="standard-binding-page">
    <a-row :gutter="16" class="binding-layout">
      <!-- 左侧：标准目录 / 条目树（2026-09-12 重构：目录→子目录→条目，取代原「按标准类型分组」+ 独立目录下拉） -->
      <a-col :span="6" class="left-panel">
        <a-card title="标准目录 / 条目" :bordered="false" size="small">
          <a-input-search
            slot="extra"
            v-model="itemSearch"
            placeholder="搜索条目..."
            style="width: 140px;"
            @search="fetchStandardItems"
          />
          <div class="item-tree">
            <a-spin :spinning="itemLoading">
              <a-tree
                v-if="itemTreeData && itemTreeData.length > 0"
                :tree-data="itemTreeData"
                :expanded-keys="expandedTreeKeys"
                :selected-keys="selectedItemKeys"
                @select="onItemSelect"
                @expand="onTreeExpand"
                show-line
              >
                <template slot="title" slot-scope="{ name, standardType, count, isLeaf, itemData, isCatalog }">
                  <span class="item-node">
                    <a-icon v-if="isCatalog" type="folder" class="item-folder-icon" />
                    <span class="item-name" :title="name">{{ name }}</span>
                    <template v-if="isLeaf || itemData">
                      <a-tag :color="typeColor(standardType)" class="item-type-tag">
                        {{ typeLabel(standardType) || '其他' }}
                      </a-tag>
                    </template>
                    <template v-else>
                      <span v-if="count !== undefined" class="item-count">({{ count }})</span>
                    </template>
                  </span>
                </template>
              </a-tree>
              <a-empty v-else description="暂无标准目录或条目" />
            </a-spin>
          </div>
        </a-card>
      </a-col>

      <!-- 右侧：绑定矩阵 & 表选择器 -->
      <a-col :span="18" class="right-panel">
        <a-card :bordered="false" size="small" class="binding-card">
          <!-- 2026-09-12 新增：绑定流程引导。
               原先页面无任何提示，用户看不出"如何新增绑定关系"。 -->
          <a-alert type="info" show-icon class="binding-guide">
            <template slot="message">
              <div>
                <b>从零建绑定</b>：点上方<b>「新建绑定」</b> → 依次选 <b>标准条目 → 表空间 → 表 → 字段（可多选）</b>，一次完成。
              </div>
              <div>
                <b>按已选标准套用</b>：在左侧树里选中<b>标准条目</b> → 下方表格中点<b>列标签</b>、行内<b>「绑定本表」</b>（选字段）或<b>「整表绑定」</b>（整表未绑定列）。
              </div>
            </template>
          </a-alert>

          <!-- 工具栏 -->
          <div class="binding-toolbar">
            <a-space>
              <!-- 2026-09-12：主入口 —— 自带条目选择的「新建绑定」，不再要求先在左树点选条目 -->
              <a-button type="primary" @click="openNewBindModal">
                <a-icon type="plus" /> 新建绑定
              </a-button>
              <span class="current-scope">
                当前范围：<b>{{ currentScopeText }}</b>
              </span>
              <!-- 2026-09-12 变更：
                   ① 删除原工具栏「批量绑定」按钮 —— 它与行内「整表绑定」重复，且实测为**死按钮**
                      （弹窗数据 batchBindTableData 只由 batchBindTable 填充，直接点它打开的是空弹窗）；
                   ② 原「刷新表列表」与「刷新绑定」合并为一个「刷新」—— fetchAllBindings() 内部
                      已同时刷新绑定台账与「按表管理」当前页，分两个按钮只会让人不知道点哪个。 -->
              <a-button @click="refreshAll" :loading="bindingLoading">
                <a-icon type="sync" /> 刷新
              </a-button>
              <a-button
                type="primary"
                danger
                :disabled="uncheckedBindings.length === 0"
                :loading="checking"
                @click="runCheck"
              >
                <a-icon type="audit" />
                执行落标检查 ({{ uncheckedBindings.length }})
              </a-button>
            </a-space>
            <div class="stat-bar">
              <span class="stat-item stat-ok">
                <a-badge status="success" text="合规: " /> {{ complianceStats.compliant || 0 }}
              </span>
              <span class="stat-item stat-fail">
                <a-badge status="error" text="不合规: " /> {{ complianceStats.nonCompliant || 0 }}
              </span>
              <span class="stat-item stat-total">
                总计: {{ complianceStats.total || 0 }}
              </span>
            </div>
          </div>

          <!-- 表格/列绑定矩阵 -->
          <a-tabs v-model="activeTab" @change="onTabChange" class="binding-tabs">
            <!-- Tab 1: 按表视图 -->
            <a-tab-pane key="table" tab="按表管理">
              <div class="table-filter-bar">
                <a-space>
                  <a-select
                    v-model="tableFilter.tablespace"
                    placeholder="选择表空间"
                    style="width: 180px;"
                    allowClear
                    @change="onTableFilterChange"
                  >
                    <a-select-option
                      v-for="ts in tablespaceList"
                      :key="ts"
                      :value="ts"
                    >{{ ts }}</a-select-option>
                  </a-select>
                  <a-input-search
                    v-model="tableFilter.keyword"
                    placeholder="搜索表名"
                    style="width: 240px;"
                    allowClear
                    @search="onTableFilterChange"
                  />
                  <span class="filter-count">共 {{ tablePagination.total }} 张表</span>
                </a-space>
              </div>
              <a-table
                :columns="tableColumns"
                :data-source="tableList"
                :pagination="tablePagination"
                :loading="tableLoading"
                :row-key="tableRowKey"
                size="middle"
                bordered
                @change="onTablePageChange"
              >
                <template slot="tableName" slot-scope="name, record">
                  <span class="table-name">{{ name }}</span>
                </template>
                <template slot="columns" slot-scope="columns, record">
                  <a-tag v-for="col in (columns || [])" :key="col.columnName"
                         :color="bindingTagColor(col)"
                         :title="bindingTitle(col)"
                         :class="{ 'column-highlight': isHighlightedColumn(record, col) }"
                         style="margin: 2px; cursor: pointer;"
                         @click="toggleColumnBinding(record, col)">
                    {{ col.columnName }}
                  </a-tag>
                  <span v-if="!columns || columns.length === 0" class="no-column-tip">该表无字段</span>
                </template>
                <template slot="actions" slot-scope="_, record">
                  <!-- 2026-09-12：把左侧选中的标准批量套用到本表（与工具栏「新建绑定」区分：后者自带条目选择） -->
                  <a-button size="small" type="link" @click="openBindModal(record)">
                    <a-icon type="plus" /> 绑定本表
                  </a-button>
                  <a-button size="small" type="link" @click="batchBindTable(record)">
                    <a-icon type="link" /> 整表绑定
                  </a-button>
                </template>
              </a-table>
            </a-tab-pane>

            <!-- Tab 2: 绑定列表 -->
            <a-tab-pane key="binding" tab="绑定列表">
              <a-table
                :columns="bindingColumns"
                :data-source="bindingList"
                :pagination="{ pageSize: 15 }"
                :loading="bindingLoading"
                :row-key="'id'"
                size="middle"
                bordered
                :scroll="{ x: 1000 }"
              >
                <template slot="anchorKey" slot-scope="text">
                  <span style="font-family: monospace; font-size: 12px;">{{ text || '-' }}</span>
                </template>
                <template slot="isCompliant" slot-scope="val">
                  <a-tag :color="val === 1 ? 'green' : ((val === null || val === 0) ? 'gold' : 'red')">
                    {{ val === 1 ? '合规' : ((val === null || val === 0) ? '待检查' : '不合规') }}
                  </a-tag>
                </template>
                <template slot="checkResult" slot-scope="text">
                  <a-tooltip :title="text || '暂无检查结果'" placement="topLeft">
                    <span class="check-result-text">{{ truncate(text, 40) }}</span>
                  </a-tooltip>
                </template>
                <template slot="actions" slot-scope="_, record">
                  <a-space>
                    <a-button size="small" type="link" @click="runSingleCheck(record)">
                      <a-icon type="audit" /> 检查
                    </a-button>
                    <a-popconfirm title="确认解绑？" @confirm="unbind(record)">
                      <a-button size="small" type="link" danger>
                        <a-icon type="disconnect" /> 解绑
                      </a-button>
                    </a-popconfirm>
                  </a-space>
                </template>
              </a-table>
            </a-tab-pane>
          </a-tabs>
        </a-card>
      </a-col>
    </a-row>

    <!-- 整表绑定弹窗（唯一入口：行内「整表绑定」）
         2026-09-12：原工具栏「批量绑定」按钮已删除 —— 它与此处重复，且直接点击时弹窗为空（死按钮）。
         弹窗内容由 batchBindTable(record) 填充：该表全部未绑定列、默认全选。 -->
    <a-modal
      v-model="showBatchBindModal"
      :title="'整表绑定：' + (batchBindTableName || '') + ' → ' + (selectedItemName || '（未选择标准条目）')"
      :mask-closable="false"
      width="720px"
      @ok="submitBatchBind"
      @cancel="showBatchBindModal = false"
    >
      <a-alert
        v-if="!selectedItemId"
        type="warning" show-icon style="margin-bottom: 12px"
        message="请先在左侧「标准条目」中选择一条标准，再使用行内「整表绑定」"
      />
      <a-table
        :columns="batchBindColumns"
        :data-source="batchBindTableData"
        :row-selection="batchBindRowSelection"
        size="small"
        :pagination="false"
        :scroll="{ y: 360 }"
        :row-key="(record, index) => index"
      >
        <template slot="columnName" slot-scope="name">
          <a-tag>{{ name }}</a-tag>
        </template>
      </a-table>
    </a-modal>

    <!-- 2026-09-12 新增：「新增绑定」弹窗 —— 勾选本表要绑定的列 -->
    <a-modal
      v-model="bindModalVisible"
      :title="bindModalTitle"
      :mask-closable="false"
      width="640px"
      ok-text="确认绑定"
      @ok="submitBindModal"
      @cancel="bindModalVisible = false"
    >
      <a-alert
        v-if="!selectedItemId"
        type="warning" show-icon style="margin-bottom: 12px"
        message="请先在左侧「标准条目」中选择一条标准，再选择要绑定的列"
      />
      <div v-else class="bind-modal-tip">
        将下列选中的列绑定到标准条目：<b>{{ selectedItemName }}</b>
      </div>
      <a-table
        :columns="bindModalColumns"
        :data-source="bindModalRows"
        :row-selection="bindModalRowSelection"
        size="small"
        :pagination="false"
        :scroll="{ y: 320 }"
        row-key="columnName"
      >
        <template slot="colName" slot-scope="name">
          <a-tag>{{ name }}</a-tag>
        </template>
      </a-table>
    </a-modal>

    <!-- 2026-09-12 新增：「新建绑定」弹窗 —— 自带标准条目选择，不依赖左树选中状态。
         目的：把「① 选标准条目 → ② 选表空间 → ③ 选表 → ④ 选字段」做成一个完整入口。 -->
    <a-modal
      v-model="newBindVisible"
      title="新建绑定关系"
      :mask-closable="false"
      width="760px"
      ok-text="确认绑定"
      :ok-button-props="{ props: { disabled: !canSubmitNewBind, loading: newBindSubmitting } }"
      @ok="submitNewBind"
      @cancel="newBindVisible = false"
    >
      <div class="step-row">
        <span class="step-label"><i>1</i>标准条目</span>
        <a-select
          v-model="newBind.itemId"
          show-search
          option-filter-prop="children"
          placeholder="按目录分组，选择一条标准条目"
          style="width: 100%;"
        >
          <a-select-opt-group
            v-for="g in newBindItemGroups"
            :key="g.catalogId"
            :label="g.catalogName"
          >
            <a-select-option v-for="it in g.items" :key="it.id" :value="it.id">
              {{ it.itemName }}（{{ typeLabel(it.standardType) }}）
            </a-select-option>
          </a-select-opt-group>
        </a-select>
      </div>

      <div class="step-row">
        <span class="step-label"><i>2</i>表空间</span>
        <a-select
          v-model="newBind.tablespace"
          placeholder="选择表空间"
          style="width: 100%;"
          @change="onNewBindTablespaceChange"
        >
          <a-select-option v-for="ts in tablespaceList" :key="ts" :value="ts">{{ ts }}</a-select-option>
        </a-select>
      </div>

      <div class="step-row">
        <span class="step-label"><i>3</i>数据表</span>
        <div style="width: 100%;">
          <a-select
            v-model="newBind.tableName"
            show-search
            :filter-option="false"
            :not-found-content="newBindTableLoading ? undefined : '无匹配表'"
            :placeholder="newBind.tablespace ? '输入表名搜索后选择' : '请先选择表空间'"
            style="width: 100%;"
            :disabled="!newBind.tablespace"
            @search="onNewBindTableSearch"
            @change="onNewBindTableChange"
          >
            <a-select-option v-for="t in newBindTableOptions" :key="t.tableName" :value="t.tableName">
              {{ t.tableName }}
            </a-select-option>
          </a-select>
          <span v-if="newBindTableTotal > newBindTableOptions.length" class="step-hint">
            仅列出前 {{ newBindTableOptions.length }} 张（该表空间共 {{ newBindTableTotal }} 张），可输入表名缩小范围
          </span>
        </div>
      </div>

      <div class="step-row step-row-columns">
        <span class="step-label"><i>4</i>字段</span>
        <div class="step-columns">
          <a-spin :spinning="newBindColLoading">
            <div v-if="!newBind.tableName" class="step-hint">请先选择数据表</div>
            <div v-else-if="newBindColumns.length === 0" class="step-hint">该表没有用户字段</div>
            <template v-else>
              <a-checkbox-group v-model="newBind.columnNames" style="width: 100%;">
                <a-row :gutter="8">
                  <a-col :span="8" v-for="c in newBindColumns" :key="c.columnName" class="col-item">
                    <a-checkbox :value="c.columnName">{{ c.columnName }}</a-checkbox>
                    <a-tag v-if="c.bindingId" color="orange" class="col-bound-tag" :title="'已绑定：' + (c.itemName || '')">
                      已绑定
                    </a-tag>
                  </a-col>
                </a-row>
              </a-checkbox-group>
              <div class="step-actions">
                <a-button size="small" type="link" @click="selectFreeColumns">全选未绑定</a-button>
                <a-button size="small" type="link" @click="newBind.columnNames = []">清空</a-button>
                <span class="step-hint">已选 {{ newBind.columnNames.length }} 个字段</span>
              </div>
            </template>
          </a-spin>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script>
import { STANDARD } from '../data/standardService'

export default {
  name: 'StandardBinding',
  components: {},
  data() {
    return {
      // 标准条目
      itemSearch: '',
      itemTreeData: [],
      itemLoading: false,
      expandedTreeKeys: [],
      selectedItemKeys: [],
      selectedItemId: null,
      selectedItemName: '',
      // 目录
      catalogList: [],
      catalogTree: [],
      selectedCatalogId: null,
      // 表/列
      tableList: [],
      tableLoading: false,
      activeTab: 'table',
      // keep-alive 首屏脏标记：为 true 时 activated 跳过重复全量加载（页面内交互会自行刷新所需数据）
      hasLoadedOnce: false,
      // 绑定
      bindingList: [],
      bindingLoading: false,
      bindingColumns: [
        { title: '表名', dataIndex: 'TABLE_NAME', width: 160 },
        { title: '列名', dataIndex: 'COLUMN_NAME', width: 140 },
        { title: '字段锚点', dataIndex: 'ANCHOR_KEY', key: 'ANCHOR_KEY', width: 220, scopedSlots: { customRender: 'anchorKey' } },
        { title: '标准条目', dataIndex: 'ITEM_NAME', width: 150 },
        { title: '标准类型', dataIndex: 'STANDARD_TYPE', width: 100 },
        { title: '合规状态', dataIndex: 'IS_COMPLIANT', scopedSlots: { customRender: 'isCompliant' }, width: 100 },
        { title: '检查结果', dataIndex: 'CHECK_RESULT', scopedSlots: { customRender: 'checkResult' }, ellipsis: true },
        { title: '操作', dataIndex: 'actions', scopedSlots: { customRender: 'actions' }, width: 180, fixed: 'right' }
      ],
      tableColumns: [
        { title: '表空间', dataIndex: 'tablespace', width: 120 },
        { title: '表名', dataIndex: 'tableName', scopedSlots: { customRender: 'tableName' }, width: 200 },
        { title: '列（含未绑定，点击即绑定/解绑）', dataIndex: 'columns', scopedSlots: { customRender: 'columns' } },
        { title: '操作', dataIndex: 'actions', scopedSlots: { customRender: 'actions' }, width: 190 }
      ],
      // 服务端分页（2026-09-12：原为前端分页 + 只取 50 张表）
      tablePagination: {
        current: 1,
        pageSize: 10,
        total: 0,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50', '100'],
        showTotal: (t) => '共 ' + t + ' 张表'
      },
      checking: false,
      complianceStats: { compliant: 0, nonCompliant: 0, total: 0 },
      _allBindings: [],
      _allTableList: [],
      _allItems: [],
      // 当前选中条目已绑定的列（tableName|columnName → true），用于联动高亮
      highlightedColumnKeys: {},
      // 表筛选
      tablespaceList: [],
      tableFilter: {
        tablespace: '',
        keyword: ''
      },
      // 整表绑定弹窗（唯一入口：行内「整表绑定」）
      showBatchBindModal: false,
      batchBindTableName: '',
      batchBindTableData: [],
      batchBindRowSelection: {
        // 说明：antd-vue 1.7.8 的 SelectionBox 只在 type === 'radio' 时渲染单选，
        // 不写 type 默认就是 checkbox 多选（已实测：20 行渲染 20 个 checkbox、0 个 radio）。
        selectedRowKeys: [],
        onChange: (keys) => { this.batchBindRowSelection.selectedRowKeys = keys }
      },
      batchBindColumns: [
        { title: '表名', dataIndex: 'tableName' },
        { title: '列名', dataIndex: 'columnName', scopedSlots: { customRender: 'columnName' } },
        { title: '数据类型', dataIndex: 'dataType', width: 100 }
      ],
      // ===== 新增绑定弹窗（2026-09-12）=====
      bindModalVisible: false,
      bindModalTableName: '',
      bindModalRows: [],
      bindModalRowSelection: {
        // type: 'checkbox' —— antd 默认是 radio（单选），此处需要一次勾选多列
        type: 'checkbox',
        selectedRowKeys: [],
        onChange: (keys) => { this.bindModalRowSelection.selectedRowKeys = keys }
      },
      bindModalColumns: [
        { title: '列名', dataIndex: 'columnName', scopedSlots: { customRender: 'colName' } },
        { title: '数据类型', dataIndex: 'dataType', width: 120 }
      ],
      // ===== 「新建绑定」弹窗（2026-09-12）—— 自带条目选择，不依赖左树 =====
      newBindVisible: false,
      newBindSubmitting: false,
      newBind: {
        itemId: null,
        tablespace: '',
        tableName: undefined,
        columnNames: []
      },
      newBindItemGroups: [],
      newBindTableOptions: [],
      newBindTableTotal: 0,
      newBindTableLoading: false,
      newBindTableKeyword: '',
      newBindColumns: [],
      newBindColLoading: false
    }
  },
  computed: {
    /** 新增绑定弹窗标题（2026-09-12） */
    bindModalTitle() {
      const item = this.selectedItemName || '（未选择标准条目）'
      return '新增绑定：' + (this.bindModalTableName || '') + ' → ' + item
    },
    uncheckedBindings() {
      return this.bindingList.filter(b => b.IS_COMPLIANT === null || b.IS_COMPLIANT === undefined || b.IS_COMPLIANT === 0)
    },
    /** 工具栏「当前范围」：条目优先，其次目录，都没有则全部 */
    currentScopeText() {
      if (this.selectedItemId) {
        return '标准条目「' + this.selectedItemName + '」'
      }
      const cat = this.findCatalogById(this.catalogTree, this.selectedCatalogId)
      if (cat) {
        return '标准目录「' + cat.catalogName + '」（含子目录）'
      }
      return '全部目录'
    },
    /** 「新建绑定」四项都齐了才允许提交 */
    canSubmitNewBind() {
      return !!(this.newBind.itemId && this.newBind.tablespace && this.newBind.tableName &&
        this.newBind.columnNames && this.newBind.columnNames.length > 0)
    }
  },
  mounted() {
    this.loadTreeAndScope()
  },
  // keep-alive 激活时重新加载数据：首屏已加载过则跳过，避免每次切回都全量重跑 6 个请求
  activated() {
    if (this.hasLoadedOnce) return
    this.loadTreeAndScope()
  },
  methods: {
    // ========== 标准目录 / 条目树（2026-09-12 重构：目录→子目录→条目）==========
    /**
     * 加载左树 + 默认范围 + 表空间/表清单。
     * 目录树与条目一次拉全（显式放大 pageSize，避免后端默认 20 的静默截断）。
     */
    async loadTreeAndScope() {
      this.itemLoading = true
      try {
        // 目录树/条目、表空间、绑定台账 三者无数据依赖 → 并行（原为 4 段串行 await）
        // 注：/tables/page 由 fetchAllBindings 内部按需调用，此处不再重复调用（原第 4 段为重复请求）
        await Promise.all([
          this.loadCatalogsAndItems(),
          this.loadTablespaces(),
          this.fetchAllBindings()
        ])
        this.hasLoadedOnce = true
      } catch (err) {
        this.$message.error('加载标准目录失败')
      } finally {
        this.itemLoading = false
      }
    },

    async loadCatalogsAndItems() {
      const tree = await STANDARD.getCatalogTree()
      this.catalogTree = Array.isArray(tree) ? tree : ((tree && tree.data) || [])
      this.catalogList = this.flattenCatalogs(this.catalogTree)

      const res = await STANDARD.listAllItems(null)
      this._allItems = res.data || []

      this.itemTreeData = this.buildItemTree(this.catalogTree, this._allItems, this.itemSearch)
      this.expandedTreeKeys = this.collectCatalogKeys(this.itemTreeData)
      this.newBindItemGroups = this.buildItemGroups(this.catalogTree, this._allItems)
    },

    flattenCatalogs(nodes, out) {
      const acc = out || []
      ;(nodes || []).forEach(n => {
        acc.push(n)
        if (n.children && n.children.length) {
          this.flattenCatalogs(n.children, acc)
        }
      })
      return acc
    },

    collectCatalogKeys(nodes, out) {
      const acc = out || []
      ;(nodes || []).forEach(n => {
        if (n.isCatalog) acc.push(n.key)
        if (n.children && n.children.length) {
          this.collectCatalogKeys(n.children, acc)
        }
      })
      return acc
    },

    findCatalogById(nodes, id) {
      if (id === null || id === undefined || id === '') return null
      const list = (this.catalogList && this.catalogList.length) ? this.catalogList : this.flattenCatalogs(nodes)
      return list.find(c => String(c.id) === String(id)) || null
    },

    /**
     * 组装「目录 → 子目录 → 条目」树。
     * 目录节点的 count = 该目录及其所有子孙目录下的条目数（递归累加）。
     */
    buildItemTree(catalogs, items, keyword) {
      const kw = (keyword || '').trim().toLowerCase()
      const byCatalog = {}
      ;(items || []).forEach(it => {
        if (it.catalogId === null || it.catalogId === undefined) return
        if (kw) {
          const hay = (String(it.itemName || '') + ' ' + String(it.itemCode || '')).toLowerCase()
          if (!hay.includes(kw)) return
        }
        const k = String(it.catalogId)
        if (!byCatalog[k]) byCatalog[k] = []
        byCatalog[k].push(it)
      })

      const build = (nodes) => {
        const out = []
        let count = 0
        ;(nodes || []).forEach(cat => {
          const sub = build(cat.children)
          const own = (byCatalog[String(cat.id)] || []).map(it => ({
            key: 'item_' + it.id,
            name: it.itemName,
            standardType: it.standardType,
            itemData: it,
            isLeaf: true,
            scopedSlots: { title: 'title' }
          }))
          const total = sub.count + own.length
          count += total
          out.push({
            key: 'cat_' + cat.id,
            name: cat.catalogName,
            catalogId: cat.id,
            isCatalog: true,
            count: total,
            scopedSlots: { title: 'title' },
            children: sub.nodes.concat(own)
          })
        })
        return { nodes: out, count }
      }

      return build(catalogs).nodes
    },

    /** 「新建绑定」弹窗的条目下拉：按目录分组的 option group */
    buildItemGroups(catalogs, items) {
      const byCatalog = {}
      ;(items || []).forEach(it => {
        const k = String(it.catalogId)
        if (!byCatalog[k]) byCatalog[k] = []
        byCatalog[k].push(it)
      })
      return this.flattenCatalogs(catalogs)
        .filter(c => (byCatalog[String(c.id)] || []).length > 0)
        .map(c => ({ catalogId: c.id, catalogName: c.catalogName, items: byCatalog[String(c.id)] }))
    },

    /** 左树搜索：按关键字在客户端重建树（数据已全量在内存） */
    fetchStandardItems() {
      this.itemTreeData = this.buildItemTree(this.catalogTree, this._allItems || [], this.itemSearch)
      this.expandedTreeKeys = this.collectCatalogKeys(this.itemTreeData)
    },

    onItemSelect(selectedKeys, { node }) {
      this.selectedItemKeys = selectedKeys || []
      const key = (selectedKeys && selectedKeys[0]) || ''

      // 取消选择（点已选节点或空白）：清空条目与高亮，目录范围也复位为「全部」
      if (!key) {
        this.selectedItemId = null
        this.selectedItemName = ''
        this.highlightedColumnKeys = {}
        this.selectedCatalogId = null
        this.fetchAllBindings()
        this.loadTablesPage(1)
        return
      }

      // 选中「目录」节点：按其过滤右侧范围（目录可含子目录，由后端按 catalogId 关联）
      if (String(key).indexOf('cat_') === 0) {
        const dataRef = node && (node.dataRef || node.data || node.$props)
        const cid = (dataRef && dataRef.catalogId) || this.findCatalogIdByKey(key)
        this.selectedItemId = null
        this.selectedItemName = ''
        this.highlightedColumnKeys = {}
        this.selectedCatalogId = cid
        this.fetchAllBindings()
        this.loadTablesPage(1)
        return
      }

      // 选中「条目」节点：把范围收敛到该条目所属目录，并高亮它已绑定的列
      const itemData = this.findItemDataByKey(this.itemTreeData, key)
      if (itemData) {
        this.selectedItemId = itemData.id
        this.selectedItemName = itemData.itemName
        if (itemData.catalogId !== null && itemData.catalogId !== undefined) {
          this.selectedCatalogId = itemData.catalogId
        }
        this.fetchBindingsByItem(itemData.id)
        this.loadTablesPage(1)
      }
    },

    findCatalogIdByKey(key) {
      const cat = this.findCatalogById(this.catalogTree, String(key).replace('cat_', ''))
      return cat ? cat.id : null
    },

    findItemDataByKey(nodes, key) {
      if (!nodes) return null
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        if (n.key === key && n.itemData) return n.itemData
        if (n.children) {
          const found = this.findItemDataByKey(n.children, key)
          if (found) return found
        }
      }
      return null
    },

    filterBindingsByItemMock(itemId) {
      const filtered = this._allBindings.filter(b => b.itemId === itemId)
      this.bindingList = filtered.length > 0 ? JSON.parse(JSON.stringify(filtered)) : JSON.parse(JSON.stringify(this._allBindings))
      this.computeStats()
      this.tableList = JSON.parse(JSON.stringify(this._allTableList)).map(t => {
        t.columns = (t.columns || []).map(col => {
          const match = this.bindingList.find(b => b.tableName === t.tableName && b.columnName === col.columnName)
          if (match) {
            col.bindingId = match.id
            col.isCompliant = match.isCompliant
          } else {
            col.bindingId = null
            col.isCompliant = null
          }
          return col
        })
        return t
      })
    },

    onTreeExpand(expandedKeys) {
      this.expandedTreeKeys = expandedKeys
    },

    // ========== 表空间 / 表（服务端筛选 + 分页，2026-09-12 改造）==========
    async loadTablespaces() {
      try {
        const res = await STANDARD.listTablespaces()
        this.tablespaceList = res.data || []
      } catch (err) {
        this.tablespaceList = []
      }
    },

    /**
     * 加载「按表管理」当前页。
     * 原实现复用 /tables/list（SQL 带 ROWNUM<=50），治理边界内 685 张表只能看到 50 张，
     * 且 CPS_MDS 的 329 张全部不可见；现改为 /tables/page 服务端筛选 + 分页。
     */
    async loadTablesPage(pageNum) {
      this.tableLoading = true
      try {
        const page = pageNum || this.tablePagination.current || 1
        const res = await STANDARD.listTablesPage({
          catalogId: this.selectedCatalogId,
          tablespace: this.tableFilter.tablespace || '',
          keyword: this.tableFilter.keyword || '',
          pageNum: page,
          pageSize: this.tablePagination.pageSize,
          // 「按表管理」tab 确实需要列信息（toggleColumnBinding 依赖 record.columns），显式声明；
          // 配合 standardService 把全局默认改为 false，让"不传=不要列"成为安全默认，避免误触发 N+1
          withColumns: true
        })
        this.tableList = res.data || []
        this.tablePagination.current = page
        this.tablePagination.total = res.total || 0
        // 当前页为空但总数不为 0（例如筛选后页码越界）→ 退回第一页
        if (this.tableList.length === 0 && this.tablePagination.total > 0 && page > 1) {
          await this.loadTablesPage(1)
        }
      } catch (err) {
        this.$message.error('加载表列表失败')
      } finally {
        this.tableLoading = false
      }
    },

    /**
     * 工具栏「刷新」：一次刷新绑定台账 + 「按表管理」当前页。
     * 原「刷新表列表」与「刷新绑定」两个按钮合并 —— fetchAllBindings() 内部已同时刷新两者。
     */
    refreshAll() {
      this.fetchAllBindings()
    },

    /** a-table row-key：同名表可能存在于不同表空间，必须带表空间 */
    tableRowKey(record) {
      return (record.tablespace || '') + '|' + (record.tableName || '')
    },

    onTableFilterChange() {
      // 表空间 / 关键字变化 → 回到第一页并重新查询
      this.loadTablesPage(1)
    },

    onTablePageChange(pagination) {
      this.tablePagination.pageSize = pagination.pageSize
      this.loadTablesPage(pagination.current)
    },

    toggleColumnBinding(record, col) {
      if (col.bindingId) {
        // 已有绑定 → 解绑
        this.$confirm({
          title: '解绑确认',
          content: `确定要将标准条目从 ${record.tableName}.${col.columnName} 解绑吗？`,
          onOk: () => this.unbindById(col.bindingId)
        })
      } else if (this.selectedItemId) {
        // 新建绑定
        this.createBinding(record, col)
      } else {
        this.$message.warning('请先在左侧选择一个标准条目')
      }
    },

    async createBinding(record, col) {
      try {
        await STANDARD.createBinding({
          itemId: this.selectedItemId,
          tableName: record.tableName,
          columnName: col.columnName,
          tablespaceName: record.tablespace || ''
        })
        this.$message.success('绑定成功')
        this.fetchBindingsByItem(this.selectedItemId)
        this.loadTablesPage()
      } catch (err) {
        // HTTP 错误（含同类标准冲突 400）已由 request.js 拦截器统一提示，此处仅兜底非 HTTP 错误
        if (!err || !err.response) {
          this.$message.error('绑定失败：' + ((err && err.message) || ''))
        }
      }
    },

    /**
     * 新增绑定：打开弹窗，勾选本表要绑定的列（2026-09-12 新增）
     * 原先只有「点列标签」「整表绑定」两种隐式入口，页面上看不到"新增绑定"的操作位。
     */
    openBindModal(record) {
      this.bindModalTableName = record.tableName
      const cols = (record.columns || []).filter(c => !c.bindingId)
      if (cols.length === 0) {
        this.$message.info('该表所有列均已绑定，无需新增')
        return
      }
      this.bindModalRows = cols.map(c => ({
        columnName: c.columnName,
        dataType: c.dataType,
        tablespaceName: record.tablespace || ''
      }))
      this.bindModalRowSelection.selectedRowKeys = []
      if (!this.selectedItemId) {
        this.$message.warning('请先在左侧选择一个标准条目')
      }
      this.bindModalVisible = true
    },

    /** 提交「新增绑定」（2026-09-12）：复用 /standard-binding/batch-bind */
    async submitBindModal() {
      if (!this.selectedItemId) {
        this.$message.warning('请先在左侧选择一个标准条目')
        return
      }
      const keys = this.bindModalRowSelection.selectedRowKeys
      if (!keys || keys.length === 0) {
        this.$message.warning('请至少选择一列')
        return
      }
      // 注意：表格 row-key 是 columnName，故 selectedRowKeys 存的是**列名**而非下标，
      // 必须按列名回查（2026-09-12 修正：原先按 index 取值会取到 undefined 并抛 columnName 错误）
      const items = keys.map(k => {
        const row = this.bindModalRows.find(r => r.columnName === k)
        return {
          itemId: this.selectedItemId,
          tableName: this.bindModalTableName,
          columnName: k,
          tablespaceName: (row && row.tablespaceName) || ''
        }
      })
      try {
        await STANDARD.batchBind(items)
        this.$message.success('新增绑定 ' + items.length + ' 条成功')
        this.bindModalVisible = false
        this.fetchBindingsByItem(this.selectedItemId)
        this.loadTablesPage()
      } catch (err) {
        if (!err || !err.response) {
          this.$message.error('新增绑定失败：' + ((err && err.message) || ''))
        }
      }
    },

    batchBindTable(record) {
      if (!this.selectedItemId) {
        this.$message.warning('请先在左侧选择一个标准条目')
        return
      }
      // 仅对未绑定列发起绑定，避免对已绑定列重复绑定触发唯一约束冲突
      const cols = (record.columns || []).filter(c => !c.bindingId)
      if (cols.length === 0) {
        this.$message.info('该表所有列均已绑定')
        return
      }
      this.batchBindTableName = record.tableName
      this.batchBindTableData = cols.map(c => ({
        tableName: record.tableName,
        columnName: c.columnName,
        dataType: c.dataType,
        tablespaceName: record.tablespace || ''
      }))
      this.batchBindRowSelection.selectedRowKeys = cols.map((c, i) => i)
      this.showBatchBindModal = true
    },

    async submitBatchBind() {
      const keys = this.batchBindRowSelection.selectedRowKeys
      if (!keys || keys.length === 0) {
        this.$message.warning('请选择要绑定的列')
        return
      }
      const items = keys.map(i => ({
        itemId: this.selectedItemId,
        tableName: this.batchBindTableData[i].tableName,
        columnName: this.batchBindTableData[i].columnName,
        tablespaceName: this.batchBindTableData[i].tablespaceName || ''
      }))
      try {
        await STANDARD.batchBind(items)
        this.$message.success('整表绑定 ' + items.length + ' 条成功')
        this.showBatchBindModal = false
        this.fetchBindingsByItem(this.selectedItemId)
        this.loadTablesPage()
      } catch (err) {
        // HTTP 错误（含同类标准冲突 400）已由 request.js 拦截器统一提示，此处仅兜底非 HTTP 错误
        if (!err || !err.response) {
          this.$message.error('整表绑定失败：' + ((err && err.message) || ''))
        }
      }
    },

    // ========== 「新建绑定」弹窗（2026-09-12 新增）==========
    /**
     * 打开「新建绑定」：把「① 标准条目 → ② 表空间 → ③ 表 → ④ 字段」做成一个完整入口，
     * 不再要求先在左树点选条目。
     */
    openNewBindModal() {
      // 若左树已选中条目，作为默认值带入，减少重复操作
      this.newBind.itemId = this.selectedItemId || null
      this.newBind.tablespace = this.tableFilter.tablespace || ''
      this.newBind.tableName = undefined
      this.newBind.columnNames = []
      this.newBindColumns = []
      this.newBindTableOptions = []
      this.newBindTableTotal = 0
      this.newBindTableKeyword = ''
      this.newBindVisible = true
      if (this.newBind.tablespace) {
        this.loadNewBindTables()
      }
    },

    onNewBindTablespaceChange() {
      // 换表空间 → 清空已选表与字段
      this.newBind.tableName = undefined
      this.newBind.columnNames = []
      this.newBindColumns = []
      this.loadNewBindTables()
    },

    /** 表下拉：带关键字服务端搜索 */
    onNewBindTableSearch(keyword) {
      this.newBindTableKeyword = keyword || ''
      this.loadNewBindTables()
    },

    async loadNewBindTables() {
      if (!this.newBind.tablespace) {
        this.newBindTableOptions = []
        this.newBindTableTotal = 0
        return
      }
      this.newBindTableLoading = true
      try {
        // withColumns=false → 后端跳过逐表查列，下拉响应更快
        const res = await STANDARD.listTablesPage({
          tablespace: this.newBind.tablespace,
          keyword: this.newBindTableKeyword,
          pageNum: 1,
          pageSize: 50,
          withColumns: false
        })
        this.newBindTableOptions = res.data || []
        this.newBindTableTotal = res.total || 0
      } catch (err) {
        this.newBindTableOptions = []
        this.newBindTableTotal = 0
      } finally {
        this.newBindTableLoading = false
      }
    },

    onNewBindTableChange(tableName) {
      this.newBind.columnNames = []
      this.newBindColumns = []
      if (tableName) {
        this.loadNewBindColumns()
      }
    },

    async loadNewBindColumns() {
      this.newBindColLoading = true
      try {
        const res = await STANDARD.listTableColumns(this.newBind.tablespace, this.newBind.tableName)
        this.newBindColumns = res.data || []
      } catch (err) {
        this.newBindColumns = []
      } finally {
        this.newBindColLoading = false
      }
    },

    /** 只勾选尚未被任何标准占用的字段（避免撞后端「同一字段只能绑一个值约束标准」的校验） */
    selectFreeColumns() {
      this.newBind.columnNames = (this.newBindColumns || [])
        .filter(c => !c.bindingId)
        .map(c => c.columnName)
    },

    async submitNewBind() {
      if (!this.canSubmitNewBind) {
        return
      }
      const items = this.newBind.columnNames.map(cn => ({
        itemId: this.newBind.itemId,
        tableName: this.newBind.tableName,
        columnName: cn,
        tablespaceName: this.newBind.tablespace
      }))
      this.newBindSubmitting = true
      try {
        await STANDARD.batchBind(items)
        this.$message.success('新建绑定 ' + items.length + ' 条成功')
        this.newBindVisible = false
        // 若左树正选中该条目，同步刷新其绑定列表与高亮
        if (this.selectedItemId) {
          this.fetchBindingsByItem(this.selectedItemId)
        }
        this.loadTablesPage()
      } catch (err) {
        if (!err || !err.response) {
          this.$message.error('新建绑定失败：' + ((err && err.message) || ''))
        }
      } finally {
        this.newBindSubmitting = false
      }
    },

    // ========== 绑定管理 ==========
    async fetchBindingsByItem(itemId) {
      this.bindingLoading = true
      try {
        const res = await STANDARD.listBindings({ itemId })
        this.bindingList = res.data?.rows || res.data || []
        this.computeStats()
        this.updateHighlightedColumns()
      } catch (err) {
        this.$message.error('加载绑定列表失败')
      } finally {
        this.bindingLoading = false
      }
    },

    async fetchAllBindings() {
      this.bindingLoading = true
      try {
        // 拉取当前目录（或全量）下的绑定，pageSize 放大以保证统计口径完整
        const res = await STANDARD.listBindings({
          catalogId: this.selectedCatalogId,
          pageNum: 1,
          pageSize: 10000
        })
        this.bindingList = res.data?.rows || res.data || []
        this.computeStats()
        // 工具栏「刷新」需同步刷新「按表管理」当前页，否则该 tab 看不到变化；
        // 仅在「按表管理」tab 活跃时才刷（避免在绑定列表 tab 上白拉一次带列信息的重查询）
        if (this.activeTab === 'table') {
          await this.loadTablesPage()
        }
      } catch (err) {
        this.$message.error('加载绑定列表失败')
      } finally {
        this.bindingLoading = false
      }
    },

    computeStats() {
      const total = this.bindingList.length
      const compliant = this.bindingList.filter(b => b.IS_COMPLIANT === 1).length
      const nonCompliant = this.bindingList.filter(b => b.IS_COMPLIANT === 2).length
      this.complianceStats = { total, compliant, nonCompliant }
    },

    async unbind(record) {
      try {
        await STANDARD.deleteBinding(record.ID)
        this.$message.success('解绑成功')
        this.fetchAllBindings()
      } catch (err) {
        this.$message.error('解绑失败')
      }
    },

    async unbindById(id) {
      try {
        await STANDARD.deleteBinding(id)
        this.$message.success('解绑成功')
        this.fetchAllBindings()
        this.loadTablesPage()
      } catch (err) {
        this.$message.error('解绑失败')
      }
    },

    // ========== 落标检查 ==========
    async runSingleCheck(record) {
      try {
        const res = await STANDARD.checkBinding(record.ID)
        const result = res.data || {}
        const msg = result.isCompliant === 1 ? '合规：' : (result.isCompliant === 2 ? '不合规：' : '检查失败：')
        this.$message.info(msg + (result.result || ''))
        this.fetchAllBindings()
      } catch (err) {
        this.$message.error('检查失败')
      }
    },

    async runCheck() {
      this.checking = true
      try {
        let res
        if (this.selectedItemId) {
          res = await STANDARD.checkByItemId(this.selectedItemId)
        } else {
          res = await STANDARD.checkAll()
        }
        const data = res.data || {}
        this.$message.success(
          `落标检查完成：总 ${data.total || 0}，合规 ${data.compliant || 0}，不合规 ${data.nonCompliant || 0}`
        )
        this.fetchAllBindings()
      } catch (err) {
        this.$message.error('落标检查失败')
      } finally {
        this.checking = false
      }
    },

    onTabChange(key) {
      if (key === 'binding') {
        this.fetchAllBindings()
      }
    },

    // ========== 工具方法 ==========
    typeLabel(type) {
      const map = {
        NAMING: '命名规范', FORMAT: '格式约束', LENGTH: '长度约束',
        DOMAIN: '值域约束', NULLABLE: '空值约束', UNIQUE: '唯一性',
        DEFAULT: '默认值', PRECISION: '精度约束', RELATION: '外键/引用',
        BUSINESS: '业务含义', CUSTOM: '自定义规则', ENUM: '枚举值域',
        RULE: '业务规则', RANGE: '范围约束', CODE: '代码集'
      }
      return map[type] || type
    },
    typeColor(type) {
      const map = {
        NAMING: 'blue', FORMAT: 'cyan', LENGTH: 'purple', DOMAIN: 'orange',
        NULLABLE: 'red', UNIQUE: 'green', DEFAULT: 'lime', PRECISION: 'pink',
        RELATION: 'geekblue', BUSINESS: 'gold', CUSTOM: 'magenta',
        ENUM: 'purple', RULE: 'orange', RANGE: 'red', CODE: 'geekblue'
      }
      return map[type] || undefined
    },
    // 绑定列标签颜色：与左侧树节点一致，按所绑定条目的标准类型着色；未绑定不设置颜色（默认浅底深字，对比清晰）
    bindingTagColor(col) {
      if (!col.bindingId) return undefined
      return this.typeColor(col.standardType)
    },
    bindingTitle(col) {
      if (!col.bindingId) return '点击绑定标准条目'
      const type = this.typeLabel(col.standardType)
      return col.itemName ? `${type} · ${col.itemName}` : type
    },
    // 根据当前选中条目的绑定列表，构建「表名|列名」→ true 的映射，用于右侧已绑定列的联动高亮
    updateHighlightedColumns() {
      const map = {}
      ;(this.bindingList || []).forEach(b => {
        const tableName = b.TABLE_NAME || b.tableName
        const columnName = b.COLUMN_NAME || b.columnName
        if (tableName && columnName) {
          map[(tableName + '|' + columnName).toUpperCase()] = true
        }
      })
      this.highlightedColumnKeys = map
    },
    // 判断「按表管理」中某列是否绑定了当前选中条目（用于高亮/阴影）
    isHighlightedColumn(record, col) {
      if (!this.highlightedColumnKeys) return false
      const keys = Object.keys(this.highlightedColumnKeys)
      if (keys.length === 0) return false
      const key = ((record.tableName || '') + '|' + (col.columnName || '')).toUpperCase()
      return !!this.highlightedColumnKeys[key]
    },
    truncate(text, len) {
      if (!text) return ''
      return text.length > len ? text.substring(0, len) + '...' : text
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.standard-binding-page {
  padding: @space-lg;
  background: @bg-color-page;
  min-height: 600px;
}

/* 2026-09-12：绑定流程引导条 与 新增绑定弹窗提示 */
.binding-guide {
  margin-bottom: 12px;
}

.bind-modal-tip {
  margin-bottom: 12px;
  color: rgba(0, 0, 0, 0.65);
}

/* 2026-09-12：列标签可点击的视觉暗示 —— 原先只是普通 tag，用户不知道能点 */
::v-deep .ant-table-tbody .ant-tag {
  border-style: dashed;
  cursor: pointer;
}

::v-deep .ant-table-tbody .ant-tag:hover {
  border-style: solid;
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.15);
}

.binding-layout {
  height: 100%;
}

.left-panel {
  height: 100%;
}

.item-tree {
  max-height: 500px;
  overflow-y: auto;
  overflow-x: hidden;
}

::v-deep .ant-card-head-title {
  font-size: @font-size-h2;
  font-weight: @font-weight-semibold;
  color: @text-color;
  padding-left: @space-sm;
  border-left: 3px solid @brand-primary;
  letter-spacing: @letter-spacing-h2;
}

// 树节点容器：inline-flex 避免破坏 a-tree 的连接线布局
.item-node {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  gap: 4px;
  vertical-align: middle;
}

// 节点名称：支持省略号，避免长名称撑破容器
.item-name {
  font-size: 13px;
  color: @text-color;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 120px;
}

// 类型标签：紧凑显示，避免占用过多空间（需 ::v-deep 穿透 scoped）
.item-node ::v-deep .ant-tag {
  margin: 0;
  padding: 0 4px;
  font-size: 11px;
  line-height: 18px;
  border-radius: 2px;
  flex-shrink: 0;
}

.item-count {
  font-size: 11px;
  color: @text-color-muted;
  flex-shrink: 0;
}

.right-panel {
  height: 100%;
}

.binding-card {
  min-height: 550px;
}

.binding-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid @border-color-split;
  flex-wrap: wrap;
  gap: 12px;
}

.stat-bar {
  display: flex;
  gap: 16px;
}

.stat-item {
  font-size: 13px;
}

.stat-ok { color: @success-color; }
.stat-fail { color: @error-color; }
.stat-total { color: @text-color-secondary; }

.binding-tabs {
  margin-top: 8px;
}

.check-result-text {
  max-width: 200px;
  display: inline-block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: @text-color-secondary;
}

.table-link {
  color: @brand-primary;
  cursor: pointer;
}

// 联动高亮：当前选中条目所绑定的列，底部加主色阴影 + 加粗，突出显示
.column-highlight {
  box-shadow: 0 2px 0 0 @brand-primary, 0 1px 6px rgba(24, 144, 255, 0.35);
  border-color: @brand-primary !important;
  font-weight: 600;
}

.table-filter-bar {
  margin-bottom: 12px;
  padding: 8px 12px;
  background: @bg-color-light;
  border-radius: 6px;
  display: flex;
  align-items: center;
}

.filter-count {
  font-size: 12px;
  color: @text-color-secondary;
  margin-left: 8px;
}

/* ===== 2026-09-12 新增：左树目录图标 / 当前范围 / 新建绑定弹窗 ===== */
.item-folder-icon {
  color: @brand-primary;
  font-size: 13px;
  flex-shrink: 0;
}

.current-scope {
  font-size: 12px;
  color: @text-color-secondary;
}

.current-scope b {
  color: @text-color;
}

.table-name {
  font-weight: @font-weight-semibold;
}

.no-column-tip {
  font-size: 12px;
  color: @text-color-muted;
}

.step-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 14px;
}

.step-label {
  flex: 0 0 92px;
  padding-top: 5px;
  font-size: 13px;
  color: @text-color;
}

.step-label i {
  display: inline-block;
  width: 16px;
  height: 16px;
  margin-right: 4px;
  border-radius: 50%;
  background: @brand-primary;
  color: #fff;
  font-size: 11px;
  font-style: normal;
  line-height: 16px;
  text-align: center;
}

.step-columns {
  flex: 1;
  min-width: 0;
  max-height: 230px;
  overflow-y: auto;
  padding: 8px 10px;
  border: 1px solid @border-color-split;
  border-radius: 6px;
  background: @bg-color-light;
}

.col-item {
  display: flex;
  align-items: center;
  line-height: 26px;
  overflow: hidden;
  white-space: nowrap;
}

.col-bound-tag {
  margin-left: 4px;
  transform: scale(0.85);
  flex-shrink: 0;
}

.step-hint {
  font-size: 12px;
  color: @text-color-secondary;
  margin-left: 8px;
}

.step-actions {
  margin-top: 6px;
  padding-top: 4px;
  border-top: 1px dashed @border-color-split;
}
</style>
