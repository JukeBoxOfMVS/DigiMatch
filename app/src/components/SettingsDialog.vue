<template>
  <q-dialog :model-value="modelValue" @update:model-value="emit('update:modelValue', $event)">
    <q-card style="min-width: 320px; max-width: 90vw">
      <q-tabs v-model="tab" dense class="text-primary" align="left">
        <q-tab name="rules" label="Правила" />
      </q-tabs>
      <q-separator />

      <q-tab-panels v-model="tab">
        <!-- Вкладка «Правила» (UI-2); вкладка «Интерфейс» появится на этапе 4 -->
        <q-tab-panel name="rules" class="q-gutter-md">
          <!-- BR-8: во время партии настройки правил только для чтения -->
          <q-banner v-if="locked" dense rounded class="bg-grey-3">
            Идёт партия: настройки правил видны, но заблокированы до её завершения.
          </q-banner>

          <q-select
            :model-value="'Настраиваемый'"
            :options="['Настраиваемый']"
            label="Профиль правил"
            outlined
            dense
            :disable="locked"
            hint="Предустановленные профили появятся позже"
          />

          <q-select
            :model-value="rules.layout"
            :options="[{ label: 'Классическая «1–19»', value: 'classic-1-19' }]"
            label="Начальная раскладка"
            outlined
            dense
            emit-value
            map-options
            disable
            hint="В MVP доступна только классическая раскладка"
          />

          <q-toggle
            :model-value="rules.diagonalAdjacency"
            label="Диагональное соседство"
            :disable="locked"
            @update:model-value="update({ diagonalAdjacency: $event })"
          />

          <div>
            <div class="text-caption text-grey-8 q-mb-xs">Режим дописывания</div>
            <q-option-group
              :model-value="rules.refillMode"
              :options="[
                { label: 'Автоматически, когда ходов нет', value: 'auto' },
                { label: 'Вручную, кнопкой «Дописать»', value: 'manual' },
              ]"
              :disable="locked"
              @update:model-value="update({ refillMode: $event })"
            />
          </div>

          <q-toggle
            :model-value="rules.refillLimit !== null"
            label="Лимит дописываний"
            :disable="locked"
            @update:model-value="update({ refillLimit: $event ? DEFAULT_LIMIT : null })"
          />
          <q-input
            v-if="rules.refillLimit !== null"
            :model-value="rules.refillLimit"
            type="number"
            label="Число дописываний"
            outlined
            dense
            :min="0"
            :disable="locked"
            @update:model-value="update({ refillLimit: toLimit($event) })"
          />
        </q-tab-panel>
      </q-tab-panels>

      <q-card-actions align="right">
        <q-btn v-close-popup flat color="primary" label="Закрыть" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

import type { RulesConfig } from '@/core';
import { useGameStore } from '@/stores/game';
import { useSettingsStore } from '@/stores/settings';

defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>();

/** Значение лимита по умолчанию при включении (N задаёт игрок — BR-OPT-4). */
const DEFAULT_LIMIT = 3;

const settings = useSettingsStore();
const gameStore = useGameStore();

const tab = ref('rules');
const rules = computed(() => settings.rules);
const locked = computed(() => gameStore.rulesLocked); // BR-8

function update(patch: Partial<RulesConfig>) {
  settings.updateRules(patch);
  // не начатая партия пересоздаётся с новыми правилами (US-005)
  gameStore.syncRules();
}

function toLimit(value: string | number | null): number {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}
</script>
