<!--
  MDM 重复识别结果弹窗
  @since 2026-08-06
-->
<template>
  <a-modal
    :visible="visible"
    title="重复识别结果"
    width="720px"
    :footer="null"
    @cancel="$emit('close')"
  >
    <a-empty v-if="!dedupResult.hasDuplicates" description="未发现重复记录" />
    <template v-else>
      <a-alert
        :message="'共发现 ' + dedupResult.totalCount + ' 条疑似重复记录'"
        type="warning"
        showIcon
        style="margin-bottom: 16px"
      />

      <a-tabs default-active-key="exact">
        <a-tab-pane
          key="exact"
          :tab="'精确匹配 (' + (dedupResult.exactMatches || []).length + ')'"
          v-if="(dedupResult.exactMatches || []).length > 0"
        >
          <a-list :data-source="dedupResult.exactMatches" size="small">
            <a-list-item slot="renderItem" slot-scope="item">
              <a-list-item-meta>
                <template #title>{{ item.record.recordName || item.record.RECORD_NAME }}</template>
                <template #description>编码: {{ item.record.recordCode || item.record.RECORD_CODE }} | 相似度: 100%</template>
              </a-list-item-meta>
              <a-button type="primary" size="small" @click="$emit('merge', item)">合并</a-button>
            </a-list-item>
          </a-list>
        </a-tab-pane>

        <a-tab-pane
          key="fuzzy"
          :tab="'模糊匹配 (' + (dedupResult.fuzzyMatches || []).length + ')'"
          v-if="(dedupResult.fuzzyMatches || []).length > 0"
        >
          <a-list :data-source="dedupResult.fuzzyMatches" size="small">
            <a-list-item slot="renderItem" slot-scope="item">
              <a-list-item-meta>
                <template #title>{{ item.record.recordName || item.record.RECORD_NAME }}</template>
                <template #description>编码: {{ item.record.recordCode || item.record.RECORD_CODE }} | 相似度: {{ (item.similarity * 100).toFixed(1) }}%</template>
              </a-list-item-meta>
              <a-button type="primary" size="small" @click="$emit('merge', item)">合并</a-button>
            </a-list-item>
          </a-list>
        </a-tab-pane>

        <a-tab-pane
          key="custom"
          :tab="'自定义规则 (' + (dedupResult.customMatches || []).length + ')'"
          v-if="(dedupResult.customMatches || []).length > 0"
        >
          <a-list :data-source="dedupResult.customMatches" size="small">
            <a-list-item slot="renderItem" slot-scope="item">
              <a-list-item-meta>
                <template #title>{{ item.record.recordName || item.record.RECORD_NAME }}</template>
                <template #description>规则: {{ item.ruleName }} | 相似度: {{ (item.similarity * 100).toFixed(1) }}%</template>
              </a-list-item-meta>
              <a-button type="primary" size="small" @click="$emit('merge', item)">合并</a-button>
            </a-list-item>
          </a-list>
        </a-tab-pane>
      </a-tabs>
    </template>
  </a-modal>
</template>

<script>
export default {
  name: 'MdmDedupModal',
  props: {
    visible: { type: Boolean, default: false },
    dedupResult: {
      type: Object,
      default: () => ({ hasDuplicates: false, exactMatches: [], fuzzyMatches: [], customMatches: [] })
    }
  }
}
</script>
