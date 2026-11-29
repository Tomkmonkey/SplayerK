<!-- 酷狗歌单/排行榜详情 -->
<template>
  <div class="kugou-playlist">
    <div class="playlist-header">
      <n-image
        :src="detail?.cover || fallback"
        :alt="detail?.name || '酷狗歌单'"
        class="cover"
        object-fit="cover"
        preview-disabled
      >
        <template #placeholder>
          <div class="cover-placeholder" />
        </template>
      </n-image>
      <div class="info">
        <n-text class="name">{{ detail?.name || pageTitle }}</n-text>
        <n-text class="meta" depth="3">
          {{ detail?.creator || (isRank ? "酷狗音乐" : "酷狗歌单") }}
          <span v-if="detail?.count"> · {{ detail.count }} 首</span>
          <span v-else-if="songs.length"> · {{ songs.length }} 首</span>
        </n-text>
        <n-text v-if="detail?.description" class="desc" depth="3">
          {{ detail.description }}
        </n-text>
        <n-flex class="actions" align="center" :size="8">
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
          <n-button quaternary round :loading="loading" @click="loadSongs(true)">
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
      <n-empty v-else :description="loading ? '加载中...' : '暂无歌曲'" class="empty" />
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  kugouPlaylistDetail,
  kugouPlaylistTracks,
  kugouPlaylistTracksNew,
  kugouRankSongs,
} from "@/api/kugou";
import { useKugouStore } from "@/stores";
import { useListActions } from "@/composables/List/useListActions";
import { formatKugouPlaylist, formatKugouSongs } from "@/utils/kugouFormat";
import type { KugouPlaylist } from "@/types/kugou";
import type { SongType } from "@/types/main";
import KugouSongList from "@/views/Kugou/components/KugouSongList.vue";

const route = useRoute();
const kugouStore = useKugouStore();
const { playAllSongs } = useListActions();

const fallback = "/images/album.jpg?asset";
const pagesize = 100;

const playlistId = computed(() => String(route.query.id || ""));
const playlistType = computed(() => String(route.query.type || "playlist"));
const isRank = computed(() => playlistType.value === "rank");
const isUserPlaylist = computed(() => playlistId.value.startsWith("user_"));

const detail = ref<KugouPlaylist | null>(null);
const songs = ref<SongType[]>([]);
const loading = ref(false);
const page = ref(1);
const total = ref(0);
const hasMore = ref(false);

// 页面标题
const pageTitle = computed(() => {
  if (isRank.value) return String(route.query.name || "排行榜");
  if (detail.value?.name) return detail.value.name;
  return isUserPlaylist.value ? "我的酷狗歌单" : "酷狗歌单";
});

/**
 * 加载歌单信息
 */
const loadDetail = async () => {
  if (isRank.value) {
    detail.value = {
      id: playlistId.value,
      name: String(route.query.name || "排行榜"),
      cover: String(route.query.cover || fallback),
      description: "酷狗排行榜",
      creator: "酷狗音乐",
    };
    return;
  }
  if (isUserPlaylist.value) {
    const local = kugouStore.userPlaylists.find((playlist) => playlist.id === playlistId.value);
    detail.value = local || {
      id: playlistId.value,
      name: "我的酷狗歌单",
      cover: fallback,
      creator: kugouStore.user?.nickname || "酷狗用户",
    };
    return;
  }
  try {
    const res = await kugouPlaylistDetail(playlistId.value);
    detail.value = formatKugouPlaylist(res?.data?.[0] || {}) || null;
  } catch (error) {
    console.error("[KuGou] 获取歌单信息失败：", error);
    window.$message.error("获取酷狗歌单信息失败");
  }
};

/**
 * 加载歌曲
 */
const loadSongs = async (reset: boolean = false) => {
  if (!playlistId.value) return;
  if (reset) {
    page.value = 1;
    total.value = 0;
    hasMore.value = false;
    if (songs.value.length === 0) await loadDetail();
  }
  loading.value = true;
  try {
    let list: any[] = [];
    let count = 0;
    if (isRank.value) {
      const res = await kugouRankSongs(playlistId.value, page.value, pagesize);
      list = res?.data?.songlist || [];
      count = Number(res?.data?.total || 0);
    } else if (isUserPlaylist.value) {
      const listid = playlistId.value.replace(/^user_/, "");
      const res = await kugouPlaylistTracksNew(listid, page.value, pagesize);
      list = res?.data?.songs || [];
      count = Number(res?.data?.count || 0);
    } else {
      const res = await kugouPlaylistTracks(playlistId.value, page.value, pagesize);
      list = res?.data?.songs || [];
      count = Number(res?.data?.count || 0);
    }
    total.value = count;
    const result = formatKugouSongs(list);
    songs.value = reset ? result : [...songs.value, ...result];
    hasMore.value = list.length >= pagesize && (count === 0 || page.value * pagesize < count);
    if (!detail.value && songs.value.length > 0) {
      detail.value = {
        id: playlistId.value,
        name: pageTitle.value,
        cover: songs.value[0].cover || fallback,
        count: count || songs.value.length,
      };
    }
  } catch (error) {
    console.error("[KuGou] 获取歌单歌曲失败：", error);
    window.$message.error("获取酷狗歌曲失败");
  } finally {
    loading.value = false;
  }
};

/**
 * 加载更多
 */
const loadMore = () => {
  if (!hasMore.value || loading.value) return;
  page.value += 1;
  loadSongs(false);
};

/**
 * 播放全部
 */
const playAll = () => {
  playAllSongs(songs.value);
};

// 路由变化时重新加载
watch(
  () => [playlistId.value, playlistType.value],
  () => {
    detail.value = null;
    songs.value = [];
    loadSongs(true);
  },
  { immediate: true },
);
</script>

<style scoped lang="scss">
.kugou-playlist {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0 24px 16px;
  overflow: hidden;
  .playlist-header {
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
      .cover-placeholder {
        width: 100%;
        height: 100%;
      }
    }
    .info {
      display: flex;
      flex-direction: column;
      min-width: 0;
      padding-top: 4px;
      .name {
        font-size: 26px;
        font-weight: 600;
        line-height: 1.3;
      }
      .meta {
        margin-top: 8px;
        font-size: 13px;
      }
      .desc {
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
  .kugou-playlist {
    padding: 0 16px 12px;
    .playlist-header {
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
