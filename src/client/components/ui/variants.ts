type VariantValue = string | boolean | undefined;

interface VariantConfig {
  base: string;
  variants: Record<string, Record<string, string>>;
  defaults?: Record<string, VariantValue>;
}

export function variants(config: VariantConfig): (props?: Record<string, VariantValue>) => string {
  const groups = Object.entries(config.variants);
  return (props = {}) => {
    let classes = config.base;
    for (const [group, options] of groups) {
      const value = props[group] ?? config.defaults?.[group];
      const option = value === undefined ? undefined : options[String(value)];
      if (option) classes += ` ${option}`;
    }
    return classes;
  };
}
