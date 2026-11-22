import NotFound from "@/client/components/feedback/not-found";

export default function ModelMiss({ partial }: { partial: boolean }) {
  return (
    <NotFound
      headingKey="modelNotFoundTitle"
      bodyKey={partial ? "modelNotFoundPartial" : "modelNotFound"}
      code={null}
    />
  );
}
