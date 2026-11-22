<script setup lang="ts">
import NotFound from "./not-found.vue";

const props = defineProps<{ partial: boolean }>();
</script>

<template>
  <NotFound
    heading-key="modelNotFoundTitle"
    :body-key="props.partial ? 'modelNotFoundPartial' : 'modelNotFound'"
    :code="null"
  />
</template>
