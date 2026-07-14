<template>
  <div class="container page">
    <div class="section-head">
      <div>
        <span class="eyebrow">Blog</span>
        <h1>Historias y consejos de cocina</h1>
        <p>Artículos, técnicas y tendencias para inspirar tu próxima receta</p>
      </div>
    </div>

    <div class="blog-grid">
      <article v-for="post in posts" :key="post.title" class="blog-card card">
        <div class="blog-emoji" :style="{ background: post.bg }">{{ post.emoji }}</div>
        <div class="blog-body">
          <span class="chip chip-brand">{{ post.tag }}</span>
          <h3>{{ post.title }}</h3>
          <p>{{ post.excerpt }}</p>
          <span class="blog-soon">Próximamente</span>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
const posts = [
  { emoji: '🔪', tag: 'Técnicas', bg: 'linear-gradient(135deg,#fff3e0,#ffe0b2)',
    title: 'Cortes básicos que todo cocinero debe dominar',
    excerpt: 'Del juliana al brunoise: aprende los cortes que mejoran la cocción y presentación.' },
  { emoji: '🌿', tag: 'Ingredientes', bg: 'linear-gradient(135deg,#e8f5e9,#c8e6c9)',
    title: 'Hierbas frescas: cómo usarlas y conservarlas',
    excerpt: 'Saca el máximo provecho al cilantro, albahaca y perejil sin desperdiciar nada.' },
  { emoji: '🍞', tag: 'Repostería', bg: 'linear-gradient(135deg,#fff8e1,#ffecb3)',
    title: 'El secreto de una masa esponjosa',
    excerpt: 'Fermentación, hidratación y temperatura: los tres pilares del buen pan casero.' },
];
</script>

<style scoped>
.blog-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 22px; }
.blog-card { overflow: hidden; display: flex; flex-direction: column; }
.blog-emoji { font-size: 3.4rem; padding: 40px; text-align: center; }
.blog-body { padding: 20px; }
.blog-body h3 { font-size: 1.25rem; margin: 12px 0 8px; }
.blog-body p { color: var(--text-muted); font-size: .92rem; margin-bottom: 14px; }
.blog-soon { font-size: .78rem; font-weight: 600; color: var(--text-soft); text-transform: uppercase; letter-spacing: .08em; }
</style>
