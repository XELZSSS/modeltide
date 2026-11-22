import { useEffect, useMemo } from "react";
import { assertPayloadShape } from "@/client/api/decode/payload";

export function useMalformedGuard(malformed: boolean | (() => boolean), label: string | (() => string)): void {
  const labelOf = useMemo(() => (typeof label === "string" ? () => label : label), [label]);
  const isMalformed = typeof malformed === "function" ? malformed() : malformed;
  useEffect(() => {
    assertPayloadShape(isMalformed, labelOf());
  }, [isMalformed, labelOf]);
}
