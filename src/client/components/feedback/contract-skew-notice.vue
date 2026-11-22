<script setup lang="ts">
import { contractSkew } from "@/client/api/transport/client";
import { useTranslation } from "@/client/i18n";
import Notice from "@/client/components/feedback/notice.vue";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";

const { t } = useTranslation();

function reload(): void {
  window.location.reload();
}
</script>

<template>
  <Notice v-if="contractSkew">
    <span>{{ t("contractSkewNotice") }}</span>
    <button
      type="button"
      :class="`ml-1 inline-flex min-h-10 shrink-0 items-center px-1 font-medium text-text-primary underline-offset-2 ui-motion md:min-h-9 ${FOCUS_RING} hoverable:hover:underline`"
      @click="reload"
    >
      {{ t("reloadAction") }}
    </button>
  </Notice>
</template>
