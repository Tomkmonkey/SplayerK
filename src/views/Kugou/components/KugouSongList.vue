<!-- 酷狗歌曲列表 -->
<template>
  <div ref="wrapperRef" class="kugou-song-list">
    <SongList
      :data="data"
      :loading="loading"
      :height="listHeight"
      :load-more="loadMore"
      disabled-sort
      double-click-action="all"
      @reach-bottom="emit('reachBottom')"
    />
  </div>
</template>

<script setup lang="ts">
import type { SongType } from "@/types/main";
import SongList from "@/components/List/SongList.vue";

withDefaults(
  defineProps<{
    data: SongType[];
    loading?: boolean;
    loadMore?: boolean;
  }>(),
  {
    loading: false,
    loadMore: false,
  },
);

const emit = defineEmits<{
  reachBottom: [];
}>();

const wrapperRef = ref<HTMLElement | null>(null);
const { height } = useElementSize(wrapperRef);
const listHeight = computed(() => Math.max(height.value, 200));
</script>

<style scoped lang="scss">
.kugou-song-list {
  height: 100%;
  min-height: 200px;
}
</style>
