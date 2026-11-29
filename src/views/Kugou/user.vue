<!-- 我的酷狗 -->
<template>
  <div class="kugou-user">
    <template v-if="kugouStore.isLogin">
      <div class="profile">
        <div class="profile-avatar">
          <n-image
            v-if="kugouStore.user?.avatar"
            :src="kugouStore.user.avatar"
            :alt="kugouStore.user?.nickname || '酷狗用户'"
            class="avatar-img"
            object-fit="cover"
            preview-disabled
          />
          <n-avatar v-else :size="72" round>
            {{ kugouStore.user?.nickname?.slice(0, 1) || "酷" }}
          </n-avatar>
        </div>
        <div class="info">
          <n-text class="name">{{ kugouStore.user?.nickname || "酷狗用户" }}</n-text>
          <n-text class="meta" depth="3">酷狗 ID：{{ kugouStore.userid }}</n-text>
        </div>
        <n-button quaternary round @click="logout">
          <template #icon>
            <SvgIcon name="ExitToApp" />
          </template>
          退出登录
        </n-button>
      </div>

      <div class="section-title">
        <n-text class="title">我的歌单</n-text>
        <n-button quaternary size="small" :loading="kugouStore.loading" @click="refresh">
          <template #icon>
            <SvgIcon name="Refresh" />
          </template>
          刷新
        </n-button>
      </div>
      <KugouCoverGrid
        type="playlist"
        :items="playlistCards"
        :loading="kugouStore.loading"
        @select="openPlaylist"
      />
      <n-empty
        v-if="!kugouStore.loading && playlistCards.length === 0"
        description="暂无歌单"
        class="empty"
      />
    </template>

    <div v-else class="login-block">
      <n-text class="title">登录酷狗音乐</n-text>
      <n-text class="desc" depth="3"> 登录后可播放 VIP 歌曲、同步个人歌单和收藏。 </n-text>
      <KugouLogin @success="handleLoginSuccess" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useKugouStore } from "@/stores";
import type { KugouCardItem } from "@/types/kugou";
import KugouCoverGrid from "@/views/Kugou/components/KugouCoverGrid.vue";
import KugouLogin from "@/views/Kugou/components/KugouLogin.vue";

const router = useRouter();
const kugouStore = useKugouStore();

// 用户歌单卡片
const playlistCards = computed<KugouCardItem[]>(() =>
  kugouStore.userPlaylists.map((playlist) => ({
    id: playlist.id,
    name: playlist.name,
    cover: playlist.cover,
    creator: playlist.creator,
    songCount: playlist.count,
    playCount: playlist.playCount,
  })),
);

/**
 * 刷新用户数据
 */
const refresh = async () => {
  await Promise.allSettled([kugouStore.fetchUser(), kugouStore.fetchUserPlaylists()]);
};

/**
 * 登录成功
 */
const handleLoginSuccess = async () => {
  await refresh();
};

/**
 * 打开歌单
 */
const openPlaylist = (item: KugouCardItem) => {
  router.push({ name: "kugou-playlist", query: { id: item.id } });
};

/**
 * 退出登录
 */
const logout = () => {
  window.$dialog.warning({
    title: "退出酷狗账号",
    content: "确定要退出酷狗音乐账号吗？",
    positiveText: "退出",
    negativeText: "取消",
    onPositiveClick: () => {
      kugouStore.logout();
    },
  });
};

onMounted(() => {
  if (kugouStore.isLogin) refresh();
});
</script>

<style scoped lang="scss">
.kugou-user {
  height: 100%;
  overflow-y: auto;
  padding: 0 24px 24px;
  .profile {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 0 20px;
    .profile-avatar {
      flex-shrink: 0;
      width: 72px;
      height: 72px;
      border-radius: 50%;
      overflow: hidden;
      background-color: var(--n-color-embedded);
      .avatar-img {
        width: 100%;
        height: 100%;
      }
    }
    .info {
      display: flex;
      flex-direction: column;
      line-height: normal;
      .name {
        font-size: 22px;
        font-weight: 600;
      }
      .meta {
        margin-top: 6px;
        font-size: 13px;
      }
    }
    .n-button {
      margin-left: auto;
    }
  }
  .section-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 8px 0 12px;
    .title {
      font-size: 20px;
      font-weight: 600;
    }
  }
  .login-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 40px;
    .title {
      font-size: 22px;
      font-weight: 600;
    }
    .desc {
      margin-top: 8px;
      font-size: 13px;
    }
  }
  .empty {
    margin-top: 60px;
  }
}
</style>
