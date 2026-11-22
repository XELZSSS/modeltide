import { onBeforeUnmount, onMounted, onUpdated, ref, watch, type Ref } from "vue";

const EDGE_EPSILON_PX = 1;

export function useOverflowShadow(el: Readonly<Ref<HTMLElement | null>>) {
  const moreBelow = ref(false);

  function measure(): void {
    const node = el.value;
    if (node === null) return;
    moreBelow.value = node.scrollTop + node.clientHeight < node.scrollHeight - EDGE_EPSILON_PX;
  }

  watch(el, (node) => {
    if (node === null) {
      moreBelow.value = false;
      return;
    }
    measure();
  });
  onMounted(() => {
    measure();
    window.addEventListener("resize", measure);
  });
  onUpdated(measure);
  onBeforeUnmount(() => window.removeEventListener("resize", measure));

  return { moreBelow, measure };
}
