<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  value: number | null
  rolling: boolean
}>()

/** 各点数对应的立方体朝向（让对应面朝前） */
const faceRotation: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(0deg) rotateY(-90deg)',
  3: 'rotateX(0deg) rotateY(180deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(-90deg) rotateY(0deg)',
  6: 'rotateX(90deg) rotateY(0deg)',
}

const cubeStyle = computed(() => {
  if (props.rolling) {
    return undefined
  }
  const v = props.value && props.value >= 1 && props.value <= 6 ? props.value : 1
  return {
    transform: faceRotation[v],
  }
})
</script>

<template>
  <div class="dice-stage" :class="{ rolling }">
    <div class="cube" :class="{ rolling }" :style="cubeStyle">
      <div class="face f1"><i class="c" /></div>
      <div class="face f2"><i class="tl" /><i class="br" /></div>
      <div class="face f3"><i class="tl" /><i class="c" /><i class="br" /></div>
      <div class="face f4"><i class="tl" /><i class="tr" /><i class="bl" /><i class="br" /></div>
      <div class="face f5">
        <i class="tl" /><i class="tr" /><i class="c" /><i class="bl" /><i class="br" />
      </div>
      <div class="face f6">
        <i class="tl" /><i class="tr" /><i class="ml" /><i class="mr" /><i class="bl" /><i
          class="br"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.dice-stage {
  width: 96px;
  height: 96px;
  margin: 0 auto 4px;
  perspective: 700px;
  display: grid;
  place-items: center;
}

.cube {
  width: 58px;
  height: 58px;
  position: relative;
  transform-style: preserve-3d;
  transition: transform 0.5s ease;
}

.cube.rolling {
  animation: tumble 0.95s cubic-bezier(0.2, 0.65, 0.25, 1);
}

@keyframes tumble {
  0% {
    transform: rotateX(12deg) rotateY(-20deg) rotateZ(0deg) translateY(0);
  }
  30% {
    transform: rotateX(280deg) rotateY(160deg) rotateZ(40deg) translateY(-18px);
  }
  65% {
    transform: rotateX(520deg) rotateY(380deg) rotateZ(120deg) translateY(-8px);
  }
  100% {
    transform: rotateX(720deg) rotateY(540deg) rotateZ(200deg) translateY(0);
  }
}

.face {
  position: absolute;
  inset: 0;
  background: linear-gradient(145deg, #ffffff 0%, #f8fafc 50%, #e2e8f0 100%);
  border: 1px solid #cbd5e1;
  border-radius: 11px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    inset 0 -2px 6px rgba(15, 23, 42, 0.06);
  backface-visibility: hidden;
}

.face i {
  position: absolute;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #64748b, #0f172a 72%);
  box-shadow: 0 1px 1px rgba(0, 0, 0, 0.28);
  display: block;
}

.face i.hidden {
  display: none;
}

.tl {
  top: 10px;
  left: 10px;
}
.tr {
  top: 10px;
  right: 10px;
}
.ml {
  top: 24px;
  left: 10px;
}
.mr {
  top: 24px;
  right: 10px;
}
.bl {
  bottom: 10px;
  left: 10px;
}
.br {
  bottom: 10px;
  right: 10px;
}
.c {
  top: 24px;
  left: 24px;
}

.f1 {
  transform: translateZ(29px);
}
.f2 {
  transform: rotateY(90deg) translateZ(29px);
}
.f3 {
  transform: rotateY(180deg) translateZ(29px);
}
.f4 {
  transform: rotateY(-90deg) translateZ(29px);
}
.f5 {
  transform: rotateX(90deg) translateZ(29px);
}
.f6 {
  transform: rotateX(-90deg) translateZ(29px);
}

.dice-stage.rolling {
  filter: drop-shadow(0 10px 14px rgba(15, 23, 42, 0.28));
}
</style>
