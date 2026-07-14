<template>
  <div class="empty-state">
    <div class="empty-icon">{{ icon }}</div>
    <h3>{{ title }}</h3>
    <p v-if="message">{{ message }}</p>
    <slot />
  </div>
</template>

<script setup>
defineProps({
  icon: { type: String, default: '🍽️' },
  title: { type: String, required: true },
  message: { type: String, default: '' },
});
</script>

<style scoped>
.empty-state {
  text-align: center;
  padding: 64px 24px;
  max-width: 440px;
  margin: 0 auto;
}
.empty-icon {
  font-size: 3.4rem;
  margin-bottom: 12px;
  filter: grayscale(.2);
}
.empty-state h3 { font-size: 1.4rem; margin-bottom: 8px; }
.empty-state p { color: var(--text-muted); margin: 0 0 20px; }
</style>
