import { defineStore } from 'pinia';

import { defaultRules, type RulesConfig } from '@/core';
import { loadRules, saveRules } from '@/storage/persist';

/**
 * Настройки правил активного профиля (BR-OPT-1…4). Профиль пока один —
 * «Настраиваемый» (UI-4); предустановленные профили появятся после
 * закрытия остатка OQ-9 (этап 6 плана MVP).
 */
export const useSettingsStore = defineStore('settings', {
  state: () => ({
    rules: loadRules() ?? defaultRules(),
  }),

  actions: {
    updateRules(patch: Partial<RulesConfig>) {
      this.rules = { ...this.rules, ...patch };
      saveRules(this.rules);
    },
  },
});
