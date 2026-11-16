<!--
  整改中心 — 「数据质量」栏目之一（2026-09-11 质量模块重构 P2-7）
  承载四级整改模式的落地能力：
    · 整改总览：脚本/工单指标 + 整改模式口径（L0 自动整改已于 2026-09-12 关闭，改为人工处置）
    · 脚本待审（L1）：生成 → 审批 → 执行（执行白名单仅 CREATE INDEX）
    · 整改工单（L2）：派发 → 反馈 → 复检闭环
    · 责任人映射：库(owner) → 部门/责任人，派单兜底依据
  布局规范：列宽超出容器时启用 X 轴滚动；列表统一分页。
-->
<template>
  <div class="quality-fix">
    <a-card :bordered="false">
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <!-- ==================== 一、整改总览 ==================== -->
        <a-tab-pane key="overview" tab="整改总览">
          <a-alert
            class="fix-tip"
            type="info"
            show-icon
            message="整改模式（原 L0 自动整改已关闭）"
            description="L1 脚本待审（DDL 变更，DBA 审批后执行）→ L2 工单派发（需业务语义判断）→ L3 仅告警（趋势类，不强制整改）。任何情况下都不自动改写业务库的业务数据，平台也不会自动整改任何问题。"
          />

          <!-- 指标卡 -->
          <a-row :gutter="16" class="stat-row">
            <a-col :span="6">
              <a-card :bordered="false" class="stat-card">
                <div class="stat-label">整改脚本</div>
                <div class="stat-value">{{ overview.scriptTotal || 0 }}</div>
                <div class="stat-sub">
                  待审 <b class="c-orange">{{ overview.scriptPending || 0 }}</b>
                  · 已执行 <b class="c-green">{{ overview.scriptExecuted || 0 }}</b>
                </div>
              </a-card>
            </a-col>
            <a-col :span="6">
              <a-card :bordered="false" class="stat-card">
                <div class="stat-label">整改工单</div>
                <div class="stat-value">{{ overview.orderTotal || 0 }}</div>
                <div class="stat-sub">
                  已闭环 <b class="c-green">{{ overview.orderClosed || 0 }}</b>
                </div>
              </a-card>
            </a-col>
            <a-col :span="6">
              <a-card :bordered="false" class="stat-card">
                <div class="stat-label">超期工单</div>
                <div class="stat-value" :class="{ 'c-red': (overview.orderOverdue || 0) > 0 }">
                  {{ overview.orderOverdue || 0 }}
                </div>
                <div class="stat-sub">期限已过且未闭环</div>
              </a-card>
            </a-col>
            <a-col :span="6">
              <a-card :bordered="false" class="stat-card">
                <div class="stat-label">待处理问题</div>
                <div class="stat-value">{{ overview.pendingIssueCount || 0 }}</div>
                <div class="stat-sub">未闭环（OPEN / 已定级 / 整改中）</div>
              </a-card>
            </a-col>
          </a-row>

          <!-- 2026-09-12：移除「L0 自动整改」操作卡（原「执行自动定级」按钮）
               —— 要求任何问题都不得被自动整改：不会自动回填责任人、不会自动推进状态。
               后端 POST /quality-fix/auto-triage 接口保留（不再被前端调用），便于日后按需恢复。 -->
          <a-alert
            class="fix-tip"
            type="info"
            show-icon
            message="关于 L0：自动整改已关闭"
            description="平台不会自动回填责任人，也不会自动推进问题状态。责任部门 / 责任人请在「责任人映射」中维护；问题状态请在「质量问题 → 问题明细」中人工处置（标记已修复 / 忽略）。"
          />

          <!-- 四级模式说明 -->
          <a-row :gutter="16" class="mode-row">
            <a-col :span="6" v-for="mode in fixModes" :key="mode.level">
              <a-card :bordered="false" class="mode-card">
                <div class="mode-header">
                  <a-tag :color="mode.color">{{ mode.level }}</a-tag>
                  <span class="mode-title">{{ mode.title }}</span>
                </div>
                <div class="mode-scope">{{ mode.scope }}</div>
                <ul class="mode-points">
                  <li v-for="(point, index) in mode.points" :key="index">{{ point }}</li>
                </ul>
              </a-card>
            </a-col>
          </a-row>
        </a-tab-pane>

        <!-- ==================== 二、问题处置（2026-09-12 新增） ==================== -->
        <!-- 承接原散落在「质量问题 → 问题明细」的状态处置动作。
             业务界线：「质量问题」只查，「整改中心」来改。 -->
        <a-tab-pane key="dispose" tab="问题处置">
          <a-alert
            class="fix-tip"
            type="info"
            show-icon
            message="问题状态处置入口"
            description="「标记已修复」「忽略」「取消处置」统一在此进行 ——「质量问题」栏目为纯查询（只看不改）。标记已修复后问题进入「待复检」，由 L2 工单复检做最终闭环确认。"
          />

          <div class="toolbar">
            <a-input-search
              v-model="disposeQuery.keyword"
              placeholder="表名关键字"
              style="width: 200px"
              allow-clear
              @search="resetDisposePage"
            />
            <a-select v-model="disposeQuery.issueType" style="width: 170px" allow-clear placeholder="问题类型" @change="resetDisposePage">
              <a-select-option v-for="opt in disposeTypeOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
            </a-select>
            <a-select v-model="disposeQuery.status" style="width: 150px" allow-clear placeholder="状态" @change="resetDisposePage">
              <a-select-option v-for="opt in disposeStatusOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
            </a-select>
            <a-button icon="sync" :loading="disposeLoading" @click="loadDispose">刷新</a-button>
            <span class="picker-count">已选 <b>{{ disposeSelected.length }}</b> 条</span>
          </div>

          <div class="toolbar">
            <a-button type="primary" :disabled="!disposeSelected.length" :loading="disposeSubmitting" @click="handleMarkFixed">
              <a-icon type="check" />标记已修复
            </a-button>
            <a-button :disabled="!disposeSelected.length" :loading="disposeSubmitting" @click="handleIgnore">
              <a-icon type="stop" />忽略
            </a-button>
            <a-button :disabled="!disposeSelected.length" :loading="disposeSubmitting" @click="handleCancelDispose">
              <a-icon type="undo" />取消处置（恢复待处理）
            </a-button>
          </div>

          <a-table
            row-key="id"
            size="small"
            :columns="disposeColumns"
            :data-source="disposeIssues"
            :loading="disposeLoading"
            :pagination="disposePagination"
            :row-selection="{ selectedRowKeys: disposeSelected, onChange: onDisposeSelect }"
            :scroll="{ x: 1000 }"
            @change="handleDisposeTableChange"
          >
            <template slot="disposeTarget" slot-scope="text, record">
              <div>{{ record.tableOwner }}</div>
              <div class="sub-text">{{ record.tableName }}<span v-if="record.columnName">.{{ record.columnName }}</span></div>
            </template>
            <template slot="disposeIssueType" slot-scope="text">
              <a-tag>{{ issueTypeText(text) }}</a-tag>
            </template>
            <template slot="disposeStatus" slot-scope="text">
              <a-tag :color="issueStatusColor(text)">{{ issueStatusText(text) }}</a-tag>
            </template>
            <template slot="disposeAction" slot-scope="text, record">
              <a-button
                v-if="record.issueType === 'MISSING_FK' || record.issueType === 'MISSING_FOREIGN_KEY'"
                size="small"
                type="link"
                @click="gotoRelationManage(record)"
              >去配置关系</a-button>
              <span v-else class="sub-text">—</span>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ==================== 三、脚本待审（L1） ==================== -->
        <a-tab-pane key="scripts" tab="脚本待审（L1）">
          <div class="toolbar">
            <a-radio-group v-model="scriptQuery.status" button-style="solid" @change="resetScriptPage">
              <a-radio-button value="">全部</a-radio-button>
              <a-radio-button value="PENDING">待审批</a-radio-button>
              <a-radio-button value="APPROVED">已审批</a-radio-button>
              <a-radio-button value="EXECUTED">已执行</a-radio-button>
              <a-radio-button value="REJECTED">已驳回</a-radio-button>
            </a-radio-group>
            <a-input-search
              v-model="scriptQuery.keyword"
              placeholder="表名 / 问题族"
              style="width: 220px"
              allow-clear
              @search="resetScriptPage"
            />
            <a-button icon="sync" :loading="scriptLoading" @click="loadScripts">刷新</a-button>
            <a-button type="primary" icon="file-add" @click="openIssuePicker('script')">选择问题生成脚本</a-button>
          </div>

          <a-alert
            class="fix-tip"
            type="warning"
            show-icon
            message="自动执行白名单"
            description="仅「创建索引」类脚本可通过平台执行（风险 LOW）；外键/主键/命名/类型类脚本因缺少父表、主键组成等必要信息，只生成含占位符的草稿，必须由 DBA 补全后手工执行——平台拒绝执行含占位符的脚本。"
          />

          <a-table
            row-key="id"
            :columns="scriptColumns"
            :data-source="scripts"
            :loading="scriptLoading"
            :pagination="scriptPagination"
            :scroll="{ x: 1560 }"
            size="middle"
            @change="handleScriptTableChange"
          >
            <template slot="scriptTarget" slot-scope="text, record">
              <div>{{ record.tableOwner || '-' }}</div>
              <div class="sub-text">{{ record.tableName }}<span v-if="record.columnName">.{{ record.columnName }}</span></div>
            </template>
            <template slot="scriptType" slot-scope="text">
              {{ scriptTypeText(text) }}
            </template>
            <template slot="riskLevel" slot-scope="text">
              <a-tag :color="riskColor(text)">{{ riskText(text) }}</a-tag>
            </template>
            <template slot="scriptStatus" slot-scope="text">
              <a-tag :color="scriptStatusColor(text)">{{ scriptStatusText(text) }}</a-tag>
            </template>
            <template slot="scriptContent" slot-scope="text">
              <span class="mono-ellipsis" :title="text">{{ text }}</span>
            </template>
            <template slot="scriptAction" slot-scope="text, record">
              <a-space>
                <a-button size="small" @click="openScriptDetail(record)">查看</a-button>
                <template v-if="record.status === 'PENDING'">
                  <a-button size="small" type="primary" @click="handleApprove(record, true)">通过</a-button>
                  <a-button size="small" danger @click="handleApprove(record, false)">驳回</a-button>
                </template>
                <a-button
                  v-if="record.status === 'APPROVED'"
                  size="small"
                  type="primary"
                  :loading="executingId === record.id"
                  @click="handleExecute(record)"
                >
                  执行
                </a-button>
                <a-button size="small" type="link" @click="openTimeline(record.issueId, record.tableName)">时间线</a-button>
              </a-space>
            </template>
            <template slot="scriptTime" slot-scope="text, record">
              <div>{{ record.createTime || '-' }}</div>
              <div v-if="record.executeTime" class="sub-text">执行于 {{ record.executeTime }}</div>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ==================== 四、整改工单（L2） ==================== -->
        <a-tab-pane key="orders" tab="整改工单（L2）">
          <div class="toolbar">
            <a-radio-group v-model="orderQuery.status" button-style="solid" @change="resetOrderPage">
              <a-radio-button value="">全部</a-radio-button>
              <a-radio-button value="ASSIGNED">已派发</a-radio-button>
              <a-radio-button value="VERIFYING">待复检</a-radio-button>
              <a-radio-button value="CLOSED">已闭环</a-radio-button>
            </a-radio-group>
            <a-checkbox v-model="orderQuery.overdueOnly" @change="resetOrderPage">仅看超期</a-checkbox>
            <a-input-search
              v-model="orderQuery.keyword"
              placeholder="表名 / 工单标题"
              style="width: 220px"
              allow-clear
              @search="resetOrderPage"
            />
            <a-button icon="sync" :loading="orderLoading" @click="loadOrders">刷新</a-button>
            <a-button type="primary" icon="export" @click="openIssuePicker('order')">派发整改工单</a-button>
          </div>

          <a-alert
            class="fix-tip"
            type="info"
            show-icon
            message="复检闭环"
            description="责任方回填反馈后进入「待复检」，平台重新执行检查判定问题是否真正消除：已消除才闭环，仍存在则自动退回责任方。复检不通过属正常结果，用于避免「点了就闭环」的假闭环。"
          />

          <a-table
            row-key="id"
            :columns="orderColumns"
            :data-source="orders"
            :loading="orderLoading"
            :pagination="orderPagination"
            :scroll="{ x: 1720 }"
            size="middle"
            @change="handleOrderTableChange"
          >
            <template slot="orderTarget" slot-scope="text, record">
              <div>{{ record.tableOwner || '-' }}</div>
              <div class="sub-text">{{ record.tableName }}<span v-if="record.columnName">.{{ record.columnName }}</span></div>
            </template>
            <template slot="orderAssignee" slot-scope="text, record">
              <div>{{ record.assigneeDept || '-' }}</div>
              <div class="sub-text">
                {{ record.assignee || '未指派' }}
                <a-tag v-if="record.assignSource === 'UNASSIGNED'" color="red" class="mini-tag">待指派</a-tag>
              </div>
            </template>
            <template slot="assignSource" slot-scope="text">
              <a-tooltip :title="assignSourceTip(text)">
                <a-tag :color="assignSourceColor(text)">{{ assignSourceText(text) }}</a-tag>
              </a-tooltip>
            </template>
            <template slot="orderStatus" slot-scope="text">
              <a-tag :color="orderStatusColor(text)">{{ orderStatusText(text) }}</a-tag>
            </template>
            <template slot="dueDate" slot-scope="text, record">
              <span :class="{ 'c-red': isOverdue(record) }">{{ record.dueDate || '-' }}</span>
              <div v-if="isOverdue(record)" class="sub-text c-red">已超期</div>
            </template>
            <template slot="orderAction" slot-scope="text, record">
              <a-space>
                <a-button
                  v-if="record.status !== 'CLOSED' && record.status !== 'CANCELLED'"
                  size="small"
                  @click="openFeedback(record)"
                >
                  回填反馈
                </a-button>
                <a-button
                  v-if="record.status === 'VERIFYING'"
                  size="small"
                  type="primary"
                  :loading="recheckingId === record.id"
                  @click="handleRecheck(record)"
                >
                  复检
                </a-button>
                <a-button size="small" type="link" @click="openTimeline(record.issueId, record.tableName)">时间线</a-button>
              </a-space>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ==================== 五、责任人映射 ==================== -->
        <a-tab-pane key="owner-map" tab="责任人映射">
          <a-alert
            class="fix-tip"
            type="info"
            show-icon
            message="派单兜底依据"
            description="L2 派单按「表业务元数据 → 库责任映射 → 人工指派」三层解析责任人。当上游资产责任人（ASSET_OWNERSHIP）尚未补录时，此处是唯一可用的派单依据；未配置的库会落到「待指派」。"
          />

          <div class="toolbar">
            <a-button icon="sync" :loading="ownerLoading" @click="loadOwnerMaps">刷新</a-button>
          </div>

          <a-table
            row-key="id"
            :columns="ownerColumns"
            :data-source="ownerMaps"
            :loading="ownerLoading"
            :pagination="ownerPagination"
            :scroll="{ x: 1180 }"
            size="middle"
            @change="handleOwnerTableChange"
          >
            <template slot="ownerEnabled" slot-scope="text">
              <a-tag :color="text === 1 ? 'green' : 'default'">{{ text === 1 ? '启用' : '停用' }}</a-tag>
            </template>
            <template slot="ownerAction" slot-scope="text, record">
              <a-button size="small" type="primary" @click="openOwnerEdit(record)">编辑</a-button>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <!-- ==================== 忽略原因弹窗（问题处置用，复用 IssuesIgnoreModal） ==================== -->
    <IssuesIgnoreModal
      :visible.sync="disposeIgnoreVisible"
      :count="disposeSelected.length"
      @confirm="confirmDisposeIgnore"
      @cancel="disposeIgnoreVisible = false"
    />

    <!-- ==================== 问题选择弹窗（生成脚本 / 派发工单共用） ==================== -->
    <a-modal
      v-model="pickerVisible"
      :title="pickerMode === 'script' ? '选择问题生成整改脚本' : '选择问题派发整改工单'"
      width="1000px"
      :confirm-loading="pickerSubmitting"
      @ok="handlePickerSubmit"
    >
      <div class="toolbar">
        <a-input-search
          v-model="pickerQuery.keyword"
          placeholder="表名关键字"
          style="width: 200px"
          allow-clear
          @search="resetPickerPage"
        />
        <a-select v-model="pickerQuery.status" style="width: 150px" allow-clear placeholder="状态" @change="resetPickerPage">
          <a-select-option value="OPEN">未处理</a-select-option>
          <a-select-option value="TRIAGED">已定级</a-select-option>
          <a-select-option value="FIXING">整改中</a-select-option>
          <a-select-option value="ASSIGNED">已派单</a-select-option>
        </a-select>
        <span class="picker-count">已选 <b>{{ pickerSelected.length }}</b> 条</span>
      </div>

      <a-alert
        v-if="pickerMode === 'script'"
        class="fix-tip"
        type="warning"
        show-icon
        message="仅「缺少索引」可生成可执行脚本"
        description="其他类型会生成含占位符的草稿，需 DBA 补全后手工执行。"
      />

      <a-table
        row-key="id"
        size="small"
        :columns="pickerColumns"
        :data-source="pickerIssues"
        :loading="pickerLoading"
        :pagination="pickerPagination"
        :row-selection="{ selectedRowKeys: pickerSelected, onChange: onPickerSelect }"
        :scroll="{ x: 980 }"
        @change="handlePickerTableChange"
      >
        <template slot="pickerTarget" slot-scope="text, record">
          <div>{{ record.tableOwner }}</div>
          <div class="sub-text">{{ record.tableName }}<span v-if="record.columnName">.{{ record.columnName }}</span></div>
        </template>
        <template slot="pickerIssueType" slot-scope="text">
          <a-tag>{{ issueTypeText(text) }}</a-tag>
        </template>
        <template slot="pickerStatus" slot-scope="text">
          <a-tag :color="issueStatusColor(text)">{{ issueStatusText(text) }}</a-tag>
        </template>
      </a-table>
    </a-modal>

    <!-- ==================== 脚本内容弹窗 ==================== -->
    <a-modal v-model="scriptDetailVisible" title="整改脚本内容" width="820px" :footer="null">
      <a-descriptions :column="2" size="small" bordered class="detail-desc">
        <a-descriptions-item label="问题族">{{ currentScript.issueGroupId || '-' }}</a-descriptions-item>
        <a-descriptions-item label="脚本类型">{{ scriptTypeText(currentScript.scriptType) }}</a-descriptions-item>
        <a-descriptions-item label="目标对象">
          {{ currentScript.tableOwner }}.{{ currentScript.tableName }}<span v-if="currentScript.columnName">.{{ currentScript.columnName }}</span>
        </a-descriptions-item>
        <a-descriptions-item label="风险等级">
          <a-tag :color="riskColor(currentScript.riskLevel)">{{ riskText(currentScript.riskLevel) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-tag :color="scriptStatusColor(currentScript.status)">{{ scriptStatusText(currentScript.status) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="创建人 / 时间">
          {{ currentScript.createBy || '-' }} / {{ currentScript.createTime || '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="审批人" :span="2">
          {{ currentScript.approver || '-' }}
          <span v-if="currentScript.approveTime"> / {{ currentScript.approveTime }}</span>
          <span v-if="currentScript.approveRemark"> · {{ currentScript.approveRemark }}</span>
        </a-descriptions-item>
        <a-descriptions-item v-if="currentScript.executeResult" label="执行结果" :span="2">
          {{ currentScript.executeResult }}
        </a-descriptions-item>
      </a-descriptions>

      <div class="script-label">脚本内容</div>
      <pre class="script-block">{{ currentScript.scriptContent || '（空）' }}</pre>
      <div v-if="hasPlaceholder(currentScript.scriptContent)" class="placeholder-warn">
        <a-icon type="warning" /> 该脚本含占位符（<code>&lt;...&gt;</code>），需 DBA 补全后手工执行，平台拒绝自动执行。
      </div>
    </a-modal>

    <!-- ==================== 工单反馈弹窗 ==================== -->
    <a-modal
      v-model="feedbackVisible"
      title="回填整改反馈"
      :confirm-loading="feedbackSubmitting"
      @ok="handleFeedbackSubmit"
    >
      <a-descriptions :column="1" size="small" bordered class="detail-desc">
        <a-descriptions-item label="工单">{{ currentOrder.title || '-' }}</a-descriptions-item>
        <a-descriptions-item label="责任方">{{ currentOrder.assigneeDept || '-' }} / {{ currentOrder.assignee || '未指派' }}</a-descriptions-item>
      </a-descriptions>
      <a-textarea
        v-model="feedbackText"
        :rows="4"
        placeholder="请说明整改措施与结果（提交后进入待复检，平台将重新执行检查判定问题是否消除）"
      />
    </a-modal>

    <!-- ==================== 责任人映射编辑弹窗 ==================== -->
    <a-modal
      v-model="ownerEditVisible"
      title="编辑库责任映射"
      :confirm-loading="ownerSubmitting"
      @ok="handleOwnerSubmit"
    >
      <a-form-model :model="ownerForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-model-item label="库（owner）">
          <a-input :value="currentOwner.ownerName" disabled />
        </a-form-model-item>
        <a-form-model-item label="责任部门" required>
          <a-input v-model="ownerForm.deptName" placeholder="如：流程与数字化部" />
        </a-form-model-item>
        <a-form-model-item label="责任人" required>
          <a-input v-model="ownerForm.assignee" placeholder="如：张三" />
        </a-form-model-item>
        <a-form-model-item label="联系方式">
          <a-input v-model="ownerForm.contact" placeholder="邮箱 / 工号（可选）" />
        </a-form-model-item>
        <a-form-model-item label="是否启用">
          <a-switch :checked="ownerForm.enabled === 1" @change="onOwnerEnabledChange" />
        </a-form-model-item>
        <a-form-model-item label="备注">
          <a-textarea v-model="ownerForm.remark" :rows="2" />
        </a-form-model-item>
      </a-form-model>
    </a-modal>

    <!-- ==================== 整改时间线抽屉 ====================
         ★ 必须 :visible + @close —— antd-vue 1.7.8 的 ADrawer 未声明 `model` 选项，
           v-model 对它无效（Modal 声明了，所以弹窗能用），抽屉会永不出现。 -->
    <a-drawer
      :visible="timelineVisible"
      :title="timelineTitle"
      width="560"
      placement="right"
      @close="timelineVisible = false"
    >
      <a-spin :spinning="timelineLoading">
        <a-empty v-if="!timelineLoading && timeline.length === 0" description="暂无流转记录" />
        <a-timeline v-else>
          <a-timeline-item
            v-for="item in timeline"
            :key="item.id"
            :color="timelineColor(item.actionType)"
          >
            <div class="tl-head">
              <b>{{ actionText(item.actionType) }}</b>
              <span class="tl-time">{{ item.createTime }}</span>
            </div>
            <div v-if="item.fromStatus || item.toStatus" class="tl-status">
              {{ issueStatusText(item.fromStatus) || '-' }} → {{ issueStatusText(item.toStatus) || '-' }}
            </div>
            <div v-if="item.operator" class="tl-sub">操作人：{{ item.operator }}</div>
            <div v-if="item.remark" class="tl-sub">{{ item.remark }}</div>
          </a-timeline-item>
        </a-timeline>
      </a-spin>
    </a-drawer>
  </div>
</template>

<script>
import {
  getFixOverview,
  listOwnerDeptMaps,
  saveOwnerDeptMap,
  // 2026-09-12：不再引入 autoTriage（L0 自动整改入口已移除）
  generateScripts,
  pageScripts,
  approveScript,
  executeScript,
  createOrders,
  pageOrders,
  feedbackOrder,
  recheckOrder,
  getIssueTimeline
} from '../data/qualityFixService'
import qualityService from '../data/qualityService'
import IssuesIgnoreModal from './issues/IssuesIgnoreModal.vue'
import { getRuleTypeVisual } from '../utils/status-visual'

export default {
  name: 'QualityFixContainer',
  components: { IssuesIgnoreModal },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'overview',

      // ===== 概览 =====
      overview: {},

      // ===== L1 脚本 =====
      scriptLoading: false,
      executingId: null,
      scripts: [],
      scriptQuery: { status: '', keyword: '', pageNum: 1, pageSize: 10 },
      scriptPagination: { current: 1, pageSize: 10, total: 0, showSizeChanger: true, pageSizeOptions: ['10', '20', '50', '100'], showTotal: t => `共 ${t} 条` },
      scriptColumns: [
        { title: 'ID', dataIndex: 'id', width: 80, fixed: 'left' },
        { title: '问题族', dataIndex: 'issueGroupId', width: 130 },
        { title: '目标对象', width: 220, scopedSlots: { customRender: 'scriptTarget' } },
        { title: '脚本类型', dataIndex: 'scriptType', width: 130, customRender: null },
        { title: '风险等级', dataIndex: 'riskLevel', width: 100, scopedSlots: { customRender: 'riskLevel' } },
        { title: '状态', dataIndex: 'status', width: 110, scopedSlots: { customRender: 'scriptStatus' } },
        { title: '脚本内容', dataIndex: 'scriptContent', width: 280, scopedSlots: { customRender: 'scriptContent' } },
        { title: '审批人', dataIndex: 'approver', width: 100 },
        { title: '创建 / 执行', width: 200, scopedSlots: { customRender: 'scriptTime' } },
        { title: '操作', width: 240, fixed: 'right', scopedSlots: { customRender: 'scriptAction' } }
      ],

      // ===== L2 工单 =====
      orderLoading: false,
      recheckingId: null,
      orders: [],
      orderQuery: { status: '', keyword: '', overdueOnly: false, pageNum: 1, pageSize: 10 },
      orderPagination: { current: 1, pageSize: 10, total: 0, showSizeChanger: true, pageSizeOptions: ['10', '20', '50', '100'], showTotal: t => `共 ${t} 条` },
      orderColumns: [
        { title: 'ID', dataIndex: 'id', width: 80, fixed: 'left' },
        { title: '工单标题', dataIndex: 'title', width: 240, ellipsis: true },
        { title: '目标对象', width: 210, scopedSlots: { customRender: 'orderTarget' } },
        { title: '问题类型', dataIndex: 'issueType', width: 140, customRender: null },
        { title: '整改模式', dataIndex: 'fixMode', width: 100 },
        { title: '责任部门 / 责任人', width: 180, scopedSlots: { customRender: 'orderAssignee' } },
        { title: '责任人来源', dataIndex: 'assignSource', width: 120, scopedSlots: { customRender: 'assignSource' } },
        { title: '状态', dataIndex: 'status', width: 110, scopedSlots: { customRender: 'orderStatus' } },
        { title: '整改期限', width: 130, scopedSlots: { customRender: 'dueDate' } },
        { title: '操作', width: 250, fixed: 'right', scopedSlots: { customRender: 'orderAction' } }
      ],

      // ===== 责任人映射 =====
      ownerLoading: false,
      ownerSubmitting: false,
      ownerMaps: [],
      ownerPagination: { current: 1, pageSize: 10, total: 0, showSizeChanger: true, pageSizeOptions: ['10', '20', '50'], showTotal: t => `共 ${t} 条` },
      ownerColumns: [
        { title: '库（owner）', dataIndex: 'ownerName', width: 180 },
        { title: '责任部门', dataIndex: 'deptName', width: 180 },
        { title: '责任人', dataIndex: 'assignee', width: 120 },
        { title: '联系方式', dataIndex: 'contact', width: 160 },
        { title: '状态', dataIndex: 'enabled', width: 90, scopedSlots: { customRender: 'ownerEnabled' } },
        { title: '备注', dataIndex: 'remark', width: 260, ellipsis: true },
        { title: '更新时间', dataIndex: 'updateTime', width: 160 },
        { title: '操作', width: 100, fixed: 'right', scopedSlots: { customRender: 'ownerAction' } }
      ],
      ownerEditVisible: false,
      currentOwner: {},
      ownerForm: { deptName: '', assignee: '', contact: '', enabled: 1, remark: '' },

      // ===== 问题选择器 =====
      pickerVisible: false,
      pickerMode: 'script',
      pickerLoading: false,
      pickerSubmitting: false,
      pickerIssues: [],
      pickerSelected: [],
      pickerQuery: { keyword: '', status: '', pageNum: 1, pageSize: 10 },
      pickerPagination: { current: 1, pageSize: 10, total: 0, showSizeChanger: false, showTotal: t => `共 ${t} 条` },
      pickerColumns: [
        { title: 'ID', dataIndex: 'id', width: 90 },
        { title: '目标对象', width: 240, scopedSlots: { customRender: 'pickerTarget' } },
        { title: '问题类型', dataIndex: 'issueType', width: 160, scopedSlots: { customRender: 'pickerIssueType' } },
        { title: '问题描述', dataIndex: 'description', width: 320, ellipsis: true },
        { title: '状态', dataIndex: 'status', width: 110, scopedSlots: { customRender: 'pickerStatus' } }
      ],

      // ===== 问题处置（2026-09-12 新增：承接「质量问题」页迁出的状态处置）=====
      disposeLoading: false,
      disposeSubmitting: false,
      disposeIssues: [],
      disposeSelected: [],
      disposeRowMap: {},
      disposeIgnoreVisible: false,
      disposeRuleList: [],
      disposeStatusList: [],
      disposeQuery: { keyword: '', issueType: '', status: 'UNCLOSED', pageNum: 1, pageSize: 10 },
      disposePagination: { current: 1, pageSize: 10, total: 0, showSizeChanger: true, pageSizeOptions: ['10', '20', '50'], showTotal: t => `共 ${t} 条` },
      disposeColumns: [
        { title: '目标对象', width: 240, scopedSlots: { customRender: 'disposeTarget' } },
        { title: '问题类型', dataIndex: 'issueType', width: 150, scopedSlots: { customRender: 'disposeIssueType' } },
        { title: '问题描述', dataIndex: 'description', width: 320, ellipsis: true },
        { title: '状态', dataIndex: 'status', width: 110, scopedSlots: { customRender: 'disposeStatus' } },
        { title: '发现时间', dataIndex: 'foundTime', width: 170 },
        { title: '操作', width: 120, fixed: 'right', scopedSlots: { customRender: 'disposeAction' } }
      ],

      // ===== 弹窗 / 抽屉 =====
      scriptDetailVisible: false,
      currentScript: {},
      feedbackVisible: false,
      feedbackSubmitting: false,
      currentOrder: {},
      feedbackText: '',
      timelineVisible: false,
      timelineLoading: false,
      timeline: [],
      timelineTitle: '整改时间线',

      // ===== 静态说明 =====
      fixModes: [
        { level: 'L0', title: '自动整改（已关闭）', color: 'default', scope: '改由人工处置', points: ['平台不自动回填责任人', '平台不自动推进状态', '责任人在「责任人映射」维护', '问题状态在问题明细人工处置'] },
        { level: 'L1', title: '脚本待审', color: 'orange', scope: 'DDL 结构变更', points: ['生成建索引/建外键脚本', 'DBA 审批后执行', '锁表风险人工把关', '执行结果可追溯'] },
        { level: 'L2', title: '工单派发', color: 'blue', scope: '需业务语义判断', points: ['空值率超标', '唯一性冲突', '值域越界', '按责任人派单并限期反馈'] },
        { level: 'L3', title: '仅告警', color: 'default', scope: '趋势类，不强制整改', points: ['量级突变', '分布漂移', '记录并通知', '观察趋势为主'] }
      ]
    }
  },
  computed: {
    /** 工单闭环率（无工单时显示占位符，避免误读为 0%） */
    closeRateText() {
      const total = this.overview.orderTotal || 0
      if (!total) return '-'
      const closed = this.overview.orderClosed || 0
      return Math.round((closed / total) * 100) + '%'
    },
    /**
     * 问题处置 - 类型下拉：由检查规则列表派生
     *
     * 派生而非硬编码 —— 新增检查类型后下拉自动出现（本容器原 issueTypeText 就因硬编码 8 项而漏类型）。
     */
    disposeTypeOptions() {
      const seen = {}
      const opts = []
      ;(this.disposeRuleList || []).forEach(r => {
        const t = r && r.ruleType
        if (!t || seen[t]) return
        seen[t] = true
        opts.push({ value: t, label: getRuleTypeVisual(t).text })
      })
      return opts
    },
    /**
     * 问题处置 - 状态下拉：来自后端 9 态字典，首位为聚合项「未闭环」
     *
     * 数据源与「质量问题」页一致（/quality/issues/status-machine），避免两处口径分叉。
     */
    disposeStatusOptions() {
      const list = this.disposeStatusList || []
      if (!list.length) {
        return [
          { value: 'UNCLOSED', label: '未闭环' },
          { value: 'OPEN', label: '待处理' },
          { value: 'TRIAGED', label: '已定级' },
          { value: 'ASSIGNED', label: '已派单' },
          { value: 'FIXING', label: '整改中' },
          { value: 'PENDING_VERIFY', label: '待复检' },
          { value: 'CLOSED', label: '已闭环' }
        ]
      }
      return [{ value: 'UNCLOSED', label: '未闭环' }].concat(
        list.map(s => ({ value: s.code, label: s.label }))
      )
    }
  },
  created() {
    this.loadOverview()
    this.loadScripts()
    this.loadOrders()
    this.loadOwnerMaps()
    this.loadDispose()
    this.loadDisposeRefData()
  },
  methods: {
    // ==================== 概览 ====================
    loadOverview() {
      getFixOverview().then(res => { this.overview = (res && res.data) || {} }).catch(() => {})
    },
    // 2026-09-12 移除 handleAutoTriage（原「执行 L0 自动定级」）——
    // 要求任何问题都不得被自动整改。责任人回填改在「责任人映射」人工维护，
    // 问题状态在「质量问题 → 问题明细」人工推进。后端 auto-triage 接口保留未删。

    // ==================== 问题处置（2026-09-12 新增）====================

    /** 加载处置页所需的筛选字典（问题类型来自规则库，状态来自 9 态字典） */
    loadDisposeRefData() {
      qualityService.getRules()
        .then(res => { this.disposeRuleList = (res && res.data) || [] })
        .catch(() => { this.disposeRuleList = [] })
      qualityService.getStatusMachine()
        .then(res => { this.disposeStatusList = ((res && res.data && res.data.statuses) || []) })
        .catch(() => { this.disposeStatusList = [] })
    },

    /** 加载待处置问题列表 */
    loadDispose() {
      this.disposeLoading = true
      qualityService.getIssuesPage({
        status: this.disposeQuery.status || '',
        issueType: this.disposeQuery.issueType || '',
        keyword: this.disposeQuery.keyword || '',
        pageNum: this.disposeQuery.pageNum,
        pageSize: this.disposeQuery.pageSize
      })
        .then(res => {
          this.disposeIssues = (res && res.data) || []
          this.disposePagination.total = (res && res.total) || 0
        })
        .catch(err => {
          this.disposeIssues = []
          this.disposePagination.total = 0
          this.$message.error('加载问题列表失败：' + ((err && err.message) || '未知错误'))
        })
        .finally(() => { this.disposeLoading = false })
    },

    /** 筛选条件变化：回到第 1 页并清空选择 */
    resetDisposePage() {
      this.disposeQuery.pageNum = 1
      this.clearDisposeSelection()
      this.loadDispose()
    },

    handleDisposeTableChange(pagination) {
      this.disposePagination.current = pagination.current
      this.disposePagination.pageSize = pagination.pageSize
      this.disposeQuery.pageNum = pagination.current
      this.disposeQuery.pageSize = pagination.pageSize
      this.clearDisposeSelection()
      this.loadDispose()
    },

    /**
     * 记录选中行
     *
     * 用 map 保存整行 —— 翻页后 dataSource 变化，仅凭 key 取不到行对象。
     */
    onDisposeSelect(keys, rows) {
      this.disposeSelected = keys
      ;(rows || []).forEach(r => { this.disposeRowMap[r.id] = r })
    },

    clearDisposeSelection() {
      this.disposeSelected = []
      this.disposeRowMap = {}
    },

    /** 当前选中的行对象 */
    disposeSelectedRows() {
      return (this.disposeSelected || []).map(id => this.disposeRowMap[id]).filter(Boolean)
    },

    /** 标记已修复（→ 待复检） */
    handleMarkFixed() {
      const rows = this.disposeSelectedRows()
      if (!rows.length) return
      const self = this
      this.$confirm({
        title: '确认标记已修复',
        content: `将选中的 ${rows.length} 条问题标记为「待复检」。请确认问题已真正修复 —— 标记后由 L2 工单复检做最终确认。`,
        okText: '确认已修复',
        cancelText: '取消',
        onOk() { return self.doMarkFixed(rows) }
      })
    },

    async doMarkFixed(rows) {
      this.disposeSubmitting = true
      let ok = 0
      const blocked = []
      try {
        for (const row of rows) {
          // 「缺少外键」先做服务端校验：未真正修复的不允许标记（与原「质量问题」页同一道校验）
          if (row.issueType === 'MISSING_FK' || row.issueType === 'MISSING_FOREIGN_KEY') {
            let verified = false
            try {
              const vr = await qualityService.verifyFix(row.id)
              verified = !(vr && vr.success === false)
            } catch (e) { verified = false }
            if (!verified) { blocked.push(row.tableName); continue }
          }
          try {
            const rr = await qualityService.resolveIssue(row.id, { status: 'FIXED' })
            if (rr && rr.success !== false) ok++
          } catch (e) { /* 单条失败继续，最后汇总 */ }
        }
        if (blocked.length) {
          this.$message.warning(`已标记 ${ok} 条；${blocked.length} 条因「尚未真正修复」被拦截`)
        } else {
          this.$message.success(`已标记 ${ok} 条问题为待复检`)
        }
        this.clearDisposeSelection()
        await this.loadDispose()
      } finally {
        this.disposeSubmitting = false
      }
    },

    /** 忽略（弹出原因输入，同时写入忽略规则） */
    handleIgnore() {
      if (!this.disposeSelected.length) return
      this.disposeIgnoreVisible = true
    },

    async confirmDisposeIgnore(reason) {
      this.disposeIgnoreVisible = false
      const rows = this.disposeSelectedRows()
      if (!rows.length) return
      this.disposeSubmitting = true
      let ok = 0
      const failed = []
      try {
        for (const row of rows) {
          try {
            const ir = await qualityService.addIgnoreRule({
              tableName: row.tableName,
              columnName: row.columnName || '',
              issueType: row.issueType,
              ignoreReason: reason
            })
            if (ir && ir.success === false) { failed.push(row.tableName); continue }
            const rr = await qualityService.resolveIssue(row.id, { status: 'IGNORED' })
            if (!rr || rr.success === false) {
              // 回滚忽略规则，避免"规则已生效但状态未变"的不一致
              try {
                await qualityService.deleteIgnoreRule(row.tableName, row.columnName || '', row.issueType)
              } catch (e) { /* 回滚失败仅告警，下面已提示 */ }
              failed.push(row.tableName)
              continue
            }
            ok++
          } catch (e) { failed.push(row.tableName) }
        }
        if (failed.length) {
          this.$message.warning(`已忽略 ${ok} 条；${failed.length} 条失败（忽略规则已回滚）`)
        } else {
          this.$message.success(`已忽略 ${ok} 条问题`)
        }
        this.clearDisposeSelection()
        await this.loadDispose()
      } finally {
        this.disposeSubmitting = false
      }
    },

    /**
     * 取消处置：恢复为「待处理」
     *
     * 按每行当前状态分派 —— 已忽略的要先删忽略规则（否则问题回来了但仍被规则抑制），
     * 待复检/已修复的直接恢复到 OPEN。
     */
    handleCancelDispose() {
      const rows = this.disposeSelectedRows().filter(
        r => r.status === 'IGNORED' || r.status === 'PENDING_VERIFY' || r.status === 'FIXED'
      )
      if (!rows.length) {
        this.$message.info('所选项无需取消（仅「已忽略 / 待复检」可恢复为待处理）')
        return
      }
      const self = this
      this.$confirm({
        title: '确认取消处置',
        content: `将选中的 ${rows.length} 条问题恢复为「待处理」。已忽略的问题会同时删除对应忽略规则，下次检查可能重新报告。`,
        okText: '确认取消',
        cancelText: '返回',
        onOk() { return self.doCancelDispose(rows) }
      })
    },

    async doCancelDispose(rows) {
      this.disposeSubmitting = true
      let ok = 0
      try {
        for (const row of rows) {
          if (row.status === 'IGNORED') {
            try {
              const dr = await qualityService.deleteIgnoreRule(row.tableName, row.columnName || '', row.issueType)
              if (dr && dr.success === false) continue
            } catch (e) { continue }
          }
          try {
            const rr = await qualityService.resolveIssue(row.id, { status: 'OPEN' })
            if (rr && rr.success !== false) ok++
          } catch (e) { /* 单条失败继续 */ }
        }
        this.$message.success(`已恢复 ${ok} 条问题为待处理`)
        this.clearDisposeSelection()
        await this.loadDispose()
      } finally {
        this.disposeSubmitting = false
      }
    },

    /** 「缺少外键」跳转到「关系管理」配置关系（原在「质量问题」页，随处置动作一并迁入） */
    gotoRelationManage(row) {
      this.$emit('navigate', {
        path: 'relation-manage',
        params: {
          fromIssue: 'true',
          issueId: String(row.id),
          childTablespace: row.tablespace,
          childTable: row.tableName,
          childColumn: row.columnName || ''
        }
      })
    },

    // ==================== L1 脚本 ====================
    loadScripts() {
      this.scriptLoading = true
      pageScripts({ ...this.scriptQuery })
        .then(res => {
          this.scripts = (res && res.data) || []
          this.scriptPagination.total = (res && res.total) || 0
        })
        .catch(() => {})
        .finally(() => { this.scriptLoading = false })
    },
    resetScriptPage() {
      this.scriptQuery.pageNum = 1
      this.scriptPagination.current = 1
      this.loadScripts()
    },
    handleScriptTableChange(pagination) {
      this.scriptQuery.pageNum = pagination.current
      this.scriptQuery.pageSize = pagination.pageSize
      this.scriptPagination.current = pagination.current
      this.scriptPagination.pageSize = pagination.pageSize
      this.loadScripts()
    },
    openScriptDetail(record) {
      this.currentScript = { ...record }
      this.scriptDetailVisible = true
    },
    handleApprove(record, approved) {
      const action = approved ? '审批通过' : '驳回'
      this.$confirm({
        title: `确认${action}`,
        content: approved
          ? '通过后脚本进入可执行状态；若脚本含占位符，执行仍会被平台拒绝。'
          : '驳回后脚本不可执行，需重新生成。',
        okText: `确认${action}`,
        cancelText: '取消',
        okType: approved ? 'primary' : 'danger',
        onOk: () => approveScript(record.id, { approved, remark: `${action}（${new Date().toLocaleString()}）` })
          .then(() => { this.$message.success(`已${action}`); this.loadScripts(); this.loadOverview() })
          .catch(() => {})
      })
    },
    handleExecute(record) {
      this.$confirm({
        title: '确认执行脚本',
        content: '脚本将在目标数据库执行 DDL（锁表风险），请确认已评估影响并完成备份。',
        okText: '确认执行',
        okType: 'danger',
        cancelText: '取消',
        onOk: () => {
          this.executingId = record.id
          return executeScript(record.id)
            .then(res => {
              const d = (res && res.data) || {}
              if (d.executed === false) {
                this.$message.warning(d.message || '脚本未执行（可能不在白名单或含占位符）')
              } else {
                this.$message.success('脚本执行成功，问题已推进至待复检')
              }
              this.loadScripts()
              this.loadOverview()
            })
            .catch(() => {})
            .finally(() => { this.executingId = null })
        }
      })
    },

    // ==================== L2 工单 ====================
    loadOrders() {
      this.orderLoading = true
      pageOrders({
        status: this.orderQuery.status,
        keyword: this.orderQuery.keyword,
        dueFilter: this.orderQuery.overdueOnly ? 'OVERDUE' : '',
        pageNum: this.orderQuery.pageNum,
        pageSize: this.orderQuery.pageSize
      })
        .then(res => {
          this.orders = (res && res.data) || []
          this.orderPagination.total = (res && res.total) || 0
        })
        .catch(() => {})
        .finally(() => { this.orderLoading = false })
    },
    resetOrderPage() {
      this.orderQuery.pageNum = 1
      this.orderPagination.current = 1
      this.loadOrders()
    },
    handleOrderTableChange(pagination) {
      this.orderQuery.pageNum = pagination.current
      this.orderQuery.pageSize = pagination.pageSize
      this.orderPagination.current = pagination.current
      this.orderPagination.pageSize = pagination.pageSize
      this.loadOrders()
    },
    openFeedback(record) {
      this.currentOrder = { ...record }
      this.feedbackText = record.feedback || ''
      this.feedbackVisible = true
    },
    handleFeedbackSubmit() {
      if (!this.feedbackText || !this.feedbackText.trim()) {
        this.$message.warning('请填写整改反馈内容')
        return
      }
      this.feedbackSubmitting = true
      feedbackOrder(this.currentOrder.id, { feedback: this.feedbackText.trim() })
        .then(() => {
          this.$message.success('反馈已提交，等待复检')
          this.feedbackVisible = false
          this.loadOrders()
          this.loadOverview()
        })
        .catch(() => {})
        .finally(() => { this.feedbackSubmitting = false })
    },
    handleRecheck(record) {
      this.recheckingId = record.id
      recheckOrder(record.id, { remark: '平台复检' })
        .then(res => {
          const d = (res && res.data) || {}
          if (d.passed) {
            this.$message.success('复检通过，工单已闭环')
          } else {
            this.$message.warning(d.message || '复检未通过：问题仍然存在，工单已退回责任方')
          }
          this.loadOrders()
          this.loadOverview()
        })
        .catch(() => {})
        .finally(() => { this.recheckingId = null })
    },

    // ==================== 责任人映射 ====================
    loadOwnerMaps() {
      this.ownerLoading = true
      listOwnerDeptMaps()
        .then(res => {
          this.ownerMaps = (res && res.data) || []
          this.ownerPagination.total = this.ownerMaps.length
        })
        .catch(() => {})
        .finally(() => { this.ownerLoading = false })
    },
    handleOwnerTableChange(pagination) {
      this.ownerPagination.current = pagination.current
      this.ownerPagination.pageSize = pagination.pageSize
    },
    openOwnerEdit(record) {
      this.currentOwner = { ...record }
      this.ownerForm = {
        deptName: record.deptName || '',
        assignee: record.assignee || '',
        contact: record.contact || '',
        enabled: record.enabled === 0 ? 0 : 1,
        remark: record.remark || ''
      }
      this.ownerEditVisible = true
    },
    onOwnerEnabledChange(checked) {
      this.ownerForm.enabled = checked ? 1 : 0
    },
    handleOwnerSubmit() {
      if (!this.ownerForm.deptName || !this.ownerForm.assignee) {
        this.$message.warning('责任部门与责任人为必填项')
        return
      }
      this.ownerSubmitting = true
      saveOwnerDeptMap(this.currentOwner.id, this.ownerForm)
        .then(() => {
          this.$message.success('已保存')
          this.ownerEditVisible = false
          this.loadOwnerMaps()
        })
        .catch(() => {})
        .finally(() => { this.ownerSubmitting = false })
    },

    // ==================== 问题选择器 ====================
    openIssuePicker(mode) {
      this.pickerMode = mode
      this.pickerSelected = []
      this.pickerQuery = { keyword: '', status: '', pageNum: 1, pageSize: 10 }
      this.pickerPagination.current = 1
      this.pickerVisible = true
      this.loadPickerIssues()
    },
    loadPickerIssues() {
      this.pickerLoading = true
      qualityService
        .getIssuesPage({
          keyword: this.pickerQuery.keyword,
          status: this.pickerQuery.status,
          pageNum: this.pickerQuery.pageNum,
          pageSize: this.pickerQuery.pageSize
        })
        .then(res => {
          this.pickerIssues = (res && res.data) || []
          this.pickerPagination.total = (res && res.total) || 0
        })
        .catch(() => {})
        .finally(() => { this.pickerLoading = false })
    },
    resetPickerPage() {
      this.pickerQuery.pageNum = 1
      this.pickerPagination.current = 1
      this.loadPickerIssues()
    },
    handlePickerTableChange(pagination) {
      this.pickerQuery.pageNum = pagination.current
      this.pickerQuery.pageSize = pagination.pageSize
      this.pickerPagination.current = pagination.current
      this.pickerPagination.pageSize = pagination.pageSize
      this.loadPickerIssues()
    },
    onPickerSelect(keys) {
      this.pickerSelected = keys
    },
    handlePickerSubmit() {
      if (!this.pickerSelected.length) {
        this.$message.warning('请至少选择一条问题')
        return
      }
      this.pickerSubmitting = true
      const ids = this.pickerSelected
      const req = this.pickerMode === 'script'
        ? generateScripts({ issueIds: ids })
        : createOrders({ issueIds: ids, dueDays: 15 })
      req
        .then(res => {
          const d = (res && res.data) || {}
          if (this.pickerMode === 'script') {
            this.$message.success(`已生成 ${d.created || 0} 个脚本，跳过 ${d.skipped || 0} 条`)
          } else {
            this.$message.success(`已派发 ${d.created || 0} 个工单，待指派 ${d.unassigned || 0} 条`)
          }
          this.pickerVisible = false
          this.loadScripts()
          this.loadOrders()
          this.loadOverview()
          this.activeTab = this.pickerMode === 'script' ? 'scripts' : 'orders'
        })
        .catch(() => {})
        .finally(() => { this.pickerSubmitting = false })
    },

    // ==================== 时间线 ====================
    openTimeline(issueId, tableName) {
      if (!issueId) {
        this.$message.warning('该记录未关联具体问题，无法查看时间线')
        return
      }
      this.timelineTitle = `整改时间线 — ${tableName || issueId}`
      this.timelineVisible = true
      this.timelineLoading = true
      this.timeline = []
      getIssueTimeline(issueId, { limit: 50 })
        .then(res => { this.timeline = (res && res.data) || [] })
        .catch(() => {})
        .finally(() => { this.timelineLoading = false })
    },
    timelineColor(actionType) {
      const map = {
        AUTO_TRIAGE: 'blue',
        SCRIPT_GEN: 'gray',
        SCRIPT_APPROVE: 'orange',
        SCRIPT_REJECT: 'red',
        SCRIPT_EXECUTE: 'green',
        ORDER_CREATE: 'blue',
        ORDER_FEEDBACK: 'orange',
        RECHECK: 'purple',
        RECHECK_PASS: 'green',
        RECHECK_FAIL: 'red'
      }
      return map[actionType] || 'gray'
    },
    actionText(actionType) {
      const map = {
        AUTO_TRIAGE: 'L0 自动定级',
        SCRIPT_GEN: '生成整改脚本',
        SCRIPT_APPROVE: '脚本审批通过',
        SCRIPT_REJECT: '脚本被驳回',
        SCRIPT_EXECUTE: '脚本执行',
        SCRIPT_EXECUTE_FAIL: '脚本执行失败',
        ORDER_CREATE: '派发整改工单',
        ORDER_FEEDBACK: '回填整改反馈',
        RECHECK: '复检',
        RECHECK_PASS: '复检通过（闭环）',
        RECHECK_FAIL: '复检未通过（退回）'
      }
      return map[actionType] || actionType
    },

    // ==================== 字典 ====================
    riskColor(v) {
      return { LOW: 'green', MEDIUM: 'orange', HIGH: 'red' }[v] || 'default'
    },
    riskText(v) {
      return { LOW: '低', MEDIUM: '中', HIGH: '高' }[v] || v || '-'
    },
    scriptStatusColor(v) {
      return { PENDING: 'orange', APPROVED: 'blue', EXECUTED: 'green', REJECTED: 'red', FAILED: 'red' }[v] || 'default'
    },
    scriptStatusText(v) {
      return { PENDING: '待审批', APPROVED: '已审批', EXECUTED: '已执行', REJECTED: '已驳回', FAILED: '执行失败' }[v] || v || '-'
    },
    scriptTypeText(v) {
      const map = {
        CREATE_INDEX: '创建索引',
        ADD_CONSTRAINT: '添加约束',
        MODIFY_TYPE: '修改类型',
        MISSING_COMMENT: '补充注释',
        OTHER: '其他'
      }
      return map[v] || v || '-'
    },
    orderStatusColor(v) {
      return { ASSIGNED: 'blue', FIXING: 'processing', VERIFYING: 'orange', CLOSED: 'green', CANCELLED: 'default' }[v] || 'default'
    },
    orderStatusText(v) {
      return { ASSIGNED: '已派发', FIXING: '整改中', VERIFYING: '待复检', CLOSED: '已闭环', CANCELLED: '已取消' }[v] || v || '-'
    },
    assignSourceColor(v) {
      return { BUSINESS_META: 'blue', OWNER_MAP: 'green', UNASSIGNED: 'red' }[v] || 'default'
    },
    assignSourceText(v) {
      return { BUSINESS_META: '表业务元数据', OWNER_MAP: '库责任映射', UNASSIGNED: '待人工指派' }[v] || v || '-'
    },
    assignSourceTip(v) {
      return {
        BUSINESS_META: '来自表级业务元数据的责任人配置',
        OWNER_MAP: '来自「责任人映射」中该库的责任部门/责任人',
        UNASSIGNED: '三层兜底均未解析到责任人，需人工指派或在「责任人映射」补录'
      }[v] || ''
    },
    issueStatusColor(v) {
      return {
        OPEN: 'red', TRIAGED: 'orange', ASSIGNED: 'blue', FIXING: 'processing',
        PENDING_VERIFY: 'purple', CLOSED: 'green', IGNORED: 'default',
        FALSE_POSITIVE: 'default', ACCEPTED_RISK: 'default', FIXED: 'purple'
      }[v] || 'default'
    },
    issueStatusText(v) {
      return {
        OPEN: '未处理', TRIAGED: '已定级', ASSIGNED: '已派单', FIXING: '整改中',
        PENDING_VERIFY: '待复检', CLOSED: '已闭环', IGNORED: '已忽略',
        FALSE_POSITIVE: '误报', ACCEPTED_RISK: '接受风险', FIXED: '待复检'
      }[v] || v || '-'
    },
    /**
     * 问题类型中文名
     *
     * 2026-09-12：改为委托共享字典（`utils/status-visual` 的 RULE_TYPE_MAP）。
     * 原实现是本容器内硬编码的 8 项 map，缺 VOLUME_ANOMALY / FORMAT / VALUE_RANGE /
     * DUPLICATE_RATE / ROW_COUNT / MISSING_PRIMARY_KEY / MISSING_COMMENT 等，
     * 且键名写成 MISSING_FOREIGN_KEY 与部分来源不一致 → 界面上会直接显示英文代码。
     */
    issueTypeText(v) {
      return getRuleTypeVisual(v).text
    },
    isOverdue(record) {
      if (!record.dueDate) return false
      if (record.status === 'CLOSED' || record.status === 'CANCELLED') return false
      const due = new Date(String(record.dueDate).replace(/-/g, '/'))
      return !isNaN(due.getTime()) && due.getTime() < Date.now()
    },
    hasPlaceholder(content) {
      return !!content && /<[^<>]+>/.test(content)
    }
  }
}
</script>

<style scoped>
.quality-fix >>> .ant-card-body {
  padding: 16px;
}

.fix-tip {
  margin-bottom: 16px;
}

.stat-row {
  margin-bottom: 16px;
}

.stat-card {
  background: #fafafa;
  border-radius: 4px;
}

.stat-label {
  color: rgba(0, 0, 0, 0.45);
  font-size: 13px;
}

.stat-value {
  font-size: 26px;
  font-weight: 600;
  line-height: 1.4;
}

.stat-sub {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}

.c-orange {
  color: #fa8c16;
}

.c-green {
  color: #52c41a;
}

.c-red {
  color: #f5222d;
}

.op-card {
  margin-bottom: 16px;
}

.op-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.op-desc {
  flex: 1;
  color: rgba(0, 0, 0, 0.65);
  font-size: 13px;
  line-height: 1.8;
}

.mode-row {
  margin-top: 8px;
}

.mode-card {
  height: 100%;
  background: #fafafa;
  border-radius: 4px;
}

.mode-header {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.mode-title {
  margin-left: 8px;
  font-weight: 500;
  font-size: 14px;
}

.mode-scope {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
  margin-bottom: 6px;
}

.mode-points {
  margin: 0;
  padding-left: 18px;
  color: rgba(0, 0, 0, 0.65);
  font-size: 12px;
  line-height: 1.9;
}

.toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.picker-count {
  margin-left: auto;
  color: rgba(0, 0, 0, 0.65);
  font-size: 13px;
}

.sub-text {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}

.mini-tag {
  transform: scale(0.85);
  margin-left: 2px;
}

.mono-ellipsis {
  display: inline-block;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
  font-family: Menlo, Consolas, monospace;
  font-size: 12px;
}

.detail-desc {
  margin-bottom: 12px;
}

.script-label {
  margin: 8px 0;
  font-weight: 500;
}

.script-block {
  max-height: 320px;
  overflow: auto;
  padding: 12px;
  margin: 0;
  background: #f6f8fa;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  font-family: Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-all;
}

.placeholder-warn {
  margin-top: 10px;
  padding: 8px 12px;
  background: #fffbe6;
  border: 1px solid #ffe58f;
  border-radius: 4px;
  color: #ad6800;
  font-size: 12px;
}

.tl-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.tl-time {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}

.tl-status {
  color: rgba(0, 0, 0, 0.65);
  font-size: 12px;
  margin-top: 2px;
}

.tl-sub {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
  margin-top: 2px;
}
</style>
