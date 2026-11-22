<script setup lang="ts">
import { useMalformedGuard } from "@/client/hooks/use-malformed-guard";
import PartialNotice from "@/client/components/feedback/partial-notice.vue";
import EmptyState from "@/client/components/feedback/empty-state.vue";
import { useTranslation } from "@/client/i18n";
import type { ApiDomain } from "@/shared/config/api";

interface TabState {
  items: readonly unknown[];
  partial: boolean;
  malformed: boolean;
}

const props = defineProps<{
  state: TabState;
  domain: ApiDomain;
}>();

useMalformedGuard(
  () => props.state.malformed,
  () => props.domain,
);

const { t } = useTranslation();
</script>

<template>
  <PartialNotice v-if="props.state.partial" />
  <template v-if="props.state.items.length === 0">
    <EmptyState
      variant="plain"
      class="min-h-[50vh]"
      :message="t(props.domain === 'artificialIndex' ? 'noRankingsData' : 'noData')"
    />
  </template>
  <slot v-else />
</template>
