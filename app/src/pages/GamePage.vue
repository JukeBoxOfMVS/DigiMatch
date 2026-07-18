<template>
  <q-page class="column items-center q-pa-md q-gutter-md">
    <div class="row items-center q-gutter-sm">
      <q-btn color="primary" label="Новая партия" @click="onNewGame" />
      <!-- BR-OPT-3: кнопка «Дописать» видна только в ручном режиме -->
      <q-btn
        v-if="store.game.rules.refillMode === 'manual'"
        outline
        color="primary"
        label="Дописать"
        :disable="!store.refillAvailable"
        @click="store.manualRefill()"
      />
      <q-btn round flat icon="settings" aria-label="Настройки" @click="settingsOpen = true" />
    </div>

    <!-- BR-OPT-4: счётчик дописываний при включённом лимите -->
    <q-chip v-if="store.game.rules.refillLimit !== null" outline square>
      Дописываний: {{ store.game.refillsUsed }} из {{ store.game.rules.refillLimit }}
    </q-chip>

    <game-board
      :cells="store.cells"
      :width="store.width"
      :selected="store.selected"
      @tap="store.tapCell"
    />

    <!-- BR-9: вырожденный тупик — предложение завершить партию -->
    <q-banner v-if="store.deadEnd" rounded class="bg-warning text-dark">
      Ходов больше нет: оставшиеся цифры не образуют ни одной пары, дописывание не поможет.
      <template #action>
        <q-btn flat color="dark" label="Завершить партию" @click="store.acceptDeadEnd()" />
      </template>
    </q-banner>

    <!-- Исход партии: BR-5 «решена» / BR-7, BR-9 «не решена» -->
    <q-dialog :model-value="store.isFinished" persistent>
      <q-card>
        <q-card-section class="text-h6">
          {{ store.status === 'solved' ? 'Партия решена!' : 'Партия не решена' }}
        </q-card-section>
        <q-card-section v-if="store.status === 'unsolved'">
          Можно повторить ту же начальную раскладку и поискать другую последовательность ходов.
        </q-card-section>
        <q-card-actions align="right">
          <q-btn
            flat
            color="primary"
            :label="store.status === 'solved' ? 'Новая партия' : 'Повторить раскладку'"
            @click="store.newGame()"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- US-001: предупреждение о безвозвратной потере незавершённой партии (OQ-10) -->
    <q-dialog v-model="confirmNew">
      <q-card>
        <q-card-section class="text-h6">Начать новую партию?</q-card-section>
        <q-card-section>Текущая партия будет безвозвратно потеряна.</q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat label="Отмена" />
          <q-btn
            v-close-popup
            flat
            color="negative"
            label="Начать новую"
            @click="store.newGame()"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- US-005: настройки правил (вкладка «Интерфейс» — этап 4) -->
    <settings-dialog v-model="settingsOpen" />
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

import GameBoard from '@/components/GameBoard.vue';
import SettingsDialog from '@/components/SettingsDialog.vue';
import { useGameStore } from '@/stores/game';

const store = useGameStore();
const confirmNew = ref(false);
const settingsOpen = ref(false);

/** Партию с хотя бы одним ходом есть смысл защищать предупреждением (US-001). */
const gameInProgress = computed(() => store.status === 'playing' && store.game.moves > 0);

function onNewGame() {
  if (gameInProgress.value) {
    confirmNew.value = true;
  } else {
    store.newGame();
  }
}
</script>
