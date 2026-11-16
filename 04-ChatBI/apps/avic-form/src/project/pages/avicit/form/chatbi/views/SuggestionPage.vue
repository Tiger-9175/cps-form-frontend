<template>
  <div class="admin-page-wrap">
    <SuggestionAdmin />
  </div>
</template>

<script>
import SuggestionAdmin from '../components/SuggestionAdmin.vue'

export default {
  name: 'AdminSuggestionPage',
  components: { SuggestionAdmin }
}
</script>

<style scoped>
.admin-page-wrap {
  max-width: 1280px;
  background: #fff;
  border-radius: 14px;
  border: 1px solid #e9ebf3;
  padding: 16px 18px 8px;
}
</style>
