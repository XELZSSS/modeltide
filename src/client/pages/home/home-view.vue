<script setup lang="ts">
import PageContainer from "@/client/components/layout/page-container.vue";
import SuspenseQuery from "@/client/router/suspense-query.vue";
import HomeContent from "./home-content.vue";
</script>

<template>
  <PageContainer>
    <SuspenseQuery>
      <div class="ui-anim-swap"><HomeContent /></div>
    </SuspenseQuery>
  </PageContainer>
</template>
