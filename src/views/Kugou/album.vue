<!-- 酷狗专辑详情 -->
<template>
  <div class="kugou-album">
    <div class="album-header">
      <n-image
        :src="album?.cover || fallback"
        :alt="album?.name || '酷狗专辑'"
        class="cover"
        object-fit="cover"
        preview-disabled
      />
      <div class="info">
        <n-text class="name">{{ album?.name || "酷狗专辑" }}</n-text>
        <n-text class="meta" depth="3">
          <span v-if="album?.artist">{{ album.artist }}</span>
          <span v-if="album?.publishTime"> · {{ album.publishTime }}</span>
          <span v-if="songs.length"> · {{ songs.length }} 首</span>
        </n-text>
        <n-text v-if="album?.description" class="intro" depth="3">
          {{ album.description }}
        </n-text>
        <n-flex class="actions" :size="8">
          <n-button
            type="primary"
            strong
            secondary
            round
            :disabled="songs.length === 0"
            v-debounce="playAll"
          >
            <template #icon>
              <SvgIcon name="Play" />
            </template>
            播放全部
          </n-button>
          <n-button quaternary round :loading="loading" @click="loadData">
            <template #icon>
              <SvgIcon name="Refresh" />
            </template>
            刷新
          </n-button>
        </n-flex>
      </div>
    </div>

    <div class="song-list-wrap">
      <KugouSongList
        v-if="songs.length > 0 || loading"
        :data="songs"
        :loading="loading"
        :load-more="hasMore"
        @reach-bottom="loadMore"
      />
      <n-empty v-else description="暂无歌曲" class="empty" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { kugouAlbumDetail, kugouAlbumSongs } from "@/api/kugou";
import { useListActions } from "@/composables/List/useListActions";
import { formatKugouAlbum, formatKugouSongs } from "@/utils/kugouFormat";
import type { KugouAlbum } from "@/types/kugou";
import type { SongType } from "@/types/main";
import KugouSongList from "@/views/Kugou/components/KugouSongList.vue";

const route = useRoute();
const { playAllSongs } = useListActions();

const fallback = "/images/album.jpg?asset";
// 酷狗专辑歌曲接口限制 pagesize，过大返回 invalid param
const pagesize = 30;

const albumId = computed(() => String(route.query.id || ""));
const album = ref<KugouAlbum | null>(null);
const songs = ref<SongType[]>([]);
const loading = ref(false);
const page = ref(1);
const total = ref(0);
const hasMore = ref(false);

/**
 * 加载专辑数据
 */
const loadData = async () => {
  if (!albumId.value) return;
  loading.value = true;
  page.value = 1;
  try {
    const [detailRes, songsRes] = await Promise.allSettled([
      kugouAlbumDetail(albumId.value),
      kugouAlbumSongs(albumId.value, 1, pagesize),
    ]);
    if (detailRes.status === "fulfilled") {
      album.value = formatKugouAlbum(detailRes.value?.data?.[0] || {}) || null;
    }
    if (songsRes.status === "fulfilled") {
      songs.value = formatKugouSongs(songsRes.value?.data?.songs || []);
      total.value = Number(songsRes.value?.data?.total || songs.value.length);
      hasMore.value = songs.value.length >= pagesize && page.value * pagesize < total.value;
    }
  } catch (error) {
    console.error("[KuGou] 加载专辑失败：", error);
    window.$message.error("加载酷狗专辑失败");
  } finally {
    loading.value = false;
  }
};

/**
 * 加载更多
 */
const loadMore = async () => {
  if (!hasMore.value || loading.value) return;
  loading.value = true;
  page.value += 1;
  try {
    const res = await kugouAlbumSongs(albumId.value, page.value, pagesize);
    songs.value = [...songs.value, ...formatKugouSongs(res?.data?.songs || [])];
    hasMore.value = page.value * pagesize < total.value;
  } catch (error) {
    console.error("[KuGou] 加载更多专辑歌曲失败：", error);
  } finally {
    loading.value = false;
  }
};

/**
 * 播放全部
 */
const playAll = () => {
  playAllSongs(songs.value);
};

watch(albumId, loadData, { immediate: true });
</script>

<style scoped lang="scss">
.kugou-album {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0 24px 16px;
  overflow: hidden;
  .album-header {
    display: flex;
    gap: 24px;
    padding: 12px 0 20px;
    .cover {
      flex-shrink: 0;
      width: 180px;
      height: 180px;
      border-radius: 12px;
      overflow: hidden;
      background-color: var(--n-color-embedded);
    }
    .info {
      display: flex;
      flex-direction: column;
      min-width: 0;
      padding-top: 4px;
      .name {
        font-size: 26px;
        font-weight: 600;
      }
      .meta {
        margin-top: 8px;
        font-size: 13px;
      }
      .intro {
        margin-top: 8px;
        font-size: 13px;
        line-height: 1.6;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .actions {
        margin-top: 16px;
      }
    }
  }
  .song-list-wrap {
    flex: 1;
    min-height: 0;
    .empty {
      margin-top: 60px;
    }
  }
}

@media (max-width: 720px) {
  .kugou-album {
    padding: 0 16px 12px;
    .album-header {
      gap: 14px;
      .cover {
        width: 110px;
        height: 110px;
      }
      .info .name {
        font-size: 20px;
      }
    }
  }
}
</style>
