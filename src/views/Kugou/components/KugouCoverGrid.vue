<!-- 酷狗封面卡片网格 -->
<template>
  <div class="kugou-cover-grid">
    <div v-if="loading && items.length === 0" class="loading">
      <n-spin size="large" />
    </div>
    <n-grid v-else :x-gap="16" :y-gap="20" cols="2 s:3 m:4 l:4 xl:5 2xl:6" responsive="screen">
      <n-grid-item v-for="item in items" :key="item.id" @click="emit('select', item)">
        <div class="card">
          <div class="cover">
            <n-image
              :src="item.cover || item.avatar || fallback"
              :alt="item.name"
              class="cover-img"
              object-fit="cover"
              lazy
              preview-disabled
            />
            <div v-if="type === 'playlist' || type === 'rank'" class="play-count">
              <SvgIcon name="Play" :size="14" />
              <span>{{ formatNumber(item.playCount || 0) }}</span>
            </div>
          </div>
          <n-text class="name text-hidden" :title="item.name">{{ item.name }}</n-text>
          <n-text v-if="subtitle(item)" class="sub text-hidden" depth="3">
            {{ subtitle(item) }}
          </n-text>
        </div>
      </n-grid-item>
    </n-grid>
  </div>
</template>

<script setup lang="ts">
import { formatNumber } from "@/utils/helper";
import type { KugouCardItem } from "@/types/kugou";

const props = withDefaults(
  defineProps<{
    type: "playlist" | "artist" | "album" | "rank";
    items: KugouCardItem[];
    loading?: boolean;
  }>(),
  {
    loading: false,
  },
);

const emit = defineEmits<{
  select: [item: KugouCardItem];
}>();

const fallback = "/images/album.jpg?asset";

/** 副标题 */
const subtitle = (item: KugouCardItem): string => {
  switch (props.type) {
    case "playlist":
      return [item.creator, item.songCount ? `${item.songCount} 首` : ""]
        .filter(Boolean)
        .join(" · ");
    case "artist":
      return `${formatNumber(item.fansCount || 0)} 粉丝`;
    case "album":
      return [item.artist, item.publishTime].filter(Boolean).join(" · ");
    case "rank":
      return `${formatNumber(item.playCount || 0)} 次播放`;
    default:
      return "";
  }
};
</script>

<style scoped lang="scss">
.kugou-cover-grid {
  .loading {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 60px 0;
  }
  .card {
    cursor: pointer;
    .cover {
      position: relative;
      overflow: hidden;
      border-radius: 8px;
      aspect-ratio: 1;
      background-color: var(--n-color-embedded);
      transition: transform 0.3s;
      &:hover {
        transform: translateY(-4px);
      }
      .cover-img {
        width: 100%;
        height: 100%;
      }
      .play-count {
        position: absolute;
        top: 6px;
        right: 8px;
        display: flex;
        align-items: center;
        gap: 2px;
        color: #fff;
        font-size: 12px;
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
      }
    }
    .name {
      display: block;
      margin-top: 8px;
      font-size: 14px;
      font-weight: 500;
    }
    .sub {
      display: block;
      margin-top: 2px;
      font-size: 12px;
    }
  }
}
</style>
