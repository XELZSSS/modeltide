import { watch } from "vue";
import { assertPayloadShape } from "@/client/api/decode/payload";

export function useMalformedGuard(malformed: () => boolean, label: string | (() => string)): void {
  const labelOf = typeof label === "string" ? () => label : label;
  watch(malformed, (value) => assertPayloadShape(value, labelOf()), { immediate: true });
}
