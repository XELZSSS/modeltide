<script setup lang="ts">
import { computed } from "vue";
import { cva } from "class-variance-authority";
import { cn } from "@/client/utils/cn";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";

const tabButtonVariants = cva(
  `relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap ui-motion ${FOCUS_RING} disabled:pointer-events-none disabled:opacity-50`,
  {
    variants: {
      active: {
        true: "bg-background text-text-primary shadow-xs",
        false: "text-text-secondary hoverable:hover:bg-background/60 hoverable:hover:text-text-primary",
      },
      size: {
        sm: "h-10 px-3 ui-label md:h-7 md:px-2.5",
        md: "h-10 px-3.5 ui-label md:h-8 md:px-3",
      },
    },
  },
);

const props = withDefaults(
  defineProps<{
    active?: boolean;
    size?: "sm" | "md";
    id?: string;
    tabIndex?: number;
    ariaControls?: string;
    role?: "tab" | "radio";
    class?: string;
  }>(),
  { active: false, size: "md", role: "tab" },
);

const emit = defineEmits<{ click: []; intent: [active: boolean] }>();

const classes = computed(() => cn(tabButtonVariants({ active: props.active, size: props.size }), props.class));
const ariaChecked = computed(() =>
  props.role === "tab" ? { "aria-selected": props.active } : { "aria-checked": props.active },
);
function tabIndexOf(): number {
  if (props.tabIndex !== undefined) return props.tabIndex;
  if (props.role !== "tab") return 0;
  return props.active ? 0 : -1;
}
const tabindex = computed(tabIndexOf);
</script>

<template>
  <button
    type="button"
    :role="role"
    :id="id"
    :aria-controls="ariaControls"
    v-bind="ariaChecked"
    :tabindex="tabindex"
    :class="classes"
    @mouseenter="emit('intent', true)"
    @mouseleave="emit('intent', false)"
    @focus="emit('intent', true)"
    @blur="emit('intent', false)"
    @touchstart.passive="emit('intent', true)"
    @click="emit('click')"
  >
    <slot />
  </button>
</template>
