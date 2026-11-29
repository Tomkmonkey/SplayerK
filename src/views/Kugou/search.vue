<!-- 酷狗搜索页 -->
<template>
  <div class="kugou-search">
    <div class="search-head">
      <n-text class="keyword">{{ keyword }}</n-text>
      <n-text depth="3">的搜索结果</n-text>
    </div>
    <n-tabs v-model:value="tab" class="tabs" type="segment" @update:value="handleTabChange">
      <n-tab name="songs">单曲</n-tab>
      <n-tab name="playlists">歌单</n-tab>
      <n-tab name="artists">歌手</n-tab>
      <n-tab name="albums">专辑</n-tab>
    </n-tabs>

    <div :class="['search-result', tab === 'songs' ? 'is-songs' : 'is-grid']">
      <template v-if="tab === 'songs'">
        <KugouSongList
          v-if="songs.length > 0 || loading"
          :data="songs"
          :loading="loading"
          :load-more="hasMore"
          @reach-bottom="loadMore"
        />
        <n-empty v-else :description="`没有找到与 ${keyword} 相关的歌曲`" class="empty" />
      </template>

      <template v-else-if="tab === 'playlists'">
        <KugouCoverGrid
          type="playlist"
          :items="playlistCards"
          :loading="loading"
          @select="openPlaylist"
        />
        <n-empty
          v-if="!loading && playlistCards.length === 0"
          :description="`没有找到与 ${keyword} 相关的歌单`"
          class="empty"
        />
      </template>

      <template v-else-if="tab === 'artists'">
        <KugouCoverGrid
          type="artist"
          :items="artistCards"
          :loading="loading"
          @select="openArtist"
        />
        <n-empty
          v-if="!loading && artistCards.length === 0"
          :description="`没有找到与 ${keyword} 相关的歌手`"
          class="empty"
        />
      </template>

      <template v-else>
        <KugouCoverGrid type="album" :items="albumCards" :loading="loading" @select="openAlbum" />
        <n-empty
          v-if="!loading && albumCards.length === 0"
          :description="`没有找到与 ${keyword} 相关的专辑`"
          class="empty"
        />
      </template>

      <div v-if="tab !== 'songs' && hasMore" class="load-more">
        <n-button size="small" strong secondary round :loading="loading" @click="loadMore">
          加载更多
        </n-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { kugouSearch } from "@/api/kugou";
import {
  formatKugouAlbum,
  formatKugouArtist,
  formatKugouPlaylists,
  formatKugouSongs,
} from "@/utils/kugouFormat";
import type { KugouAlbum, KugouArtist, KugouCardItem, KugouPlaylist } from "@/types/kugou";
import type { SongType } from "@/types/main";
import KugouCoverGrid from "@/views/Kugou/components/KugouCoverGrid.vue";
import KugouSongList from "@/views/Kugou/components/KugouSongList.vue";

type SearchTab = "songs" | "playlists" | "artists" | "albums";

const route = useRoute();
const router = useRouter();

const keyword = computed(() => String(route.query.keyword || ""));
const tab = ref<SearchTab>("songs");
const pagesize = 30;

const songs = ref<SongType[]>([]);
const playlists = ref<KugouPlaylist[]>([]);
const artists = ref<KugouArtist[]>([]);
const albums = ref<KugouAlbum[]>([]);

const loading = ref(false);
const page = ref(1);
const total = ref(0);
const hasMore = ref(false);

// 卡片数据
const playlistCards = computed<KugouCardItem[]>(() =>
  playlists.value.map((playlist) => ({
    id: playlist.id,
    name: playlist.name,
    cover: playlist.cover,
    creator: playlist.creator,
    songCount: playlist.count,
    playCount: playlist.playCount,
  })),
);
const artistCards = computed<KugouCardItem[]>(() =>
  artists.value.map((artist) => ({
    id: artist.id,
    name: artist.name,
    avatar: artist.avatar,
    fansCount: artist.fansCount,
    songCount: artist.songCount,
  })),
);
const albumCards = computed<KugouCardItem[]>(() =>
  albums.value.map((album) => ({
    id: album.id,
    name: album.name,
    cover: album.cover,
    artist: album.artist,
    publishTime: album.publishTime,
  })),
);

/**
 * 重置结果
 */
const resetResult = () => {
  songs.value = [];
  playlists.value = [];
  artists.value = [];
  albums.value = [];
  page.value = 1;
  total.value = 0;
  hasMore.value = false;
};

/**
 * 搜索类型
 */
const getSearchType = (): "song" | "special" | "author" | "album" => {
  switch (tab.value) {
    case "playlists":
      return "special";
    case "artists":
      return "author";
    case "albums":
      return "album";
    default:
      return "song";
  }
};

/**
 * 加载搜索结果
 */
const load = async (reset: boolean = false) => {
  if (!keyword.value) return;
  if (reset) {
    page.value = 1;
    total.value = 0;
    hasMore.value = false;
  }
  loading.value = true;
  try {
    const res = await kugouSearch(keyword.value, getSearchType(), page.value, pagesize);
    const data = res?.data || {};
    const lists = data.lists || [];
    total.value = Number(data.total || 0);
    hasMore.value = lists.length >= pagesize && page.value * pagesize < total.value;

    if (tab.value === "songs") {
      const result = formatKugouSongs(lists);
      songs.value = reset ? result : [...songs.value, ...result];
    } else if (tab.value === "playlists") {
      const result = formatKugouPlaylists(lists);
      playlists.value = reset ? result : [...playlists.value, ...result];
    } else if (tab.value === "artists") {
      const result = lists
        .map((item: any) => formatKugouArtist(item))
        .filter((artist: KugouArtist | undefined): artist is KugouArtist => Boolean(artist));
      artists.value = reset ? result : [...artists.value, ...result];
    } else {
      const result = lists
        .map((item: any) => formatKugouAlbum(item))
        .filter((album: KugouAlbum | undefined): album is KugouAlbum => Boolean(album));
      albums.value = reset ? result : [...albums.value, ...result];
    }
  } catch (error) {
    console.error("[KuGou] 搜索失败：", error);
    window.$message.error("酷狗搜索失败");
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
  load(false);
};

/**
 * 切换标签
 */
const handleTabChange = (value: string) => {
  tab.value = value as SearchTab;
  const isEmpty =
    (tab.value === "songs" && songs.value.length === 0) ||
    (tab.value === "playlists" && playlists.value.length === 0) ||
    (tab.value === "artists" && artists.value.length === 0) ||
    (tab.value === "albums" && albums.value.length === 0);
  if (isEmpty) load(true);
};

/**
 * 打开歌单
 */
const openPlaylist = (item: KugouCardItem) => {
  router.push({ name: "kugou-playlist", query: { id: item.id } });
};

/**
 * 打开歌手
 */
const openArtist = (item: KugouCardItem) => {
  router.push({ name: "kugou-artist", query: { id: item.id } });
};

/**
 * 打开专辑
 */
const openAlbum = (item: KugouCardItem) => {
  router.push({ name: "kugou-album", query: { id: item.id } });
};

// 关键词变化时重新搜索
watch(
  keyword,
  (value) => {
    resetResult();
    if (value) load(true);
  },
  { immediate: true },
);
</script>

<style scoped lang="scss">
.kugou-search {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0 24px 16px;
  overflow: hidden;
  .search-head {
    margin: 8px 0 12px;
    .keyword {
      font-size: 24px;
      font-weight: 600;
      margin-right: 6px;
    }
  }
  .tabs {
    margin-bottom: 12px;
  }
  .search-result {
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
    .load-more {
      display: flex;
      justify-content: center;
      padding: 16px 0 8px;
    }
  }
}
</style>
