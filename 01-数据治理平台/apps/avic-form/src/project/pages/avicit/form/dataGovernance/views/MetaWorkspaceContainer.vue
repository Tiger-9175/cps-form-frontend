<!--
  元数据工作台 — Container 组件（V8.0 沉浸式元数据检视版）
  设计方向：精致专业的数据治理工作台，像一件精密仪器
  核心理念：左侧极简树导航 + 右侧沉浸式元数据检视器
-->
<template>
  <div class="meta-workspace">
    <!-- 顶部统计条 -->
    <div class="top-bar">
      <div class="stat-group">
        <div class="stat-chip">
          <span class="stat-num">{{ stats.tableCount }}</span>
          <span class="stat-label">数据表</span>
        </div>
        <div class="stat-chip">
          <span class="stat-num">{{ stats.columnCount }}</span>
          <span class="stat-label">字段</span>
        </div>
        <div class="stat-chip">
          <span class="stat-num">{{ stats.tagCoverage }}%</span>
          <span class="stat-label">标签覆盖</span>
        </div>
        <div class="stat-chip">
          <span class="stat-num">{{ stats.modelCount }}</span>
          <span class="stat-label">建模项目</span>
        </div>
      </div>
      <div class="top-actions">
        <a-button icon="robot" type="primary" @click="showAiModal = true">AI 建表</a-button>
      </div>
    </div>

    <!-- 主体 -->
    <div class="workspace-body">
      <!-- 左侧：紧凑表树导航 -->
      <div class="tree-sidebar">
        <div class="tree-search">
          <a-input-search
            v-model="searchKeyword"
            placeholder="搜索表名"
            allow-clear
            size="small"
            @change="onSearchChange"
          />
        </div>
        <!-- 分类维度切换：按表空间（原有）/ 按数据架构（2026-11-16 新增） -->
        <div class="tree-mode-switch">
          <a-radio-group v-model="treeMode" size="small" button-style="solid" @change="onTreeModeChange">
            <a-radio-button value="tablespace">按表空间</a-radio-button>
            <a-radio-button value="architecture">按数据架构</a-radio-button>
          </a-radio-group>
        </div>
        <!-- 未归属资产归集入口：仅架构模式且存在未归属表时显示 -->
        <div v-if="treeMode === 'architecture' && unassignedTables.length" class="collect-bar">
          <span class="collect-text">
            <a-icon type="warning" style="color:#fa8c16" />
            未归属 <b>{{ unassignedTables.length }}</b> 张
          </span>
          <a-button type="link" size="small" style="padding:0" @click="openCollectModal">一键归集</a-button>
        </div>
        <div class="tree-scroll">
          <a-spin :spinning="architectureLoading" size="small" :delay="200">
          <a-tree
            :tree-data="currentTreeData"
            :selected-keys="selectedKeys"
            :expanded-keys="expandedKeys"
            @select="onTreeSelect"
            @expand="onTreeExpand"
            class="meta-tree"
          >
            <template #title="nodeData">
              <!-- 数据架构节点（新增维度：架构 → 物理表） -->
              <span v-if="nodeData.archNode" class="tree-node-arch">
                <a-icon type="apartment" style="color:#722ed1" />
                {{ nodeData.title }}
                <span class="tn-ts-count">（{{ nodeData.tableCount }} 张表）</span>
                <!-- 批量移出：仅对非「未归属」且有表的架构显示
                     用原生 title 而不是 a-tooltip —— a-tree 的 title 插槽里嵌 tooltip，
                     在 antd 1.x 下会因作用域插槽的上下文传递问题引发渲染异常 -->
                <a-icon
                  v-if="!nodeData.unassigned && hasDirectTables(nodeData)"
                  type="export"
                  class="arch-remove-btn"
                  title="批量移出该架构下的表"
                  @click.stop="openRemoveModal(nodeData)"
                />
              </span>
              <span v-else-if="!nodeData.isLeaf" class="tree-node-ts">
                <a-icon type="database" style="color:#8c8c8c" />
                {{ nodeData.title }}
                <span class="tn-ts-count">（{{ nodeData.tableCount != null ? nodeData.tableCount : (nodeData.children || []).length }} 张表）</span>
              </span>
              <span v-else class="tree-node-table" :class="{ active: selectedTableName === nodeData.tableName }" :title="nodeData.tableAlias || nodeData.tableName">
                <span class="tn-name" :style="{ color: getTablespaceColor(nodeData.tablespace) }">
                  {{ nodeData.tableName }}
                </span>
                <span v-if="nodeData.pkColumn" class="tn-pk" title="主键">
                  <a-icon type="key" />
                </span>
                <span v-if="nodeData.fkCount" class="tn-fk" title="外键">
                  <a-icon type="link" />
                  {{ nodeData.fkCount }}
                </span>
              </span>
            </template>
          </a-tree>
          </a-spin>
        </div>
      </div>

      <!-- 右侧：主视图 -->
      <div class="detail-area">
        <!-- 空状态 -->
        <div v-if="!selectedTableName" class="empty-state">
          <div class="empty-visual">
            <svg width="120" height="120" viewBox="0 0 120 120" fill="none">
              <rect x="10" y="20" width="100" height="20" rx="4" fill="#E6F4FF" />
              <rect x="10" y="45" width="100" height="20" rx="4" fill="#F9F0FF" />
              <rect x="10" y="70" width="100" height="20" rx="4" fill="#F6FFED" />
              <rect x="10" y="95" width="100" height="15" rx="4" fill="#FFF7E6" />
              <circle cx="60" cy="60" r="30" fill="#fff" stroke="#E6E8EC" stroke-width="2" stroke-dasharray="4 4" />
              <path d="M48 60 L56 68 L74 50" stroke="#1890FF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <div class="empty-hint">
            <div class="empty-title">选择一张表开始</div>
            <div class="empty-desc">点击左侧表树中的表名，查看并管理其标签体系</div>
          </div>
        </div>

        <!-- 元数据检视器 V9：三段式 → 紧凑头栏 + 画像卡 + 字段表 -->
        <div v-else class="inspector">
          <!-- ① 紧凑头栏：表名 + 中文名 + 描述 + 操作按钮 -->
          <div class="inspector-hero">
            <div class="hero-main">
              <div class="hero-name-row">
                <h1 class="hero-table-name">{{ selectedTableName }}</h1>
                <span class="hero-badge" :class="{ 'hero-badge--modeled': selectedTableModeled }">
                  {{ selectedTableModeled ? '已建模' : '未建模' }}
                </span>
              </div>
              <div class="hero-meta">
                <span class="hero-alias" v-if="tagData.tableAlias">
                  <span class="hero-meta-label">中文名</span>{{ tagData.tableAlias }}
                </span>
                <span class="hero-desc" v-if="tagData.description">
                  <span class="hero-meta-label">描述</span>{{ tagData.description }}
                </span>
              </div>
            </div>
            <div class="hero-actions">
              <a-button size="small" type="primary" icon="edit" @click="openMetaDrawer">编辑标签</a-button>
            </div>
          </div>

          <!-- ② 元数据画像卡：一体化，描述+标签+运维（已建模表，或未建模但已配置业务标签的表） -->
          <div class="portrait-card" v-if="selectedTableModeled || hasTagData">
            <!-- 标签体系标题行 -->
            <div class="portrait-title-row">
              <span class="portrait-title"><a-icon type="fund" /> 元数据画像</span>
              <div class="portrait-title-right">
                <span class="portrait-sub">五维标签体系 + 运维指标</span>
                <a-button size="small" type="link" @click="portraitCollapsed = !portraitCollapsed">
                  {{ portraitCollapsed ? '展开' : '收起' }}
                </a-button>
              </div>
            </div>

            <!-- 描述区 -->
            <div v-show="!portraitCollapsed">
            <div class="portrait-desc" v-if="tagData.description">
              <a-icon type="bulb" style="color:#faad14;font-size:14px" />
              <span>{{ tagData.description }}</span>
            </div>

            <!-- 标签网格：2x2 + 业务标签 -->
            <div class="portrait-tags">
              <div class="pt-cell pt-cell--asset" :class="{ empty: !tagData.assetCategoryName }">
                <div class="ptc-icon"><a-icon type="folder" /></div>
                <div class="ptc-body">
                  <div class="ptc-label">资产分类</div>
                  <div class="ptc-value">{{ tagData.assetCategoryName || '未设置' }}</div>
                </div>
              </div>
              <div class="pt-cell pt-cell--security" :class="{ empty: !tagData.securityCategory && !tagData.securityLevel }">
                <div class="ptc-icon"><a-icon type="safety-certificate" /></div>
                <div class="ptc-body">
                  <div class="ptc-label">安全分级</div>
                  <div class="ptc-value">
                    {{ tagData.securityCategory ? getSecurityCategoryName(tagData.securityCategory) : '未设置' }}
                    <span v-if="tagData.securityLevel" class="sec-level-badge">{{ tagData.securityLevel }}</span>
                  </div>
                </div>
              </div>
              <div class="pt-cell pt-cell--layer" :class="{ empty: !tagData.layerType }">
                <div class="ptc-icon"><a-icon type="build" /></div>
                <div class="ptc-body">
                  <div class="ptc-label">数仓分层</div>
                  <div class="ptc-value">{{ tagData.layerType ? getLayerName(tagData.layerType) : '未设置' }}</div>
                </div>
              </div>
              <div class="pt-cell pt-cell--domain" :class="{ empty: !tagData.domainId }">
                <div class="ptc-icon"><a-icon type="apartment" /></div>
                <div class="ptc-body">
                  <div class="ptc-label">数据架构归属</div>
                  <div class="ptc-value">{{ tagData.domainName || '未设置' }}</div>
                </div>
              </div>
              <div class="pt-cell pt-cell--biz pt-cell--full" :class="{ empty: !tagData.businessTags || !tagData.businessTags.length }">
                <div class="ptc-icon"><a-icon type="tags" /></div>
                <div class="ptc-body">
                  <div class="ptc-label">业务标签</div>
                  <div class="ptc-chips" v-if="tagData.businessTags && tagData.businessTags.length">
                    <span v-for="(bt, i) in tagData.businessTags" :key="i" class="chip" :style="{ background: getChipBg(i), color: getChipColor(i) }">{{ tagDisplayLabel(bt) }}</span>
                  </div>
                  <div class="ptc-value" v-else>未设置</div>
                </div>
              </div>
            </div>

            <!-- 权责划分：业务 / IT / 数据 三条责任线（V5.7 字段，此前仅抽屉可编辑、画像不展示） -->
            <div class="portrait-owners">
              <div class="po-head">
                <a-icon type="team" style="color:#1890ff;" />
                <span>权责划分</span>
              </div>
              <div class="owner-grid">
                <div class="owner-cell owner-cell--biz">
                  <div class="oc-title"><span class="oc-dot"></span>业务责任</div>
                  <div class="oc-line">
                    <span class="oc-k">负责单位</span>
                    <span class="oc-v" :class="{ 'oc-empty': !tagData.bizOwnerDept }">{{ tagData.bizOwnerDept || '未设置' }}</span>
                  </div>
                  <div class="oc-line">
                    <span class="oc-k">负责领导</span>
                    <span class="oc-v" :class="{ 'oc-empty': !tagData.bizOwnerLeader }">{{ tagData.bizOwnerLeader || '未设置' }}</span>
                  </div>
                  <div class="oc-line">
                    <span class="oc-k">负责人</span>
                    <span class="oc-v" :class="{ 'oc-empty': !tagData.bizOwnerUser }">{{ tagData.bizOwnerUser || '未设置' }}</span>
                  </div>
                </div>
                <div class="owner-cell owner-cell--it">
                  <div class="oc-title"><span class="oc-dot"></span>IT 责任</div>
                  <div class="oc-line">
                    <span class="oc-k">负责单位</span>
                    <span class="oc-v" :class="{ 'oc-empty': !tagData.itOwnerDept }">{{ tagData.itOwnerDept || '未设置' }}</span>
                  </div>
                  <div class="oc-line">
                    <span class="oc-k">负责领导</span>
                    <span class="oc-v" :class="{ 'oc-empty': !tagData.itOwnerLeader }">{{ tagData.itOwnerLeader || '未设置' }}</span>
                  </div>
                  <div class="oc-line">
                    <span class="oc-k">负责人</span>
                    <span class="oc-v" :class="{ 'oc-empty': !tagData.itOwnerUser }">{{ tagData.itOwnerUser || '未设置' }}</span>
                  </div>
                </div>
                <div class="owner-cell owner-cell--data">
                  <div class="oc-title"><span class="oc-dot"></span>数据责任</div>
                  <div class="oc-line">
                    <span class="oc-k">负责单位</span>
                    <span class="oc-v" :class="{ 'oc-empty': !tagData.dataOwnerDept }">{{ tagData.dataOwnerDept || '未设置' }}</span>
                  </div>
                  <div class="oc-line">
                    <span class="oc-k">负责领导</span>
                    <span class="oc-v" :class="{ 'oc-empty': !tagData.dataOwnerLeader }">{{ tagData.dataOwnerLeader || '未设置' }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 运维信息条：底部 -->
            <div class="portrait-ops">
              <span class="po-item"><a-icon type="user" /> 负责人：{{ tagData.ownerUser || '—' }}</span>
              <span class="po-sep">|</span>
              <span class="po-item"><a-icon type="clock-circle" /> 更新频率：{{ tagData.updateFrequency || '—' }}</span>
              <span class="po-sep">|</span>
              <span class="po-item"><a-icon type="database" /> 数据量级：{{ tagData.dataVolume || '—' }}</span>
            </div>
            </div>
          </div>

          <!-- 未建模且未配置任何业务标签时的提示 -->
          <div v-if="!selectedTableModeled && !hasTagData" class="unmodeled-notice">
            <a-icon type="info-circle" class="unmodeled-icon" />
            <div class="unmodeled-text">
              <div class="unmodeled-title">未建模业务表</div>
              <div class="unmodeled-desc">该表未通过数据建模平台（概念 → 逻辑 → 物理）创建，按真实数据库表结构展示字段、主外键与注释。可通过「编辑标签」配置业务标签后在此展示画像。</div>
            </div>
          </div>

          <!-- ③ 字段结构（可折叠，参照元数据画像交互模式） -->
          <div class="columns-section" v-if="selectedTableName">
            <div class="columns-section-header">
              <span class="columns-title"><a-icon type="profile" /> 字段结构</span>
              <div class="columns-header-right">
                <span class="columns-count">{{ columnList.length }} 个字段</span>
                <a-button size="small" type="link" @click="toggleColumns">
                  {{ showColumns ? '收起' : '展开' }}
                </a-button>
              </div>
            </div>
            <div class="columns-table-wrapper" v-show="showColumns">
              <table class="columns-table">
                <thead>
                  <tr>
                    <th style="width:40px">#</th>
                    <th>字段名</th>
                    <th style="width:72px">主键</th>
                    <th style="width:140px">数据类型</th>
                    <th style="width:60px">可空</th>
                    <th style="width:160px">外键</th>
                    <th style="width:220px">标准目录-标准条目</th>
                    <th style="width:180px">全部锚点</th>
                    <th>注释</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(col, idx) in columnList" :key="col.columnName + idx">
                    <td class="col-idx">{{ idx + 1 }}</td>
                    <td class="col-name">{{ col.columnName }}</td>
                    <td class="col-pk">
                      <span v-if="col.isPK" class="pk-badge" title="主键">
                        <a-icon type="key" /> 主键
                      </span>
                      <span v-else class="pk-none">—</span>
                    </td>
                    <td class="col-type">{{ formatDataType(col.dataType, col.dataLength) }}</td>
                    <td>
                      <span class="nullable" :class="{ no: col.nullable !== 'Y' }">
                        {{ col.nullable === 'Y' ? 'Y' : 'N' }}
                      </span>
                    </td>
                    <td class="col-fk">
                      <template v-if="col.fkRelations && col.fkRelations.length">
                        <span v-for="(fk, fi) in col.fkRelations" :key="fi" class="fk-chip">
                          <a-icon type="link" />
                          {{ fk.parentTable }}.{{ fk.parentColumn }}
                        </span>
                      </template>
                      <span v-else class="fk-empty">—</span>
                    </td>
                    <td class="col-standard">
                      <a-button
                        v-if="getColumnBinding(col)"
                        type="link"
                        size="small"
                        class="standard-link"
                        @click="showStandardDetail(getColumnBinding(col))"
                      >
                        {{ standardLabel(col) }}
                      </a-button>
                      <span v-else class="fk-empty">—</span>
                    </td>
                    <!-- 全部锚点（M1 统一绑定模型）：该字段挂的标准 / 数据元 / 术语 -->
                    <td class="col-anchors">
                      <a-popover
                        v-if="getColumnAnchors(col).length"
                        trigger="click"
                        placement="left"
                        :title="'字段锚点 - ' + col.columnName"
                      >
                        <template slot="content">
                          <div v-for="(a, ai) in getColumnAnchors(col)" :key="ai" class="anchor-pop-line">
                            <a-tag :color="anchorColor(a.BIND_TYPE || a.bindType)" style="margin-right: 6px;">
                              {{ anchorLabel(a.BIND_TYPE || a.bindType) }}
                            </a-tag>
                            <span>{{ a.ANCHOR_CODE || a.anchorCode }} {{ a.ANCHOR_NAME || a.anchorName }}</span>
                          </div>
                        </template>
                        <a class="anchor-trigger">
                          <a-tag v-if="countAnchor(col, 'STANDARD')" color="blue">标准 {{ countAnchor(col, 'STANDARD') }}</a-tag>
                          <a-tag v-if="countAnchor(col, 'DATA_ELEMENT')" color="purple">数据元 {{ countAnchor(col, 'DATA_ELEMENT') }}</a-tag>
                          <a-tag v-if="countAnchor(col, 'TERM')" color="green">术语 {{ countAnchor(col, 'TERM') }}</a-tag>
                        </a>
                      </a-popover>
                      <span v-else class="fk-empty">—</span>
                    </td>
                    <td class="col-comment">{{ col.comments || '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- AI 建表 Modal -->
    <a-modal :visible="showAiModal" title="AI 智能建表" width="900px" :footer="null" :mask-closable="true" destroy-on-close @cancel="showAiModal = false">
      <AITableCreator @created="onTableCreated" />
    </a-modal>

    <!-- 标准条目详情弹窗 -->
    <a-modal
      :visible="standardDetailVisible"
      title="标准条目详情"
      width="640px"
      :footer="null"
      @cancel="standardDetailVisible = false"
    >
      <a-spin :spinning="standardDetailLoading">
        <div v-if="currentStandardItem" class="standard-detail-content">
          <a-descriptions :column="2" bordered size="small">
            <a-descriptions-item label="条目编码">{{ currentStandardItem.itemCode || currentStandardItem.ITEM_CODE || '-' }}</a-descriptions-item>
            <a-descriptions-item label="条目名称">{{ currentStandardItem.itemName || currentStandardItem.ITEM_NAME || '-' }}</a-descriptions-item>
            <a-descriptions-item label="所属目录">{{ currentStandardItem.catalogName || currentStandardItem.CATALOG_NAME || '-' }}</a-descriptions-item>
            <a-descriptions-item label="标准类型">
              <a-tag :color="standardTypeColor(currentStandardItem.standardType || currentStandardItem.STANDARD_TYPE)">
                {{ standardTypeLabel(currentStandardItem.standardType || currentStandardItem.STANDARD_TYPE) }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="严重程度">
              <a-tag :color="standardSeverityColor(currentStandardItem.severity || currentStandardItem.SEVERITY)">
                {{ standardSeverityLabel(currentStandardItem.severity || currentStandardItem.SEVERITY) }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="状态">
              <a-tag :color="standardStatusColor(currentStandardItem.status || currentStandardItem.STATUS)">
                {{ standardStatusLabel(currentStandardItem.status || currentStandardItem.STATUS) }}
              </a-tag>
            </a-descriptions-item>
          </a-descriptions>

          <div class="standard-detail-section">
            <h4 class="standard-detail-title">标准值</h4>
            <pre class="standard-detail-pre">{{ currentStandardItem.standardValue || currentStandardItem.STANDARD_VALUE || '暂无' }}</pre>
          </div>

          <div class="standard-detail-section" v-if="currentStandardItem.regexPattern || currentStandardItem.REGEX_PATTERN">
            <h4 class="standard-detail-title">正则表达式</h4>
            <pre class="standard-detail-pre">{{ currentStandardItem.regexPattern || currentStandardItem.REGEX_PATTERN }}</pre>
          </div>

          <div class="standard-detail-section">
            <h4 class="standard-detail-title">描述</h4>
            <p class="standard-detail-text">{{ currentStandardItem.description || currentStandardItem.DESCRIPTION || '暂无' }}</p>
          </div>

          <div class="standard-detail-section" v-if="currentStandardItem.examples || currentStandardItem.EXAMPLES">
            <h4 class="standard-detail-title">示例</h4>
            <pre class="standard-detail-pre">{{ currentStandardItem.examples || currentStandardItem.EXAMPLES }}</pre>
          </div>
        </div>
      </a-spin>
    </a-modal>

    <!-- 编辑标签抽屉 -->
    <a-drawer :visible="metaDrawerVisible" title="编辑标签体系" placement="right" width="760" :mask-closable="true" :mask="true" :wrap-style="{ position: 'absolute' }" @close="handleDrawerClose">
      <a-spin :spinning="metaLoading">
        <div v-if="metaForm.tableName" class="drawer-body">
          <div class="drawer-section">
            <div class="drawer-section-title"><a-icon type="table" style="color:#1890ff" /> 表信息</div>
            <a-descriptions :column="1" size="small" bordered>
              <a-descriptions-item label="表名">{{ metaForm.tableName }}</a-descriptions-item>
              <a-descriptions-item label="表中文名">
                <a-input v-model="metaForm.tableAlias" size="small" placeholder="请输入表中文名" style="width:200px" />
              </a-descriptions-item>
              <a-descriptions-item label="业务描述">
                <a-textarea v-model="metaForm.description" :rows="2" size="small" placeholder="请输入业务描述" />
              </a-descriptions-item>
            </a-descriptions>
          </div>
          <div class="drawer-section">
            <div class="drawer-section-title"><a-icon type="team" style="color:#722ed1" /> 权责划分</div>
            <!-- 3行3列：业务 / IT / 数据 三条责任线 -->
            <a-row :gutter="12">
              <a-col :span="8">
                <div class="field-label">业务负责单位</div>
                <a-input v-model="metaForm.bizOwnerDept" size="small" placeholder="请输入业务负责单位" />
              </a-col>
              <a-col :span="8">
                <div class="field-label">业务负责领导</div>
                <a-input v-model="metaForm.bizOwnerLeader" size="small" placeholder="请输入业务负责领导" />
              </a-col>
              <a-col :span="8">
                <div class="field-label">业务责任人</div>
                <a-input v-model="metaForm.bizOwnerUser" size="small" placeholder="请输入业务责任人" />
              </a-col>
            </a-row>
            <a-row :gutter="12" style="margin-top:8px">
              <a-col :span="8">
                <div class="field-label">IT负责单位</div>
                <a-input v-model="metaForm.itOwnerDept" size="small" :placeholder="itOwnerDeptPlaceholder" />
              </a-col>
              <a-col :span="8">
                <div class="field-label">IT负责领导</div>
                <a-input v-model="metaForm.itOwnerLeader" size="small" placeholder="请输入IT负责领导" />
              </a-col>
              <a-col :span="8">
                <div class="field-label">IT责任人</div>
                <a-input v-model="metaForm.itOwnerUser" size="small" placeholder="请输入IT责任人" />
              </a-col>
            </a-row>
            <a-row :gutter="12" style="margin-top:8px">
              <a-col :span="8">
                <div class="field-label">数据负责单位</div>
                <a-input v-model="metaForm.dataOwnerDept" size="small" :placeholder="dataOwnerDeptPlaceholder" />
              </a-col>
              <a-col :span="8">
                <div class="field-label">数据负责领导</div>
                <a-input v-model="metaForm.dataOwnerLeader" size="small" placeholder="请输入数据负责领导" />
              </a-col>
              <a-col :span="8">
                <div class="field-label">数据负责人</div>
                <a-input v-model="metaForm.ownerUser" size="small" placeholder="请输入数据负责人" />
              </a-col>
            </a-row>
            <a-divider style="margin:12px 0" />
            <a-row :gutter="12">
              <a-col :span="8">
                <div class="field-label">所属数据架构</div>
                <a-tree-select
                  v-model="metaForm.domainId"
                  size="small"
                  placeholder="选择数据架构"
                  allow-clear
                  show-search
                  tree-node-filter-prop="title"
                  tree-default-expand-all
                  :tree-data="domainTreeData"
                  :dropdown-style="{ maxHeight: '320px', overflow: 'auto' }"
                  style="width:100%"
                  @change="onDomainChange" />
              </a-col>
              <a-col :span="8">
                <div class="field-label">更新频率</div>
                <a-select v-model="metaForm.updateFrequency" size="small" placeholder="选择频率" allowClear style="width:100%">
                  <a-select-option v-for="opt in updateFrequencyOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
                </a-select>
              </a-col>
              <a-col :span="8">
                <div class="field-label">数据量级</div>
                <a-select v-model="metaForm.dataVolume" size="small" placeholder="选择量级" allowClear style="width:100%">
                  <a-select-option v-for="opt in dataVolumeOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
                </a-select>
              </a-col>
            </a-row>
          </div>
          <div class="drawer-section">
            <div class="drawer-section-title"><a-icon type="tags" style="color:#fa8c16" /> 标签体系</div>
            <div class="tag-edit-field">
              <div class="field-label">资产分类</div>
              <a-select v-model="metaForm.assetCategoryCode" size="small" placeholder="选择资产分类" allowClear show-search option-filter-prop="children" style="width:100%" @change="onAssetCategoryChange">
                <a-select-option v-for="c in labelOptions.assetCategories" :key="c.code" :value="c.code">{{ assetCategoryOptionLabel(c) }}</a-select-option>
              </a-select>
            </div>
            <div class="tag-edit-field">
              <div class="field-label">安全分类分级</div>
              <a-row :gutter="8">
                <a-col :span="12">
                  <a-select v-model="metaForm.securityCategory" size="small" placeholder="安全分类" allowClear style="width:100%" @change="onSecurityCategoryChange">
                    <a-select-option v-for="c in labelOptions.securityCategories" :key="c.code" :value="c.code">{{ c.name }}</a-select-option>
                  </a-select>
                </a-col>
                <a-col :span="12">
                  <a-select v-model="metaForm.securityLevel" size="small" placeholder="安全级别" :disabled="!metaForm.securityCategory" style="width:100%">
                    <a-select-option v-for="sl in currentSecurityLevels" :key="sl.code" :value="sl.code">{{ sl.name }}</a-select-option>
                  </a-select>
                </a-col>
              </a-row>
            </div>
            <div class="tag-edit-field">
              <div class="field-label">数仓分层</div>
              <a-select v-model="metaForm.layerType" size="small" placeholder="选择数仓分层" allowClear style="width:100%">
                <a-select-option v-for="lt in labelOptions.layerTypes" :key="lt.code" :value="lt.code">{{ lt.code }} - {{ lt.name }}</a-select-option>
              </a-select>
            </div>
            <div class="tag-edit-field">
              <div class="field-label">业务标签</div>
              <a-select v-model="metaForm.businessTags" mode="multiple" size="small" placeholder="选择业务标签" style="width:100%">
                <a-select-option v-for="tag in tagOptions" :key="tag.id" :value="tag.tagCode">{{ tag.tagName }}</a-select-option>
              </a-select>
            </div>
          </div>
          <div class="drawer-footer">
            <a-button type="primary" icon="save" @click="saveMetaForm" :loading="metaSaving">保存</a-button>
            <a-button icon="rollback" style="margin-left:8px" @click="resetMetaForm">重置</a-button>
          </div>
        </div>
        <a-empty v-else description="未找到该表的元数据记录" style="margin-top:60px">
          <a-button type="primary" icon="plus" @click="createMetaRecord">创建元数据记录</a-button>
        </a-empty>
      </a-spin>
    </a-drawer>

    <!-- 未归属资产一键归集弹窗（2026-11-16） -->
    <a-modal
      title="归集未归属资产到数据架构"
      :visible="collectModalVisible"
      :confirm-loading="collecting"
      ok-text="确认归集"
      cancel-text="取消"
      width="760px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }"
      @ok="doCollect"
      @cancel="collectModalVisible = false"
    >
      <a-alert type="info" show-icon style="margin-bottom:12px">
        <template slot="message">
          已选 <b>{{ collectSelectedIds.length }}</b> / {{ unassignedTables.length }} 张。
          归集后这些表会挂到目标数据架构下，并同步到资产总览的归属统计。
        </template>
      </a-alert>

      <a-row :gutter="12" style="margin-bottom:12px">
        <a-col :span="12">
          <div class="collect-field-label">目标数据架构 <span style="color:#f5222d">*</span></div>
          <a-select
            v-model="collectTargetDomainId"
            placeholder="请选择数据架构"
            style="width:100%"
            show-search
            option-filter-prop="children"
          >
            <!-- 按层级缩进展示，与「数据架构管理」的树结构一致；
                 title 显示完整路径，长名字也能看清属于哪个父级 -->
            <a-select-option
              v-for="o in archOptions"
              :key="o.value"
              :value="o.value"
              :title="o.path"
            >
              <span class="arch-opt-label" :style="{ paddingLeft: (o.depth * 16) + 'px' }">
                <span v-if="o.depth > 0" class="arch-opt-branch">└</span>{{ o.label }}
              </span>
              <span class="arch-opt-count">（{{ o.tableCount }} 张）</span>
            </a-select-option>
          </a-select>
          <!-- 层级提示：选到 L1 时说明表会挂在顶层，避免误以为挂到了叶子 -->
          <div v-if="collectTargetNode" class="arch-opt-hint">
            路径：{{ collectTargetNode.path }}
            <span v-if="!collectTargetNode.leaf" class="arch-opt-warn">
              （该节点非叶子，按 DCMM 规范表应挂在「业务过程 / 逻辑数据实体」上）
            </span>
          </div>
        </a-col>
        <a-col :span="12">
          <div class="collect-field-label">筛选表</div>
          <a-input-search v-model="collectSearchKw" placeholder="按表名/中文名过滤" allow-clear />
        </a-col>
      </a-row>

      <a-table
        :columns="collectColumns"
        :data-source="collectCandidates"
        :row-selection="{ selectedRowKeys: collectSelectedIds, onChange: onCollectSelect }"
        :pagination="{ pageSize: 10, showTotal: t => '共 ' + t + ' 张' }"
        size="small"
        row-key="metaId"
      />
    </a-modal>

    <!-- 批量移出弹窗（归集的反向操作，2026-11-17） -->
    <a-modal
      title="从数据架构移出表"
      :visible="removeModalVisible"
      :confirm-loading="removing"
      ok-text="确认移出"
      cancel-text="取消"
      width="760px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }"
      @ok="doRemove"
      @cancel="removeModalVisible = false"
    >
      <a-alert type="warning" show-icon style="margin-bottom:12px">
        <template slot="message">
          将把选中表从「<b>{{ removeSourceNode && removeSourceNode.title }}</b>」移出，
          移出后归入「未归属数据架构」。表本身的元数据、标签、权责不受影响。
        </template>
      </a-alert>

      <div style="margin-bottom:12px">
        <a-input-search v-model="removeSearchKw" placeholder="按表名/中文名过滤" allow-clear />
      </div>

      <a-table
        :columns="collectColumns"
        :data-source="removeCandidates"
        :row-selection="{ selectedRowKeys: removeSelectedIds, onChange: onRemoveSelect }"
        :pagination="{ pageSize: 10, showTotal: t => '共 ' + t + ' 张' }"
        size="small"
        row-key="metaId"
      />
    </a-modal>
  </div>
</template>

<script>
import tableMetaService from '../data/tableMetaService'
import schemaService from '../data/schemaService'
import businessDomainService from '../data/businessDomainService'
import labelDictService from '../data/labelDictService'
import businessTagService from '../data/businessTagService'
import { UPDATE_FREQUENCY_OPTIONS, DATA_VOLUME_OPTIONS } from '../data/dictConstants'
import { itemService, STANDARD } from '../data/standardService'
import { get, put } from '../utils/request'
import { TYPE_LABELS, TYPE_COLORS } from '../data/standardTypes'
import AITableCreator from '@projectPages/avicit/form/dataGovernance/components/AITableCreator.vue'

// 权责划分默认值：IT / 数据负责单位固定归属流程与数字化部下属办
const DEFAULT_IT_OWNER_DEPT = '流程与数字化部-数字化工程办'
const DEFAULT_DATA_OWNER_DEPT = '流程与数字化部-数据治理办'

export default {
  name: 'MetaWorkspaceContainer',
  components: { AITableCreator },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      showAiModal: false,
      stats: { tableCount: 0, columnCount: 0, tagCoverage: 0, modelCount: 0 },
      selectedTableName: '',
      selectedSchema: '',
      selectedKeys: [],
      searchKeyword: '',
      showColumns: true,
      selectedTableModeled: false,
      portraitCollapsed: false,
      tagData: {},
      metaDrawerVisible: false,
      metaLoading: false,
      metaSaving: false,
      metaForm: {},
      metaFormBackup: null,
      domainTreeData: [],
      tagOptions: [],
      // 统一字典（见 data/dictConstants.js）
      updateFrequencyOptions: UPDATE_FREQUENCY_OPTIONS,
      dataVolumeOptions: DATA_VOLUME_OPTIONS,
      labelOptions: { assetCategories: [], securityCategories: [], securityLevels: {}, layerTypes: [] },
      // ===== 以下属性由 mock loader 在 mounted 中注入，必须在 data 中声明以保证 Vue 2 响应性 =====
      sourceSchemaTableTree: [],
      sourceSchemaColumnsData: {},
      sourceSchemaConstraints: {},
      sourceSchemaColumnCount: 0,   // 全库字段总数（真实模式来自表摘要 columnCount 累加）
      sourceSchemaDefaultColumns: [],
      sourceTables: [],
      modelDesignList: [],
      // ===== 树懒加载（真实模式：表空间→表 按展开渲染） =====
      sourceTableSummaries: [],     // 全量表摘要（内存表数据来源，含 pkColumn/fkCount/columnCount/modeled）
      totalTableCount: 0,           // 全量表数（来自摘要，用于统计；mock 模式回退树累加）
      searchResultTree: [],         // 远程搜索结果树（searchKeyword 非空时替代懒加载树）
      expandedKeys: [],             // 受控展开的表空间
      tableSearchTimer: null,       // 表搜索防抖定时器
      // ===== 左侧树分类维度（2026-11-16 新增「按数据架构」） =====
      // tablespace：按表空间分组（原有行为，默认保持，避免影响存量使用习惯）
      // architecture：按数据架构树分组，末级节点为物理表
      treeMode: 'tablespace',
      architectureTreeData: [],     // 数据架构树（含挂载的物理表叶子节点）
      architectureLoaded: false,    // 是否已加载过（懒加载，首次切换才拉数据）
      architectureLoading: false,
      // ===== 未归属资产归集（2026-11-16） =====
      collectModalVisible: false,
      collectTargetDomainId: undefined,
      collectSelectedIds: [],
      collectSearchKw: '',
      collecting: false,
      // ===== 批量移出（归集的反向操作，2026-11-17） =====
      removeModalVisible: false,
      removeSourceNode: null,
      removeSelectedIds: [],
      removeSearchKw: '',
      removing: false,
      // ===== 字段标准绑定（标准目录-标准条目列） =====
      columnBindingMap: {},
      // ===== 字段全部锚点（标准/数据元/术语，M1 统一绑定模型）=====
      columnAnchorMap: {},
      standardDetailVisible: false,
      standardDetailLoading: false,
      currentStandardItem: null
    }
  },
  computed: {
    filteredTree() {
      const kw = (this.searchKeyword || '').trim()
      if (!kw) return this.sourceSchemaTableTree || []
      // 懒加载树下无法本地过滤，改用远程搜索结果树
      return this.searchResultTree || []
    },
    /**
     * 当前左侧树数据（按分类维度切换）。
     *
     * <p>两种模式的数据结构一致：非叶子节点 isLeaf=false，叶子为物理表节点
     * （携带 tableName / tablespace / pkColumn / fkCount），因此右侧检视器
     * 与 onTreeSelect 逻辑无需区分来源。</p>
     */
    currentTreeData() {
      return this.treeMode === 'architecture'
        ? this.filteredArchitectureTree
        : this.filteredTree
    },
    /**
     * 架构树搜索过滤（本地）。
     *
     * <p>与表空间模式不同：架构树已在内存里持有全量 616 张表，
     * 无需远程搜索；按表名/中文名匹配后保留其所在架构节点（含父链），
     * 避免搜索结果里出现孤立的表节点、丢失上下文。</p>
     */
    filteredArchitectureTree() {
      const kw = (this.searchKeyword || '').trim().toUpperCase()
      if (!kw) return this.architectureTreeData || []

      const filterNodes = (nodes) => {
        const out = []
        ;(nodes || []).forEach(n => {
          if (n.isLeaf) {
            const hay = ((n.tableName || '') + ' ' + (n.tableAlias || '')).toUpperCase()
            if (hay.indexOf(kw) >= 0) out.push(n)
            return
          }
          const kids = filterNodes(n.children)
          if (kids.length) {
            out.push({ ...n, children: kids, tableCount: kids.length })
          }
        })
        return out
      }
      return filterNodes(this.architectureTreeData)
    },
    /** 未归属数据架构的表节点（归集弹窗的数据源） */
    unassignedTables() {
      const node = (this.architectureTreeData || []).find(n => n.unassigned)
      return node ? (node.children || []) : []
    },
    /**
     * 可选的目标架构：**递归展开整棵树**，带层级深度与完整路径。
     *
     * <p>原实现只取了第一层（.filter(n => n.archNode).map(...)），
     * 导致「数据架构管理」里建的子架构在下拉框里完全看不到、也选不了；
     * 且选项只有节点名、没有层级关系，看起来不像一棵树。</p>
     *
     * <p>现在按 depth 做缩进、携带 path（父 / 子 / 孙）作为 hover 提示与写入值，
     * 与「配置与字典 → 数据架构管理」的树结构保持一致。</p>
     */
    archOptions() {
      const out = []
      const walk = (nodes, depth, parentPath) => {
        (nodes || []).forEach(n => {
          if (!n.archNode || n.unassigned) return
          const path = parentPath ? (parentPath + ' / ' + n.title) : String(n.title)
          out.push({
            value: String(n.key).replace('arch:', ''),
            label: n.title,
            path,
            depth,
            tableCount: n.tableCount || 0,
            // FLOW / ENTITY 是 DCMM 规定可挂表的叶子；其余层级挂表属存量现状
            leaf: n.nodeType === 'FLOW' || n.nodeType === 'ENTITY'
          })
          // 只递归「架构子节点」，跳过挂在下面的表叶子
          const kids = (n.children || []).filter(c => c.archNode)
          if (kids.length) walk(kids, depth + 1, path)
        })
      }
      walk(this.architectureTreeData, 0, '')
      return out
    },
    /** 归集弹窗当前选中的架构节点（用于显示层级提示） */
    collectTargetNode() {
      if (this.collectTargetDomainId === undefined || this.collectTargetDomainId === null) return null
      return this.archOptions.find(o => String(o.value) === String(this.collectTargetDomainId)) || null
    },
    /** 移出弹窗的候选表（按关键字过滤） */
    removeCandidates() {
      const list = this.directTablesOf(this.removeSourceNode)
      const kw = (this.removeSearchKw || '').trim().toUpperCase()
      if (!kw) return list
      return list.filter(t =>
        ((t.tableName || '') + ' ' + (t.tableAlias || '')).toUpperCase().indexOf(kw) >= 0
      )
    },
    /** 归集弹窗表格列 */
    collectColumns() {
      return [
        { title: '物理表名', dataIndex: 'tableName', key: 'tableName', width: 240 },
        {
          title: '中文名',
          dataIndex: 'tableAlias',
          key: 'tableAlias',
          customRender: (text) => text || '-'
        },
        { title: '表空间', dataIndex: 'tablespace', key: 'tablespace', width: 150 }
      ]
    },
    /** 归集弹窗内按关键字过滤的候选表 */
    collectCandidates() {
      const kw = (this.collectSearchKw || '').trim().toUpperCase()
      const list = this.unassignedTables
      if (!kw) return list
      return list.filter(t =>
        ((t.tableName || '') + ' ' + (t.tableAlias || '')).toUpperCase().indexOf(kw) >= 0
      )
    },
    columnList() {
      if (!this.selectedTableName) return []
      const cols = (this.sourceSchemaColumnsData && this.sourceSchemaColumnsData[this.selectedTableName])
        || (this.sourceSchemaDefaultColumns || [])
      return cols
    },
    /**
     * 当前表是否配置了任一业务标签/元数据（画像卡显示条件之一）。
     * 未建模表只要配置了标签同样展示画像，与编辑标签抽屉口径一致。
     */
    hasTagData() {
      const t = this.tagData || {}
      return !!(t.tableAlias || t.description || t.ownerUser || t.domainId || t.domainName ||
        t.domainPath || t.updateFrequency || t.dataVolume || t.assetCategoryCode ||
        t.assetCategoryName || t.securityCategory || t.securityLevel || t.layerType ||
        (Array.isArray(t.businessTags) && t.businessTags.length))
    },
    currentSecurityLevels() {
      if (!this.metaForm.securityCategory) return []
      return this.labelOptions.securityLevels[this.metaForm.securityCategory] || []
    },
    itOwnerDeptPlaceholder() { return `默认：${DEFAULT_IT_OWNER_DEPT}` },
    dataOwnerDeptPlaceholder() { return `默认：${DEFAULT_DATA_OWNER_DEPT}` }
  },
  watch: {
    // 切换表时重新拉取该表的全部锚点（标准/数据元/术语）
    selectedTableName(val) {
      this.loadColumnAnchors(val)
    }
  },
  mounted() {
    this.loadStats()
    this.loadDomainTree()
    this.loadLabelOptions()
    this.loadTagOptions()
    // 从真实 schema / 表元数据接口加载数据
    this.loadRealSchemaData()
    // 加载字段标准绑定（用于「标准目录-标准条目」列）
    this.loadColumnBindings()
    // 支持从全局搜索/深链跳转按 tableName 定位到具体表
    this.applyEntryTableName()
  },
  methods: {
    // ====== 统计 ======
    loadStats() {
      try {
        // 表数：真实模式用表摘要总数；mock 模式/降级时从已加载树 children 累加
        let tableCount = this.totalTableCount || 0
        if (!tableCount) {
          ;(this.sourceSchemaTableTree || []).forEach(ts => { tableCount += (ts.children || []).length })
        }
        // 字段总数：真实模式用表摘要 columnCount 累加；mock 模式/降级时从已加载字段数据累加
        let columnCount = this.sourceSchemaColumnCount || 0
        if (!columnCount) {
          Object.values(this.sourceSchemaColumnsData || {}).forEach(arr => { columnCount += arr.length })
        }
        const tables = this.sourceTables || []
        const tagged = tables.filter(t => t.domainId).length
        const tagCoverage = tables.length ? Math.round((tagged / tables.length) * 100) : 0
        this.stats = { tableCount, columnCount, tagCoverage, modelCount: (this.modelDesignList || []).length }
      } catch (e) { console.error('loadStats error', e) }
    },

    // ====== 真实数据加载（schema / 表元数据接口） ======
    async loadRealSchemaData() {
      try {
        // 轻量表摘要（tableName/tablespace/pkColumn/fkCount/columnCount/modeled），
        // 作为「表空间→表」懒加载树的内存数据来源：替代 getAllTables 全量拉表 +
        // getAllColumnsBatch 全库字段明细预加载。首屏只渲染表空间节点，展开时按需填充表节点。
        const summaries = await schemaService.getTableSummaries()
        if (!summaries || !summaries.length) return
        this.sourceTableSummaries = summaries
        // 字段总数 / 表级主外键约束（供其他消费方）
        const constraintMap = {}
        let totalColumnCount = 0
        summaries.forEach(s => {
          constraintMap[(s.tableName || '').toUpperCase()] = {
            pkColumn: s.pkColumn || '',
            fkCount: s.fkCount || 0
          }
          totalColumnCount += s.columnCount || 0
        })
        this.sourceSchemaColumnsData = {}
        this.sourceSchemaConstraints = constraintMap
        this.sourceSchemaColumnCount = totalColumnCount
        this.totalTableCount = summaries.length
        // 表空间列表（去重，保持摘要返回顺序）+ 每空间表数；第一层 children 懒加载（展开时按需填充）
        const tsList = []
        const tsCountMap = {}
        summaries.forEach(s => {
          const ts = s.tablespace || 'DEFAULT'
          if (tsList.indexOf(ts) < 0) tsList.push(ts)
          tsCountMap[ts] = (tsCountMap[ts] || 0) + 1
        })
        this.sourceSchemaTableTree = tsList.map(ts => ({
          key: ts,
          title: ts,
          selectable: false,
          isLeaf: false,
          tablespace: ts,
          tableCount: tsCountMap[ts],
          children: []
        }))
        // 业务元数据列表：用于标签覆盖统计与 tag 数据回退
        try {
          const metaRes = await tableMetaService.getList({ pageNum: 1, pageSize: 200 })
          this.sourceTables = metaRes.data || []
        } catch (e) {
          this.sourceTables = []
        }
        this.loadStats()
        // 摘要就绪后再定位深链入口表（mounted 同步调用时数据未就绪会落空）
        this.applyEntryTableName()
      } catch (e) {
        console.error('loadRealSchemaData error', e)
      }
    },

    // ====== 字段标准绑定（标准目录-标准条目） ======
    async loadColumnBindings() {
      try {
        const res = await STANDARD.listTables()
        const tables = res.data || []
        const map = {}
        tables.forEach(t => {
          const tableName = t.tableName
          ;(t.columns || []).forEach(c => {
            if (c.bindingId == null) return
            const key = `${tableName}|${c.columnName}`.toUpperCase()
            map[key] = {
              itemId: c.itemId,
              itemCode: c.itemCode,
              itemName: c.itemName,
              catalogId: c.catalogId,
              catalogName: c.catalogName,
              standardType: c.standardType,
              isCompliant: c.isCompliant
            }
          })
        })
        this.columnBindingMap = map
      } catch (e) {
        console.error('loadColumnBindings error', e)
        this.columnBindingMap = {}
      }
    },
    getColumnBinding(col) {
      if (!col || !col.columnName) return null
      const key = `${this.selectedTableName}|${col.columnName}`.toUpperCase()
      return this.columnBindingMap[key] || null
    },
    /**
     * 加载当前表全部锚点（标准 / 数据元 / 术语）。
     * 一次请求拿整表锚点，按「表|字段」建索引供渲染时 O(1) 取值。
     */
    async loadColumnAnchors(tableName) {
      const tn = tableName || this.selectedTableName
      if (!tn) {
        this.columnAnchorMap = {}
        return
      }
      try {
        const res = await get('/standard-binding/anchors/table', {
          tableName: tn,
          tablespaceName: this.selectedSchema || ''
        })
        const grouped = (res && res.data) || {}
        const map = {}
        Object.keys(grouped).forEach(col => {
          map[`${tn}|${col}`.toUpperCase()] = grouped[col] || []
        })
        this.columnAnchorMap = map
      } catch (e) {
        // 接口失败保持空态：不臆造锚点
        this.columnAnchorMap = {}
      }
    },
    /** 取某字段的全部锚点 */
    getColumnAnchors(col) {
      if (!col || !col.columnName) return []
      const key = `${this.selectedTableName}|${col.columnName}`.toUpperCase()
      return this.columnAnchorMap[key] || []
    },
    /** 按锚点类型计数（STANDARD / DATA_ELEMENT / TERM） */
    countAnchor(col, type) {
      return this.getColumnAnchors(col).filter(a => (a.BIND_TYPE || a.bindType) === type).length
    },
    anchorLabel(type) {
      return { STANDARD: '标准', DATA_ELEMENT: '数据元', TERM: '术语' }[type] || type
    },
    anchorColor(type) {
      return { STANDARD: 'blue', DATA_ELEMENT: 'purple', TERM: 'green' }[type] || 'default'
    },
    standardLabel(col) {
      const b = this.getColumnBinding(col)
      if (!b) return ''
      const cat = b.catalogName || '未分类'
      const item = b.itemName || b.itemCode || '—'
      return `${cat} - ${item}`
    },
    async showStandardDetail(binding) {
      if (!binding || binding.itemId == null) return
      this.standardDetailVisible = true
      this.standardDetailLoading = true
      this.currentStandardItem = null
      try {
        this.currentStandardItem = await itemService.getDetail(binding.itemId)
      } catch (e) {
        this.$message.error('标准条目详情加载失败')
      } finally {
        this.standardDetailLoading = false
      }
    },
    standardTypeLabel(t) { return TYPE_LABELS[t] || t || '-' },
    standardTypeColor(t) { return TYPE_COLORS[t] || 'geekblue' },
    standardSeverityLabel(s) { return ({ MANDATORY: '强制(M)', RECOMMENDED: '推荐(R)', SUGGESTED: '建议(S)' })[s] || s || '-' },
    standardSeverityColor(s) { return s === 'MANDATORY' ? 'red' : s === 'RECOMMENDED' ? 'orange' : 'geekblue' },
    standardStatusLabel(s) { return ({ DRAFT: '草稿', REVIEW: '审批中', APPROVED: '已审批', EFFECTIVE: '已生效', DEPRECATED: '已废止', REVOKED: '已撤销' })[s] || s || '-' },
    standardStatusColor(s) { return ({ DRAFT: 'geekblue', REVIEW: 'blue', APPROVED: 'geekblue', EFFECTIVE: 'green', DEPRECATED: 'orange', REVOKED: 'red' })[s] || 'geekblue' },

    // ====== 树导航 ======
    // ====== 左侧树：按数据架构分类（2026-11-16 新增） ======
    /**
     * 切换分类维度。首次切到「按数据架构」时才拉数据（懒加载，避免首屏多一次请求）。
     */
    onTreeModeChange(e) {
      const mode = (e && e.target && e.target.value) || this.treeMode
      this.selectedKeys = []
      this.expandedKeys = []
      if (mode === 'architecture' && !this.architectureLoaded) {
        this.loadArchitectureTree()
      }
    },

    /**
     * 加载「数据架构树 + 末级物理表」。
     *
     * <p>数据来源两段拼接（后端无现成的「架构→表」聚合接口）：</p>
     * <ol>
     *   <li>{@code GET /business-domain/tree} —— 架构层级与名称</li>
     *   <li>{@code GET /table-meta/list?pageSize=1000} —— 全量表元数据（含 domainId）</li>
     * </ol>
     * <p>616 条约 120KB，与资产目录同量级；比新增后端接口更省事，且能复用已有缓存策略。</p>
     */
    async loadArchitectureTree() {
      this.architectureLoading = true
      try {
        const [domains, metaRes] = await Promise.all([
          businessDomainService.getTree().catch(() => []),
          tableMetaService.getList({ pageNum: 1, pageSize: 1000 }).catch(() => ({ data: [] }))
        ])
        const metas = (metaRes && metaRes.data) || []
        this.architectureTreeData = this.buildArchitectureTree(domains || [], metas)
        this.architectureLoaded = true
        // 默认展开根架构，让用户一眼看到全部分类
        this.expandedKeys = this.architectureTreeData.map(n => n.key)
      } catch (e) {
        this.architectureTreeData = []
      } finally {
        this.architectureLoading = false
      }
    },

    /**
     * 组装架构树：每个架构节点下 = 子架构 + 直属物理表；末尾补「未归属数据架构」。
     *
     * <p>未归属判定：元数据的 domainId 为空，或指向一个已不存在的架构 ID
     * （架构被删但表元数据没清理的历史数据）。这类表若不展示就会"消失"，
     * 因此单列一个节点，也便于管理员发现并补归。</p>
     */
    buildArchitectureTree(domains, metas) {
      const byDomain = {}
      const knownIds = {}
      const collectIds = (list) => {
        (list || []).forEach(d => {
          if (d && d.id != null) knownIds[String(d.id)] = true
          if (d && d.children && d.children.length) collectIds(d.children)
        })
      }
      collectIds(domains)

      // 表摘要索引：一次建 map，避免每张表都遍历一遍全量摘要
      const summaryMap = {}
      ;(this.sourceTableSummaries || []).forEach(s => {
        if (s && s.tableName) summaryMap[s.tableName.toUpperCase()] = s
      })

      const orphans = []
      metas.forEach(m => {
        if (!m || !m.tableName) return
        const did = m.domainId != null ? String(m.domainId) : ''
        if (did && knownIds[did]) {
          (byDomain[did] = byDomain[did] || []).push(m)
        } else {
          orphans.push(m)
        }
      })

      const toTableNode = (m) => {
        const tn = m.tableName
        const ts = m.tablespaceName || m.tablespace || ''
        const sum = summaryMap[(tn || '').toUpperCase()] || {}
        return {
          // key 复用「schema::table」格式，onTreeSelect 无需区分树来源
          key: ts + '::' + tn,
          title: tn,
          isLeaf: true,
          selectable: true,
          tableName: tn,
          tablespace: ts,
          tableAlias: m.tableAlias || '',
          pkColumn: sum.pkColumn,
          fkCount: sum.fkCount,
          // 归集弹窗需要：metaId 定位、meta 整包回传
          // （PUT /table-meta/{id} 是全量赋值，只传 domainId 会把其他标签清空）
          metaId: m.id,
          meta: m
        }
      }

      const build = (list) => (list || []).map(d => {
        const childNodes = build(d.children)
        const tableNodes = (byDomain[String(d.id)] || [])
          .map(toTableNode)
          .sort((a, b) => (a.tableName || '').localeCompare(b.tableName || ''))
        const count = tableNodes.length + childNodes.reduce((s, c) => s + (c.tableCount || 0), 0)
        return {
          key: 'arch:' + d.id,
          title: d.name || d.domainName || d.code || ('架构#' + d.id),
          isLeaf: false,
          selectable: false,
          archNode: true,
          nodeType: d.nodeType,
          tableCount: count,
          children: childNodes.concat(tableNodes)
        }
      })

      const roots = build(domains)
      if (orphans.length) {
        const tableNodes = orphans.map(toTableNode)
          .sort((a, b) => (a.tableName || '').localeCompare(b.tableName || ''))
        roots.push({
          key: 'arch:__unassigned__',
          title: '未归属数据架构',
          isLeaf: false,
          selectable: false,
          archNode: true,
          unassigned: true,
          tableCount: tableNodes.length,
          children: tableNodes
        })
      }
      return roots
    },

    // ====== 批量移出（归集的反向操作，2026-11-17） ======
    /**
     * 某个架构节点下的直属物理表（不含子架构的表，子架构由各自节点处理）。
     *
     * <p><b>必须定义在 methods 而非 computed</b>：它需要入参 node，
     * 若放进 computed 会被 Vue 当作无参 getter 求值成数组，
     * 导致 this.directTablesOf 不是函数 —— 模板渲染时调用即抛 TypeError，
     * 整个组件渲染中断（2026-11-17 因此出现过一次白屏）。</p>
     */
    directTablesOf(node) {
      if (!node || !node.children) return []
      return node.children.filter(c => c.isLeaf && c.metaId)
    },
    /** 该架构节点是否有直属表（模板里控制「移出」图标是否出现） */
    hasDirectTables(node) {
      return this.directTablesOf(node).length > 0
    },
    /** 打开移出弹窗：默认全选该架构的直属表 */
    openRemoveModal(node) {
      const tables = this.directTablesOf(node)
      if (!tables.length) {
        this.$message.info('该数据架构下没有直属的表')
        return
      }
      this.removeSourceNode = node
      this.removeSearchKw = ''
      this.removeSelectedIds = tables.map(t => t.metaId)
      this.removeModalVisible = true
    },
    onRemoveSelect(keys) {
      this.removeSelectedIds = keys || []
    },
    /**
     * 执行批量移出：把选中表的 domainId 置空，回到「未归属数据架构」。
     *
     * <p>与归集对称：整包回传 meta（PUT 全量赋值，只传 domainId 会清空其他字段）；
     * 分批提交（每批 8 个）避免打满连接池。</p>
     */
    async doRemove() {
      if (!this.removeSelectedIds.length) {
        this.$message.warning('请选择要移出的表')
        return
      }
      const srcName = this.removeSourceNode ? this.removeSourceNode.title : ''
      this.removing = true
      let ok = 0
      let fail = 0
      try {
        const byId = {}
        this.directTablesOf(this.removeSourceNode).forEach(t => { byId[t.metaId] = t })
        const ids = this.removeSelectedIds.slice()
        const BATCH = 8
        for (let i = 0; i < ids.length; i += BATCH) {
          const chunk = ids.slice(i, i + BATCH)
          const results = await Promise.all(chunk.map(id => {
            const t = byId[id]
            if (!t || !t.metaId) return Promise.resolve(false)
            return put('/table-meta/' + t.metaId, {
              ...t.meta,
              domainId: null,
              domainPath: null
            }).then(() => true).catch(() => false)
          }))
          results.forEach(r => { r ? ok++ : fail++ })
        }
      } finally {
        this.removing = false
      }

      if (ok) {
        this.$message.success('已从「' + srcName + '」移出 ' + ok + ' 张表' +
          (fail ? '，' + fail + ' 张失败' : ''))
      }
      if (fail) {
        this.$message.error(fail + ' 张表移出失败，请重试')
      }
      if (ok) {
        this.removeModalVisible = false
        this.architectureLoaded = false
        await this.loadArchitectureTree()
        this.loadStats()
      }
    },

    // ====== 未归属资产一键归集（2026-11-16） ======
    /** 打开归集弹窗：默认全选未归属表，避免用户逐条勾 */
    openCollectModal() {
      if (!this.unassignedTables.length) {
        this.$message.info('当前没有未归属数据架构的表')
        return
      }
      this.collectTargetDomainId = undefined
      this.collectSearchKw = ''
      this.collectSelectedIds = this.unassignedTables.map(t => t.metaId)
      this.collectModalVisible = true
    },
    onCollectSelect(keys) {
      this.collectSelectedIds = keys || []
    },
    /**
     * 执行归集：批量把选中表挂到目标数据架构。
     *
     * <p>两点必须注意：</p>
     * <ul>
     *   <li><b>整包回传 meta</b>：{@code PUT /table-meta/{id}} 的更新语句是全量赋值，
     *       只传 domainId 会把表别名、标签、权责等其他字段清空，因此必须 {...meta} 展开；</li>
     *   <li><b>分批提交</b>：一次 Promise.all 并发 50+ 请求会打满连接池
     *       （此前已出现过 ORA-12516），按 8 个一批串行推进。</li>
     * </ul>
     */
    async doCollect() {
      if (!this.collectTargetDomainId) {
        this.$message.warning('请选择目标数据架构')
        return
      }
      if (!this.collectSelectedIds.length) {
        this.$message.warning('请选择要归集的表')
        return
      }
      const target = this.archOptions.find(o => String(o.value) === String(this.collectTargetDomainId))
      // 写入完整层级路径（如「主数据域 / 物料主题域 / 物料主数据」），
      // 而不是只有节点名 —— 元数据侧的 DOMAIN_PATH 用于画像与打标展示
      const domainPath = target ? target.path : ''

      this.collecting = true
      let ok = 0
      let fail = 0
      try {
        const byId = {}
        this.unassignedTables.forEach(t => { byId[t.metaId] = t })
        const ids = this.collectSelectedIds.slice()
        const BATCH = 8
        for (let i = 0; i < ids.length; i += BATCH) {
          const chunk = ids.slice(i, i + BATCH)
          const results = await Promise.all(chunk.map(id => {
            const t = byId[id]
            if (!t || !t.metaId) return Promise.resolve(false)
            return put('/table-meta/' + t.metaId, {
              ...t.meta,
              domainId: this.collectTargetDomainId,
              domainPath
            }).then(() => true).catch(() => false)
          }))
          results.forEach(r => { r ? ok++ : fail++ })
        }
      } finally {
        this.collecting = false
      }

      if (ok) {
        this.$message.success('成功归集 ' + ok + ' 张表到「' + (target ? target.label : '') + '」' +
          (fail ? '，' + fail + ' 张失败' : ''))
      }
      if (fail) {
        this.$message.error(fail + ' 张表归集失败，请重试或检查数据')
      }
      if (ok) {
        this.collectModalVisible = false
        // 重新拉取，让架构树与表数立即反映归集结果
        this.architectureLoaded = false
        await this.loadArchitectureTree()
        this.loadStats()
      }
    },

    onTreeSelect(selectedKeys, info) {
      if (selectedKeys.length === 0) return
      const key = selectedKeys[0]
      if (typeof key === 'string' && key.includes('::')) {
        const [schema, tableName] = key.split('::')
        this.selectedTableName = tableName
        this.selectedSchema = schema
        this.selectedKeys = selectedKeys
        this.ensureColumnsLoaded(tableName)
        this.updateSelectionState()
        this.loadTagDisplayData()
      }
    },
    // ====== 树懒加载 + 搜索 ======
    /**
     * 从内存摘要中取单表摘要（用于构建树节点）
     * @param {string} tablespace - 表空间名
     * @param {string} tableName - 表名
     * @returns {Object} 摘要对象（缺省为空对象）
     */
    findSummary(tablespace, tableName) {
      const tn = (tableName || '').toUpperCase()
      return (this.sourceTableSummaries || []).find(s =>
        ((s.tablespace || 'DEFAULT') === tablespace) &&
        (s.tableName || '').toUpperCase() === tn
      ) || {}
    },
    /**
     * 构建单表树节点（含主外键/建模标记）
     * @param {string} tablespace - 表空间名
     * @param {string} tableName - 表名
     * @returns {Object} 树节点
     */
    buildTableNode(tablespace, tableName) {
      const s = this.findSummary(tablespace, tableName)
      return {
        key: tablespace + '::' + tableName,
        title: tableName,
        isLeaf: true,
        tableName: tableName,
        tablespace: tablespace,
        modeled: !!s.modeled,
        pkColumn: s.pkColumn || '',
        fkCount: s.fkCount || 0
      }
    },
    /**
     * 构建某表空间下的所有表节点（从内存摘要过滤，无需后端请求）
     * @param {string} tablespace - 表空间名
     * @returns {Array<Object>} 表节点数组
     */
    buildTableNodes(tablespace) {
      return (this.sourceTableSummaries || [])
        .filter(s => (s.tablespace || 'DEFAULT') === tablespace)
        .map(s => this.buildTableNode(tablespace, s.tableName))
    },
    /**
     * 填充某表空间节点的 children（幂等：已有 children 则跳过）
     * @param {string} tablespace - 表空间 key
     */
    fillTablespaceChildren(tablespace) {
      if (!tablespace) return
      const tree = (this.sourceSchemaTableTree || []).map(node => {
        if (node.key === tablespace && (!node.children || !node.children.length)) {
          return { ...node, children: this.buildTableNodes(tablespace) }
        }
        return node
      })
      this.sourceSchemaTableTree = tree
    },
    /**
     * 树展开处理：受控展开 + 按需填充该表空间下的表节点（懒加载核心）
     * @param {Array<string>} expandedKeys - 当前展开的 key 集合
     */
    onTreeExpand(expandedKeys) {
      this.expandedKeys = expandedKeys || []
      // 对每个展开的表空间，确保 children 已加载（内存摘要过滤，幂等）
      let changed = false
      const tree = (this.sourceSchemaTableTree || []).map(node => {
        if (node.key.indexOf('::') < 0 && this.expandedKeys.indexOf(node.key) >= 0 &&
            (!node.children || !node.children.length)) {
          changed = true
          return { ...node, children: this.buildTableNodes(node.key) }
        }
        return node
      })
      if (changed) this.sourceSchemaTableTree = tree
    },
    /**
     * 表名搜索（真实模式远程搜索，mock 模式本地过滤由 filteredTree 处理）
     * 防抖 300ms，结果构建为搜索结果树以复用现有 onTreeSelect 解析逻辑
     */
    onSearchChange() {
      const kw = (this.searchKeyword || '').trim()
      if (this.tableSearchTimer) { clearTimeout(this.tableSearchTimer); this.tableSearchTimer = null }
      if (!kw) {
        this.searchResultTree = []
        return
      }
      // 架构模式在内存里过滤（filteredArchitectureTree），无需远程搜索
      if (this.treeMode === 'architecture') {
        return
      }
      this.tableSearchTimer = setTimeout(() => { this.runTableSearch(kw) }, 300)
    },
    async runTableSearch(kw) {
      try {
        const list = await schemaService.searchTables(kw)
        // 扁平化搜索结果（表节点直列，无表空间分组），
        // 避免搜索结果树与懒加载树的展开状态互相干扰
        this.searchResultTree = (list || []).map(t => {
          const ts = t.tablespace || 'DEFAULT'
          return this.buildTableNode(ts, t.tableName)
        })
      } catch (e) {
        this.searchResultTree = []
      }
    },

    // ====== 表选中联动 ======
    onTableSelected({ tableName, schema }) {
      this.selectedTableName = tableName
      this.selectedSchema = schema
      this.selectedKeys = [schema + '::' + tableName]
      this.ensureColumnsLoaded(tableName)
      this.updateSelectionState()
      this.loadTagDisplayData()
    },
    /**
     * 按需加载单表字段（批量预加载失败或未覆盖该表时的兜底）。
     * getColumns 自带缓存 + 去重，重复选中不会重复请求。
     */
    async ensureColumnsLoaded(tableName) {
      if (!tableName) return
      const data = this.sourceSchemaColumnsData || {}
      if (data[tableName] && data[tableName].length) return
      // tablespace：优先 selectedSchema（字符串），缺失时从懒加载树节点回退查找
      let tablespace = this.selectedSchema || ''
      if (!tablespace) {
        const ts = (this.sourceSchemaTableTree || [])
          .find(t => (t.children || []).some(c => c.tableName === tableName))
        tablespace = (ts && (ts.key || ts.title)) || ''
      }
      try {
        const cols = await schemaService.getColumns(tableName, tablespace)
        // 响应式更新：整对象替换以触发 computed 重算
        this.sourceSchemaColumnsData = { ...data, [tableName]: cols || [] }
        this.loadStats()
      } catch (e) {
        // 失败保持现状，getColumns 内部已带 1 次自动重试
      }
    },
    // ====== 根据表名解析「已建模/未建模」并同步画像折叠态 ======
    updateSelectionState() {
      // 懒加载树下目标表可能未展开，直接从内存摘要解析 modeled
      const s = (this.sourceTableSummaries || []).find(x =>
        (x.tableName || '').toUpperCase() === (this.selectedTableName || '').toUpperCase()
      )
      const modeled = !!s && !!s.modeled
      this.selectedTableModeled = modeled
      // 未建模种子表：默认收起标签画像，突出真实表结构（字段/主外键/注释）
      this.portraitCollapsed = !modeled
    },
    // ====== 入口参数定位：按 tableName 定位到具体表（全局搜索/深链跳转） ======
    applyEntryTableName() {
      const tableName = this.pageParams && this.pageParams.tableName
      if (!tableName) return
      // 懒加载树：从内存摘要定位表空间，展开并选中
      const s = (this.sourceTableSummaries || []).find(x =>
        (x.tableName || '').toUpperCase() === tableName.toUpperCase()
      )
      if (!s) return
      const ts = s.tablespace || 'DEFAULT'
      this.selectedTableName = s.tableName
      this.selectedSchema = ts
      this.selectedKeys = [ts + '::' + s.tableName]
      // 展开目标表空间并填充 children，使树中可见且高亮
      if (this.expandedKeys.indexOf(ts) < 0) {
        this.expandedKeys = [...this.expandedKeys, ts]
      }
      this.fillTablespaceChildren(ts)
      this.ensureColumnsLoaded(s.tableName)
      this.updateSelectionState()
      this.loadTagDisplayData()
    },
    toggleColumns() { this.showColumns = !this.showColumns },

    // ====== 标签展示数据 ======
    async loadTagDisplayData() {
      // 2026-08-31 整改：已建模/未建模统一走真实业务元数据。
      // 原逻辑对未建模表直接清空 tagData，导致已配置标签的未建模表（如 BD_BP_A_COMMON_M）画像无数据，
      // 与编辑标签抽屉（不检查 modeled）数据不一致。
      try {
        const found = await tableMetaService.findBySchemaName(this.selectedSchema, this.selectedTableName)
        if (found) {
          const detail = await tableMetaService.getDetail(found.id)
          this.tagData = {
            tableName: found.tableName,
            tableAlias: detail.tableAlias || found.tableAlias || '',
            description: detail.description || '',
            bizOwnerDept: detail.bizOwnerDept || found.bizOwnerDept || '',
            bizOwnerLeader: detail.bizOwnerLeader || found.bizOwnerLeader || '',
            bizOwnerUser: detail.bizOwnerUser || found.bizOwnerUser || '',
            itOwnerDept: detail.itOwnerDept || found.itOwnerDept || DEFAULT_IT_OWNER_DEPT,
            itOwnerLeader: detail.itOwnerLeader || found.itOwnerLeader || '',
            itOwnerUser: detail.itOwnerUser || found.itOwnerUser || '',
            dataOwnerDept: detail.dataOwnerDept || found.dataOwnerDept || DEFAULT_DATA_OWNER_DEPT,
            dataOwnerLeader: detail.dataOwnerLeader || found.dataOwnerLeader || '',
            ownerUser: detail.ownerUser || found.ownerUser || '',
            domainId: detail.domainId || found.domainId || null,
            domainName: detail.domainName || found.domainName || this.getDomainNameById(detail.domainId || found.domainId),
            domainPath: detail.domainPath || found.domainPath || '',
            updateFrequency: detail.updateFrequency || '',
            dataVolume: detail.dataVolume || '',
            assetCategoryCode: detail.assetCategoryCode || found.assetCategoryCode || '',
            assetCategoryName: detail.assetCategoryName || found.assetCategoryName || '',
            securityCategory: detail.securityCategory || found.securityCategory || '',
            securityLevel: detail.securityLevel || found.securityLevel || '',
            layerType: detail.layerType || found.layerType || '',
            businessTags: this.normalizeTags(detail.businessTags || found.businessTags)
          }
        } else {
          this.tagData = this.getFallbackTagData()
        }
      } catch (e) {
        this.tagData = this.getFallbackTagData()
      }
      // 未建模但配置了标签的表：画像加载到真实数据后自动展开，避免用户误以为没有数据
      if (!this.selectedTableModeled && this.hasTagData) {
        this.portraitCollapsed = false
      }
    },

    /**
     * 画像数据回退（原 getMockTagData）：主接口未找到/异常时从业务元数据列表取真实字段。
     * 注意：字段名必须与 TABLE_BUSINESS_META 列表接口对齐（tableAlias/businessTags/...），
     * 旧实现使用 tableCnName/getMockBizTags 等错位字段与演示数据生成器，导致画像与编辑抽屉不一致。
     */
    getFallbackTagData() {
      const tables = this.sourceTables || []
      const match = tables.find(t => t.tableName === this.selectedTableName)
      if (match) {
        return {
          tableName: match.tableName,
          tableAlias: match.tableAlias || '',
          description: match.description || '',
          ownerUser: match.ownerUser || '',
          domainId: match.domainId,
          domainName: match.domainName || '',
          domainPath: match.domainPath || '',
          updateFrequency: match.updateFrequency || '',
          dataVolume: match.dataVolume || '',
          assetCategoryCode: match.assetCategoryCode || '',
          assetCategoryName: match.assetCategoryName || '',
          securityCategory: match.securityCategory || '',
          securityLevel: match.securityLevel || '',
          layerType: match.layerType || '',
          businessTags: this.normalizeTags(match.businessTags)
        }
      }
      return { tableName: this.selectedTableName, tableAlias: '', description: '', ownerUser: '', domainId: null, domainName: '', domainPath: '', updateFrequency: '', dataVolume: '', assetCategoryCode: '', assetCategoryName: '', securityCategory: '', securityLevel: '', layerType: '', businessTags: [] }
    },

    // ====== Mock 数据辅助 ======
    normalizeTags(tags) {
      if (!tags) return []
      if (Array.isArray(tags)) return tags
      if (typeof tags === 'string') {
        return tags.split(/[,，]/).map(s => s.trim()).filter(Boolean)
      }
      return []
    },
    /**
     * 资产分类下拉项文案：按三级树层级缩进显示
     * 2026-09-12 收敛：选项来源改为 ASSET_CATEGORY 三级目录树（带 levelNum/parentId），
     *   一级=结构化/半结构化/非结构化，二三级=业务类别，用全角空格缩进体现层级。
     */
    assetCategoryOptionLabel(c) {
      const indent = '\u3000'.repeat(Math.max(0, (c.levelNum || 1) - 1))
      return indent + (c.name || '') + (c.code ? '（' + c.code + '）' : '')
    },

    /**
     * 业务标签展示文案：兼容「字典编码」与「历史中文文本」
     * 2026-09-12 收敛：写入值由 tagName 改为 tagCode（可 JOIN 字典）；
     *   历史数据可能是中文名或自定义业务词，按字典映射后原样兜底，避免展示成裸编码。
     */
    tagDisplayLabel(v) {
      if (!v) return ''
      const hit = (this.tagOptions || []).find(t => t.tagCode === v)
      return hit ? hit.tagName : v
    },

    /**
     * 业务域名称兜底：同样取自业务域树，避免硬编码域名称与【业务域管理】不一致。
     */
    getDomainNameById(id) {
      if (!id) return ''
      const path = this.findDomainPath(id)
      return path ? path.split('/').pop() : ''
    },
    getDomainPathByCode(code) {
      const map = { 'MFG': '生产制造域/质量管控/检验', 'FLIGHT': '飞行数据域/航班运行', 'ENGINE': '发动机数据域/发动机健康', 'MAINT': '维修保障域/维修作业', 'FINANCE': '财务数据域/成本管理', 'HR': '人力资源域/培训管理' }
      return map[code] || ''
    },
    // ====== 展示辅助 ======
    getTablespaceColor(ts) {
      const colors = { 'FLIGHT_DATA': '#1890ff', 'ENGINE_DATA': '#fa8c16', 'MAINT_DATA': '#52c41a', 'QUALITY_DATA': '#722ed1', 'TRAIN_DATA': '#eb2f96', 'FINANCE_DATA': '#f5222d', 'HR_DATA': '#13c2c2' }
      return colors[ts] || '#1890ff'
    },
    getLayerColor(l) { return { 'ODS': 'blue', 'DWD': 'cyan', 'DWS': 'purple', 'DIM': 'geekblue', 'ADS': 'gold' }[l] || 'default' },
    getLayerName(l) { return { 'ODS': '贴源层', 'DWD': '明细事实层', 'DWS': '公共汇总层', 'DIM': '维度层', 'ADS': '应用层' }[l] || l },
    getSecurityCategoryName(c) { return { 'PERSONAL_INFO': '个人信息类', 'ORG_BUSINESS': '组织经营类', 'PUBLIC_DATA': '公共数据类', 'LEGAL_CONTROL': '法定管控类' }[c] || c },
    getSecColor(c) { return { 'PERSONAL_INFO': 'orange', 'ORG_BUSINESS': 'blue', 'PUBLIC_DATA': 'green', 'LEGAL_CONTROL': 'red' }[c] || 'default' },
    getChipBg(i) { return ['#E6F7FF', '#F6FFED', '#FFF7E6', '#FFF0F6', '#F9F0FF', '#E6FFFB'][i % 6] },
    getChipColor(i) { return ['#1890ff', '#52c41a', '#fa8c16', '#eb2f96', '#722ed1', '#13c2c2'][i % 6] },
    formatDataType(dataType, dataLength) {
      if (!dataType) return ''
      const t = String(dataType).trim()
      if (!dataLength) return t
      if (/[()（）]/.test(t)) return t
      return `${t}(${dataLength})`
    },

    // ====== 抽屉 ======
    async openMetaDrawer() {
      if (!this.selectedTableName) return
      this.metaDrawerVisible = true
      this.metaLoading = true
      try {
        const found = await tableMetaService.findBySchemaName(this.selectedSchema, this.selectedTableName)
        if (found) {
          const detail = await tableMetaService.getDetail(found.id)
          this.metaForm = {
            id: found.id, tableName: found.tableName,
            tableAlias: detail.tableAlias || found.tableAlias || '',
            description: detail.description || '',
            // ===== 权责划分：业务 / IT / 数据 三条责任线 =====
            bizOwnerDept: detail.bizOwnerDept || found.bizOwnerDept || '',
            bizOwnerLeader: detail.bizOwnerLeader || found.bizOwnerLeader || '',
            bizOwnerUser: detail.bizOwnerUser || found.bizOwnerUser || '',
            // IT / 数据负责单位为空时按需求落默认值（流程与数字化部下属办）
            itOwnerDept: detail.itOwnerDept || found.itOwnerDept || DEFAULT_IT_OWNER_DEPT,
            itOwnerLeader: detail.itOwnerLeader || found.itOwnerLeader || '',
            itOwnerUser: detail.itOwnerUser || found.itOwnerUser || '',
            dataOwnerDept: detail.dataOwnerDept || found.dataOwnerDept || DEFAULT_DATA_OWNER_DEPT,
            dataOwnerLeader: detail.dataOwnerLeader || found.dataOwnerLeader || '',
            ownerUser: detail.ownerUser || found.ownerUser || '',
            domainId: detail.domainId || found.domainId || null,
            updateFrequency: detail.updateFrequency || '',
            dataVolume: detail.dataVolume || '',
            assetCategoryCode: detail.assetCategoryCode || found.assetCategoryCode || '',
            assetCategoryName: detail.assetCategoryName || found.assetCategoryName || '',
            securityCategory: detail.securityCategory || found.securityCategory || '',
            securityLevel: detail.securityLevel || found.securityLevel || '',
            domainPath: detail.domainPath || found.domainPath || '',
            layerType: detail.layerType || found.layerType || '',
            businessTags: this.normalizeTags(detail.businessTags || found.businessTags)
          }
        } else {
          this.metaForm = this.buildEmptyForm()
        }
        this.metaFormBackup = JSON.parse(JSON.stringify(this.metaForm))
      } catch (e) {
        this.metaForm = this.buildEmptyForm()
        if (this.tagData.tableName) {
          Object.assign(this.metaForm, {
            tableAlias: this.tagData.tableAlias || '', description: this.tagData.description || '',
            bizOwnerDept: this.tagData.bizOwnerDept || '',
            bizOwnerLeader: this.tagData.bizOwnerLeader || '',
            bizOwnerUser: this.tagData.bizOwnerUser || '',
            itOwnerDept: this.tagData.itOwnerDept || DEFAULT_IT_OWNER_DEPT,
            itOwnerLeader: this.tagData.itOwnerLeader || '',
            itOwnerUser: this.tagData.itOwnerUser || '',
            dataOwnerDept: this.tagData.dataOwnerDept || DEFAULT_DATA_OWNER_DEPT,
            dataOwnerLeader: this.tagData.dataOwnerLeader || '',
            ownerUser: this.tagData.ownerUser || '', domainId: this.tagData.domainId || null,
            updateFrequency: this.tagData.updateFrequency || '', dataVolume: this.tagData.dataVolume || '',
            assetCategoryCode: this.tagData.assetCategoryCode || '', assetCategoryName: this.tagData.assetCategoryName || '',
            securityCategory: this.tagData.securityCategory || '', securityLevel: this.tagData.securityLevel || '',
            domainPath: this.tagData.domainPath || '', layerType: this.tagData.layerType || '',
            businessTags: this.tagData.businessTags || []
          })
        }
        this.metaFormBackup = JSON.parse(JSON.stringify(this.metaForm))
      } finally { this.metaLoading = false }
    },
    buildEmptyForm() {
      return {
        id: null, tableName: this.selectedTableName, tableAlias: '', description: '',
        // 权责划分：业务 / IT / 数据 三条责任线（IT、数据负责单位带默认值）
        bizOwnerDept: '', bizOwnerLeader: '', bizOwnerUser: '',
        itOwnerDept: DEFAULT_IT_OWNER_DEPT, itOwnerLeader: '', itOwnerUser: '',
        dataOwnerDept: DEFAULT_DATA_OWNER_DEPT, dataOwnerLeader: '', ownerUser: '',
        domainId: null, updateFrequency: '', dataVolume: '',
        assetCategoryCode: '', assetCategoryName: '', securityCategory: '', securityLevel: '',
        domainPath: '', layerType: '', businessTags: []
      }
    },
    createMetaRecord() { this.metaForm.id = null; this.metaFormBackup = null },
    async saveMetaForm() {
      this.metaSaving = true
      try {
        // businessTags 在表单内是数组（normalizeTags 拆分），后端 DTO 是 String（逗号分隔），
        // 直接提交数组会导致 Jackson 反序列化失败 → 500。提交前统一序列化为逗号分隔字符串。
        const payload = {
          ...this.metaForm,
          businessTags: Array.isArray(this.metaForm.businessTags)
            ? this.metaForm.businessTags.join(',')
            : (this.metaForm.businessTags || '')
        }
        if (payload.id) { await tableMetaService.update(payload.id, payload) }
        else { payload.id = null; const r = await tableMetaService.create(payload); if (r && r.data && r.data.id) this.metaForm.id = r.data.id }
        this.$message.success('元数据保存成功')
        this.metaFormBackup = JSON.parse(JSON.stringify(this.metaForm))
        this.loadTagDisplayData()
      } catch (e) { this.$message.error('保存失败') }
      finally { this.metaSaving = false }
    },
    resetMetaForm() { if (this.metaFormBackup) this.metaForm = JSON.parse(JSON.stringify(this.metaFormBackup)) },
    hasUnsavedChanges() {
      if (!this.metaFormBackup || !this.metaForm || !this.metaForm.tableName) return false
      return JSON.stringify(this.metaForm) !== JSON.stringify(this.metaFormBackup)
    },
    handleDrawerClose() {
      if (this.hasUnsavedChanges()) {
        this.$confirm({ title: '存在未保存的修改', content: '确定要关闭吗？', okType: 'danger', okText: '不保存关闭', cancelText: '继续编辑', onOk: () => { this.metaDrawerVisible = false } })
      } else { this.metaDrawerVisible = false }
    },

    // ====== 选项加载 ======
    /**
     * 所属业务域选项：唯一数据源与【配置与字典 → 业务域管理】页签的业务域树一致
     * （GET /business-domain/tree，id→value/key、name→title，children 递归保留层级）。
     * 接口异常时退回扁平列表（此时无层级）；不再使用硬编码 mock 业务域，
     * 避免下拉内容与业务域管理树不一致。
     */
    async loadDomainTree() {
      try {
        const tree = await businessDomainService.getTree()
        this.domainTreeData = businessDomainService.toTreeSelect(tree)
      } catch (e) {
        try {
          const list = await businessDomainService.getList()
          this.domainTreeData = (list || []).map(d => ({ title: d.name, value: d.id, key: d.id }))
        } catch (e2) {
          this.domainTreeData = []
        }
      }
    },
    onDomainChange(value) { this.metaForm.domainPath = value ? this.findDomainPath(value) : '' },
    /**
     * 按业务域树回溯选中节点全路径，写入 domainPath（如：生产制造域/MES制造执行/工单主题），
     * 保证「标签体系 → 业务归属」展示的层级与实际业务域树一致。
     */
    findDomainPath(value, nodes, prefix = '') {
      const list = nodes || this.domainTreeData || []
      for (const n of list) {
        const path = prefix ? `${prefix}/${n.title}` : n.title
        if (n.value === value) return path
        if (n.children && n.children.length) {
          const found = this.findDomainPath(value, n.children, path)
          if (found) return found
        }
      }
      return ''
    },
    async loadLabelOptions() { try { const o = await labelDictService.getOptions(); this.labelOptions = (o && o.assetCategories) ? o : this.getMockLabelOptions() } catch { this.labelOptions = this.getMockLabelOptions() } },
    async loadTagOptions() { try { const tags = await businessTagService.getList(); this.tagOptions = tags.filter(t => t.status === 'ACTIVE') } catch { this.tagOptions = [] } },
    getMockLabelOptions() {
      return {
        assetCategories: [ { code: 'STRUCT_FLIGHT', name: '飞行数据类' }, { code: 'STRUCT_ENGINE', name: '发动机数据类' }, { code: 'STRUCT_MAINT', name: '维修保障类' }, { code: 'STRUCT_MANUFACTURE', name: '生产制造类' }, { code: 'STRUCT_FINANCE', name: '财务类' }, { code: 'STRUCT_HR', name: '人力资源类' } ],
        securityCategories: [ { code: 'PERSONAL_INFO', name: '个人信息类' }, { code: 'ORG_BUSINESS', name: '组织经营类' }, { code: 'PUBLIC_DATA', name: '公共数据类' }, { code: 'LEGAL_CONTROL', name: '法定管控类' } ],
        securityLevels: { PERSONAL_INFO: [ { code: 'PI-L1', name: 'L1-一般' }, { code: 'PI-L2', name: 'L2-敏感' }, { code: 'PI-L3', name: 'L3-重要' } ], ORG_BUSINESS: [ { code: 'OB-L1', name: 'L1-内部' }, { code: 'OB-L2', name: 'L2-商业秘密' }, { code: 'OB-L3', name: 'L3-核心机密' } ], PUBLIC_DATA: [ { code: 'PD-L1', name: 'L1-无条件开放' }, { code: 'PD-L2', name: 'L2-有条件开放' }, { code: 'PD-L3', name: 'L3-不予开放' } ], LEGAL_CONTROL: [ { code: 'LC-L1', name: 'L1-一般管控' }, { code: 'LC-L2', name: 'L2-严格管控' }, { code: 'LC-L3', name: 'L3-重点管控' } ] },
        layerTypes: [ { code: 'ODS', name: '贴源层' }, { code: 'DWD', name: '明细事实层' }, { code: 'DWS', name: '公共汇总层' }, { code: 'DIM', name: '维度层' }, { code: 'ADS', name: '应用层' } ]
      }
    },
    /**
     * 资产分类变化：同步名称
     * 2026-09-12 修：原先只在「选中」时赋值（if (f)），**清空（allowClear）时 name 不跟着清**，
     *   导致保存后 ASSET_CATEGORY_CODE 为空而 ASSET_CATEGORY_NAME 残留；
     *   而画像卡片以 assetCategoryName 判断与展示 → 「清空了却仍显示旧分类」。清空时同步置空。
     */
    onAssetCategoryChange(c) {
      const f = this.labelOptions.assetCategories.find(x => x.code === c)
      this.metaForm.assetCategoryName = f ? f.name : ''
    },
    onSecurityCategoryChange() { this.metaForm.securityLevel = '' },
    onTableCreated() { this.showAiModal = false; this.loadStats() },
    handleSchemaNavigate(d) { this.$emit('navigate', d) }
  }
}
</script>

<style scoped>
.meta-workspace {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f7f8fa;
  padding: 0;
  overflow: hidden;
  font-size: 13px;
}

/* ===== 顶部统计条 ===== */
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: #fff;
  border-bottom: 1px solid #e8eaed;
  flex-shrink: 0;
}
.stat-group {
  display: flex;
  gap: 32px;
}
.stat-chip {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.stat-num {
  font-size: 22px;
  font-weight: 700;
  color: #1a1a1a;
  font-family: 'SF Mono', 'Consolas', monospace;
}
.stat-label {
  font-size: 12px;
  color: #8c8c8c;
}

/* ===== 主体布局 ===== */
.workspace-body {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
}

/* ===== 左侧树导航 ===== */
.tree-sidebar {
  width: 280px;
  flex-shrink: 0;
  background: #fff;
  border-right: 1px solid #e8eaed;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.tree-search {
  padding: 12px;
  border-bottom: 1px solid #f0f0f0;
  flex-shrink: 0;
}
/* 分类维度切换：按表空间 / 按数据架构 */
.tree-mode-switch {
  padding: 8px 12px 4px;
  flex-shrink: 0;
  border-bottom: 1px solid #f0f0f0;
  .ant-radio-group {
    display: flex;
    width: 100%;
  }
  .ant-radio-button-wrapper {
    flex: 1;
    text-align: center;
    padding: 0 6px;
    font-size: 12px;
  }
}
.tree-node-arch {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
  color: #531dab;
}
/* 架构节点的「批量移出」图标：默认隐形，hover 节点时显现 */
.arch-remove-btn {
  margin-left: 4px;
  font-size: 12px;
  color: #bfbfbf;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s, color 0.2s;
}
.ant-tree-node-content-wrapper:hover .arch-remove-btn {
  opacity: 1;
  color: #ff7a45;
}
.arch-remove-btn:hover {
  color: #f5222d !important;
}

/* 未归属资产归集入口 */
.collect-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 12px;
  background: #fffbe6;
  border-bottom: 1px solid #ffe58f;
  font-size: 12px;
  flex-shrink: 0;
}
.collect-text {
  color: #8c6d1f;
}
.collect-field-label {
  font-size: 12px;
  color: #595959;
  margin-bottom: 6px;
}

/* 架构下拉：层级缩进 + 表数 */
.arch-opt-label {
  display: inline-block;
}
.arch-opt-branch {
  color: #bfbfbf;
  margin-right: 4px;
  font-family: monospace;
}
.arch-opt-count {
  color: #bfbfbf;
  font-size: 12px;
  margin-left: 4px;
}
.arch-opt-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #8c8c8c;
  line-height: 1.6;
  word-break: break-all;
}
.arch-opt-warn {
  color: #d48806;
}

.tree-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 8px 4px;
}
.meta-tree {
  background: transparent;
}
.meta-tree .ant-tree-node-content-wrapper {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 13px;
}
.meta-tree .ant-tree-node-content-wrapper:hover {
  background: #f5f7fa;
}
.meta-tree .ant-tree-node-selected .ant-tree-node-content-wrapper {
  background: #e6f4ff;
  color: #1677ff;
  font-weight: 600;
}
.tree-node-ts {
  font-size: 12px;
  color: #8c8c8c;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
}
.tn-ts-count {
  color: #bfbfbf;
  font-weight: 400;
}
.tree-node-table {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
}
.tree-node-table .tn-name {
  font-family: 'SF Mono', 'Consolas', monospace;
}
.tree-node-table.active .tn-name {
  color: #1677ff;
  font-weight: 600;
}
.tn-pk {
  color: #faad14;
  font-size: 11px;
}
.tn-fk {
  color: #8c8c8c;
  font-size: 11px;
}

/* ===== 右侧主视图 ===== */
.detail-area {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  background: #f7f8fa;
}

/* 空状态 */
.empty-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
}
.empty-visual {
  opacity: 0.85;
}
.empty-hint {
  text-align: center;
}
.empty-title {
  font-size: 16px;
  font-weight: 600;
  color: #595959;
  margin-bottom: 4px;
}
.empty-desc {
  font-size: 13px;
  color: #bfbfbf;
}

/* ===== 元数据检视器 V9 ===== */
.inspector {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ① 紧凑头栏 */
.inspector-hero {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 8px 4px 12px;
  border-bottom: 1px solid #eaecf0;
}
.hero-main {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hero-table-name {
  font-size: 20px;
  font-weight: 700;
  color: #1a1a1a;
  margin: 0;
  font-family: 'SF Mono', 'Consolas', monospace;
  letter-spacing: 0.5px;
}
.hero-name-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.hero-badge {
  padding: 1px 8px;
  border-radius: 4px;
  background: #fff7e6;
  border: 1px solid #ffd591;
  color: #d46b08;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}
.hero-badge--modeled {
  background: #f6ffed;
  border-color: #b7eb8f;
  color: #389e0d;
}
.hero-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 18px;
}
.hero-alias,
.hero-desc {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  font-size: 13px;
  color: #595959;
  line-height: 1.5;
}
.hero-desc {
  max-width: 640px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hero-meta-label {
  font-size: 11px;
  color: #bfbfbf;
  font-weight: 500;
  letter-spacing: 0.5px;
  flex-shrink: 0;
}
.hero-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

/* ② 元数据画像卡 */
.portrait-card {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  overflow: hidden;
}
.portrait-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  border-bottom: 1px solid #f0f0f0;
}
.portrait-title {
  font-size: 14px;
  font-weight: 600;
  color: #1a1a1a;
  display: flex;
  align-items: center;
  gap: 6px;
}
.portrait-title .anticon { color: #1677ff; }
.portrait-sub {
  font-size: 12px;
  color: #bfbfbf;
}
.portrait-title-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.portrait-desc {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 20px;
  background: #fffbe6;
  border-left: 3px solid #faad14;
  font-size: 13px;
  color: #595959;
  line-height: 1.6;
  margin: 0;
}

.portrait-tags {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  background: #f0f0f0;
  margin: 0;
}
.pt-cell {
  background: #fff;
  display: flex;
  gap: 12px;
  padding: 14px 16px;
  transition: background 0.15s;
}
.pt-cell:hover { background: #fafbfc; }
.pt-cell.empty { opacity: 0.45; }
.pt-cell--full { grid-column: 1 / -1; }
.ptc-icon {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  flex-shrink: 0;
}
.pt-cell--asset .ptc-icon { background: #e6f4ff; color: #1677ff; }
.pt-cell--security .ptc-icon { background: #fff1f0; color: #f5222d; }
.pt-cell--layer .ptc-icon { background: #f6ffed; color: #52c41a; }
.pt-cell--domain .ptc-icon { background: #f9f0ff; color: #722ed1; }
.pt-cell--biz .ptc-icon { background: #e6fffb; color: #13c2c2; }

.ptc-body { flex: 1; min-width: 0; }
.ptc-label {
  font-size: 11px;
  color: #8c8c8c;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
}
.ptc-value {
  font-size: 14px;
  font-weight: 600;
  color: #262626;
}
.sec-level-badge {
  display: inline-block;
  margin-left: 6px;
  padding: 0 6px;
  border-radius: 3px;
  background: #fff1f0;
  color: #f5222d;
  font-size: 11px;
  font-weight: 700;
  vertical-align: 1px;
}
.ptc-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 2px;
}

.chip {
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 500;
  border: 1px solid rgba(0,0,0,0.04);
}

/* 权责划分区块：业务 / IT / 数据 三条责任线 */
.portrait-owners {
  margin: 12px 20px 4px;
  padding: 12px 14px;
  background: #fcfdff;
  border: 1px solid #e8eef7;
  border-radius: 6px;
}
.po-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 10px;
}
.owner-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.owner-cell {
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
}
.oc-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #595959;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px dashed #f0f0f0;
}
.oc-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #bfbfbf;
  display: inline-block;
}
.owner-cell--biz .oc-dot { background: #1890ff; }
.owner-cell--it .oc-dot { background: #722ed1; }
.owner-cell--data .oc-dot { background: #13c2c2; }
.oc-line {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 12px;
  line-height: 1.9;
}
.oc-k {
  flex: none;
  width: 56px;
  color: #8c8c8c;
}
.oc-v {
  color: #262626;
  word-break: break-all;
}
.oc-v.oc-empty { color: #d9d9d9; }

@media (max-width: 1280px) {
  .owner-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.portrait-ops {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 10px 20px;
  background: #fafbfc;
  border-top: 1px solid #f0f0f0;
  font-size: 13px;
  color: #595959;
  flex-wrap: wrap;
}
.po-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 12px;
}
.po-item:first-child { padding-left: 0; }
.po-item .anticon { color: #8c8c8c; font-size: 13px; }
.po-sep {
  color: #e0e0e0;
  font-size: 12px;
}

/* ===== 未建模表提示 ===== */
.unmodeled-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 16px;
  background: #fafafa;
  border: 1px dashed #d9d9d9;
  border-radius: 8px;
}
.unmodeled-icon {
  color: #8c8c8c;
  font-size: 16px;
  margin-top: 2px;
}
.unmodeled-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.unmodeled-title {
  font-size: 13px;
  font-weight: 600;
  color: #595959;
}
.unmodeled-desc {
  font-size: 12px;
  color: #8c8c8c;
  line-height: 1.6;
}

/* ===== 字段结构 ===== */
.columns-section {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  overflow: hidden;
}
.columns-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  border-bottom: 1px solid #f0f0f0;
}
.columns-title {
  font-size: 14px;
  font-weight: 600;
  color: #262626;
  display: flex;
  align-items: center;
  gap: 8px;
}
.columns-header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}
.columns-count {
  font-size: 12px;
  color: #bfbfbf;
}
.columns-table-wrapper {
  overflow-x: auto;
}
.columns-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.columns-table th {
  background: #fafafa;
  padding: 10px 14px;
  text-align: left;
  font-weight: 500;
  color: #8c8c8c;
  font-size: 12px;
  border-bottom: 1px solid #f0f0f0;
}
.columns-table td {
  padding: 9px 14px;
  border-bottom: 1px solid #fafafa;
  color: #262626;
}
.columns-table tr:hover td { background: #fafbfc; }
.col-idx { color: #bfbfbf; font-size: 12px; }
.col-name {
  font-family: 'SF Mono', 'Consolas', monospace;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 6px;
}
.col-pk {
  vertical-align: top;
}
.pk-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 7px;
  border-radius: 4px;
  background: #fffbe6;
  border: 1px solid #ffe58f;
  color: #d48806;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}
.pk-badge .anticon {
  font-size: 11px;
  color: #faad14;
}
.pk-none {
  color: #d9d9d9;
}
.col-type { color: #8c8c8c; font-family: 'SF Mono', 'Consolas', monospace; font-size: 12px; }
.col-comment { color: #595959; }
.nullable {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 3px;
  background: #f6ffed;
  color: #52c41a;
}
.nullable.no {
  background: #fff1f0;
  color: #f5222d;
}

/* 外键列 */
.col-fk { font-size: 12px; vertical-align: top; }
.fk-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 7px;
  background: #f0f5ff;
  border: 1px solid #d6e4ff;
  border-radius: 4px;
  font-size: 11px;
  color: #2f54eb;
  font-family: 'SF Mono', 'Consolas', monospace;
  margin: 1px 2px;
}
.fk-chip .anticon {
  font-size: 10px;
  color: #597ef7;
}
.fk-empty { color: #d9d9d9; }

/* 标准目录-标准条目列 */
.col-standard { vertical-align: top; }

/* 全部锚点列（M1 统一绑定模型） */
.col-anchors { vertical-align: top; }
.anchor-trigger { display: inline-flex; flex-wrap: wrap; gap: 2px; }
.anchor-trigger .ant-tag { margin: 0; font-size: 12px; }
.anchor-pop-line {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
  max-width: 460px;
}
.anchor-pop-line .ant-tag { margin: 0 6px 0 0; }
.standard-link {
  padding: 0;
  height: auto;
  line-height: 1.4;
  font-size: 12px;
  white-space: normal;
  text-align: left;
  color: #1677ff;
}

/* 标准条目详情弹窗 */
.standard-detail-content {
  padding: 4px 0;
}
.standard-detail-section {
  margin-top: 16px;
}
.standard-detail-title {
  font-size: 13px;
  font-weight: 600;
  color: #262626;
  margin: 0 0 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid #f0f0f0;
}
.standard-detail-pre {
  margin: 0;
  padding: 10px 12px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  font-size: 12px;
  color: #262626;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: 'SF Mono', 'Consolas', monospace;
}
.standard-detail-text {
  margin: 0;
  font-size: 13px;
  color: #595959;
  line-height: 1.6;
}

/* ===== 抽屉 ===== */
.drawer-body { padding: 0; }
.drawer-section { margin-bottom: 20px; }
.drawer-section-title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid #e8e8e8;
}
.field-label { font-size: 12px; color: #666; margin-bottom: 4px; }
.tag-edit-field { margin-bottom: 12px; }
.drawer-footer {
  padding-top: 16px;
  border-top: 1px solid #e8e8e8;
  margin-top: 16px;
}
</style>
