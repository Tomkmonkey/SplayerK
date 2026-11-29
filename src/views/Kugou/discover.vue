<!-- 酷狗推荐页 -->
<template>
  <div class="kugou-discover">
    <section v-if="hotKeywords.length" class="section hot-search">
      <div class="section-title">
        <n-text class="title">热门搜索</n-text>
      </div>
      <n-flex :size="8" class="hot-tags">
        <n-tag
          v-for="item in hotKeywords"
          :key="item"
          round
          :bordered="false"
          class="hot-tag"
          @click="searchKeyword(item)"
        >
          {{ item }}
        </n-tag>
      </n-flex>
    </section>

    <section class="section">
      <div class="section-title">
        <n-text class="title">推荐歌单</n-text>
        <n-button quaternary size="small" :loading="loading" @click="loadData">
          <template #icon>
            <SvgIcon name="Refresh" />
          </template>
          刷新
        </n-button>
      </div>
      <KugouCoverGrid
        type="playlist"
        :items="playlistCards"
        :loading="loading"
        @select="openPlaylist"
      />
    </section>

    <section class="section">
      <div class="section-title">
        <n-text class="title">排行榜</n-text>
      </div>
      <KugouCoverGrid type="rank" :items="rankCards" :loading="loading" @select="openRank" />
    </section>

    <n-empty
      v-if="!loading && playlistCards.length === 0 && rankCards.length === 0"
      description="暂无推荐内容"
      class="empty"
    />
  </div>
</template>

<script setup lang="ts">
import { kugouRankList, kugouSearchHot, kugouTopPlaylists } from "@/api/kugou";
import { formatKugouHotSearch, formatKugouPlaylists, formatKugouRank } from "@/utils/kugouFormat";
import type { KugouCardItem, KugouPlaylist, KugouRank } from "@/types/kugou";
import KugouCoverGrid from "@/views/Kugou/components/KugouCoverGrid.vue";

const router = useRouter();

const playlists = ref<KugouPlaylist[]>([]);
const ranks = ref<KugouRank[]>([]);
const hotKeywords = ref<string[]>([]);
const loading = ref(false);

// 歌单卡片
const playlistCards = computed<KugouCardItem[]>(() =>
  playlists.value.map((playlist) => ({
    id: playlist.id,
    name: playlist.name,
    cover: playlist.cover,
    creator: playlist.creator,
    playCount: playlist.playCount,
    songCount: playlist.count,
  })),
);

// 排行榜卡片
const rankCards = computed<KugouCardItem[]>(() =>
  ranks.value.map((rank) => ({
    id: rank.id,
    name: rank.name,
    cover: rank.cover,
    playCount: rank.playCount,
  })),
);

/**
 * 加载推荐数据
 */
const loadData = async () => {
  loading.value = true;
  try {
    const [playlistRes, rankRes, hotRes] = await Promise.allSettled([
      kugouTopPlaylists(1, 20),
      kugouRankList(),
      kugouSearchHot(),
    ]);
    if (playlistRes.status === "fulfilled") {
      playlists.value = formatKugouPlaylists(playlistRes.value?.data?.special_list || []);
    }
    if (rankRes.status === "fulfilled") {
      ranks.value = (rankRes.value?.data?.info || [])
        .map((item: any) => formatKugouRank(item))
        .filter((rank: KugouRank | undefined): rank is KugouRank => Boolean(rank))
        .slice(0, 12);
    }
    if (hotRes.status === "fulfilled") {
      hotKeywords.value = formatKugouHotSearch(hotRes.value);
    }
  } catch (error) {
    console.error("[KuGou] 加载推荐数据失败：", error);
    window.$message.error("加载酷狗推荐失败");
  } finally {
    loading.value = false;
  }
};

/**
 * 搜索热门词
 */
const searchKeyword = (keyword: string) => {
  router.push({ name: "kugou-search", query: { keyword } });
};

/**
 * 打开歌单
 */
const openPlaylist = (item: KugouCardItem) => {
  router.push({ name: "kugou-playlist", query: { id: item.id } });
};

/**
 * 打开排行榜
 */
const openRank = (item: KugouCardItem) => {
  router.push({
    name: "kugou-playlist",
    query: { id: item.id, type: "rank", name: item.name, cover: item.cover },
  });
};

onMounted(loadData);
</script>

<style scoped lang="scss">
.kugou-discover {
  height: 100%;
  overflow-y: auto;
  padding: 0 24px 24px;
  .section {
    margin-top: 16px;
    &.hot-search {
      margin-top: 8px;
      .hot-tag {
        cursor: pointer;
      }
    }
    .section-title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
      .title {
        font-size: 20px;
        font-weight: 600;
      }
    }
  }
  .empty {
    margin-top: 60px;
  }
}
</style>
