<!-- 酷狗音乐布局 -->
<template>
  <div class="kugou-layout">
    <div class="kugou-header">
      <div class="brand">
        <div class="logo">
          <SvgIcon name="Music" :size="24" />
        </div>
        <div class="brand-text">
          <n-text class="title">酷狗音乐</n-text>
          <n-text class="sub" depth="3">KuGou Music</n-text>
        </div>
      </div>
      <n-flex class="nav" align="center" :size="4">
        <n-button
          quaternary
          :type="activeTab === 'discover' ? 'primary' : 'default'"
          @click="go('kugou-discover')"
        >
          推荐
        </n-button>
        <n-button
          quaternary
          :type="activeTab === 'user' ? 'primary' : 'default'"
          @click="go('kugou-user')"
        >
          我的
        </n-button>
      </n-flex>
      <div class="search-wrap">
        <n-popover
          trigger="manual"
          :show="suggestVisible"
          placement="bottom"
          :show-arrow="false"
          style="width: min(320px, 80vw); padding: 0"
        >
          <template #trigger>
            <n-input
              v-model:value="keyword"
              class="search"
              placeholder="搜索酷狗音乐"
              clearable
              round
              @focus="handleFocus"
              @blur="handleBlur"
              @keyup.enter="handleSearch"
            >
              <template #prefix>
                <SvgIcon name="Search" :size="18" />
              </template>
            </n-input>
          </template>
          <div class="kugou-suggest">
            <div class="suggest-title">{{ keyword.trim() ? "搜索建议" : "热门搜索" }}</div>
            <n-scrollbar style="max-height: 300px">
              <div v-if="suggestions.length" class="suggest-list">
                <div
                  v-for="item in suggestions"
                  :key="item"
                  class="suggest-item"
                  @mousedown.prevent="chooseSuggestion(item)"
                >
                  <SvgIcon name="Search" :size="16" />
                  <n-text class="text text-hidden">{{ item }}</n-text>
                </div>
              </div>
              <n-empty v-else size="small" description="暂无推荐" class="empty" />
            </n-scrollbar>
          </div>
        </n-popover>
      </div>
      <n-button class="account" quaternary round @click="go('kugou-user')">
        <template #icon>
          <n-avatar v-if="kugouStore.user?.avatar" :src="kugouStore.user.avatar" :size="22" round />
          <SvgIcon v-else name="Artist" :size="20" />
        </template>
        {{ kugouStore.isLogin ? kugouStore.user?.nickname || "我的" : "登录" }}
      </n-button>
    </div>
    <div class="kugou-content">
      <RouterView />
    </div>
  </div>
</template>

<script setup lang="ts">
import { kugouSearchHot, kugouSearchSuggest } from "@/api/kugou";
import { useKugouStore } from "@/stores";
import { formatKugouHotSearch, formatKugouSuggestions } from "@/utils/kugouFormat";

const route = useRoute();
const router = useRouter();
const kugouStore = useKugouStore();

const keyword = ref(String(route.query.keyword || ""));
const suggestVisible = ref(false);
const suggestions = ref<string[]>([]);

/**
 * 加载搜索建议 / 热搜
 */
const loadSuggestion = useDebounceFn(async (value: string) => {
  try {
    if (!value.trim()) {
      const res = await kugouSearchHot();
      suggestions.value = formatKugouHotSearch(res);
      return;
    }
    const res = await kugouSearchSuggest(value.trim());
    suggestions.value = formatKugouSuggestions(res);
    if (suggestions.value.length === 0) {
      const hot = await kugouSearchHot();
      suggestions.value = formatKugouHotSearch(hot).slice(0, 6);
    }
  } catch (error) {
    console.error("[KuGou] 获取搜索建议失败：", error);
    suggestions.value = [];
  }
}, 250);

// 输入时刷新建议
watch(keyword, (value) => {
  if (suggestVisible.value) void loadSuggestion(value);
});

// 聚焦
const handleFocus = () => {
  suggestVisible.value = true;
  void loadSuggestion(keyword.value);
};

// 失焦
const handleBlur = () => {
  suggestVisible.value = false;
};

// 选择建议
const chooseSuggestion = (value: string) => {
  keyword.value = value;
  suggestVisible.value = false;
  router.push({ name: "kugou-search", query: { keyword: value } });
};

// 当前激活的导航
const activeTab = computed(() => {
  const name = String(route.name || "");
  if (name === "kugou-user") return "user";
  return "discover";
});

// 同步路由关键词
watch(
  () => route.query.keyword,
  (value) => {
    keyword.value = String(value || "");
  },
);

/**
 * 跳转页面
 */
const go = (name: string) => {
  router.push({ name });
};

/**
 * 搜索
 */
const handleSearch = () => {
  const value = keyword.value.trim();
  if (!value) return;
  suggestVisible.value = false;
  router.push({ name: "kugou-search", query: { keyword: value } });
};
</script>

<style scoped lang="scss">
.kugou-layout {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  .kugou-header {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 16px 24px 12px;
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      .logo {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 12px;
        background: linear-gradient(135deg, #2f7cf6, #23c7d9);
        color: #fff;
      }
      .brand-text {
        display: flex;
        flex-direction: column;
        line-height: normal;
        .title {
          font-size: 18px;
          font-weight: 600;
        }
        .sub {
          font-size: 11px;
          letter-spacing: 1px;
        }
      }
    }
    .nav {
      margin-left: 8px;
    }
    .search-wrap {
      margin-left: auto;
      .search {
        width: 280px;
      }
    }
    .kugou-suggest {
      .suggest-title {
        padding: 8px 14px 4px;
        font-size: 12px;
        opacity: 0.6;
      }
      .suggest-list {
        padding: 4px 0 8px;
        .suggest-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          cursor: pointer;
          font-size: 13px;
          transition: background-color 0.2s;
          &:hover {
            background-color: var(--n-color-embedded);
          }
          .text {
            flex: 1;
            min-width: 0;
          }
        }
      }
      .empty {
        padding: 16px 0;
      }
    }
    .account {
      max-width: 160px;
    }
  }
  .kugou-content {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
}

@media (max-width: 720px) {
  .kugou-layout {
    .kugou-header {
      flex-wrap: wrap;
      gap: 10px;
      padding: 12px 16px;
      .search-wrap {
        order: 3;
        width: 100%;
        margin-left: 0;
        .search {
          width: 100%;
        }
      }
      .account {
        margin-left: auto;
      }
    }
  }
}
</style>
