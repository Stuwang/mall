<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="home">
    <header class="hero">
      <p class="eyebrow">Desktop Games</p>
      <h1>棋类大厅</h1>
      <p class="lead">选一个游戏开玩，都是人机对战。</p>
    </header>

    <div class="cards">
      <RouterLink class="card xiangqi" to="/xiangqi">
        <div class="card-art" aria-hidden="true">
          <span>帅</span>
          <span>将</span>
        </div>
        <div class="card-body">
          <h2>中国象棋</h2>
          <p>你执红，黑方机器人应着。点选走子。</p>
          <span class="go">进入对局</span>
        </div>
      </RouterLink>

      <RouterLink class="card flying" to="/flying">
        <div class="card-art" aria-hidden="true">
          <span class="plane red">✈</span>
          <span class="plane blue">✈</span>
        </div>
        <div class="card-body">
          <h2>飞行棋</h2>
          <p>掷骰起飞；二人或四人可选，你执红。</p>
          <span class="go">进入对局</span>
        </div>
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.home {
  width: min(920px, calc(100% - 40px));
  margin: 0 auto;
  padding: 48px 0 64px;
}

.hero {
  margin-bottom: 36px;
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 13px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #64748b;
}

.hero h1 {
  margin: 0 0 10px;
  font-size: clamp(36px, 5vw, 48px);
  font-weight: 750;
  letter-spacing: -0.03em;
}

.lead {
  margin: 0;
  font-size: 17px;
  color: #64748b;
}

.cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

@media (max-width: 720px) {
  .cards {
    grid-template-columns: 1fr;
  }
}

.card {
  display: grid;
  grid-template-rows: 150px auto;
  border-radius: 18px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
  transition:
    transform 160ms ease,
    box-shadow 160ms ease;
}

.card:hover {
  transform: translateY(-3px);
  box-shadow: 0 22px 48px rgba(15, 23, 42, 0.12);
}

.card-art {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  position: relative;
}

.card.xiangqi .card-art {
  background:
    radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.35), transparent 45%),
    linear-gradient(135deg, #c9893a 0%, #8b4513 55%, #5c2e0b 100%);
}

.card.xiangqi .card-art span {
  width: 58px;
  height: 58px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #faf3e3;
  border: 2px solid #4a2a0a;
  font-family: 'KaiTi', 'STKaiti', 'Songti SC', serif;
  font-size: 28px;
  font-weight: 700;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.18);
}

.card.xiangqi .card-art span:first-child {
  color: #c41e3a;
}

.card.xiangqi .card-art span:last-child {
  color: #1a1a1a;
}

.card.flying .card-art {
  background:
    radial-gradient(circle at 70% 20%, rgba(255, 255, 255, 0.35), transparent 40%),
    linear-gradient(135deg, #38bdf8 0%, #2563eb 45%, #1e3a8a 100%);
}

.plane {
  font-size: 42px;
  filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.25));
}

.plane.red {
  color: #fecaca;
  transform: rotate(-28deg);
}

.plane.blue {
  color: #dbeafe;
  transform: rotate(28deg);
}

.card-body {
  padding: 20px 22px 22px;
}

.card-body h2 {
  margin: 0 0 8px;
  font-size: 22px;
}

.card-body p {
  margin: 0 0 16px;
  color: #64748b;
  line-height: 1.55;
}

.go {
  display: inline-flex;
  align-items: center;
  color: #0f172a;
  font-weight: 650;
  font-size: 14px;
}

.go::after {
  content: '→';
  margin-left: 6px;
  transition: transform 160ms ease;
}

.card:hover .go::after {
  transform: translateX(3px);
}
</style>
