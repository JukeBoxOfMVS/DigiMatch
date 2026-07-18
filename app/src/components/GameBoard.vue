<template>
  <div class="game-board" :style="{ gridTemplateColumns: `repeat(${width}, 1fr)` }">
    <button
      v-for="(cell, i) in cells"
      :key="i"
      type="button"
      class="game-cell"
      :class="{ 'game-cell--crossed': cell.crossed, 'game-cell--selected': i === selected }"
      :disabled="cell.crossed"
      @click="emit('tap', i)"
    >
      {{ cell.digit }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type { Cell } from '@/core';

defineProps<{
  cells: Cell[];
  width: number;
  selected: number | null;
}>();

const emit = defineEmits<{ (e: 'tap', index: number): void }>();
</script>

<style scoped lang="scss">
.game-board {
  display: grid;
  gap: 4px;
  width: 100%;
  max-width: 420px;
}

.game-cell {
  aspect-ratio: 1;
  font-size: 1.25rem;
  border: 1px solid $grey-5;
  border-radius: 4px;
  background: $grey-1;
  color: $grey-10;
  cursor: pointer;

  &--crossed {
    color: $grey-5;
    text-decoration: line-through;
    background: transparent;
    cursor: default;
  }

  &--selected {
    background: $primary;
    border-color: $primary;
    color: #fff;
  }
}
</style>
