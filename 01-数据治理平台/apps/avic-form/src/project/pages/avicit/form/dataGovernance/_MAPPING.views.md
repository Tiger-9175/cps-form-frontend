# dataGovernance 视图 / 组件 / 入口壳 落位映射清单（T03-B）

> 生成脚本：`E:\CPS_FORM\.workbuddy\run\fe_migrate_dg_views.py`（幂等，可重跑）
> 源（只读）：`E:\CPS_FORM\前端\data-governance-web\src`
> 目标根：`src/project/pages/avicit/form/`（下表列相对 `<DG>` 即 `dataGovernance/` 的路径）

## 1. 落位计数（实测）

| 项 | 源 | 目标 |
|---|---|---|
| `views/**/*.vue` | 187 | **186** |
| `index/DbMonitorIndex.vue`（改造后壳，自 `views/DbMonitorIndex.vue` 迁址改造） | 1 | **1** |
| `dataGovernance/**/*.vue` 合计 | 217（views 187 + components 30） | **217**（views 186 + components 30 + index 1） |
| `components/*.vue` | 30 | 30 |
| `.vue.js` 伴生 | 210（views 180 + components 30） | **0** |

> **计数等式（可核验）**：源 `src/views/**/*.vue` = **187**。
> 其中 **1** 个（`views/DbMonitorIndex.vue`）**迁址改造**为入口壳，落位到 `index/DbMonitorIndex.vue`；
> 故落位侧满足：`views/**/*.vue` = **186** **+** `index/DbMonitorIndex.vue` = **1** = **187**（一一映射，零冗余）。
> 其余 **186** 个功能页原样落 `views/`（仅清理源 `@` 前缀别名）。
>
> **交付目录不留任何「副本 / 备份 / 原名保留」形态**：`views/` 下**不生成** `DbMonitorIndex.vue`（也不留 `.bak-*`）。
> 回滚母本 = 源工程 `E:\CPS_FORM\前端\data-governance-web\src\views\DbMonitorIndex.vue`（只读，未改动）。

## 2. 逐文件对照（源 `src/…` → 目标 `<DG>/…`）

| # | 源路径 | 目标路径 | 分类 |
|---|---|---|---|
| 1 | `src/views/AITableView.vue` | `dataGovernance/views/AITableView.vue` | 视图 |
| 2 | `src/views/AbandonedTableView.vue` | `dataGovernance/views/AbandonedTableView.vue` | 视图 |
| 3 | `src/views/AlertRuleConfigView.vue` | `dataGovernance/views/AlertRuleConfigView.vue` | 视图 |
| 4 | `src/views/AnomalyDetectionView.vue` | `dataGovernance/views/AnomalyDetectionView.vue` | 视图 |
| 5 | `src/views/ApiBuilderView.vue` | `dataGovernance/views/ApiBuilderView.vue` | 视图 |
| 6 | `src/views/ApiDetailView.vue` | `dataGovernance/views/ApiDetailView.vue` | 视图 |
| 7 | `src/views/ApiDocView.vue` | `dataGovernance/views/ApiDocView.vue` | 视图 |
| 8 | `src/views/ApiKeyManageView.vue` | `dataGovernance/views/ApiKeyManageView.vue` | 视图 |
| 9 | `src/views/ApiManagementView.vue` | `dataGovernance/views/ApiManagementView.vue` | 视图 |
| 10 | `src/views/ApiMarketView.vue` | `dataGovernance/views/ApiMarketView.vue` | 视图 |
| 11 | `src/views/AssetApprovalView.vue` | `dataGovernance/views/AssetApprovalView.vue` | 视图 |
| 12 | `src/views/AssetCatalogView.vue` | `dataGovernance/views/AssetCatalogView.vue` | 视图 |
| 13 | `src/views/AssetCategoryView.vue` | `dataGovernance/views/AssetCategoryView.vue` | 视图 |
| 14 | `src/views/AssetClassificationView.vue` | `dataGovernance/views/AssetClassificationView.vue` | 视图 |
| 15 | `src/views/AssetGovernanceContainer.vue` | `dataGovernance/views/AssetGovernanceContainer.vue` | 视图 |
| 16 | `src/views/AssetInventoryView.vue` | `dataGovernance/views/AssetInventoryView.vue` | 视图 |
| 17 | `src/views/AssetLifecycleView.vue` | `dataGovernance/views/AssetLifecycleView.vue` | 视图 |
| 18 | `src/views/AssetOperationsContainer.vue` | `dataGovernance/views/AssetOperationsContainer.vue` | 视图 |
| 19 | `src/views/AssetOperationsView.vue` | `dataGovernance/views/AssetOperationsView.vue` | 视图 |
| 20 | `src/views/AssetOverviewContainer.vue` | `dataGovernance/views/AssetOverviewContainer.vue` | 视图 |
| 21 | `src/views/AssetOwnershipView.vue` | `dataGovernance/views/AssetOwnershipView.vue` | 视图 |
| 22 | `src/views/AssetRetireAnalysisView.vue` | `dataGovernance/views/AssetRetireAnalysisView.vue` | 视图 |
| 23 | `src/views/AssetSearchView.vue` | `dataGovernance/views/AssetSearchView.vue` | 视图 |
| 24 | `src/views/AuditLogView.vue` | `dataGovernance/views/AuditLogView.vue` | 视图 |
| 25 | `src/views/AuditReportView.vue` | `dataGovernance/views/AuditReportView.vue` | 视图 |
| 26 | `src/views/BusinessDashboard.vue` | `dataGovernance/views/BusinessDashboard.vue` | 视图 |
| 27 | `src/views/BusinessDomainView.vue` | `dataGovernance/views/BusinessDomainView.vue` | 视图 |
| 28 | `src/views/BusinessTagView.vue` | `dataGovernance/views/BusinessTagView.vue` | 视图 |
| 29 | `src/views/ChangeFeedView.vue` | `dataGovernance/views/ChangeFeedView.vue` | 视图 |
| 30 | `src/views/ChangeLogView.vue` | `dataGovernance/views/ChangeLogView.vue` | 视图 |
| 31 | `src/views/CheckRulesView.vue` | `dataGovernance/views/CheckRulesView.vue` | 视图 |
| 32 | `src/views/ClassificationAuditLogView.vue` | `dataGovernance/views/ClassificationAuditLogView.vue` | 视图 |
| 33 | `src/views/ClassificationDashboard.vue` | `dataGovernance/views/ClassificationDashboard.vue` | 视图 |
| 34 | `src/views/ClassificationGbt43697View.vue` | `dataGovernance/views/ClassificationGbt43697View.vue` | 视图 |
| 35 | `src/views/ClassificationGradeManage.vue` | `dataGovernance/views/ClassificationGradeManage.vue` | 视图 |
| 36 | `src/views/ClassificationMainView.vue` | `dataGovernance/views/ClassificationMainView.vue` | 视图 |
| 37 | `src/views/ClassificationRuleManage.vue` | `dataGovernance/views/ClassificationRuleManage.vue` | 视图 |
| 38 | `src/views/ClassificationScanManage.vue` | `dataGovernance/views/ClassificationScanManage.vue` | 视图 |
| 39 | `src/views/ComplianceMappingView.vue` | `dataGovernance/views/ComplianceMappingView.vue` | 视图 |
| 40 | `src/views/ConceptModelDesigner.vue` | `dataGovernance/views/ConceptModelDesigner.vue` | 视图 |
| 41 | `src/views/DashboardView.vue` | `dataGovernance/views/DashboardView.vue` | 视图 |
| 42 | `src/views/DataAccessControlView.vue` | `dataGovernance/views/DataAccessControlView.vue` | 视图 |
| 43 | `src/views/DataCatalogView.vue` | `dataGovernance/views/DataCatalogView.vue` | 视图 |
| 44 | `src/views/DataColdHeatView.vue` | `dataGovernance/views/DataColdHeatView.vue` | 视图 |
| 45 | `src/views/DataElementCheck.vue` | `dataGovernance/views/DataElementCheck.vue` | 视图 |
| 46 | `src/views/DataElementContainer.vue` | `dataGovernance/views/DataElementContainer.vue` | 视图 |
| 47 | `src/views/DataElementList.vue` | `dataGovernance/views/DataElementList.vue` | 视图 |
| 48 | `src/views/DataElementMapping.vue` | `dataGovernance/views/DataElementMapping.vue` | 视图 |
| 49 | `src/views/DataFlowMapView.vue` | `dataGovernance/views/DataFlowMapView.vue` | 视图 |
| 50 | `src/views/DataMaskPolicyManage.vue` | `dataGovernance/views/DataMaskPolicyManage.vue` | 视图 |
| 51 | `src/views/DataPermApply.vue` | `dataGovernance/views/DataPermApply.vue` | 视图 |
| 52 | `src/views/DataPreviewView.vue` | `dataGovernance/views/DataPreviewView.vue` | 视图 |
| 53 | `src/views/DataProfilingContainer.vue` | `dataGovernance/views/DataProfilingContainer.vue` | 视图 |
| 54 | `src/views/DataProfilingView.vue` | `dataGovernance/views/DataProfilingView.vue` | 视图 |
| 55 | `src/views/DataRequirementView.vue` | `dataGovernance/views/DataRequirementView.vue` | 视图 |
| 56 | `src/views/DataShopView.vue` | `dataGovernance/views/DataShopView.vue` | 视图 |
| 57 | `src/views/DataSourceConfigView.vue` | `dataGovernance/views/DataSourceConfigView.vue` | 视图 |
| 58 | `src/views/DataValueAssessmentView.vue` | `dataGovernance/views/DataValueAssessmentView.vue` | 视图 |
| 59 | `src/views/DataWatermarkView.vue` | `dataGovernance/views/DataWatermarkView.vue` | 视图 |
| 60 | `src/views/DdlGeneratorPanel.vue` | `dataGovernance/views/DdlGeneratorPanel.vue` | 视图 |
| 61 | `src/views/DerivedQualityRulesView.vue` | `dataGovernance/views/DerivedQualityRulesView.vue` | 视图 |
| 62 | `src/views/DerivedSecurityMarkingView.vue` | `dataGovernance/views/DerivedSecurityMarkingView.vue` | 视图 |
| 63 | `src/views/DiagnoseView.vue` | `dataGovernance/views/DiagnoseView.vue` | 视图 |
| 64 | `src/views/DocumentHub.vue` | `dataGovernance/views/DocumentHub.vue` | 视图 |
| 65 | `src/views/DocumentManageView.vue` | `dataGovernance/views/DocumentManageView.vue` | 视图 |
| 66 | `src/views/DocumentPreviewDrawer.vue` | `dataGovernance/views/DocumentPreviewDrawer.vue` | 视图 |
| 67 | `src/views/DocumentUploadModal.vue` | `dataGovernance/views/DocumentUploadModal.vue` | 视图 |
| 68 | `src/views/EtlPipelineView.vue` | `dataGovernance/views/EtlPipelineView.vue` | 视图 |
| 69 | `src/views/FavoriteQueryView.vue` | `dataGovernance/views/FavoriteQueryView.vue` | 视图 |
| 70 | `src/views/FieldLineageView.vue` | `dataGovernance/views/FieldLineageView.vue` | 视图 |
| 71 | `src/views/GlobalSearchView.vue` | `dataGovernance/views/GlobalSearchView.vue` | 视图 |
| 72 | `src/views/GovernanceCalendarView.vue` | `dataGovernance/views/GovernanceCalendarView.vue` | 视图 |
| 73 | `src/views/GovernanceScoreDashboard.vue` | `dataGovernance/views/GovernanceScoreDashboard.vue` | 视图 |
| 74 | `src/views/IgnoreRuleView.vue` | `dataGovernance/views/IgnoreRuleView.vue` | 视图 |
| 75 | `src/views/ImpactAnalysisView.vue` | `dataGovernance/views/ImpactAnalysisView.vue` | 视图 |
| 76 | `src/views/IndicatorCaliber.vue` | `dataGovernance/views/IndicatorCaliber.vue` | 视图 |
| 77 | `src/views/IndicatorLineage.vue` | `dataGovernance/views/IndicatorLineage.vue` | 视图 |
| 78 | `src/views/IndicatorList.vue` | `dataGovernance/views/IndicatorList.vue` | 视图 |
| 79 | `src/views/IndicatorManagementContainer.vue` | `dataGovernance/views/IndicatorManagementContainer.vue` | 视图 |
| 80 | `src/views/InspectionReportView.vue` | `dataGovernance/views/InspectionReportView.vue` | 视图 |
| 81 | `src/views/IssueFamilyView.vue` | `dataGovernance/views/IssueFamilyView.vue` | 视图 |
| 82 | `src/views/IssuesView.vue` | `dataGovernance/views/IssuesView.vue` | 视图 |
| 83 | `src/views/LineageAnalysisContainer.vue` | `dataGovernance/views/LineageAnalysisContainer.vue` | 视图 |
| 84 | `src/views/LineageAnalysisView.vue` | `dataGovernance/views/LineageAnalysisView.vue` | 视图 |
| 85 | `src/views/LogicalModelDesigner.vue` | `dataGovernance/views/LogicalModelDesigner.vue` | 视图 |
| 86 | `src/views/MdmDashboard.vue` | `dataGovernance/views/MdmDashboard.vue` | 视图 |
| 87 | `src/views/MdmDistributionPanel.vue` | `dataGovernance/views/MdmDistributionPanel.vue` | 视图 |
| 88 | `src/views/MdmMatchRulePanel.vue` | `dataGovernance/views/MdmMatchRulePanel.vue` | 视图 |
| 89 | `src/views/MdmMergeDialog.vue` | `dataGovernance/views/MdmMergeDialog.vue` | 视图 |
| 90 | `src/views/MdmRecordForm.vue` | `dataGovernance/views/MdmRecordForm.vue` | 视图 |
| 91 | `src/views/MessageCenterView.vue` | `dataGovernance/views/MessageCenterView.vue` | 视图 |
| 92 | `src/views/MetaConfigCenter.vue` | `dataGovernance/views/MetaConfigCenter.vue` | 视图 |
| 93 | `src/views/MetaWorkspaceContainer.vue` | `dataGovernance/views/MetaWorkspaceContainer.vue` | 视图 |
| 94 | `src/views/ModelDesignerView.vue` | `dataGovernance/views/ModelDesignerView.vue` | 视图 |
| 95 | `src/views/MonitorItemView.vue` | `dataGovernance/views/MonitorItemView.vue` | 视图 |
| 96 | `src/views/MonitorScopeView.vue` | `dataGovernance/views/MonitorScopeView.vue` | 视图 |
| 97 | `src/views/MyPermRequests.vue` | `dataGovernance/views/MyPermRequests.vue` | 视图 |
| 98 | `src/views/MyPermissionsView.vue` | `dataGovernance/views/MyPermissionsView.vue` | 视图 |
| 99 | `src/views/MySubscriptionView.vue` | `dataGovernance/views/MySubscriptionView.vue` | 视图 |
| 100 | `src/views/MyWorkspaceView.vue` | `dataGovernance/views/MyWorkspaceView.vue` | 视图 |
| 101 | `src/views/PlatformArchitectureView.vue` | `dataGovernance/views/PlatformArchitectureView.vue` | 视图 |
| 102 | `src/views/ProfileMetricView.vue` | `dataGovernance/views/ProfileMetricView.vue` | 视图 |
| 103 | `src/views/QualityAlertView.vue` | `dataGovernance/views/QualityAlertView.vue` | 视图 |
| 104 | `src/views/QualityDashboardView.vue` | `dataGovernance/views/QualityDashboardView.vue` | 视图 |
| 105 | `src/views/QualityFixContainer.vue` | `dataGovernance/views/QualityFixContainer.vue` | 视图 |
| 106 | `src/views/QualityGovernContainer.vue` | `dataGovernance/views/QualityGovernContainer.vue` | 视图 |
| 107 | `src/views/QualityMonitorContainer.vue` | `dataGovernance/views/QualityMonitorContainer.vue` | 视图 |
| 108 | `src/views/QualityRuleContainer.vue` | `dataGovernance/views/QualityRuleContainer.vue` | 视图 |
| 109 | `src/views/QualityTaskContainer.vue` | `dataGovernance/views/QualityTaskContainer.vue` | 视图 |
| 110 | `src/views/QueryHistoryView.vue` | `dataGovernance/views/QueryHistoryView.vue` | 视图 |
| 111 | `src/views/ReferenceDataContainer.vue` | `dataGovernance/views/ReferenceDataContainer.vue` | 视图 |
| 112 | `src/views/ReferenceDictView.vue` | `dataGovernance/views/ReferenceDictView.vue` | 视图 |
| 113 | `src/views/ReferenceMappingView.vue` | `dataGovernance/views/ReferenceMappingView.vue` | 视图 |
| 114 | `src/views/ReferenceStatsView.vue` | `dataGovernance/views/ReferenceStatsView.vue` | 视图 |
| 115 | `src/views/ReferenceValueView.vue` | `dataGovernance/views/ReferenceValueView.vue` | 视图 |
| 116 | `src/views/RelationConfigView.vue` | `dataGovernance/views/RelationConfigView.vue` | 视图 |
| 117 | `src/views/RelationDiscoveryView.vue` | `dataGovernance/views/RelationDiscoveryView.vue` | 视图 |
| 118 | `src/views/RelationManageContainer.vue` | `dataGovernance/views/RelationManageContainer.vue` | 视图 |
| 119 | `src/views/ReviewHistoryView.vue` | `dataGovernance/views/ReviewHistoryView.vue` | 视图 |
| 120 | `src/views/ReviewView.vue` | `dataGovernance/views/ReviewView.vue` | 视图 |
| 121 | `src/views/RiskOverviewView.vue` | `dataGovernance/views/RiskOverviewView.vue` | 视图 |
| 122 | `src/views/SamplingLogView.vue` | `dataGovernance/views/SamplingLogView.vue` | 视图 |
| 123 | `src/views/SchemaReverseView.vue` | `dataGovernance/views/SchemaReverseView.vue` | 视图 |
| 124 | `src/views/SchemaView.vue` | `dataGovernance/views/SchemaView.vue` | 视图 |
| 125 | `src/views/SecurityDictView.vue` | `dataGovernance/views/SecurityDictView.vue` | 视图 |
| 126 | `src/views/SecurityGovernanceContainer.vue` | `dataGovernance/views/SecurityGovernanceContainer.vue` | 视图 |
| 127 | `src/views/SecurityOverviewContainer.vue` | `dataGovernance/views/SecurityOverviewContainer.vue` | 视图 |
| 128 | `src/views/SecurityPolicyContainer.vue` | `dataGovernance/views/SecurityPolicyContainer.vue` | 视图 |
| 129 | `src/views/SensitiveDataDiscoveryView.vue` | `dataGovernance/views/SensitiveDataDiscoveryView.vue` | 视图 |
| 130 | `src/views/ServiceMonitorView.vue` | `dataGovernance/views/ServiceMonitorView.vue` | 视图 |
| 131 | `src/views/SmartQueryView.vue` | `dataGovernance/views/SmartQueryView.vue` | 视图 |
| 132 | `src/views/SopCenterView.vue` | `dataGovernance/views/SopCenterView.vue` | 视图 |
| 133 | `src/views/StandardApplyContainer.vue` | `dataGovernance/views/StandardApplyContainer.vue` | 视图 |
| 134 | `src/views/StandardBinding.vue` | `dataGovernance/views/StandardBinding.vue` | 视图 |
| 135 | `src/views/StandardDashboard.vue` | `dataGovernance/views/StandardDashboard.vue` | 视图 |
| 136 | `src/views/StandardImport.vue` | `dataGovernance/views/StandardImport.vue` | 视图 |
| 137 | `src/views/StandardItemList.vue` | `dataGovernance/views/StandardItemList.vue` | 视图 |
| 138 | `src/views/StandardManageContainer.vue` | `dataGovernance/views/StandardManageContainer.vue` | 视图 |
| 139 | `src/views/SubPageLayout.vue` | `dataGovernance/views/SubPageLayout.vue` | 视图 |
| 140 | `src/views/SystemSettingsView.vue` | `dataGovernance/views/SystemSettingsView.vue` | 视图 |
| 141 | `src/views/TableDetailView.vue` | `dataGovernance/views/TableDetailView.vue` | 视图 |
| 142 | `src/views/TableGrowthView.vue` | `dataGovernance/views/TableGrowthView.vue` | 视图 |
| 143 | `src/views/TableMetaManageView.vue` | `dataGovernance/views/TableMetaManageView.vue` | 视图 |
| 144 | `src/views/TermDictView.vue` | `dataGovernance/views/TermDictView.vue` | 视图 |
| 145 | `src/views/TermFieldMapping.vue` | `dataGovernance/views/TermFieldMapping.vue` | 视图 |
| 146 | `src/views/TermReviewView.vue` | `dataGovernance/views/TermReviewView.vue` | 视图 |
| 147 | `src/views/TermStatsView.vue` | `dataGovernance/views/TermStatsView.vue` | 视图 |
| 148 | `src/views/TermVersionView.vue` | `dataGovernance/views/TermVersionView.vue` | 视图 |
| 149 | `src/views/TerminologyManagementContainer.vue` | `dataGovernance/views/TerminologyManagementContainer.vue` | 视图 |
| 150 | `src/views/UsageStatsView.vue` | `dataGovernance/views/UsageStatsView.vue` | 视图 |
| 151 | `src/views/WarehouseLayerView.vue` | `dataGovernance/views/WarehouseLayerView.vue` | 视图 |
| 152 | `src/views/WarehouseQualityRuleView.vue` | `dataGovernance/views/WarehouseQualityRuleView.vue` | 视图 |
| 153 | `src/views/anomaly/AnomalyEventDetailDrawer.vue` | `dataGovernance/views/anomaly/AnomalyEventDetailDrawer.vue` | 视图 |
| 154 | `src/views/anomaly/AnomalyEventsTable.vue` | `dataGovernance/views/anomaly/AnomalyEventsTable.vue` | 视图 |
| 155 | `src/views/anomaly/AnomalyRuleModal.vue` | `dataGovernance/views/anomaly/AnomalyRuleModal.vue` | 视图 |
| 156 | `src/views/anomaly/AnomalyRulesTable.vue` | `dataGovernance/views/anomaly/AnomalyRulesTable.vue` | 视图 |
| 157 | `src/views/anomaly/AnomalyStatsCards.vue` | `dataGovernance/views/anomaly/AnomalyStatsCards.vue` | 视图 |
| 158 | `src/views/asset-ops/AssetOpsCharts.vue` | `dataGovernance/views/asset-ops/AssetOpsCharts.vue` | 视图 |
| 159 | `src/views/asset-ops/AssetOpsHotTable.vue` | `dataGovernance/views/asset-ops/AssetOpsHotTable.vue` | 视图 |
| 160 | `src/views/asset-ops/AssetOpsStatsCards.vue` | `dataGovernance/views/asset-ops/AssetOpsStatsCards.vue` | 视图 |
| 161 | `src/views/changes/ChangesFilterBar.vue` | `dataGovernance/views/changes/ChangesFilterBar.vue` | 视图 |
| 162 | `src/views/changes/ChangesImpactModal.vue` | `dataGovernance/views/changes/ChangesImpactModal.vue` | 视图 |
| 163 | `src/views/changes/ChangesTable.vue` | `dataGovernance/views/changes/ChangesTable.vue` | 视图 |
| 164 | `src/views/governance/ImprovementList.vue` | `dataGovernance/views/governance/ImprovementList.vue` | 视图 |
| 165 | `src/views/governance/ScoreDimBarChart.vue` | `dataGovernance/views/governance/ScoreDimBarChart.vue` | 视图 |
| 166 | `src/views/governance/ScoreOverviewCards.vue` | `dataGovernance/views/governance/ScoreOverviewCards.vue` | 视图 |
| 167 | `src/views/governance/ScoreRadarChart.vue` | `dataGovernance/views/governance/ScoreRadarChart.vue` | 视图 |
| 168 | `src/views/governance/ScoreRankingTable.vue` | `dataGovernance/views/governance/ScoreRankingTable.vue` | 视图 |
| 169 | `src/views/governance/ScoreTrendChart.vue` | `dataGovernance/views/governance/ScoreTrendChart.vue` | 视图 |
| 170 | `src/views/issues/IssuesFilterBar.vue` | `dataGovernance/views/issues/IssuesFilterBar.vue` | 视图 |
| 171 | `src/views/issues/IssuesIgnoreModal.vue` | `dataGovernance/views/issues/IssuesIgnoreModal.vue` | 视图 |
| 172 | `src/views/issues/IssuesPagination.vue` | `dataGovernance/views/issues/IssuesPagination.vue` | 视图 |
| 173 | `src/views/issues/IssuesTable.vue` | `dataGovernance/views/issues/IssuesTable.vue` | 视图 |
| 174 | `src/views/mdm/MdmAttributeModal.vue` | `dataGovernance/views/mdm/MdmAttributeModal.vue` | 视图 |
| 175 | `src/views/mdm/MdmCodeRuleModal.vue` | `dataGovernance/views/mdm/MdmCodeRuleModal.vue` | 视图 |
| 176 | `src/views/mdm/MdmDedupModal.vue` | `dataGovernance/views/mdm/MdmDedupModal.vue` | 视图 |
| 177 | `src/views/mdm/MdmDomainDetailDrawer.vue` | `dataGovernance/views/mdm/MdmDomainDetailDrawer.vue` | 视图 |
| 178 | `src/views/mdm/MdmDomainModal.vue` | `dataGovernance/views/mdm/MdmDomainModal.vue` | 视图 |
| 179 | `src/views/mdm/MdmDomainTable.vue` | `dataGovernance/views/mdm/MdmDomainTable.vue` | 视图 |
| 180 | `src/views/mdm/MdmImportModal.vue` | `dataGovernance/views/mdm/MdmImportModal.vue` | 视图 |
| 181 | `src/views/mdm/MdmSourceViewDrawer.vue` | `dataGovernance/views/mdm/MdmSourceViewDrawer.vue` | 视图 |
| 182 | `src/views/mdm/MdmStatsCards.vue` | `dataGovernance/views/mdm/MdmStatsCards.vue` | 视图 |
| 183 | `src/views/watermark/WatermarkConfigModal.vue` | `dataGovernance/views/watermark/WatermarkConfigModal.vue` | 视图 |
| 184 | `src/views/watermark/WatermarkConfigTable.vue` | `dataGovernance/views/watermark/WatermarkConfigTable.vue` | 视图 |
| 185 | `src/views/watermark/WatermarkTraceDrawer.vue` | `dataGovernance/views/watermark/WatermarkTraceDrawer.vue` | 视图 |
| 186 | `src/views/watermark/WatermarkTraceTable.vue` | `dataGovernance/views/watermark/WatermarkTraceTable.vue` | 视图 |
| 187 | `src/components/AITableCreator.vue` | `dataGovernance/components/AITableCreator.vue` | 组件 |
| 188 | `src/components/ChangeMonitorRulesPanel.vue` | `dataGovernance/components/ChangeMonitorRulesPanel.vue` | 组件 |
| 189 | `src/components/CheckRulesPanel.vue` | `dataGovernance/components/CheckRulesPanel.vue` | 组件 |
| 190 | `src/components/CheckTaskList.vue` | `dataGovernance/components/CheckTaskList.vue` | 组件 |
| 191 | `src/components/DashboardChartChange.vue` | `dataGovernance/components/DashboardChartChange.vue` | 组件 |
| 192 | `src/components/DashboardChartIssue.vue` | `dataGovernance/components/DashboardChartIssue.vue` | 组件 |
| 193 | `src/components/DashboardQuickEntry.vue` | `dataGovernance/components/DashboardQuickEntry.vue` | 组件 |
| 194 | `src/components/DashboardTimeline.vue` | `dataGovernance/components/DashboardTimeline.vue` | 组件 |
| 195 | `src/components/DataFlowGraph.vue` | `dataGovernance/components/DataFlowGraph.vue` | 组件 |
| 196 | `src/components/DataFlowSearchBar.vue` | `dataGovernance/components/DataFlowSearchBar.vue` | 组件 |
| 197 | `src/components/DataFlowStatsPanel.vue` | `dataGovernance/components/DataFlowStatsPanel.vue` | 组件 |
| 198 | `src/components/ImportRelationModal.vue` | `dataGovernance/components/ImportRelationModal.vue` | 组件 |
| 199 | `src/components/IndexRecommendPanel.vue` | `dataGovernance/components/IndexRecommendPanel.vue` | 组件 |
| 200 | `src/components/LineageImpactTable.vue` | `dataGovernance/components/LineageImpactTable.vue` | 组件 |
| 201 | `src/components/LineagePathList.vue` | `dataGovernance/components/LineagePathList.vue` | 组件 |
| 202 | `src/components/LineageTableList.vue` | `dataGovernance/components/LineageTableList.vue` | 组件 |
| 203 | `src/components/LineageTreePanel.vue` | `dataGovernance/components/LineageTreePanel.vue` | 组件 |
| 204 | `src/components/NativeDateRangePicker.vue` | `dataGovernance/components/NativeDateRangePicker.vue` | 组件 |
| 205 | `src/components/PageGuideDrawer.vue` | `dataGovernance/components/PageGuideDrawer.vue` | 组件 |
| 206 | `src/components/RelationConfigPanel.vue` | `dataGovernance/components/RelationConfigPanel.vue` | 组件 |
| 207 | `src/components/RelationDiscoveryPanel.vue` | `dataGovernance/components/RelationDiscoveryPanel.vue` | 组件 |
| 208 | `src/components/RelationOperationLogModal.vue` | `dataGovernance/components/RelationOperationLogModal.vue` | 组件 |
| 209 | `src/components/ReviewHistoryPanel.vue` | `dataGovernance/components/ReviewHistoryPanel.vue` | 组件 |
| 210 | `src/components/ReviewPanel.vue` | `dataGovernance/components/ReviewPanel.vue` | 组件 |
| 211 | `src/components/SamplingLogPanel.vue` | `dataGovernance/components/SamplingLogPanel.vue` | 组件 |
| 212 | `src/components/SamplingRulesPanel.vue` | `dataGovernance/components/SamplingRulesPanel.vue` | 组件 |
| 213 | `src/components/SchemaBrowser.vue` | `dataGovernance/components/SchemaBrowser.vue` | 组件 |
| 214 | `src/components/SqlRelationDetectModal.vue` | `dataGovernance/components/SqlRelationDetectModal.vue` | 组件 |
| 215 | `src/components/StorylineCard.vue` | `dataGovernance/components/StorylineCard.vue` | 组件 |
| 216 | `src/components/SvgIcon.vue` | `dataGovernance/components/SvgIcon.vue` | 组件 |
| 217 | `src/views/DbMonitorIndex.vue` | `dataGovernance/index/DbMonitorIndex.vue` | 入口壳（迁址改造：views→index；改造点 6/7/8；含 67 处 ./X.vue→../views/X.vue 重写） |

## 3. 排除项及理由

| # | 源路径 | 排除理由 |
|---|---|---|
| 1 | `src/components/AITableCreator.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 2 | `src/components/ChangeMonitorRulesPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 3 | `src/components/CheckRulesPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 4 | `src/components/CheckTaskList.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 5 | `src/components/DashboardChartChange.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 6 | `src/components/DashboardChartIssue.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 7 | `src/components/DashboardQuickEntry.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 8 | `src/components/DashboardTimeline.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 9 | `src/components/DataFlowGraph.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 10 | `src/components/DataFlowSearchBar.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 11 | `src/components/DataFlowStatsPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 12 | `src/components/ImportRelationModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 13 | `src/components/IndexRecommendPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 14 | `src/components/LineageImpactTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 15 | `src/components/LineagePathList.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 16 | `src/components/LineageTableList.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 17 | `src/components/LineageTreePanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 18 | `src/components/NativeDateRangePicker.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 19 | `src/components/PageGuideDrawer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 20 | `src/components/RelationConfigPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 21 | `src/components/RelationDiscoveryPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 22 | `src/components/RelationOperationLogModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 23 | `src/components/ReviewHistoryPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 24 | `src/components/ReviewPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 25 | `src/components/SamplingLogPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 26 | `src/components/SamplingRulesPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 27 | `src/components/SchemaBrowser.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 28 | `src/components/SqlRelationDetectModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 29 | `src/components/StorylineCard.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 30 | `src/components/SvgIcon.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 31 | `src/views/AITableView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 32 | `src/views/AbandonedTableView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 33 | `src/views/AlertRuleConfigView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 34 | `src/views/AnomalyDetectionView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 35 | `src/views/ApiBuilderView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 36 | `src/views/ApiDetailView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 37 | `src/views/ApiDocView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 38 | `src/views/ApiKeyManageView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 39 | `src/views/ApiManagementView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 40 | `src/views/ApiMarketView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 41 | `src/views/AssetApprovalView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 42 | `src/views/AssetCatalogView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 43 | `src/views/AssetCategoryView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 44 | `src/views/AssetClassificationView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 45 | `src/views/AssetGovernanceContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 46 | `src/views/AssetInventoryView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 47 | `src/views/AssetLifecycleView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 48 | `src/views/AssetOperationsContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 49 | `src/views/AssetOperationsView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 50 | `src/views/AssetOverviewContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 51 | `src/views/AssetOwnershipView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 52 | `src/views/AssetRetireAnalysisView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 53 | `src/views/AssetSearchView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 54 | `src/views/AuditLogView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 55 | `src/views/AuditReportView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 56 | `src/views/BusinessDashboard.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 57 | `src/views/BusinessDomainView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 58 | `src/views/BusinessTagView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 59 | `src/views/ChangeFeedView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 60 | `src/views/ChangeLogView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 61 | `src/views/CheckRulesView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 62 | `src/views/ClassificationAuditLogView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 63 | `src/views/ClassificationDashboard.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 64 | `src/views/ClassificationGbt43697View.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 65 | `src/views/ClassificationGradeManage.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 66 | `src/views/ClassificationMainView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 67 | `src/views/ClassificationRuleManage.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 68 | `src/views/ClassificationScanManage.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 69 | `src/views/ComplianceMappingView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 70 | `src/views/DashboardView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 71 | `src/views/DataAccessControlView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 72 | `src/views/DataCatalogView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 73 | `src/views/DataColdHeatView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 74 | `src/views/DataElementCheck.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 75 | `src/views/DataElementContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 76 | `src/views/DataElementList.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 77 | `src/views/DataElementMapping.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 78 | `src/views/DataFlowMapView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 79 | `src/views/DataMaskPolicyManage.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 80 | `src/views/DataPermApply.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 81 | `src/views/DataPreviewView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 82 | `src/views/DataProfilingContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 83 | `src/views/DataProfilingView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 84 | `src/views/DataRequirementView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 85 | `src/views/DataShopView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 86 | `src/views/DataSourceConfigView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 87 | `src/views/DataValueAssessmentView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 88 | `src/views/DataWatermarkView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 89 | `src/views/DbMonitorIndex.vue.bak-embed` | 备份文件 .bak-embed（不迁移） |
| 90 | `src/views/DbMonitorIndex.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 91 | `src/views/DdlGeneratorPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 92 | `src/views/DerivedQualityRulesView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 93 | `src/views/DerivedSecurityMarkingView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 94 | `src/views/DiagnoseView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 95 | `src/views/DocumentHub.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 96 | `src/views/DocumentManageView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 97 | `src/views/DocumentPreviewDrawer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 98 | `src/views/DocumentUploadModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 99 | `src/views/EtlPipelineView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 100 | `src/views/FavoriteQueryView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 101 | `src/views/FieldLineageView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 102 | `src/views/GlobalSearchView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 103 | `src/views/GovernanceCalendarView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 104 | `src/views/GovernanceScoreDashboard.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 105 | `src/views/ImpactAnalysisView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 106 | `src/views/IndicatorCaliber.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 107 | `src/views/IndicatorLineage.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 108 | `src/views/IndicatorList.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 109 | `src/views/IndicatorManagementContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 110 | `src/views/InspectionReportView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 111 | `src/views/IssuesView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 112 | `src/views/LineageAnalysisContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 113 | `src/views/LineageAnalysisView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 114 | `src/views/LogicalModelDesigner.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 115 | `src/views/MdmDashboard.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 116 | `src/views/MdmDistributionPanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 117 | `src/views/MdmMatchRulePanel.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 118 | `src/views/MdmMergeDialog.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 119 | `src/views/MdmRecordForm.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 120 | `src/views/MessageCenterView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 121 | `src/views/MetaConfigCenter.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 122 | `src/views/MetaWorkspaceContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 123 | `src/views/ModelDesignerView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 124 | `src/views/MyPermRequests.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 125 | `src/views/MyPermissionsView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 126 | `src/views/MySubscriptionView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 127 | `src/views/MyWorkspaceView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 128 | `src/views/PlatformArchitectureView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 129 | `src/views/ProfileMetricView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 130 | `src/views/QualityAlertView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 131 | `src/views/QualityDashboardView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 132 | `src/views/QualityGovernContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 133 | `src/views/QualityMonitorContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 134 | `src/views/QualityRuleContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 135 | `src/views/QueryHistoryView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 136 | `src/views/ReferenceDataContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 137 | `src/views/ReferenceDictView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 138 | `src/views/ReferenceMappingView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 139 | `src/views/ReferenceStatsView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 140 | `src/views/ReferenceValueView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 141 | `src/views/RelationConfigView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 142 | `src/views/RelationDiscoveryView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 143 | `src/views/RelationManageContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 144 | `src/views/ReviewHistoryView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 145 | `src/views/ReviewView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 146 | `src/views/RiskOverviewView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 147 | `src/views/SamplingLogView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 148 | `src/views/SchemaReverseView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 149 | `src/views/SchemaView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 150 | `src/views/SecurityDictView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 151 | `src/views/SecurityGovernanceContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 152 | `src/views/SecurityOverviewContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 153 | `src/views/SecurityPolicyContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 154 | `src/views/SensitiveDataDiscoveryView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 155 | `src/views/ServiceMonitorView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 156 | `src/views/SmartQueryView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 157 | `src/views/SopCenterView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 158 | `src/views/StandardApplyContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 159 | `src/views/StandardBinding.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 160 | `src/views/StandardDashboard.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 161 | `src/views/StandardImport.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 162 | `src/views/StandardItemList.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 163 | `src/views/StandardManageContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 164 | `src/views/SubPageLayout.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 165 | `src/views/SystemSettingsView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 166 | `src/views/TableDetailView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 167 | `src/views/TableGrowthView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 168 | `src/views/TableMetaManageView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 169 | `src/views/TermDictView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 170 | `src/views/TermFieldMapping.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 171 | `src/views/TermReviewView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 172 | `src/views/TermStatsView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 173 | `src/views/TermVersionView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 174 | `src/views/TerminologyManagementContainer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 175 | `src/views/UsageStatsView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 176 | `src/views/WarehouseLayerView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 177 | `src/views/WarehouseQualityRuleView.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 178 | `src/views/anomaly/AnomalyEventDetailDrawer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 179 | `src/views/anomaly/AnomalyEventsTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 180 | `src/views/anomaly/AnomalyRuleModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 181 | `src/views/anomaly/AnomalyRulesTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 182 | `src/views/anomaly/AnomalyStatsCards.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 183 | `src/views/asset-ops/AssetOpsCharts.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 184 | `src/views/asset-ops/AssetOpsHotTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 185 | `src/views/asset-ops/AssetOpsStatsCards.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 186 | `src/views/changes/ChangesFilterBar.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 187 | `src/views/changes/ChangesImpactModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 188 | `src/views/changes/ChangesTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 189 | `src/views/governance/ImprovementList.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 190 | `src/views/governance/ScoreDimBarChart.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 191 | `src/views/governance/ScoreOverviewCards.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 192 | `src/views/governance/ScoreRadarChart.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 193 | `src/views/governance/ScoreRankingTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 194 | `src/views/governance/ScoreTrendChart.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 195 | `src/views/issues/IssuesFilterBar.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 196 | `src/views/issues/IssuesIgnoreModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 197 | `src/views/issues/IssuesPagination.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 198 | `src/views/issues/IssuesTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 199 | `src/views/mdm/MdmAttributeModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 200 | `src/views/mdm/MdmCodeRuleModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 201 | `src/views/mdm/MdmDedupModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 202 | `src/views/mdm/MdmDomainDetailDrawer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 203 | `src/views/mdm/MdmDomainModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 204 | `src/views/mdm/MdmDomainTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 205 | `src/views/mdm/MdmImportModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 206 | `src/views/mdm/MdmSourceViewDrawer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 207 | `src/views/mdm/MdmStatsCards.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 208 | `src/views/watermark/WatermarkConfigModal.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 209 | `src/views/watermark/WatermarkConfigTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 210 | `src/views/watermark/WatermarkTraceDrawer.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |
| 211 | `src/views/watermark/WatermarkTraceTable.vue.js` | codegen 惰性伴生 .vue.js（V1 §9：零引用，不迁移） |

> `.vue.js` 合计 **210** 个（views 下 180 + components 下 30），全部为 codegen 惰性伴生产物，
> 全仓零引用（路由只 glob `*.vue`），按 V1 §9「不迁移、不生成」处置。

## 4. 必做改造落实情况（逐条）

| 改造点 | 位置 | 落实 |
|---|---|---|
| 6 强 embed（恒 `embedMode=true`） | `index/DbMonitorIndex.vue` | 已改（移除 iframe 嵌套判定，恒 embed） |
| 7 壳 `$route` 监听 + `path→menu` 反解 | `index/DbMonitorIndex.vue` | 已改（`watch['$route']` `immediate` → `syncFromRoute()`） |
| 8 动态组件改壳内局部注册 | `index/DbMonitorIndex.vue` | 已改（`components:{SvgIcon,PageGuideDrawer,NativeDateRangePicker,...}`；删除 `registerAntdComponents` 全局注册；删除 `import * as Antd`） |
| 壳根节点挂 `class="dg-scope"` | `index/DbMonitorIndex.vue` | 已改 |
| 壳入口最先 `import '../utils/vue2-compat'` | `index/DbMonitorIndex.vue` | 已改（import 序列首位） |
| `@` 前缀别名清理 | 本批全部 `.vue` | 已改 → `@projectPages/avicit/form/dataGovernance/…` |
| 11 第三方 HTML 净化库改写 | `views/InspectionReportView.vue` | 已改（本地白名单净化 `sanitizeHtml()`，零新增依赖） |
| 15 `.vue.js` 不迁移 | 全部 | 已落实（落位 0 个） |
| 壳 `./X.vue` → `../views/X.vue` | `index/DbMonitorIndex.vue` | 已改（迁址后相对路径修正） |

## 5. 壳落位说明（`views/` 与 `index/` 的关系）

- 壳处理：源 `views/DbMonitorIndex.vue` **迁址改造** → `index/DbMonitorIndex.vue`（**唯一可交付组件**；后台菜单 `COMPONENT` 指向 `project/pages/avicit/form/dataGovernance/index/DbMonitorIndex`，不带 `.vue`）。
- `views/` 下**不再保留** `DbMonitorIndex.vue`，也**不留**任何副本/备份（`.bak-anchor` / `.bak-embed` 一律不生成）；回滚母本为源工程同名文件。
- 计数：`views/**/*.vue` = **186**、`index/DbMonitorIndex.vue` = **1**（两者合计 **187**，与源 `views/**/*.vue`=187 对齐）；`components/*.vue` = **30**；DG 全目录 `.vue` = **217**。
- 后台菜单 `COMPONENT` 取值（不带 `.vue`）：`project/pages/avicit/form/dataGovernance/index/DbMonitorIndex`

## 6. 已知偏差（Known Deviations）

- EOL：落位产物保留源 LF（源工程 LF / 宿主仓库 CRLF），未做 EOL 归一 —— 有意决策（避免格式 diff 破坏源↔目标可对比性），非缺陷。
