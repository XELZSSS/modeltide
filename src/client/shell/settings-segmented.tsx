import SegmentedGroup from "@/client/components/ui/segmented-group";
import TabButton from "@/client/components/navigation/tab-button";
import { useRovingRadio } from "@/client/components/navigation/tabs";

interface SettingsSegmentedProps {
  value: string;
  options: { value: string; label: string }[];
  label?: string;
  idPrefix: string;
  onChange: (value: string) => void;
}

export default function SettingsSegmented({ value, options, label, idPrefix, onChange }: SettingsSegmentedProps) {
  const { tabIndexFor, onKeydown } = useRovingRadio({
    items: () => options.map((option) => option.value),
    activeId: () => value,
    elementId: (id) => `setting-${idPrefix}-${id}`,
    select: onChange,
  });

  return (
    <SegmentedGroup
      role="radiogroup"
      aria-label={label}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={onKeydown}
    >
      {options.map((option) => (
        <TabButton
          key={option.value}
          role="radio"
          size="sm"
          active={value === option.value}
          id={`setting-${idPrefix}-${option.value}`}
          tabIndex={tabIndexFor(option.value)}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </TabButton>
      ))}
    </SegmentedGroup>
  );
}
