<template>
  <div class="an-page-head">
    <div class="an-page-head-main">
      <h2 class="an-page-title">{{ title }}</h2>
      <p v-if="subtitle" class="an-page-sub">{{ subtitle }}</p>
    </div>
    <div class="an-page-actions">
      <slot name="extra"></slot>
    </div>
  </div>
</template>

<script>
export default {
  name: 'PageHead',
  props: {
    title: { type: String, required: true },
    subtitle: { type: String, default: '' }
  }
}
</script>
