<!-- 酷狗歌手详情 -->
<template>
  <div class="kugou-artist">
    <div class="artist-header">
      <n-image
        :src="artist?.avatar || fallback"
        :alt="artist?.name || '酷狗歌手'"
        class="avatar"
        object-fit="cover"
        preview-disabled
      />
      <div class="info">
        <n-text class="name">{{ artist?.name || "酷狗歌手" }}</n-text>
        <n-text class="meta" depth="3">
          {{ formatNumber(artist?.fansCount || 0) }} 粉丝
          <span v-if="artist?.songCount"> · {{ artist.songCount }} 首歌曲</span>
          <span v-if="artist?.albumCount"> · {{ artist.albumCount }} 张专辑</span>
        </n-text>
        <n-text v-if="artist?.intro" class="intro" depth="3">{{ artist.intro }}</n-text>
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

    <n-tabs v-model:value="tab" class="tabs" type="segment">
      <n-tab name="songs">单曲</n-tab>
      <n-tab name="albums">专辑</n-tab>
    </n-tabs>

    <div :class="['artist-content', tab === 'songs' ? 'is-songs' : 'is-grid']">
      <template v-if="tab === 'songs'">
        <KugouSongList
          v-if="songs.length > 0 || loading"
          :data="songs"
          :loading="loading"
          :load-more="hasMore"
          @reach-bottom="loadMoreSongs"
        />
        <n-empty v-else description="暂无歌曲" class="empty" />
      </template>
      <template v-else>
        <KugouCoverGrid type="album" :items="albumCards" :loading="loading" @select="openAlbum" />
        <n-empty v-if="!loading && albumCards.length === 0" description="暂无专辑" class="empty" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { kugouArtistAlbums, kugouArtistDetail, kugouArtistSongs } from "@/api/kugou";
import { useListActions } from "@/composables/List/useListActions";
import { formatKugouAlbum, formatKugouArtist, formatKugouSongs } from "@/utils/kugouFormat";
import { formatNumber } from "@/utils/helper";
import type { KugouAlbum, KugouArtist, KugouCardItem } from "@/types/kugou";
import type { SongType } from "@/types/main";
import KugouCoverGrid from "@/views/Kugou/components/KugouCoverGrid.vue";
import KugouSongList from "@/views/Kugou/components/KugouSongList.vue";

const route = useRoute();
const router = useRouter();
const { playAllSongs } = useListActions();

const fallback = "/images/artist.jpg?asset";
const pagesize = 100;

const artistId = computed(() => String(route.query.id || ""));
const artist = ref<KugouArtist | null>(null);
const songs = ref<SongType[]>([]);
const albums = ref<KugouAlbum[]>([]);
const loading = ref(false);
const tab = ref<"songs" | "albums">("songs");
const page = ref(1);
const total = ref(0);
const hasMore = ref(false);

// 专辑卡片
const albumCards = computed<KugouCardItem[]>(() =>
  albums.value.map((album) => ({
    id: album.id,
    name: album.name,
    cover: album.cover,
    artist: album.artist || artist.value?.name,
    publishTime: album.publishTime,
  })),
);

/**
 * 加载数据
 */
const loadData = async () => {
  if (!artistId.value) return;
  loading.value = true;
  page.value = 1;
  try {
    const [detailRes, songsRes, albumsRes] = await Promise.allSettled([
      kugouArtistDetail(artistId.value),
      kugouArtistSongs(artistId.value, 1, pagesize, "hot"),
      kugouArtistAlbums(artistId.value, 1, 30, "new"),
    ]);
    if (detailRes.status === "fulfilled") {
      artist.value = formatKugouArtist(detailRes.value?.data || {}) || null;
    }
    if (songsRes.status === "fulfilled") {
      songs.value = formatKugouSongs(songsRes.value?.data || []);
      total.value = Number(songsRes.value?.total || 0);
      hasMore.value = songs.value.length >= pagesize && page.value * pagesize < total.value;
    }
    if (albumsRes.status === "fulfilled") {
      albums.value = (albumsRes.value?.data || [])
        .map((item: any) => formatKugouAlbum(item))
        .filter((album: KugouAlbum | undefined): album is KugouAlbum => Boolean(album));
    }
  } catch (error) {
    console.error("[KuGou] 加载歌手信息失败：", error);
    window.$message.error("加载酷狗歌手信息失败");
  } finally {
    loading.value = false;
  }
};

/**
 * 加载更多歌曲
 */
const loadMoreSongs = async () => {
  if (!hasMore.value || loading.value) return;
  loading.value = true;
  page.value += 1;
  try {
    const res = await kugouArtistSongs(artistId.value, page.value, pagesize, "hot");
    songs.value = [...songs.value, ...formatKugouSongs(res?.data || [])];
    hasMore.value = page.value * pagesize < total.value;
  } catch (error) {
    console.error("[KuGou] 加载更多歌手歌曲失败：", error);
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

/**
 * 打开专辑
 */
const openAlbum = (item: KugouCardItem) => {
  router.push({ name: "kugou-album", query: { id: item.id } });
};

watch(artistId, loadData, { immediate: true });
</script>

<style scoped lang="scss">
.kugou-artist {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0 24px 16px;
  overflow: hidden;
  .artist-header {
    display: flex;
    gap: 24px;
    padding: 12px 0 20px;
    .avatar {
      flex-shrink: 0;
      width: 160px;
      height: 160px;
      border-radius: 50%;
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
  .tabs {
    margin-bottom: 12px;
  }
  .artist-content {
    flex: 1;
    min-height: 0;
    &.is-songs {
      overflow: hidden;
    }
    &.is-grid {
      overflow-y: auto;
    }
    .empty {
      margin-top: 60px;
    }
  }
}

@media (max-width: 720px) {
  .kugou-artist {
    padding: 0 16px 12px;
    .artist-header {
      gap: 14px;
      .avatar {
        width: 100px;
        height: 100px;
      }
      .info .name {
        font-size: 20px;
      }
    }
  }
}
</style>
