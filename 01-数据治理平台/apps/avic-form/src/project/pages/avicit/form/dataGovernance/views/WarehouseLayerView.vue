<!--
  数仓分层架构管理视图
  功能：分层规范配置管理 + 流向规则管理 + SQL流向校验
-->
<template>
  <div class="warehouse-layer-view"><div class="content-body">
      <a-tabs default-active-key="layers" @change="onTabChange">
        <!-- ====== 分层规范配置 ====== -->
        <a-tab-pane key="layers" tab="分层规范配置">
          <div class="tab-toolbar">
            <a-button type="primary" @click="showLayerModal(null)">
              <a-icon type="plus" /> 新增分层配置
            </a-button>
          </div>
          <a-table
            :columns="layerColumns"
            :data-source="layerList"
            :pagination="false"
            row-key="id"
            size="middle"
            :loading="loading.layers"
          >
            <template slot="layerCode" slot-scope="text, record">
              <a-tag :color="getLayerColor(record.layerCode)">{{ record.layerCode }}</a-tag>
              <span style="margin-left: 8px">{{ record.layerName }}</span>
            </template>
            <template slot="requireFlags" slot-scope="text, record">
              <span class="flag-tags">
                <a-tag v-if="record.requireComment" color="blue" size="small">表注释</a-tag>
                <a-tag v-if="record.requireFieldComment" color="blue" size="small">字段注释</a-tag>
                <a-tag v-if="record.requirePartition" color="cyan" size="small">分区</a-tag>
                <a-tag v-if="record.requirePrimaryKey" color="purple" size="small">主键</a-tag>
              </span>
            </template>
            <template slot="storage" slot-scope="text, record">
              <a-tag>{{ record.storageFormat }}</a-tag>
              <a-tag color="orange">{{ record.compressType }}</a-tag>
            </template>
            <template slot="ttl" slot-scope="text, record">
              {{ record.ttlDays >= 99999 ? '永久' : record.ttlDays + ' 天' }}
            </template>
            <template slot="enabled" slot-scope="text">
              <a-tag :color="text === 1 ? 'green' : 'default'">
                {{ text === 1 ? '启用' : '禁用' }}
              </a-tag>
            </template>
            <template slot="action" slot-scope="text, record">
              <a-button type="link" size="small" @click="showLayerModal(record)">编辑</a-button>
              <a-popconfirm title="确定删除？" @confirm="deleteLayer(record)">
                <a-button type="link" size="small" style="color: #ff4d4f">删除</a-button>
              </a-popconfirm>
            </template>
          </a-table>

          <!-- 命名校验工具 -->
          <a-divider orientation="left">表名规范校验</a-divider>
          <a-form layout="inline">
            <a-form-item label="表名">
              <a-input v-model="validateNameForm.tableName" placeholder="如：ods_trade_order_di" style="width: 260px" />
            </a-form-item>
            <a-form-item label="分层">
              <a-select v-model="validateNameForm.layerCode" style="width: 120px">
                <a-select-option v-for="l in layerList" :key="l.layerCode" :value="l.layerCode">
                  {{ l.layerCode }}
                </a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item>
              <a-button type="primary" @click="validateName" :loading="loading.validateName">
                <a-icon type="check" /> 校验
              </a-button>
            </a-form-item>
          </a-form>
          <a-alert
            v-if="validateNameResult"
            :type="validateNameResult.valid ? 'success' : 'error'"
            :message="validateNameResult.message"
            show-icon
            style="margin-top: 12px"
          />
        </a-tab-pane>

        <!-- ====== 流向规则管理 ====== -->
        <a-tab-pane key="flow-rules" tab="流向规则管理">
          <div class="tab-toolbar">
            <a-button type="primary" @click="showFlowRuleModal(null)">
              <a-icon type="plus" /> 新增流向规则
            </a-button>
          </div>
          <a-table
            :columns="flowRuleColumns"
            :data-source="flowRuleList"
            :pagination="false"
            row-key="id"
            size="middle"
            :loading="loading.flowRules"
          >
            <template slot="sourceLayer" slot-scope="text">
              <a-tag :color="getLayerColor(text)">{{ text }}</a-tag>
            </template>
            <template slot="targetLayer" slot-scope="text">
              <a-tag :color="getLayerColor(text)">{{ text }}</a-tag>
            </template>
            <template slot="ruleType" slot-scope="text">
              <a-tag :color="getRuleTypeColor(text)">{{ getRuleTypeLabel(text) }}</a-tag>
            </template>
            <template slot="enabled" slot-scope="text">
              <a-tag :color="text === 1 ? 'green' : 'default'">
                {{ text === 1 ? '启用' : '禁用' }}
              </a-tag>
            </template>
            <template slot="action" slot-scope="text, record">
              <a-button type="link" size="small" @click="showFlowRuleModal(record)">编辑</a-button>
              <a-popconfirm title="确定删除？" @confirm="deleteFlowRule(record)">
                <a-button type="link" size="small" style="color: #ff4d4f">删除</a-button>
              </a-popconfirm>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ====== SQL 流向校验 ====== -->
        <a-tab-pane key="validate-flow" tab="SQL流向校验">
          <a-form layout="vertical">
            <a-form-item label="输入 ETL SQL 语句">
              <a-textarea
                v-model="flowSql"
                :rows="10"
                placeholder="粘贴 INSERT INTO ... SELECT ... 语句进行流向校验"
              />
            </a-form-item>
            <a-form-item>
              <a-button type="primary" @click="validateFlow" :loading="loading.validateFlow">
                <a-icon type="safety-certificate" /> 校验流向
              </a-button>
              <a-button style="margin-left: 12px" @click="loadFlowExample">
                <a-icon type="copy" /> 加载示例
              </a-button>
            </a-form-item>
          </a-form>

          <!-- 校验结果 -->
          <div v-if="flowResult" class="flow-result">
            <a-alert
              :type="getFlowResultType(flowResult.overallStatus)"
              :message="flowResult.summary"
              show-icon
              style="margin-bottom: 16px"
            />
            <div v-if="flowResult.checks && flowResult.checks.length" class="flow-checks">
              <a-table
                :columns="flowCheckColumns"
                :data-source="flowResult.checks"
                :pagination="false"
                row-key="sourceTable"
                size="small"
              >
                <template slot="sourceLayer" slot-scope="text">
                  <a-tag :color="getLayerColor(text)">{{ text || '未设置' }}</a-tag>
                </template>
                <template slot="targetLayer" slot-scope="text">
                  <a-tag :color="getLayerColor(text)">{{ text || '未设置' }}</a-tag>
                </template>
                <template slot="status" slot-scope="text">
                  <a-tag :color="getRuleTypeColor(text)">{{ getRuleTypeLabel(text) }}</a-tag>
                </template>
              </a-table>
            </div>
          </div>
        </a-tab-pane>

        <!-- ====== 质量门禁规则管理 ====== -->
        <a-tab-pane key="quality-rules" tab="质量门禁规则">
          <div class="tab-toolbar">
            <a-button type="primary" @click="showQualityRuleModal(null)">
              <a-icon type="plus" /> 新增质量规则
            </a-button>
            <a-select v-model="qualityRuleLayerFilter" style="width: 140px; margin-left: 12px" placeholder="按分层过滤" allow-clear @change="loadQualityRules">
              <a-select-option v-for="l in layerList" :key="l.layerCode" :value="l.layerCode">
                <a-tag :color="getLayerColor(l.layerCode)" size="small">{{ l.layerCode }}</a-tag>
              </a-select-option>
            </a-select>
          </div>
          <a-table
            :columns="qualityRuleColumns"
            :data-source="qualityRuleList"
            :pagination="false"
            row-key="id"
            size="middle"
            :loading="loading.qualityRules"
          >
            <template slot="layerCode" slot-scope="text">
              <a-tag :color="getLayerColor(text)">{{ text }}</a-tag>
            </template>
            <template slot="ruleDimension" slot-scope="text">
              <a-tag>{{ text }}</a-tag>
            </template>
            <template slot="ruleSeverity" slot-scope="text">
              <a-tag :color="text === 'STRONG' ? 'red' : 'orange'">
                {{ text === 'STRONG' ? '强规则(阻断)' : '弱规则(告警)' }}
              </a-tag>
            </template>
            <template slot="condition" slot-scope="text, record">
              <span class="condition-text">{{ record.ruleOperator }} {{ record.ruleThreshold }}</span>
            </template>
            <template slot="enabled" slot-scope="text">
              <a-tag :color="text === 1 ? 'green' : 'default'">
                {{ text === 1 ? '启用' : '禁用' }}
              </a-tag>
            </template>
            <template slot="action" slot-scope="text, record">
              <a-button type="link" size="small" @click="showQualityRuleModal(record)">编辑</a-button>
              <a-popconfirm title="确定删除？" @confirm="deleteQualityRule(record)">
                <a-button type="link" size="small" style="color: #ff4d4f">删除</a-button>
              </a-popconfirm>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ====== 质量门禁检查 ====== -->
        <a-tab-pane key="quality-check" tab="质量门禁检查">
          <a-form layout="inline">
            <a-form-item label="表名">
              <a-input v-model="qualityCheckForm.tableName" placeholder="输入待校验表名" style="width: 300px" @pressEnter="executeQualityCheck" />
            </a-form-item>
            <a-form-item>
              <a-button type="primary" @click="executeQualityCheck" :loading="loading.qualityCheck">
                <a-icon type="safety-certificate" /> 执行门禁检查
              </a-button>
            </a-form-item>
          </a-form>

          <!-- 检查结果 -->
          <div v-if="qualityCheckResult" class="quality-check-result">
            <a-alert
              :type="getQualityCheckResultType(qualityCheckResult.overallStatus)"
              :message="qualityCheckResult.summary"
              show-icon
              style="margin-top: 16px"
            />
            <div v-if="qualityCheckResult.checks && qualityCheckResult.checks.length" style="margin-top: 16px">
              <a-table
                :columns="qualityCheckColumns"
                :data-source="qualityCheckResult.checks"
                :pagination="false"
                row-key="ruleId"
                size="small"
              >
                <template slot="layerCode" slot-scope="text">
                  <a-tag :color="getLayerColor(text)">{{ text }}</a-tag>
                </template>
                <template slot="ruleSeverity" slot-scope="text">
                  <a-tag :color="text === 'STRONG' ? 'red' : 'orange'">
                    {{ text === 'STRONG' ? '强规则' : '弱规则' }}
                  </a-tag>
                </template>
                <template slot="status" slot-scope="text">
                  <a-tag :color="getQualityStatusColor(text)">{{ getQualityStatusLabel(text) }}</a-tag>
                </template>
                <template slot="actualValue" slot-scope="text">
                  {{ text !== null && text !== undefined ? text : '-' }}
                </template>
              </a-table>
            </div>
          </div>
        </a-tab-pane>
      </a-tabs>
    </div>

    <!-- ====== 分层配置编辑弹窗 ====== -->
    <a-modal
      :title="layerModal.title"
      :visible="layerModal.visible"
      @ok="saveLayer"
      @cancel="layerModal.visible = false"
      width="700px"
    >
      <a-form :form="layerForm" layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="分层编码">
              <a-input v-model="layerForm.layerCode" :disabled="!!layerForm.id" placeholder="如：ODS" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="分层名称">
              <a-input v-model="layerForm.layerName" placeholder="如：贴源层" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="层级顺序">
              <a-input-number v-model="layerForm.layerOrder" :min="1" :max="10" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="是否启用">
              <a-switch v-model="layerForm.enabled" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="描述">
          <a-textarea v-model="layerForm.description" :rows="2" />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="表名前缀">
              <a-input v-model="layerForm.tablePrefix" placeholder="如：ods_" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="表名正则">
              <a-input v-model="layerForm.tableNamePattern" placeholder="如：^ods_[a-z]+_" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="6">
            <a-form-item label="必须表注释">
              <a-switch v-model="layerForm.requireComment" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item label="必须字段注释">
              <a-switch v-model="layerForm.requireFieldComment" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item label="必须分区">
              <a-switch v-model="layerForm.requirePartition" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item label="必须主键">
              <a-switch v-model="layerForm.requirePrimaryKey" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="存储格式">
              <a-select v-model="layerForm.storageFormat">
                <a-select-option value="ORC">ORC</a-select-option>
                <a-select-option value="PARQUET">PARQUET</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="压缩方式">
              <a-select v-model="layerForm.compressType">
                <a-select-option value="SNAPPY">SNAPPY</a-select-option>
                <a-select-option value="ZSTD">ZSTD</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="保留天数">
              <a-input-number v-model="layerForm.ttlDays" :min="1" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-modal>

    <!-- ====== 流向规则编辑弹窗 ====== -->
    <a-modal
      :title="flowRuleModal.title"
      :visible="flowRuleModal.visible"
      @ok="saveFlowRule"
      @cancel="flowRuleModal.visible = false"
      width="500px"
    >
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="源层">
              <a-select v-model="flowRuleForm.sourceLayer">
                <a-select-option v-for="l in layerList" :key="l.layerCode" :value="l.layerCode">
                  {{ l.layerCode }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="目标层">
              <a-select v-model="flowRuleForm.targetLayer">
                <a-select-option v-for="l in layerList" :key="l.layerCode" :value="l.layerCode">
                  {{ l.layerCode }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="规则类型">
          <a-select v-model="flowRuleForm.ruleType">
            <a-select-option value="ALLOW">ALLOW - 允许</a-select-option>
            <a-select-option value="REVIEW">REVIEW - 需评审</a-select-option>
            <a-select-option value="DENY">DENY - 禁止</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="flowRuleForm.description" :rows="2" />
        </a-form-item>
        <a-form-item label="是否启用">
          <a-switch v-model="flowRuleForm.enabled" :checked-value="1" :un-checked-value="0" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- ====== 质量规则编辑弹窗 ====== -->
    <a-modal
      :title="qualityRuleModal.title"
      :visible="qualityRuleModal.visible"
      @ok="saveQualityRule"
      @cancel="qualityRuleModal.visible = false"
      width="700px"
    >
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="规则名称">
              <a-input v-model="qualityRuleForm.ruleName" placeholder="如：ODS-分区行数非空校验" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="适用分层">
              <a-select v-model="qualityRuleForm.layerCode">
                <a-select-option v-for="l in layerList" :key="l.layerCode" :value="l.layerCode">
                  {{ l.layerCode }} - {{ l.layerName }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="校验维度">
              <a-select v-model="qualityRuleForm.ruleDimension">
                <a-select-option value="完整性">完整性</a-select-option>
                <a-select-option value="唯一性">唯一性</a-select-option>
                <a-select-option value="准确性">准确性</a-select-option>
                <a-select-option value="一致性">一致性</a-select-option>
                <a-select-option value="波动性">波动性</a-select-option>
                <a-select-option value="时效性">时效性</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="规则强度">
              <a-select v-model="qualityRuleForm.ruleSeverity">
                <a-select-option value="STRONG">STRONG - 强规则(阻断)</a-select-option>
                <a-select-option value="WEAK">WEAK - 弱规则(告警)</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="是否启用">
              <a-switch v-model="qualityRuleForm.enabled" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="校验SQL模板">
          <a-textarea
            v-model="qualityRuleForm.ruleSql"
            :rows="4"
            placeholder="返回数值型结果的SELECT语句，可用 ${TABLE_NAME} 占位符"
          />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="比较运算符">
              <a-select v-model="qualityRuleForm.ruleOperator">
                <a-select-option value="GT">GT - 大于(&gt;)</a-select-option>
                <a-select-option value="GE">GE - 大于等于(&gt;=)</a-select-option>
                <a-select-option value="LT">LT - 小于(&lt;)</a-select-option>
                <a-select-option value="LE">LE - 小于等于(&lt;=)</a-select-option>
                <a-select-option value="EQ">EQ - 等于(=)</a-select-option>
                <a-select-option value="NE">NE - 不等于(!=)</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="阈值">
              <a-input v-model="qualityRuleForm.ruleThreshold" placeholder="如：0、20、0.01" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="规则描述">
          <a-textarea v-model="qualityRuleForm.description" :rows="2" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import warehouseService from '../data/warehouseService'

export default {
  name: 'WarehouseLayerView',
  components: {},
  data() {
    return {
      activeTab: 'layers',
      loading: {
        layers: false,
        flowRules: false,
        validateName: false,
        validateFlow: false,
        qualityRules: false,
        qualityCheck: false
      },
      // 分层配置
      layerList: [],
      layerColumns: [
        { title: '分层', dataIndex: 'layerCode', scopedSlots: { customRender: 'layerCode' } },
        { title: '顺序', dataIndex: 'layerOrder', width: 60 },
        { title: '表名前缀', dataIndex: 'tablePrefix', width: 100 },
        { title: '建表规范', dataIndex: 'requireFlags', scopedSlots: { customRender: 'requireFlags' } },
        { title: '存储', dataIndex: 'storage', scopedSlots: { customRender: 'storage' } },
        { title: 'TTL', dataIndex: 'ttl', scopedSlots: { customRender: 'ttl' }, width: 100 },
        { title: '状态', dataIndex: 'enabled', scopedSlots: { customRender: 'enabled' }, width: 80 },
        { title: '操作', dataIndex: 'action', scopedSlots: { customRender: 'action' }, width: 120 }
      ],
      layerModal: { visible: false, title: '' },
      layerForm: {},
      // 命名校验
      validateNameForm: { tableName: '', layerCode: 'ODS' },
      validateNameResult: null,
      // 流向规则
      flowRuleList: [],
      flowRuleColumns: [
        { title: '源层', dataIndex: 'sourceLayer', scopedSlots: { customRender: 'sourceLayer' }, width: 100 },
        { title: '目标层', dataIndex: 'targetLayer', scopedSlots: { customRender: 'targetLayer' }, width: 100 },
        { title: '规则类型', dataIndex: 'ruleType', scopedSlots: { customRender: 'ruleType' }, width: 120 },
        { title: '描述', dataIndex: 'description' },
        { title: '状态', dataIndex: 'enabled', scopedSlots: { customRender: 'enabled' }, width: 80 },
        { title: '操作', dataIndex: 'action', scopedSlots: { customRender: 'action' }, width: 120 }
      ],
      flowRuleModal: { visible: false, title: '' },
      flowRuleForm: {},
      // SQL流向校验
      flowSql: '',
      flowResult: null,
      flowCheckColumns: [
        { title: '源表', dataIndex: 'sourceTable' },
        { title: '源层', dataIndex: 'sourceLayer', scopedSlots: { customRender: 'sourceLayer' }, width: 100 },
        { title: '目标表', dataIndex: 'targetTable' },
        { title: '目标层', dataIndex: 'targetLayer', scopedSlots: { customRender: 'targetLayer' }, width: 100 },
        { title: '结果', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '说明', dataIndex: 'message' }
      ],
      // 质量门禁规则
      qualityRuleList: [],
      qualityRuleLayerFilter: undefined,
      qualityRuleColumns: [
        { title: '规则名称', dataIndex: 'ruleName' },
        { title: '分层', dataIndex: 'layerCode', scopedSlots: { customRender: 'layerCode' }, width: 80 },
        { title: '维度', dataIndex: 'ruleDimension', scopedSlots: { customRender: 'ruleDimension' }, width: 90 },
        { title: '强度', dataIndex: 'ruleSeverity', scopedSlots: { customRender: 'ruleSeverity' }, width: 120 },
        { title: '条件', dataIndex: 'condition', scopedSlots: { customRender: 'condition' }, width: 100 },
        { title: '描述', dataIndex: 'description' },
        { title: '状态', dataIndex: 'enabled', scopedSlots: { customRender: 'enabled' }, width: 80 },
        { title: '操作', dataIndex: 'action', scopedSlots: { customRender: 'action' }, width: 120 }
      ],
      qualityRuleModal: { visible: false, title: '' },
      qualityRuleForm: {},
      // 质量门禁检查
      qualityCheckForm: { tableName: '' },
      qualityCheckResult: null,
      qualityCheckColumns: [
        { title: '规则名称', dataIndex: 'ruleName' },
        { title: '分层', dataIndex: 'layerCode', scopedSlots: { customRender: 'layerCode' }, width: 80 },
        { title: '维度', dataIndex: 'ruleDimension', width: 90 },
        { title: '强度', dataIndex: 'ruleSeverity', scopedSlots: { customRender: 'ruleSeverity' }, width: 90 },
        { title: '实际值', dataIndex: 'actualValue', scopedSlots: { customRender: 'actualValue' }, width: 100 },
        { title: '结果', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 90 },
        { title: '说明', dataIndex: 'message' }
      ]
    }
  },
  created() {
    this.loadLayers()
    this.loadFlowRules()
    this.loadQualityRules()
  },
  methods: {
    // ====== 数据加载 ======
    async loadLayers() {
      this.loading.layers = true
      try {
        this.layerList = await warehouseService.getLayers()
      } catch (e) {
        // 接口失败保持空态：回退演示数据会让用户分不清真假
        this.layerList = []
        this.$message.error('数仓分层加载失败，请稍后重试')
      } finally {
        this.loading.layers = false
      }
    },
    async loadFlowRules() {
      this.loading.flowRules = false
      try {
        this.flowRuleList = await warehouseService.getFlowRules()
      } catch (e) {
        this.flowRuleList = []
        this.$message.error('分层流转规则加载失败，请稍后重试')
      } finally {
        this.loading.flowRules = false
      }
    },

    // ====== 分层配置 CRUD ======
    showLayerModal(record) {
      if (record) {
        this.layerModal.title = '编辑分层配置'
        this.layerForm = { ...record }
      } else {
        this.layerModal.title = '新增分层配置'
        this.layerForm = {
          layerCode: '', layerName: '', layerOrder: 6, description: '',
          tablePrefix: '', tableNamePattern: '',
          requireComment: 1, requireFieldComment: 1, requirePartition: 1, partitionCol: 'dt', requirePrimaryKey: 0,
          storageFormat: 'ORC', compressType: 'SNAPPY', ttlDays: 365, enabled: 1
        }
      }
      this.layerModal.visible = true
    },
    async saveLayer() {
      try {
        if (this.layerForm.id) {
          await warehouseService.updateLayer(this.layerForm.id, this.layerForm)
        } else {
          await warehouseService.createLayer(this.layerForm)
        }
        this.$message.success('保存成功')
        this.layerModal.visible = false
        this.loadLayers()
      } catch (e) {
        this.$message.error('保存失败：' + (e.message || e))
      }
    },
    async deleteLayer(record) {
      try {
        await warehouseService.deleteLayer(record.id)
        this.$message.success('删除成功')
        this.loadLayers()
      } catch (e) {
        this.$message.error('删除失败：' + (e.message || e))
      }
    },

    // ====== 命名校验 ======
    async validateName() {
      if (!this.validateNameForm.tableName) {
        this.$message.warning('请输入表名')
        return
      }
      this.loading.validateName = true
      this.validateNameResult = null
      try {
        this.validateNameResult = await warehouseService.validateTableName(
          this.validateNameForm.tableName, this.validateNameForm.layerCode
        )
      } catch (e) {
        this.$message.error('校验失败：' + (e.message || e))
      } finally {
        this.loading.validateName = false
      }
    },

    // ====== 流向规则 CRUD ======
    showFlowRuleModal(record) {
      if (record) {
        this.flowRuleModal.title = '编辑流向规则'
        this.flowRuleForm = { ...record }
      } else {
        this.flowRuleModal.title = '新增流向规则'
        this.flowRuleForm = { sourceLayer: 'ODS', targetLayer: 'DWD', ruleType: 'ALLOW', description: '', enabled: 1 }
      }
      this.flowRuleModal.visible = true
    },
    async saveFlowRule() {
      try {
        if (this.flowRuleForm.id) {
          await warehouseService.updateFlowRule(this.flowRuleForm.id, this.flowRuleForm)
        } else {
          await warehouseService.createFlowRule(this.flowRuleForm)
        }
        this.$message.success('保存成功')
        this.flowRuleModal.visible = false
        this.loadFlowRules()
      } catch (e) {
        this.$message.error('保存失败：' + (e.message || e))
      }
    },
    async deleteFlowRule(record) {
      try {
        await warehouseService.deleteFlowRule(record.id)
        this.$message.success('删除成功')
        this.loadFlowRules()
      } catch (e) {
        this.$message.error('删除失败：' + (e.message || e))
      }
    },

    // ====== SQL 流向校验 ======
    async validateFlow() {
      if (!this.flowSql.trim()) {
        this.$message.warning('请输入SQL语句')
        return
      }
      this.loading.validateFlow = true
      this.flowResult = null
      try {
        this.flowResult = await warehouseService.validateFlow(this.flowSql)
      } catch (e) {
        this.$message.error('校验失败：' + (e.message || e))
      } finally {
        this.loading.validateFlow = false
      }
    },
    loadFlowExample() {
      this.flowSql = `INSERT INTO dwd_trade_order_detail
SELECT
    o.order_id,
    o.user_id,
    o.product_id,
    o.amount,
    u.user_name,
    p.product_name
FROM ods_trade_order o
JOIN dim_user u ON o.user_id = u.user_id
JOIN dim_product p ON o.product_id = p.product_id`
    },

    // ====== 质量门禁规则 CRUD ======
    async loadQualityRules() {
      this.loading.qualityRules = true
      try {
        const layerCode = this.qualityRuleLayerFilter || undefined
        this.qualityRuleList = await warehouseService.getQualityRules(layerCode)
      } catch (e) {
        this.qualityRuleList = []
        this.$message.error('质量门禁规则加载失败，请稍后重试')
      } finally {
        this.loading.qualityRules = false
      }
    },
    showQualityRuleModal(record) {
      if (record) {
        this.qualityRuleModal.title = '编辑质量规则'
        this.qualityRuleForm = { ...record }
      } else {
        this.qualityRuleModal.title = '新增质量规则'
        this.qualityRuleForm = {
          ruleName: '', layerCode: 'ODS', ruleDimension: '完整性', ruleSeverity: 'STRONG',
          ruleSql: '', ruleOperator: 'GT', ruleThreshold: '0', description: '', enabled: 1
        }
      }
      this.qualityRuleModal.visible = true
    },
    async saveQualityRule() {
      try {
        if (this.qualityRuleForm.id) {
          await warehouseService.updateQualityRule(this.qualityRuleForm.id, this.qualityRuleForm)
        } else {
          await warehouseService.createQualityRule(this.qualityRuleForm)
        }
        this.$message.success('保存成功')
        this.qualityRuleModal.visible = false
        this.loadQualityRules()
      } catch (e) {
        this.$message.error('保存失败：' + (e.message || e))
      }
    },
    async deleteQualityRule(record) {
      try {
        await warehouseService.deleteQualityRule(record.id)
        this.$message.success('删除成功')
        this.loadQualityRules()
      } catch (e) {
        this.$message.error('删除失败：' + (e.message || e))
      }
    },

    // ====== 质量门禁检查 ======
    async executeQualityCheck() {
      if (!this.qualityCheckForm.tableName) {
        this.$message.warning('请输入表名')
        return
      }
      this.loading.qualityCheck = true
      this.qualityCheckResult = null
      try {
        this.qualityCheckResult = await warehouseService.executeQualityCheck(this.qualityCheckForm.tableName)
      } catch (e) {
        this.$message.error('校验失败：' + (e.message || e))
      } finally {
        this.loading.qualityCheck = false
      }
    },

    // ====== 工具方法 ======
    onTabChange(key) { this.activeTab = key },
    getLayerColor(code) {
      const map = { ODS: 'blue', DWD: 'cyan', DWS: 'purple', DIM: 'geekblue', ADS: 'gold' }
      return map[code] || 'default'
    },
    getRuleTypeColor(type) {
      const map = { ALLOW: 'green', REVIEW: 'orange', DENY: 'red', UNKNOWN: 'default', SKIP: 'default', INVALID: 'red' }
      return map[type] || 'default'
    },
    getRuleTypeLabel(type) {
      const map = { ALLOW: '允许', REVIEW: '需评审', DENY: '禁止', UNKNOWN: '未知', SKIP: '跳过', INVALID: '无效' }
      return map[type] || type
    },
    getFlowResultType(status) {
      const map = { ALLOW: 'success', REVIEW: 'warning', DENY: 'error', SKIP: 'info', UNKNOWN: 'info', INVALID: 'error' }
      return map[status] || 'info'
    },
    getQualityCheckResultType(status) {
      const map = { PASS: 'success', WARN: 'warning', BLOCK: 'error', SKIP: 'info' }
      return map[status] || 'info'
    },
    getQualityStatusColor(status) {
      const map = { PASS: 'green', FAIL: 'red', SKIP: 'default', ERROR: 'red' }
      return map[status] || 'default'
    },
    getQualityStatusLabel(status) {
      const map = { PASS: '通过', FAIL: '不通过', SKIP: '跳过', ERROR: '异常' }
      return map[status] || status
    },

    // ====== Mock 数据 ======
    getMockLayers() {
      return [
        { id: 1, layerCode: 'ODS', layerName: '贴源层', layerOrder: 1, description: '1:1复刻源结构', tablePrefix: 'ods_', tableNamePattern: '^ods_[a-z]+_[a-z_]+_(di|df|d)$', requireComment: 1, requireFieldComment: 1, requirePartition: 1, partitionCol: 'dt', requirePrimaryKey: 0, storageFormat: 'ORC', compressType: 'ZSTD', ttlDays: 90, enabled: 1 },
        { id: 2, layerCode: 'DWD', layerName: '明细事实层', layerOrder: 2, description: '清洗+标准化+维度退化', tablePrefix: 'dwd_', tableNamePattern: '^dwd_[a-z]+_[a-z_]+', requireComment: 1, requireFieldComment: 1, requirePartition: 1, partitionCol: 'dt', requirePrimaryKey: 1, storageFormat: 'ORC', compressType: 'SNAPPY', ttlDays: 1825, enabled: 1 },
        { id: 3, layerCode: 'DWS', layerName: '公共汇总层', layerOrder: 3, description: '按主题域轻度汇总', tablePrefix: 'dws_', tableNamePattern: '^dws_[a-z]+_[a-z_]+_[a-z_]+', requireComment: 1, requireFieldComment: 1, requirePartition: 1, partitionCol: 'dt', requirePrimaryKey: 1, storageFormat: 'ORC', compressType: 'SNAPPY', ttlDays: 1095, enabled: 1 },
        { id: 4, layerCode: 'DIM', layerName: '公共维度层', layerOrder: 4, description: '统一维度主键与属性', tablePrefix: 'dim_', tableNamePattern: '^dim_[a-z_]+', requireComment: 1, requireFieldComment: 1, requirePartition: 0, partitionCol: null, requirePrimaryKey: 1, storageFormat: 'ORC', compressType: 'SNAPPY', ttlDays: 99999, enabled: 1 },
        { id: 5, layerCode: 'ADS', layerName: '应用层', layerOrder: 5, description: '面向报表/BI/API', tablePrefix: 'ads_', tableNamePattern: '^ads_[a-z]+_[a-z_]+', requireComment: 1, requireFieldComment: 1, requirePartition: 0, partitionCol: null, requirePrimaryKey: 0, storageFormat: 'ORC', compressType: 'SNAPPY', ttlDays: 365, enabled: 1 }
      ]
    },
    getMockFlowRules() {
      return [
        { id: 1, sourceLayer: 'ODS', targetLayer: 'DWD', ruleType: 'ALLOW', description: 'ODS→DWD标准链路', enabled: 1 },
        { id: 2, sourceLayer: 'ODS', targetLayer: 'DIM', ruleType: 'ALLOW', description: 'ODS→DIM提取维度', enabled: 1 },
        { id: 3, sourceLayer: 'DWD', targetLayer: 'DWS', ruleType: 'ALLOW', description: 'DWD→DWS标准链路', enabled: 1 },
        { id: 4, sourceLayer: 'DWD', targetLayer: 'DIM', ruleType: 'ALLOW', description: 'DWD→DIM退化维度', enabled: 1 },
        { id: 5, sourceLayer: 'DWS', targetLayer: 'ADS', ruleType: 'ALLOW', description: 'DWS→ADS标准链路', enabled: 1 },
        { id: 6, sourceLayer: 'DIM', targetLayer: 'DWD', ruleType: 'ALLOW', description: 'DIM→DWD关联维度', enabled: 1 },
        { id: 7, sourceLayer: 'DIM', targetLayer: 'DWS', ruleType: 'ALLOW', description: 'DIM→DWS关联维度', enabled: 1 },
        { id: 8, sourceLayer: 'DIM', targetLayer: 'ADS', ruleType: 'ALLOW', description: 'DIM→ADS关联维度', enabled: 1 },
        { id: 9, sourceLayer: 'DWD', targetLayer: 'ADS', ruleType: 'REVIEW', description: 'DWD→ADS跨层引用需评审', enabled: 1 },
        { id: 10, sourceLayer: 'ODS', targetLayer: 'ADS', ruleType: 'REVIEW', description: 'ODS→ADS跨层引用需评审', enabled: 1 },
        { id: 11, sourceLayer: 'ADS', targetLayer: 'DWS', ruleType: 'DENY', description: '禁止逆向：ADS→DWS', enabled: 1 },
        { id: 12, sourceLayer: 'ADS', targetLayer: 'DWD', ruleType: 'DENY', description: '禁止逆向：ADS→DWD', enabled: 1 },
        { id: 13, sourceLayer: 'DWS', targetLayer: 'DWD', ruleType: 'DENY', description: '禁止逆向：DWS→DWD', enabled: 1 },
        { id: 14, sourceLayer: 'DWD', targetLayer: 'ODS', ruleType: 'DENY', description: '禁止逆向：DWD→ODS', enabled: 1 }
      ]
    },
    mockValidateFlow(sql) {
      // 简单模拟：从SQL中提取表名前缀判断分层
      const insertMatch = sql.match(/INSERT\s+INTO\s+(\w+)/i)
      const fromMatches = [...sql.matchAll(/(?:FROM|JOIN)\s+(\w+)/gi)].map(m => m[1])

      if (!insertMatch) {
        return { overallStatus: 'SKIP', summary: '未检测到INSERT语句', checks: [] }
      }

      const targetTable = insertMatch[1].toUpperCase()
      const targetLayer = targetTable.split('_')[0].toUpperCase()
      const sourceTables = [...new Set(fromMatches.map(t => t.toUpperCase()))].filter(t => t !== targetTable)

      const checks = sourceTables.map(srcTable => {
        const srcLayer = srcTable.split('_')[0].toUpperCase()
        let status = 'UNKNOWN'
        let message = '未配置规则'
        const rule = this.flowRuleList.find(r =>
          r.sourceLayer === srcLayer && r.targetLayer === targetLayer && r.enabled === 1)
        if (rule) {
          status = rule.ruleType
          message = rule.description
        }
        return { sourceTable: srcTable, sourceLayer: srcLayer, targetTable, targetLayer, status, message }
      })

      const hasDeny = checks.some(c => c.status === 'DENY')
      const hasReview = checks.some(c => c.status === 'REVIEW')
      let overallStatus = 'ALLOW'
      let summary = '校验通过：所有流向均合法'
      if (hasDeny) { overallStatus = 'DENY'; summary = '校验不通过：存在禁止的逆向依赖' }
      else if (hasReview) { overallStatus = 'REVIEW'; summary = '需评审：存在跨层引用' }

      return { sql, sourceTables, targetTables: [targetTable], overallStatus, summary, checks }
    },
    getMockQualityRules() {
      return [
        { id: 1, ruleName: 'ODS-分区行数非空校验', layerCode: 'ODS', ruleDimension: '完整性', ruleSeverity: 'STRONG', ruleSql: 'SELECT COUNT(*) FROM ${TABLE_NAME} WHERE dt = TRUNC(SYSDATE)', ruleOperator: 'EQ', ruleThreshold: '0', description: '当日分区行数为0则阻断', enabled: 1 },
        { id: 2, ruleName: 'ODS-行数环比波动', layerCode: 'ODS', ruleDimension: '波动性', ruleSeverity: 'WEAK', ruleSql: 'SELECT ABS(...) FROM ...', ruleOperator: 'GT', ruleThreshold: '20', description: '环比波动超过20%则告警', enabled: 1 },
        { id: 3, ruleName: 'DWD-业务主键唯一性', layerCode: 'DWD', ruleDimension: '唯一性', ruleSeverity: 'STRONG', ruleSql: 'SELECT COUNT(*) - COUNT(DISTINCT ID) FROM ${TABLE_NAME}', ruleOperator: 'GT', ruleThreshold: '0', description: '主键重复则阻断', enabled: 1 },
        { id: 4, ruleName: 'DWD-关键字段非空', layerCode: 'DWD', ruleDimension: '准确性', ruleSeverity: 'STRONG', ruleSql: 'SELECT COUNT(*) FROM ${TABLE_NAME} WHERE ID IS NULL', ruleOperator: 'GT', ruleThreshold: '0', description: '主键为空则阻断', enabled: 1 },
        { id: 5, ruleName: 'DWD-外键匹配率', layerCode: 'DWD', ruleDimension: '一致性', ruleSeverity: 'WEAK', ruleSql: 'SELECT ... FROM ...', ruleOperator: 'GT', ruleThreshold: '5', description: '不匹配率超5%则告警', enabled: 1 },
        { id: 6, ruleName: 'DWS-汇总金额一致性', layerCode: 'DWS', ruleDimension: '一致性', ruleSeverity: 'STRONG', ruleSql: 'SELECT ABS(...) FROM DUAL', ruleOperator: 'GT', ruleThreshold: '0.01', description: '汇总差异超阈值则阻断', enabled: 1 },
        { id: 7, ruleName: 'DIM-维度主键唯一性', layerCode: 'DIM', ruleDimension: '唯一性', ruleSeverity: 'STRONG', ruleSql: 'SELECT COUNT(*) - COUNT(DISTINCT ID) FROM ${TABLE_NAME}', ruleOperator: 'GT', ruleThreshold: '0', description: '维度主键重复则阻断', enabled: 1 },
        { id: 8, ruleName: 'ADS-核心指标非空', layerCode: 'ADS', ruleDimension: '准确性', ruleSeverity: 'STRONG', ruleSql: 'SELECT COUNT(*) FROM ${TABLE_NAME} WHERE AMOUNT IS NULL', ruleOperator: 'GT', ruleThreshold: '0', description: '核心指标为空则阻断', enabled: 1 },
        { id: 9, ruleName: 'ADS-数据量波动', layerCode: 'ADS', ruleDimension: '波动性', ruleSeverity: 'WEAK', ruleSql: 'SELECT ... FROM ...', ruleOperator: 'GT', ruleThreshold: '30', description: '波动超30%则告警', enabled: 1 }
      ]
    },
    mockExecuteQualityCheck(tableName) {
      // 根据表名前缀推断分层
      const prefix = tableName.split('_')[0].toUpperCase()
      const layerMap = { ODS: 'ODS', DWD: 'DWD', DWS: 'DWS', DIM: 'DIM', ADS: 'ADS' }
      const layerCode = layerMap[prefix]

      if (!layerCode) {
        return {
          tableName,
          layerCode: null,
          overallStatus: 'SKIP',
          summary: '表 [' + tableName + '] 未配置数仓分层，跳过质量门禁',
          checks: []
        }
      }

      const rules = this.getMockQualityRules().filter(r => r.layerCode === layerCode && r.enabled === 1)
      let hasStrongFail = false
      let hasWeakFail = false

      const checks = rules.map(rule => {
        // 模拟随机结果：强规则大概率通过，偶尔不通过
        const rand = Math.random()
        let actualValue = 0
        let status = 'PASS'
        let message = '通过'

        if (rule.ruleSeverity === 'STRONG' && rand < 0.3) {
          actualValue = parseFloat(rule.ruleThreshold) + 1
          status = 'FAIL'
          message = '不通过：' + actualValue + ' ' + rule.ruleOperator + ' ' + rule.ruleThreshold
          hasStrongFail = true
        } else if (rule.ruleSeverity === 'WEAK' && rand < 0.4) {
          actualValue = parseFloat(rule.ruleThreshold) + 1
          status = 'FAIL'
          message = '不通过：' + actualValue + ' ' + rule.ruleOperator + ' ' + rule.ruleThreshold
          hasWeakFail = true
        } else {
          // 通过时给一个安全值
          actualValue = rule.ruleOperator === 'LT' ? parseFloat(rule.ruleThreshold) + 10 : 0
          message = '通过：' + actualValue + ' 未触发 ' + rule.ruleOperator + ' ' + rule.ruleThreshold
        }

        return {
          ruleId: rule.id,
          ruleName: rule.ruleName,
          layerCode: rule.layerCode,
          ruleDimension: rule.ruleDimension,
          ruleSeverity: rule.ruleSeverity,
          operator: rule.ruleOperator,
          threshold: rule.ruleThreshold,
          actualValue: actualValue,
          status: status,
          message: message,
          executedSql: rule.ruleSql.replace('${TABLE_NAME}', tableName)
        }
      })

      let overallStatus = 'PASS'
      let summary = '门禁通过：分层 [' + layerCode + '] 所有质量规则均通过'
      if (hasStrongFail) {
        overallStatus = 'BLOCK'
        summary = '门禁阻断：分层 [' + layerCode + '] 存在强规则不通过，已阻断下游调度'
      } else if (hasWeakFail) {
        overallStatus = 'WARN'
        summary = '门禁告警：分层 [' + layerCode + '] 存在弱规则不通过，已通知Owner'
      }

      return { tableName, layerCode, overallStatus, summary, checks }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.warehouse-layer-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.content-body {
  flex: 1;
  overflow-y: auto;
  background: @bg-color;
  border-radius: 8px;
  padding: 16px 24px;
}

.tab-toolbar {
  margin-bottom: 16px;
}

.flag-tags .ant-tag {
  margin-bottom: 2px;
  font-size: 11px;
}

.flow-result {
  margin-top: 16px;
}

.condition-text {
  font-family: 'Courier New', monospace;
  font-size: 12px;
  color: #595959;
}

.quality-check-result {
  margin-top: 8px;
}
</style>

<!-- cgwatcher-test -->
<!-- cg-test-rt2 -->