<!--
  数据建模平台视图
  V5.2 阶段2 - 可视化建模工作台
  功能：模型管理（按分层分组）、表设计器、字段编辑、分层校验、DDL 预览、发布
-->
<template>
  <div class="model-designer-page">
    <!-- 页面标题 --><!-- 三栏布局 -->
    <div class="designer-layout">
      <!-- 左侧：模型列表 -->
      <div class="left-panel">
        <div class="panel-header">模型列表</div>
        <div class="panel-filter">
          <a-input v-model="searchKeyword" placeholder="搜索模型..." allowClear size="small" @change="loadModels" />
        </div>
        <a-spin :spinning="loading">
          <div class="model-tree">
            <div v-for="layer in layerGroups" :key="layer.code" class="layer-group">
              <div class="layer-group-title" :style="{ color: layer.color }">
                <a-icon type="database" /> {{ layer.name }} ({{ layer.models.length }})
              </div>
              <div
                v-for="m in layer.models" :key="m.id"
                class="model-item"
                :class="{ active: currentModel && currentModel.id === m.id }"
                @click="selectModel(m)"
              >
                <div class="model-item-name">{{ m.modelName }}</div>
                <a-tag :color="m.status === 'PUBLISHED' ? 'green' : 'gold'" size="small">{{ m.status === 'PUBLISHED' ? '已发布' : '草稿' }}</a-tag>
              </div>
            </div>
            <a-empty v-if="!layerGroups.length" description="暂无模型" :image-style="{ height: '60px' }" />
          </div>
        </a-spin>
      </div>

      <!-- 中间：模型详情 + 表设计器 -->
      <div class="center-panel">
        <a-spin :spinning="detailLoading">
          <template v-if="currentModel">
            <!-- 模型基本信息 -->
            <div class="model-detail-section">
              <div class="section-header">
                <div class="section-header-top">
                  <span class="section-title">{{ currentModel.modelName }}</span>
                  <span class="section-tags">
                    <a-tag :color="getLayerColor(currentModel.layerCode)">{{ currentModel.layerCode }}</a-tag>
                    <a-tag :color="currentModel.status === 'PUBLISHED' ? 'green' : 'gold'">{{ currentModel.status === 'PUBLISHED' ? 'v' + currentModel.currentVersion : '草稿' }}</a-tag>
                  </span>
                </div>
                <div class="section-header-actions">
                  <a-button-group size="small">
                    <a-button @click="openEditModel"><a-icon type="edit" /> 编辑</a-button>
                    <a-button @click="openImportFromLogical"><a-icon type="import" /> 从逻辑模型导入</a-button>
                    <a-button @click="openDeleteModel" style="color: #ff4d4f"><a-icon type="delete" /> 删除</a-button>
                    <a-button @click="validateModel" :loading="validating"><a-icon type="audit" /> 校验</a-button>
                    <a-button @click="previewDDL"><a-icon type="code" /> DDL</a-button>
                    <a-button type="primary" @click="publishModel" :loading="publishing" :disabled="!canPublish"><a-icon type="cloud-upload" /> 发布</a-button>
                  </a-button-group>
                </div>
              </div>
              <a-descriptions :column="2" size="small" class="model-meta">
                <a-descriptions-item label="描述">{{ currentModel.modelDesc || '未填写' }}</a-descriptions-item>
                <a-descriptions-item label="数据架构">{{ currentModel.businessDomainName || '未绑定' }}</a-descriptions-item>
                <a-descriptions-item label="源表">{{ formatSourceTables(currentModel.sourceTables) }}</a-descriptions-item>
                <a-descriptions-item label="源逻辑模型">
                  <span v-if="currentModel.logicalModelId" style="color:#6366f1">
                    <a-icon type="link" /> {{ currentModel.logicalModelName || 'ID:' + currentModel.logicalModelId }}
                  </span>
                  <span v-else style="color:#999">手动创建（未关联逻辑模型）</span>
                </a-descriptions-item>
              </a-descriptions>
            </div>

            <!-- 表设计器 -->
            <div class="table-designer-section">
              <div class="section-header">
                <span class="section-title">表设计 ({{ currentModel.tables ? currentModel.tables.length : 0 }})</span>
                <a-button size="small" @click="openAddTable"><a-icon type="plus" /> 添加表</a-button>
              </div>

              <a-collapse v-if="currentModel.tables && currentModel.tables.length" v-model="activeTableKeys" accordion>
                <a-collapse-panel v-for="t in currentModel.tables" :key="t.id">
                  <template slot="header">
                    <div class="panel-header">
                      <span class="panel-header-title">
                        {{ t.tableName }}<span v-if="t.tableAlias" class="panel-header-alias"> - {{ t.tableAlias }}</span>
                        <span v-if="t.tableDesc" class="panel-header-desc">（{{ t.tableDesc }}）</span>
                        <span v-if="(tableTagsMap[t.id] || []).length" class="tag-count-badge">
                          <a-icon type="tags" /> {{ (tableTagsMap[t.id] || []).length }}
                        </span>
                      </span>
                      <a-button size="small" type="danger" icon="delete" @click.stop="deleteTable(t.id)">删除表</a-button>
                    </div>
                  </template>
                  <!-- 物理属性：分区字段 / 表空间（表名/中文名/描述已上提到折叠面板 header） -->
                  <div class="table-edit-grid">
                    <div class="table-edit-item">
                      <label class="field-label">分区字段</label>
                      <a-input v-model="t.partitionCol" size="small" placeholder="如：dt" style="max-width:160px;" />
                    </div>
                    <div class="table-edit-item">
                      <label class="field-label">表空间</label>
                      <a-select v-model="t.tablespace" size="small" show-search allow-clear placeholder="留空默认 LCQD">
                        <a-select-option v-for="ts in tablespaceOptions" :key="ts" :value="ts">{{ ts }}</a-select-option>
                      </a-select>
                    </div>
                  </div>

                  <!-- 标签体系（继承自逻辑模型，只读） -->
                  <div class="table-tags-block">
                    <div class="tags-block-header">
                      <span class="tags-block-title"><a-icon type="tags" /> 标签体系</span>
                      <span class="tags-block-tip"><a-icon type="lock" /> 继承自逻辑模型（只读）</span>
                    </div>
                    <div v-if="tableTagsMap[t.id] && tableTagsMap[t.id].length" class="tags-block-body">
                      <div v-for="g in groupTags(tableTagsMap[t.id])" :key="g.type" class="tag-group">
                        <span class="tag-group-label">{{ tagTypeLabel(g.type) }}</span>
                        <a-tag
                          v-for="tg in g.tags"
                          :key="tg.tagCode"
                          :color="tg.tagColor || tagTypeColor(g.type)"
                          class="tag-item"
                        >{{ tg.tagName }}</a-tag>
                      </div>
                    </div>
                    <div v-else class="tags-block-empty">该表暂无标签（未在逻辑模型配置标签）</div>
                  </div>

                  <!-- 字段表格（派生字段语义属性锁定，物理属性可编辑） -->
                  <div class="field-table-wrapper">
                    <div class="field-table-header">
                      <span class="field-table-title">字段定义</span>
                      <span class="field-table-tip">
                        <a-tooltip title="🔒 派生字段：字段名/注释/锚点/类型/主键/非空已锁定（来自逻辑模型，保证语义一致）；仅长度/精度/默认值可编辑（物理存储微调）。物理新增字段全部可编辑。">
                          <a-icon type="question-circle" /> 字段锁定规则
                        </a-tooltip>
                      </span>
                    </div>
                    <a-table
                      :data-source="t.fields || []"
                      :pagination="false"
                      size="small"
                      row-key="id"
                      bordered
                      :scroll="{ x: 1660, y: 380 }"
                      class="field-table-compact"
                      :row-class-name="rowClassName"
                    >
                      <a-table-column title="#" data-index="sortOrder" width="44" align="center" fixed="left">
                        <template #default="text, record">
                          <span v-if="record.sourceFieldId" class="derived-badge" title="派生字段">
                            <a-icon type="lock" />
                          </span>
                          <span v-else>{{ text }}</span>
                        </template>
                      </a-table-column>
                      <a-table-column title="字段名" data-index="fieldName" width="170" fixed="left">
                        <template #default="text, record">
                          <a-input
                            v-model="record.fieldName"
                            size="small"
                            :disabled="!!record.sourceFieldId"
                            :placeholder="record.sourceFieldId ? '派生锁定' : '必填'"
                            class="full-input"
                          />
                        </template>
                      </a-table-column>
                      <a-table-column title="类型" data-index="fieldType" width="120">
                        <template #default="text, record">
                          <a-select v-model="record.fieldType" size="small" class="full-input" placeholder="类型" :disabled="!!record.sourceFieldId">
                            <a-select-option v-for="dt in dataTypes" :key="dt" :value="dt">{{ dt }}</a-select-option>
                          </a-select>
                        </template>
                      </a-table-column>
                      <a-table-column title="长度" data-index="fieldLength" width="86">
                        <template #default="text, record">
                          <a-input-number v-model="record.fieldLength" size="small" :min="0" class="full-input" placeholder="长度" />
                        </template>
                      </a-table-column>
                      <a-table-column title="精度" data-index="fieldScale" width="80">
                        <template #default="text, record">
                          <a-input-number v-model="record.fieldScale" size="small" :min="0" class="full-input" placeholder="精度" />
                        </template>
                      </a-table-column>
                      <a-table-column title="主键" width="56" align="center">
                        <template #default="text, record">
                          <a-checkbox :checked="record.isPk === 1" :disabled="!!record.sourceFieldId" @change="e => record.isPk = e.target.checked ? 1 : 0" />
                        </template>
                      </a-table-column>
                      <a-table-column title="非空" width="56" align="center">
                        <template #default="text, record">
                          <a-checkbox :checked="!record.isNullable" :disabled="!!record.sourceFieldId" @change="e => record.isNullable = e.target.checked ? 0 : 1" />
                        </template>
                      </a-table-column>
                      <a-table-column title="注释" data-index="fieldComment" width="180">
                        <template #default="text, record">
                          <a-input
                            v-model="record.fieldComment"
                            size="small"
                            :disabled="!!record.sourceFieldId"
                            :placeholder="record.sourceFieldId ? '派生锁定' : '字段注释'"
                            class="full-input"
                          />
                        </template>
                      </a-table-column>
                      <a-table-column title="默认值" data-index="defaultValue" width="130">
                        <template #default="text, record">
                          <a-input v-model="record.defaultValue" size="small" class="full-input" placeholder="默认值" />
                        </template>
                      </a-table-column>
                      <a-table-column title="字段锚点" data-index="anchorKey" width="220">
                        <template #default="text, record">
                          <a-select
                            v-model="record.anchorKey"
                            size="small"
                            class="anchor-select"
                            show-search
                            allow-clear
                            placeholder="选择物理字段锚点"
                            :disabled="!!record.sourceFieldId"
                            :filter-option="filterAnchorOption"
                            :dropdownMatchSelectWidth="false"
                            :dropdownStyle="{ minWidth: '360px' }"
                            option-label-prop="label"
                          >
                            <a-select-opt-group
                              v-for="g in anchorGroups"
                              :key="g.tableName"
                              :label="g.tableName + (g.tablespace ? ' · ' + g.tablespace : '')"
                            >
                              <a-select-option
                                v-for="ak in g.fields"
                                :key="ak.anchorKey"
                                :value="ak.anchorKey"
                                :label="ak.anchorKey"
                                :title="ak.anchorKey"
                              >
                                <span class="anchor-opt-col">{{ ak.columnName }}</span>
                                <span class="anchor-opt-cmt">{{ ak.comment }}</span>
                              </a-select-option>
                            </a-select-opt-group>
                          </a-select>
                        </template>
                      </a-table-column>
                      <a-table-column title="外键" data-index="fkTargetTable" width="150">
                        <template #default="text, record">
                          <template v-if="record.fieldName">
                            <a-button
                              v-if="record.fkTargetTable"
                              size="small"
                              type="link"
                              class="fk-badge-btn"
                              @click="openFkModal(t, record)"
                            >
                              <a-icon type="link" class="fk-badge-icon" />
                              {{ record.fkTargetTable }}
                              <span v-if="record.fkTargetColumn">.{{ record.fkTargetColumn }}</span>
                            </a-button>
                            <a-button v-else size="small" type="dashed" class="fk-badge-btn" @click="openFkModal(t, record)">
                              <a-icon type="link" /> 配置外键
                            </a-button>
                          </template>
                        </template>
                      </a-table-column>
                      <a-table-column title="操作" width="68" align="center" fixed="right">
                        <template #default="text, record, index">
                          <a-tooltip v-if="record.sourceFieldId" title="派生字段不可删除">
                            <a-button size="small" shape="circle" icon="lock" disabled />
                          </a-tooltip>
                          <a-tooltip v-else title="删除字段">
                            <a-button size="small" type="danger" shape="circle" icon="delete" @click="deleteField(t, index)" />
                          </a-tooltip>
                        </template>
                      </a-table-column>
                    </a-table>
                  </div>
                  <div class="field-action-row">
                    <a-button size="small" type="dashed" class="field-action-btn" @click="addField(t)">
                      <a-icon type="plus" /> 添加字段
                    </a-button>
                    <a-button size="small" type="primary" class="field-action-btn" @click="saveTableFields(t)">
                      <a-icon type="save" /> 保存字段
                    </a-button>
                  </div>
                </a-collapse-panel>
              </a-collapse>
              <a-empty v-else description="暂无表设计，点击「添加表」开始建模" />
            </div>
          </template>
          <div v-else class="no-model-selected">
            <a-empty description="选择左侧模型或新建模型开始设计" />
          </div>
        </a-spin>
      </div>

      <!-- 右侧：标签 & 校验 & DDL -->
      <div class="right-panel">
        <!-- 校验结果 -->
        <div class="right-section">
          <div class="panel-header">分层规范校验</div>
          <div v-if="validationResults.length" class="validation-list">
            <div v-for="(issue, i) in validationResults" :key="i" class="validation-item" :class="issue.severity.toLowerCase()">
              <a-icon :type="issue.severity === 'ERROR' ? 'close-circle' : issue.severity === 'WARN' ? 'exclamation-circle' : 'info-circle'" />
              {{ issue.message }}
            </div>
          </div>
          <a-empty v-else description="点击「校验」查看结果" :image-style="{ height:'50px' }" />
        </div>

        <!-- DDL 预览 -->
        <div class="right-section ddl-section">
          <div class="panel-header">DDL 预览</div>
          <div v-if="ddlPreview" class="ddl-content">
            <pre>{{ ddlPreview }}</pre>
          </div>
          <a-empty v-else description="点击「DDL」生成预览" :image-style="{ height:'50px' }" />
        </div>

        <!-- 版本历史 -->
        <div class="right-section version-section">
          <div class="panel-header">
            版本历史
            <a-button size="small" type="link" @click="loadVersions" :loading="loadingVersions" style="float:right;padding:0;">刷新</a-button>
          </div>
          <a-spin :spinning="loadingVersions">
            <div v-if="versionList.length" class="version-list">
              <div v-for="v in versionList" :key="v.id" class="version-item" @click="viewVersionDDL(v)">
                <div class="version-no">v{{ v.versionNo }}</div>
                <div class="version-info">
                  <div class="version-desc">{{ v.changeDesc || '发布快照' }}</div>
                  <div class="version-meta">{{ formatTime(v.createTime) }} · {{ v.createdBy }}</div>
                </div>
                <a-icon type="file-text" style="color:#2563eb;" />
              </div>
            </div>
            <a-empty v-else description="暂无版本" :image-style="{ height:'50px' }" />
          </a-spin>
        </div>
      </div>
    </div>

    <!-- 新建/编辑模型弹窗 -->
    <a-modal v-model="showCreateModal" :title="editingModelId ? '编辑模型' : '新建模型'" :mask-closable="false" @ok="editingModelId ? updateModel() : createModel()">
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="模型名称" required>
          <a-input v-model="createForm.modelName" placeholder="如：DWD_FLIGHT_MODEL" />
        </a-form-item>
        <a-form-item label="目标分层" required>
          <a-select v-model="createForm.layerCode" placeholder="选择分层" :disabled="!!editingModelId">
            <a-select-option v-for="l in layerOptions" :key="l.value" :value="l.value">{{ l.label }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="模型描述">
          <a-textarea v-model="createForm.modelDesc" :rows="2" placeholder="描述该模型的目的" />
        </a-form-item>
        <a-form-item v-if="editingModelId" label="源表">
          <a-input v-model="createForm.sourceTables" placeholder="JSON 格式，如 [表名1, 表名2]" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 添加表弹窗 -->
    <a-modal v-model="showAddTableModal" title="添加表" :mask-closable="false" @ok="addTable">
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="表名" required>
          <a-input v-model="newTable.tableName" placeholder="如：dwd_flight_detail" />
        </a-form-item>
        <a-form-item label="中文名">
          <a-input v-model="newTable.tableAlias" placeholder="航班明细表" />
        </a-form-item>
        <a-form-item label="描述">
          <a-input v-model="newTable.tableDesc" />
        </a-form-item>
        <a-form-item label="分区字段">
          <a-input v-model="newTable.partitionCol" placeholder="dt" />
        </a-form-item>
        <a-form-item label="表空间">
          <a-select v-model="newTable.tablespace" show-search allow-clear placeholder="留空默认 LCQD">
            <a-select-option v-for="ts in tablespaceOptions" :key="ts" :value="ts">{{ ts }}</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 版本详情弹窗（DDL + 字段定义快照） -->
    <a-modal v-model="showVersionDDLModal" :title="'版本详情 - v' + selectedVersionNo" width="900px" :footer="null">
      <a-tabs default-active-key="ddl">
        <a-tab-pane key="ddl" tab="DDL">
          <pre class="version-ddl-pre">{{ selectedVersionDDL || '暂无 DDL' }}</pre>
        </a-tab-pane>
        <a-tab-pane key="fields" tab="字段定义">
          <div v-if="selectedVersionSnapshot && selectedVersionSnapshot.tables && selectedVersionSnapshot.tables.length">
            <div v-for="t in selectedVersionSnapshot.tables" :key="t.tableName" class="version-table-block">
              <div class="version-table-title">
                {{ t.tableName }}<span v-if="t.tableAlias" class="version-table-alias"> - {{ t.tableAlias }}</span>
              </div>
              <a-table
                :columns="versionFieldColumns"
                :data-source="t.fields || []"
                :pagination="false"
                size="small"
                row-key="fieldName"
              />
            </div>
          </div>
          <a-empty v-else description="该版本无字段定义快照" :image-style="{ height: '50px' }" />
        </a-tab-pane>
      </a-tabs>
    </a-modal>

    <!-- 从逻辑模型导入弹窗 -->
    <a-modal
      :visible="importModalVisible"
      title="从逻辑模型导入表和字段"
      :mask-closable="false"
      width="600px"
      :confirm-loading="importing"
      @ok="executeImport"
      @cancel="importModalVisible = false"
    >
      <a-alert message="选择一个逻辑模型，系统将其逻辑表和字段（抽象类型自动映射为 Oracle 类型）导入到当前物理模型中" type="info" show-icon style="margin-bottom:16px" />
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="源逻辑模型" required>
          <a-select v-model="importForm.logicalModelId" placeholder="选择逻辑模型" show-search option-filter-prop="children">
            <a-select-option v-for="m in logicalModelOptions" :key="m.id" :value="m.id">
              {{ m.modelName }} ({{ m.layerCode }})
            </a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
      <div v-if="importForm.logicalModelId" class="import-preview">
        <div class="preview-title">导入预览：</div>
        <div v-if="importPreviewData" class="preview-content">
          <div v-for="t in importPreviewData.tables" :key="t.id" class="preview-table">
            <a-icon type="table" style="margin-right:4px;color:#2563eb" />
            <span class="preview-table-name">{{ t.tableName }}</span>
            <span class="preview-table-fields">{{ (t.fields || []).length }} 字段</span>
            <span class="preview-type-mapping">
              <span v-for="(f, i) in (t.fields || []).slice(0, 3)" :key="f.id" class="mapping-chip">
                {{ f.fieldName }}:{{ f.abstractType }}→{{ mapAbstractToOracle(f.abstractType) }}
              </span>
              <span v-if="(t.fields || []).length > 3">...</span>
            </span>
          </div>
        </div>
        <a-spin v-else size="small" />
      </div>
    </a-modal>

    <!-- 外键配置弹窗（真实物理外键：选择引用目标物理表 + 目标字段） -->
    <a-modal
      :visible="fkModalVisible"
      :title="`配置外键 - ${fkForm.fieldName || ''}`"
      width="560px"
      :mask-closable="false"
      :confirm-loading="fkSaving"
      @ok="saveFk"
      @cancel="fkModalVisible = false"
    >
      <a-alert message="外键引用目标支持两种来源：① 本模型内设计的表（随模型发布到同一 TableSpace）；② 治理环境已存在的物理表（含自定义 Schema）。" type="info" show-icon style="margin-bottom:16px" />
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="外键字段" required>
          <a-input :value="fkForm.fieldName" disabled />
        </a-form-item>
        <a-form-item label="目标物理表" required>
          <a-select
            v-model="fkForm.fkTargetTable"
            placeholder="选择外键引用的目标物理表"
            allow-clear
            show-search
            option-filter-prop="label"
            @change="onFkTargetTableChange"
          >
            <a-select-opt-group label="本模型内设计表">
              <a-select-option
                v-for="t in fkModelTables"
                :key="'MODEL:' + t.tableName"
                :value="t.tableName"
                :label="t.tableName"
              >
                {{ t.tableName }}
                <span v-if="t.tableAlias" class="fk-target-alias"> · {{ t.tableAlias }}</span>
              </a-select-option>
            </a-select-opt-group>
            <a-select-opt-group label="治理环境物理表">
              <a-select-option
                v-for="t in fkSchemaTables"
                :key="'SCHEMA:' + t.tableName"
                :value="t.tableName"
                :label="t.tableName + (t.tablespace ? ' · ' + t.tablespace : '')"
              >
                {{ t.tableName }}
                <span v-if="t.tablespace" class="fk-target-alias"> · {{ t.tablespace }}</span>
              </a-select-option>
            </a-select-opt-group>
          </a-select>
        </a-form-item>
        <a-form-item label="目标字段" required>
          <a-select
            v-model="fkForm.fkTargetColumn"
            placeholder="选择外键引用的目标字段"
            :disabled="!fkForm.fkTargetTable"
            allow-clear
            show-search
            option-filter-prop="children"
          >
            <a-select-option
              v-for="c in fkTargetColumns"
              :key="c.columnName"
              :value="c.columnName"
            >
              {{ c.columnName }}
              <span v-if="c.dataType" class="fk-col-type"> ({{ c.dataType }})</span>
            </a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import modelDesignService from '../data/modelDesignService'
import logicalModelService from '../data/logicalModelService'
import schemaService from '../data/schemaService'

const layerOptions = [
  { value: 'ODS', label: 'ODS 贴源层' },
  { value: 'DWD', label: 'DWD 明细层' },
  { value: 'DWS', label: 'DWS 汇总层' },
  { value: 'DIM', label: 'DIM 维度层' },
  { value: 'ADS', label: 'ADS 应用层' }
]

const dataTypes = ['VARCHAR2', 'NUMBER', 'DATE', 'TIMESTAMP', 'CLOB', 'BLOB', 'CHAR', 'INTEGER', 'FLOAT']

export default {
  name: 'ModelDesignerView',
  components: {},
  data() {
    return {
      loading: false, detailLoading: false,
      validating: false, publishing: false,
      searchKeyword: '', models: [], currentModel: null,
      layerOptions, dataTypes,
      activeTableKeys: [],
      validationResults: [], ddlPreview: '',
      // 弹窗
      showCreateModal: false,
      createForm: { modelName: '', layerCode: 'ODS', modelDesc: '' },
      showAddTableModal: false,
      newTable: { tableName: '', tableAlias: '', tableDesc: '', partitionCol: 'dt', tablespace: '' },
      // 可选表空间（来自元数据 Schema 浏览器 /schema/tree）
      tablespaceOptions: [],
      // 编辑模式
      editingModelId: null,
      // 版本历史
      loadingVersions: false, versionList: [],
      showVersionDDLModal: false, selectedVersionNo: 0, selectedVersionDDL: '',
      selectedVersionSnapshot: null,
      // 已发布基准快照（用于发布按钮差异检测）
      publishedSnapshot: null,
      // 保存字段后是否产生过编辑（发布后只要编辑保存过即可再次发布）
      fieldDirty: false,
      // 字段锚点（来自元数据 Schema 浏览器，非 mock）
      fieldAnchorList: [],
      versionFieldColumns: [
        { title: '字段名', dataIndex: 'fieldName', key: 'fieldName', width: 150 },
        { title: '类型', dataIndex: 'fieldType', key: 'fieldType', width: 100 },
        { title: '长度', dataIndex: 'fieldLength', key: 'fieldLength', width: 70 },
        { title: '精度', dataIndex: 'fieldScale', key: 'fieldScale', width: 70 },
        { title: '主键', dataIndex: 'isPk', key: 'isPk', width: 60, customRender: (t) => (t === 1 || t === '1') ? '是' : '否' },
        { title: '可空', dataIndex: 'isNullable', key: 'isNullable', width: 60, customRender: (t) => (t === 1 || t === '1') ? '是' : '否' },
        { title: '默认值', dataIndex: 'defaultValue', key: 'defaultValue', width: 90 },
        { title: '注释', dataIndex: 'fieldComment', key: 'fieldComment' }
      ],
      // 从逻辑模型导入
      importModalVisible: false,
      importing: false,
      logicalModelOptions: [],
      importForm: { logicalModelId: null },
      importPreviewData: null,
      // 标签体系
      selectedTable: null,
      assetCategoryOptions: [],
      businessTags: [],
      securityTags: [],
      technicalTags: [],
      assetCategoryCode: undefined,
      businessTagCodes: [],
      securityTagCodes: [],
      technicalTagCodes: [],
      // 各表继承自逻辑模型的标签（只读展示）：{ tableId: [ModelTableTag] }
      tableTagsMap: {},
      // 外键配置
      fkModalVisible: false,
      fkSaving: false,
      fkTbl: null,
      fkRecord: null,
      fkForm: { fieldName: '', fkTargetTable: null, fkTargetColumn: null }
    }
  },
  computed: {
    layerGroups() {
      const groups = {}
      this.models.forEach(m => {
        const lc = m.layerCode || 'OTHER'
        if (!groups[lc]) groups[lc] = []
        groups[lc].push(m)
      })
      return Object.keys(groups).map(lc => ({
        code: lc,
        name: lc,
        color: this.getLayerColor(lc),
        models: groups[lc]
      }))
    },
    // 字段锚点候选（物理字段锚点，来自元数据 Schema 浏览器，按表名分组便于查看）
    anchorGroups() {
      const groups = []
      const map = {}
      ;(this.fieldAnchorList || []).forEach(a => {
        if (!map[a.tableName]) {
          map[a.tableName] = { tableName: a.tableName, tablespace: a.tablespace, fields: [] }
          groups.push(map[a.tableName])
        }
        map[a.tableName].fields.push(a)
      })
      return groups
    },
    // 当前模型是否为派生模型（物理模型且关联了逻辑模型）
    isDerivedModel() {
      return !!(this.currentModel && this.currentModel.logicalModelId)
    },
    // 已发布模型相对最新发布快照是否存在未发布的字段定义差异
    hasUnpublishedChanges() {
      if (!this.publishedSnapshot) return false
      return JSON.stringify(this.buildFieldSignature(this.currentModel)) !== JSON.stringify(this.buildFieldSignature(this.publishedSnapshot))
    },
    // 发布按钮是否可操作：草稿可直接发布；已发布需存在差异或已编辑保存过才可再次发布
    canPublish() {
      if (!this.currentModel) return false
      if (this.currentModel.status !== 'PUBLISHED') return true
      return this.fieldDirty || this.hasUnpublishedChanges
    },
    // 外键候选目标表：本模型内设计的表（去重保留原表名，供 DDL 同 schema 引用）
    fkModelTables() {
      const tables = (this.currentModel && this.currentModel.tables) || []
      const seen = {}
      return tables.filter(t => t.tableName).filter(t => {
        const k = String(t.tableName).toUpperCase()
        if (seen[k]) return false
        seen[k] = true
        return true
      }).map(t => ({ tableName: t.tableName, tableAlias: t.tableAlias }))
    },
    // 外键候选目标表：治理环境已存在物理表（来自元数据 Schema 浏览器，含自定义 Schema）
    fkSchemaTables() {
      const seen = {}
      return (this.fieldAnchorList || []).filter(a => a.tableName).filter(a => {
        const k = String(a.tableName).toUpperCase()
        if (seen[k]) return false
        seen[k] = true
        return true
      }).map(a => ({ tableName: a.tableName, tablespace: a.tablespace }))
    },
    // 当前选中目标表下的可引用字段（源自 Anchor 物理字段，含类型）
    fkTargetColumns() {
      if (!this.fkForm.fkTargetTable) return []
      const upper = String(this.fkForm.fkTargetTable).toUpperCase()
      const cols = (this.fieldAnchorList || [])
        .filter(a => a.tableName && String(a.tableName).toUpperCase() === upper)
      const seen = {}
      const out = []
      cols.forEach(a => {
        if (seen[a.columnName]) return
        seen[a.columnName] = true
        out.push({ columnName: a.columnName, dataType: a.dataType })
      })
      return out
    }
  },
  mounted() {
    this.loadModels()
    this.loadFieldAnchors()
    this.loadTablespaces()
  },

  watch: {
    'importForm.logicalModelId': {
      async handler(newVal) {
        if (newVal) {
          try {
            this.importPreviewData = await logicalModelService.getDetail(newVal)
          } catch (e) {
            this.importPreviewData = null
          }
        } else {
          this.importPreviewData = null
        }
      },
      deep: true
    }
  },
  methods: {
    getLayerColor(layer) {
      return { ODS: '#94a3b8', DWD: '#2563eb', DWS: '#059669', DIM: '#8b5cf6', ADS: '#f59e0b' }[layer] || '#64748b'
    },

    filterAnchorOption(input, option) {
      const propsData = (option.componentOptions && option.componentOptions.propsData) || {}
      const value = propsData.value ? String(propsData.value) : ''
      const text = this.vnodeText(option.componentOptions && option.componentOptions.children)
      const haystack = (value + ' ' + text).toLowerCase()
      return haystack.indexOf((input || '').toLowerCase()) >= 0
    },

    // 递归提取选项 vnode 中的文本（支持 <span> 包裹的多段文本），用于下拉搜索过滤
    vnodeText(children) {
      if (!children) return ''
      return children.map(c => {
        if (!c) return ''
        if (typeof c.text === 'string') return c.text
        return this.vnodeText(c.componentOptions && c.componentOptions.children)
      }).join(' ')
    },

    async loadFieldAnchors() {
      try {
        this.fieldAnchorList = await schemaService.getFieldAnchors()
      } catch (e) {
        this.fieldAnchorList = []
      }
    },

    // 加载可选表空间列表（供表设计的表空间下拉选择）
    async loadTablespaces() {
      try {
        this.tablespaceOptions = await schemaService.getTablespaces(true)
      } catch (e) {
        this.tablespaceOptions = []
      }
    },

    // 派生字段行样式：浅灰底标识（语义锁定）
    rowClassName(record) {
      return record && record.sourceFieldId ? 'derived-field-row' : 'custom-field-row'
    },

    // 提取模型/快照中「表 + 字段定义」的规范签名，用于比较是否发生变化
    buildFieldSignature(source) {
      const tables = (source && source.tables) || []
      return tables.map(t => ({
        tableName: t.tableName || '',
        fields: (t.fields || [])
          .slice()
          .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
          .map(f => ({
            fieldName: f.fieldName || '',
            fieldType: f.fieldType || '',
            fieldLength: f.fieldLength == null || f.fieldLength === '' ? null : Number(f.fieldLength),
            fieldScale: f.fieldScale == null || f.fieldScale === '' ? null : Number(f.fieldScale),
            isNullable: f.isNullable == null || f.isNullable === '' ? null : Number(f.isNullable),
            isPk: f.isPk == null || f.isPk === '' ? null : Number(f.isPk),
            defaultValue: f.defaultValue || '',
            fieldComment: f.fieldComment || '',
            fkTargetTable: f.fkTargetTable || '',
            fkTargetColumn: f.fkTargetColumn || ''
          }))
      })).sort((a, b) => (a.tableName || '').localeCompare(b.tableName || ''))
    },

    // ====== 模型加载 ======
    async loadModels() {
      this.loading = true
      try {
        this.models = await modelDesignService.list(this.searchKeyword)
      } finally {
        this.loading = false
      }
    },

    async selectModel(m) {
      this.detailLoading = true
      this.validationResults = []
      this.ddlPreview = ''
      this.versionList = []
      this.publishedSnapshot = null
      this.fieldDirty = false
      this.editingModelId = null
      try {
        this.currentModel = await modelDesignService.getById(m.id)
      } finally {
        this.detailLoading = false
      }
      await this.loadTableTags()
      await this.loadVersions()
    },

    // 加载各表继承自逻辑模型的标签（只读展示，不提供编辑入口）
    async loadTableTags() {
      this.tableTagsMap = {}
      const tables = (this.currentModel && this.currentModel.tables) || []
      await Promise.all(tables.map(async t => {
        try {
          const tags = await modelDesignService.getTags(t.id)
          this.$set(this.tableTagsMap, t.id, tags || [])
        } catch (e) {
          this.$set(this.tableTagsMap, t.id, [])
        }
      }))
    },

    // 标签类型中文名与默认颜色（用于只读展示分组）
    tagTypeLabel(type) {
      return {
        BUSINESS: '业务标签',
        SECURITY: '安全标签',
        TECHNICAL: '技术标签',
        ASSET_CATEGORY: '资产分类'
      }[type] || type || '其他标签'
    },
    tagTypeColor(type) {
      return {
        BUSINESS: 'blue',
        SECURITY: 'volcano',
        TECHNICAL: 'green',
        ASSET_CATEGORY: 'purple'
      }[type] || 'default'
    },
    // 将某表标签按类型分组（保持 sortOrder 排序）
    groupTags(tags) {
      const groups = []
      const map = {}
      ;(tags || []).slice().sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)).forEach(tg => {
        const key = tg.tagType || 'OTHER'
        if (!map[key]) {
          map[key] = { type: key, tags: [] }
          groups.push(map[key])
        }
        map[key].tags.push(tg)
      })
      return groups
    },

    // ====== 创建模型 ======
    openCreateModel() {
      this.editingModelId = null
      this.createForm = { modelName: '', layerCode: 'ODS', modelDesc: '' }
      this.showCreateModal = true
    },
    async createModel() {
      if (!this.createForm.modelName) return this.$message.warn('请输入模型名称')
      const m = await modelDesignService.create(this.createForm)
      this.showCreateModal = false
      this.$message.success('模型创建成功')
      await this.loadModels()
      await this.selectModel({ id: m.id })
    },

    // ====== 表管理 ======
    openAddTable() {
      this.newTable = { tableName: '', tableAlias: '', tableDesc: '', partitionCol: 'dt', tablespace: '' }
      this.showAddTableModal = true
    },
    async addTable() {
      if (!this.newTable.tableName) return this.$message.warn('请输入表名')
      await modelDesignService.addTable(this.currentModel.id, this.newTable)
      this.showAddTableModal = false
      this.$message.success('表已添加')
      this.currentModel = await modelDesignService.getById(this.currentModel.id)
    },
    async deleteTable(tableId) {
      this.$confirm({
        title: '确认删除该表？', content: '将同时删除该表的全部字段，此操作不可恢复。',
        okType: 'danger',
        onOk: async () => {
          try {
            await modelDesignService.deleteTable(tableId, this.currentModel.id)
            this.currentModel = await modelDesignService.getById(this.currentModel.id)
            this.$message.success('表已删除')
          } catch (e) {
            this.$message.error(this.extractErrorMsg(e, '删除表失败'))
          }
        }
      })
    },

    // ====== 字段管理 ======
    addField(table) {
      if (!table.fields) this.$set(table, 'fields', [])
      table.fields.push({
        id: null, tableId: table.id, fieldName: '', fieldType: 'VARCHAR2',
        fieldLength: 50, fieldScale: null, isNullable: 1, isPk: 0,
        defaultValue: '', fieldComment: '', anchorKey: '', sortOrder: table.fields.length + 1,
        sourceFieldId: null, fkTargetTable: null, fkTargetColumn: null
      })
    },
    deleteField(table, index) {
      const field = table.fields[index]
      if (field && field.sourceFieldId) {
        this.$message.warn('派生字段不可删除（来源于逻辑模型），如需调整请在逻辑模型中修改')
        return
      }
      table.fields.splice(index, 1)
      // 重新排序号
      ;(table.fields || []).forEach((f, i) => { f.sortOrder = i + 1 })
    },
    // ====== 外键配置 ======
    openFkModal(tbl, record) {
      if (!record.fieldName || !tbl) return
      this.fkTbl = tbl
      this.fkRecord = record
      this.fkForm = {
        fieldName: record.fieldName,
        fkTargetTable: record.fkTargetTable || null,
        fkTargetColumn: record.fkTargetColumn || null
      }
      this.fkModalVisible = true
    },
    // 切换目标物理表后清空/保持目标字段：若新表上不存在已选字段则清空
    onFkTargetTableChange() {
      const col = this.fkForm.fkTargetColumn
      if (!col) return
      const exists = this.fkTargetColumns.find(c => c.columnName === col)
      if (!exists) this.fkForm.fkTargetColumn = null
    },
    async saveFk() {
      if (!this.fkRecord || !this.fkTbl) return
      const f = this.fkForm
      if (!f.fkTargetTable || !f.fkTargetTable.trim()) {
        this.$message.error('外键配置：必须选择目标物理表')
        return
      }
      if (!f.fkTargetColumn || !f.fkTargetColumn.trim()) {
        this.$message.error('外键配置：必须选择目标字段')
        return
      }
      this.fkSaving = true
      try {
        // 回写字段外键记录，待「保存字段」时一并持久化
        this.fkRecord.fkTargetTable = f.fkTargetTable.trim()
        this.fkRecord.fkTargetColumn = f.fkTargetColumn.trim()
        this.fkModalVisible = false
        this.$message.success('外键已配置，点击「保存字段」后生效')
      } finally {
        this.fkSaving = false
      }
    },

    async saveTableFields(table) {
      const fields = table.fields || []
      if (!fields.length) {
        this.$message.warn('请先添加字段')
        return
      }
      // 前端本地校验：字段名必填、合法标识符、表内唯一、长度/精度合法
      const nameRegex = /^[A-Za-z_][A-Za-z0-9_]*$/
      const nameSet = new Set()
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i]
        const rowNo = i + 1
        if (!f.fieldName || !f.fieldName.trim()) {
          this.$message.error(`第 ${rowNo} 行：字段名必填`)
          return
        }
        const name = f.fieldName.trim()
        if (name.length > 64) {
          this.$message.error(`第 ${rowNo} 行：字段名长度不能超过 64 个字符`)
          return
        }
        if (!nameRegex.test(name)) {
          this.$message.error(`第 ${rowNo} 行：字段名只能包含字母、数字、下划线，且不能以数字开头`)
          return
        }
        if (nameSet.has(name.toUpperCase())) {
          this.$message.error(`第 ${rowNo} 行：字段名 [${name}] 重复，请修改后再保存`)
          return
        }
        nameSet.add(name.toUpperCase())
        // 长度/精度校验
        if (f.fieldLength != null && f.fieldLength !== '') {
          const len = Number(f.fieldLength)
          if (Number.isNaN(len) || len < 0 || !Number.isInteger(len)) {
            this.$message.error(`第 ${rowNo} 行：字段长度必须是大于等于 0 的整数`)
            return
          }
        }
        if (f.fieldScale != null && f.fieldScale !== '') {
          const sc = Number(f.fieldScale)
          if (Number.isNaN(sc) || sc < 0 || !Number.isInteger(sc)) {
            this.$message.error(`第 ${rowNo} 行：字段精度必须是大于等于 0 的整数`)
            return
          }
        }
      }
      try {
        // 先保存表级信息（表名/中文名/描述/分区字段/表空间），确保表空间等修改一并生效
        await modelDesignService.updateTable(table.id, {
          tableName: table.tableName,
          tableAlias: table.tableAlias,
          tableDesc: table.tableDesc,
          partitionCol: table.partitionCol,
          sortOrder: table.sortOrder,
          tablespace: table.tablespace
        })
        await modelDesignService.saveFields(table.id, fields)
        this.$message.success('保存成功')
        this.fieldDirty = true
        this.currentModel = await modelDesignService.getById(this.currentModel.id)
      } catch (e) {
        this.$message.error(this.extractErrorMsg(e, '保存失败'))
      }
    },

    // 从响应错误对象中抽取可展示的业务错误信息
    extractErrorMsg(err, fallback) {
      if (!err) return fallback || '操作失败'
      // res.message（业务 ApiResponse 失败）
      if (typeof err.message === 'string' && err.message) return err.message
      // response.data.message（HTTP 400/500 的响应体）
      const data = err.response && err.response.data
      if (data && typeof data.message === 'string' && data.message) return data.message
      // axios Error.message
      if (typeof err.message === 'string') return err.message
      return fallback || '操作失败，请稍后重试'
    },

    // ====== 校验 ======
    async validateModel() {
      if (!this.currentModel) return
      this.validating = true
      try {
        const layerIssues = await modelDesignService.validate(this.currentModel.id)
        const flowIssues = await modelDesignService.validateFlow(this.currentModel.id)
        this.validationResults = [...layerIssues, ...flowIssues]
        const errors = this.validationResults.filter(i => i.severity === 'ERROR').length
        this.$message[errors ? 'error' : 'success'](`校验完成：${this.validationResults.length} 项，${errors} 项错误`)
      } finally {
        this.validating = false
      }
    },

    // ====== DDL ======
    async previewDDL() {
      if (!this.currentModel) return
      this.ddlPreview = await modelDesignService.generateDDL(this.currentModel.id)
    },

    // ====== 发布 ======
    async publishModel() {
      if (!this.currentModel) return
      this.publishing = true
      try {
        // 发布前默认执行一次分层规则校验（含流向校验）
        const layerIssues = await modelDesignService.validate(this.currentModel.id)
        const flowIssues = await modelDesignService.validateFlow(this.currentModel.id)
        this.validationResults = [...layerIssues, ...flowIssues]
        const errors = this.validationResults.filter(i => i.severity === 'ERROR')
        if (errors.length) {
          this.$message.error(`分层规则校验未通过：存在 ${errors.length} 项错误，请修复后再发布`)
          return
        }
      } finally {
        this.publishing = false
      }
      this.$confirm({
        title: '确认发布', content: '分层规则校验已通过，发布后将生成版本快照和 DDL，状态变为已发布',
        onOk: () => this.doPublish()
      })
    },
    async doPublish() {
      this.publishing = true
      try {
        const result = await modelDesignService.publish(this.currentModel.id, '', 'admin')
        if (result.success) {
          this.$message.success(result.message || '发布成功')
          this.fieldDirty = false
          await this.loadModels()
          this.currentModel = await modelDesignService.getById(this.currentModel.id)
          await this.loadVersions()
        } else {
          this.$message.error(result.message || '发布失败')
        }
      } finally {
        this.publishing = false
      }
    },

    formatSourceTables(tables) {
      if (!tables) return '未填写'
      try {
        const arr = JSON.parse(tables)
        return Array.isArray(arr) ? arr.map(t => typeof t === 'string' ? t : t.tableName).join(', ') : tables
      } catch {
        return tables
      }
    },

    formatTime(iso) {
      if (!iso) return ''
      const d = new Date(iso)
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    },

    // ====== 编辑模型 ======
    openEditModel() {
      if (!this.currentModel) return
      this.editingModelId = this.currentModel.id
      this.createForm = {
        modelName: this.currentModel.modelName || '',
        layerCode: this.currentModel.layerCode || 'ODS',
        modelDesc: this.currentModel.modelDesc || '',
        sourceTables: this.currentModel.sourceTables || ''
      }
      this.showCreateModal = true
    },
    async updateModel() {
      if (!this.createForm.modelName) return this.$message.warn('请输入模型名称')
      await modelDesignService.update(this.editingModelId, this.createForm)
      this.showCreateModal = false
      this.editingModelId = null
      this.$message.success('模型更新成功')
      await this.loadModels()
      this.currentModel = await modelDesignService.getById(this.currentModel.id)
    },

    // ====== 删除模型 ======
    openDeleteModel() {
      if (!this.currentModel) return
      this.$confirm({
        title: '确认删除该模型？',
        content: `将删除「${this.currentModel.modelName}」及其所有表、字段，此操作不可恢复。`,
        okType: 'danger', okText: '确认删除',
        onOk: async () => {
          await modelDesignService.delete(this.currentModel.id)
          this.currentModel = null
          this.validationResults = []
          this.ddlPreview = ''
          this.versionList = []
          this.$message.success('已删除')
          await this.loadModels()
        }
      })
    },

    // ====== 版本历史 ======
    async loadVersions() {
      if (!this.currentModel) return
      this.loadingVersions = true
      try {
        this.versionList = await modelDesignService.getVersions(this.currentModel.id)
        // 取最新已发布版本快照作为差异检测基准（后端按 VERSION_NO 倒序返回）
        const latest = this.versionList && this.versionList[0]
        let snapshot = null
        if (latest && latest.snapshotJson) {
          try { snapshot = JSON.parse(latest.snapshotJson) } catch (e) { snapshot = null }
        }
        this.publishedSnapshot = snapshot
      } catch (e) {
        this.versionList = []
        this.publishedSnapshot = null
      } finally {
        this.loadingVersions = false
      }
    },
    async viewVersionDDL(v) {
      this.selectedVersionNo = v.versionNo
      this.selectedVersionDDL = v.ddlSql || ''
      let snapshot = null
      if (v.snapshotJson) {
        try { snapshot = JSON.parse(v.snapshotJson) } catch (e) { snapshot = null }
      }
      this.selectedVersionSnapshot = snapshot
      this.showVersionDDLModal = true
    },

    // ====== 从逻辑模型导入 ======

    async openImportFromLogical() {
      if (!this.currentModel) return
      this.importForm = { logicalModelId: null }
      this.importPreviewData = null
      this.importModalVisible = true
      // 加载逻辑模型列表
      try {
        const res = await logicalModelService.list({})
        this.logicalModelOptions = res.data || []
      } catch (e) {
        this.logicalModelOptions = []
      }
    },

    // 抽象类型 → Oracle 类型映射
    mapAbstractToOracle(abstractType) {
      const map = {
        'STRING': 'VARCHAR2(255)',
        'TEXT': 'CLOB',
        'INTEGER': 'NUMBER(10)',
        'DECIMAL': 'NUMBER(15,2)',
        'BOOLEAN': 'NUMBER(1)',
        'DATE': 'DATE',
        'TIMESTAMP': 'TIMESTAMP',
        'BINARY': 'BLOB'
      }
      return map[abstractType] || abstractType
    },

    // 获取抽象类型的 Oracle 详细映射（类型+长度+精度）
    getOracleTypeMapping(abstractType) {
      const map = {
        'STRING': { fieldType: 'VARCHAR2', fieldLength: 255, fieldScale: null },
        'TEXT': { fieldType: 'CLOB', fieldLength: null, fieldScale: null },
        'INTEGER': { fieldType: 'NUMBER', fieldLength: 10, fieldScale: 0 },
        'DECIMAL': { fieldType: 'NUMBER', fieldLength: 15, fieldScale: 2 },
        'BOOLEAN': { fieldType: 'NUMBER', fieldLength: 1, fieldScale: 0 },
        'DATE': { fieldType: 'DATE', fieldLength: null, fieldScale: null },
        'TIMESTAMP': { fieldType: 'TIMESTAMP', fieldLength: null, fieldScale: null },
        'BINARY': { fieldType: 'BLOB', fieldLength: null, fieldScale: null }
      }
      return map[abstractType] || { fieldType: 'VARCHAR2', fieldLength: 255, fieldScale: null }
    },

    async executeImport() {
      if (!this.importForm.logicalModelId) { this.$message.warning('请选择逻辑模型'); return }
      this.importing = true
      try {
        // 获取逻辑模型详情
        const logicalModel = await logicalModelService.getDetail(this.importForm.logicalModelId)
        if (!logicalModel || !logicalModel.tables || logicalModel.tables.length === 0) {
          this.$message.warning('逻辑模型中暂无表，无法导入')
          return
        }

        // 逐表导入：创建物理表 + 字段（类型映射）
        let importedCount = 0
        for (const logicalTable of logicalModel.tables) {
          // 创建物理表
          const newTable = await modelDesignService.addTable(this.currentModel.id, {
            tableName: logicalTable.tableName,
            tableAlias: logicalTable.tableAlias || '',
            tableDesc: logicalTable.description || '',
            partitionCol: '',
            tablespace: ''
          })

          // 转换并保存字段
          if (logicalTable.fields && logicalTable.fields.length > 0) {
            const physicalFields = logicalTable.fields.map((f, idx) => {
              const oracleMapping = this.getOracleTypeMapping(f.abstractType)
              return {
                id: null,
                tableId: newTable.id,
                fieldName: f.fieldName,
                fieldType: oracleMapping.fieldType,
                fieldLength: oracleMapping.fieldLength,
                fieldScale: oracleMapping.fieldScale,
                isNullable: f.isNullable != null ? f.isNullable : 1,
                isPk: f.isPrimaryKey != null ? f.isPrimaryKey : 0,
                defaultValue: '',
                fieldComment: f.fieldAlias || f.description || '',
                sortOrder: idx + 1
              }
            })
            await modelDesignService.saveFields(newTable.id, physicalFields)
          }
          importedCount++
        }

        // 更新当前模型的 logicalModelId 关联
        if (this.currentModel) {
          await modelDesignService.update(this.currentModel.id, {
            ...this.currentModel,
            logicalModelId: this.importForm.logicalModelId,
            logicalModelName: logicalModel.modelName,
            businessDomainId: logicalModel.businessDomainId,
            businessDomainName: logicalModel.businessDomainName,
            modelType: 'PHYSICAL'
          })
        }

        this.$message.success(`导入完成：共导入 ${importedCount} 张表`)
        this.importModalVisible = false
        // 刷新模型详情
        this.currentModel = await modelDesignService.getById(this.currentModel.id)
        await this.loadModels()
      } catch (e) {
        this.$message.error('导入失败：' + (e.message || '未知错误'))
      } finally {
        this.importing = false
      }
    }
  }
}
</script>

<style scoped>
.model-designer-page { height: 100%; display: flex; flex-direction: column; }

.designer-layout { flex: 1; display: flex; overflow: hidden; }

/* 左侧面板 */
.left-panel { width: 240px; min-width: 200px; border-right: 1px solid #e2e8f0; background: #f8fafc; overflow-y: auto; }
.panel-header { padding: 10px 12px; font-weight: 600; font-size: 13px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }

/* 从逻辑模型导入弹窗样式 */
.import-preview {
  margin-top: 16px;
  padding: 12px;
  background: #fafafa;
  border-radius: 4px;
  border: 1px solid #e8e8e8;
}
.import-preview .preview-title {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #666;
}
.import-preview .preview-content {
  max-height: 300px;
  overflow-y: auto;
}
.import-preview .preview-table {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  margin-bottom: 4px;
  background: #fff;
  border-radius: 3px;
  border: 1px solid #f0f0f0;
}
.import-preview .preview-table-name {
  font-weight: 600;
  font-size: 12px;
  margin-right: 8px;
}
.import-preview .preview-table-fields {
  font-size: 11px;
  color: #999;
  margin-right: 8px;
}
.import-preview .preview-type-mapping {
  flex: 1;
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.import-preview .mapping-chip {
  font-size: 10px;
  font-family: 'SF Mono', 'Consolas', monospace;
  background: #eff6ff;
  color: #2563eb;
  padding: 1px 6px;
  border-radius: 3px;
}
.panel-filter { padding: 8px 12px; }
.model-tree { padding: 0 8px; }
.layer-group { margin-bottom: 12px; }
.layer-group-title { padding: 6px 4px 4px; font-size: 12px; font-weight: 600; }
.model-item { padding: 8px 12px; cursor: pointer; border-radius: 4px; margin: 2px 0; display: flex; justify-content: space-between; align-items: center; }
.model-item:hover { background: #eff6ff; }
.model-item.active { background: #dbeafe; }
.model-item-name { font-size: 13px; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* 中间面板 */
.center-panel { flex: 1; overflow-y: auto; padding: 12px 16px; background: #fff; }
.model-detail-section { margin-bottom: 16px; }
.section-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}
.section-header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 24px;
}
.section-title { font-weight: 600; font-size: 16px; color: #262626; line-height: 1.4; }
.section-tags { display: flex; gap: 4px; align-items: center; }
.section-header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  row-gap: 4px;
}
.model-meta { margin-top: 8px; }
.table-edit-row { margin-bottom: 8px; }

/* ===== 表基本信息：带 label 的网格布局 ===== */
.table-meta-labels {
  margin: 0 0 8px;
  padding: 6px 10px;
  background: #f0f7ff;
  border: 1px solid #d6e8ff;
  border-radius: 4px;
  font-size: 12px;
  color: #2f54eb;
}
.table-meta-hint { display: inline-flex; align-items: center; }

.table-edit-grid {
  display: grid;
  grid-template-columns: minmax(120px, 1fr) minmax(180px, 1.6fr);
  gap: 12px 14px;
  padding: 10px 12px;
  margin-bottom: 12px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
}
.table-edit-item { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.table-edit-item .ant-input,
.table-edit-item .ant-input-affix-wrapper,
.table-edit-item .ant-select { width: 100%; }

/* ===== 表标签体系（继承自逻辑模型，只读） ===== */
.table-tags-block {
  margin-bottom: 12px;
  padding: 10px 12px;
  background: #f7f9fc;
  border: 1px solid #e8edf4;
  border-radius: 4px;
}
.tags-block-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.tags-block-title {
  font-size: 13px;
  font-weight: 600;
  color: #262626;
}
.tags-block-title .anticon {
  color: #2563eb;
  margin-right: 4px;
}
.tags-block-tip {
  font-size: 12px;
  color: #8c8c8c;
}
.tags-block-tip .anticon {
  margin-right: 2px;
}
.tags-block-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tag-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.tag-group-label {
  font-size: 12px;
  color: #595959;
  font-weight: 500;
  min-width: 52px;
}
.tag-item {
  margin: 0;
  font-size: 12px;
}
.tags-block-empty {
  font-size: 12px;
  color: #bfbfbf;
}

/* 折叠面板 header：表名靠左、删除表按钮靠右 */
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-right: 8px;
}
.panel-header-title { font-weight: 600; color: #262626; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.panel-header-alias { font-weight: 400; color: #8c8c8c; }
.panel-header-desc { font-weight: 400; color: #bfbfbf; font-size: 12px; }
.tag-count-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: 8px;
  padding: 0 7px;
  height: 18px;
  line-height: 18px;
  font-size: 11px;
  font-weight: 500;
  color: #2563eb;
  background: #eff6ff;
  border: 1px solid #d6e8ff;
  border-radius: 9px;
  flex-shrink: 0;
  vertical-align: middle;
}
.tag-count-badge .anticon { font-size: 11px; }
.field-label {
  display: block;
  font-size: 12px;
  color: #595959;
  font-weight: 500;
  line-height: 1.4;
  min-height: 16px;
}
.field-label.placeholder { visibility: hidden; }
.field-label .req { color: #f5222d; margin-left: 2px; }

/* ===== 外键配置列 ===== */
.fk-badge-btn { padding: 0 6px; height: 22px; line-height: 20px; font-size: 12px; max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fk-badge-btn.ant-btn-link { color: #8b5cf6; }
.fk-badge-icon { color: #8b5cf6; margin-right: 2px; }
.fk-target-alias { font-size: 12px; color: #bfbfbf; }
.fk-col-type { font-size: 12px; color: #bfbfbf; }

/* ===== 字段表格区 ===== */
.field-table-wrapper { margin-top: 8px; }
.field-table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 2px 6px;
  margin-bottom: 4px;
}
.field-table-title { font-size: 13px; font-weight: 600; color: #262626; }
.field-table-tip { font-size: 12px; color: #8c8c8c; cursor: help; }
.field-table-tip:hover { color: #2563eb; }

.field-table-compact ::v-deep .ant-table-small {
  font-size: 12px;
}
.field-table-compact ::v-deep .ant-table-small > .ant-table-content > .ant-table-body {
  margin: 0;
}
.field-table-compact ::v-deep .ant-table-small > .ant-table-content > .ant-table-body > table > .ant-table-thead > tr > th,
.field-table-compact ::v-deep .ant-table-small > .ant-table-content > .ant-table-fixed-left > .ant-table-body-outer > .ant-table-body-inner > table > .ant-table-thead > tr > th,
.field-table-compact ::v-deep .ant-table-small > .ant-table-content > .ant-table-fixed-right > .ant-table-body-outer > .ant-table-body-inner > table > .ant-table-thead > tr > th {
  padding: 6px 8px;
  background: #f8fafc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.field-table-compact ::v-deep .ant-table-small > .ant-table-content > .ant-table-body > table > .ant-table-tbody > tr > td,
.field-table-compact ::v-deep .ant-table-small > .ant-table-content > .ant-table-fixed-left > .ant-table-body-outer > .ant-table-body-inner > table > .ant-table-tbody > tr > td,
.field-table-compact ::v-deep .ant-table-small > .ant-table-content > .ant-table-fixed-right > .ant-table-body-outer > .ant-table-body-inner > table > .ant-table-tbody > tr > td {
  padding: 4px 6px;
  vertical-align: middle;
}

.full-input { width: 100% !important; min-width: 0; }
.full-input .ant-input-number-input-wrap { width: 100%; }

/* ===== 字段锚点 下拉样式 ===== */
.anchor-select { width: 100% !important; }
.anchor-select ::v-deep .ant-select-selection-selected-value {
  font-family: 'SF Mono', 'Menlo', 'Consolas', monospace;
  color: #2563eb;
  font-weight: 600;
  font-size: 12px;
}

/* 派生字段行：浅灰背景标识只读语义（固定列 + 主体列都生效） */
.field-table-compact ::v-deep .derived-field-row > td {
  background: #f7f9fc !important;
}
.field-table-compact ::v-deep .derived-field-row:hover > td {
  background: #eef2f8 !important;
}
.derived-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  color: #8c8c8c;
  font-size: 12px;
  cursor: help;
}
.field-table-compact ::v-deep .derived-field-row .ant-input[disabled],
.field-table-compact ::v-deep .derived-field-row .ant-input-number-input[disabled],
.field-table-compact ::v-deep .derived-field-row .ant-select-disabled .ant-select-selection {
  color: #8c8c8c;
  background-color: #eef1f5;
  cursor: not-allowed;
}

/* ===== 字段操作按钮区 ===== */
.field-action-row {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.field-action-btn { margin: 0; }

.no-model-selected { display: flex; justify-content: center; align-items: center; height: 300px; }

/* 右侧面板 */
.right-panel { width: 300px; border-left: 1px solid #e2e8f0; background: #f8fafc; overflow-y: auto; }
.right-section { border-bottom: 1px solid #e2e8f0; }
.validation-list { padding: 8px 12px; }
.validation-item { padding: 4px 0; font-size: 12px; display: flex; align-items: flex-start; gap: 6px; }
.validation-item.error { color: #ef4444; }
.validation-item.warn { color: #f59e0b; }
.validation-item.review { color: #2563eb; }
.ddl-content { padding: 8px 12px; }
.ddl-content pre { margin: 0; font-size: 12px; font-family: Consolas, monospace; white-space: pre-wrap; max-height: 400px; overflow-y: auto; background: #f5f5f5; padding: 8px; border-radius: 4px; }

/* 版本历史 */
.version-section { border-bottom: none; }
.version-list { padding: 8px 12px; }
.version-item { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: pointer; border-radius: 4px; margin-bottom: 4px; background: #fff; border: 1px solid #f0f0f0; transition: all 0.2s; }
.version-item:hover { border-color: #2563eb; box-shadow: 0 1px 4px rgba(37,99,235,.15); }
.version-no { font-weight: 700; font-size: 13px; color: #2563eb; min-width: 36px; }
.version-info { flex: 1; min-width: 0; }
.version-desc { font-size: 12px; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.version-meta { font-size: 11px; color: #999; margin-top: 2px; }
.version-ddl-pre { margin: 0; font-size: 12px; font-family: Consolas, monospace; white-space: pre-wrap; max-height: 500px; overflow-y: auto; background: #f5f5f5; padding: 12px; border-radius: 4px; }
.version-table-block { margin-bottom: 16px; }
.version-table-title { font-weight: 700; font-size: 13px; color: #333; margin-bottom: 6px; }
.version-table-alias { font-weight: 400; color: #999; }

</style>

<style>
/* ===== 字段锚点下拉（渲染在 body 层，需非 scoped 全局样式） ===== */
.anchor-dropdown .ant-select-dropdown-menu-item-group-title {
  background: #f5f9ff;
  color: #2563eb;
  font-weight: 600;
  font-size: 12px;
  letter-spacing: 0.3px;
  padding: 6px 12px;
  border-top: 1px solid #eef2f8;
}
.anchor-dropdown .ant-select-dropdown-menu-item-group:first-child .ant-select-dropdown-menu-item-group-title {
  border-top: none;
}
.anchor-dropdown .ant-select-dropdown-menu-item {
  padding: 6px 12px;
  transition: background 0.15s ease;
}
.anchor-dropdown .ant-select-dropdown-menu-item:hover {
  background: #eff6ff;
}
.anchor-dropdown .ant-select-dropdown-menu-item-selected {
  background: #e6f4ff;
  font-weight: 600;
}
.anchor-dropdown .anchor-opt-col {
  color: #1e293b;
  font-weight: 600;
  font-family: 'SF Mono', 'Menlo', 'Consolas', monospace;
}
.anchor-dropdown .anchor-opt-cmt {
  color: #94a3b8;
  margin-left: 8px;
}
.anchor-dropdown .ant-select-dropdown-menu-item-selected .anchor-opt-col {
  color: #2563eb;
}
</style>
