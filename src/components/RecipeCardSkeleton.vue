<template>
  <div class="recipe-card card">
    <div class="skeleton sk-image"></div>
    <div class="sk-body">
      <div class="skeleton sk-line w70"></div>
      <div class="skeleton sk-line w100"></div>
      <div class="skeleton sk-line w50"></div>
      <div class="sk-meta">
        <div class="skeleton sk-pill"></div>
        <div class="skeleton sk-pill"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.recipe-card { overflow: hidden; }
.sk-image { aspect-ratio: 16 / 10; border-radius: 0; }
.sk-body { padding: 16px; display: flex; flex-direction: column; gap: 10px; }
.sk-line { height: 14px; }
.w100 { width: 100%; } .w70 { width: 70%; height: 20px; } .w50 { width: 50%; }
.sk-meta { display: flex; gap: 8px; margin-top: 4px; }
.sk-pill { width: 66px; height: 24px; border-radius: 999px; }
</style>
