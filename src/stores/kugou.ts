import { defineStore } from "pinia";
import { kugouRegisterDev, kugouUserDetail, kugouUserPlaylists } from "@/api/kugou";
import { formatKugouPlaylists, formatKugouUser } from "@/utils/kugouFormat";
import { setKugouSession } from "@/utils/kugouAuth";
import type { KugouPlaylist, KugouUser } from "@/types/kugou";

interface KugouState {
  /** 匿名设备标识 */
  dfid: string;
  /** 登录 token */
  token: string;
  /** 用户 ID */
  userid: string;
  /** 用户信息 */
  user: KugouUser | null;
  /** 用户歌单 */
  userPlaylists: KugouPlaylist[];
  /** 默认“我喜欢”歌单 */
  favoritePlaylistId: string;
  /** 是否正在请求 */
  loading: boolean;
}

/**
 * 酷狗音乐 Store
 * 登录态独立于网易云，避免污染 data store
 */
export const useKugouStore = defineStore("kugou", {
  state: (): KugouState => ({
    dfid: "",
    token: "",
    userid: "",
    user: null,
    userPlaylists: [],
    favoritePlaylistId: "",
    loading: false,
  }),
  getters: {
    /** 是否已登录 */
    isLogin: (state): boolean => Boolean(state.token && state.userid),
    /** 是否有设备标识 */
    hasDfid: (state): boolean => Boolean(state.dfid),
    /** 我喜欢歌单 */
    favoritePlaylist: (state): KugouPlaylist | undefined => {
      return state.userPlaylists.find((playlist) => playlist.id === state.favoritePlaylistId);
    },
  },
  actions: {
    /**
     * 同步登录态到请求模块
     */
    syncSession() {
      setKugouSession({
        dfid: this.dfid,
        token: this.token,
        userid: this.userid,
      });
    },
    /**
     * 初始化
     */
    async init() {
      this.syncSession();
      if (this.isLogin && !this.user) {
        this.fetchUser().catch(() => undefined);
      }
      if (this.isLogin && this.userPlaylists.length === 0) {
        this.fetchUserPlaylists().catch(() => undefined);
      }
    },
    /**
     * 确保有匿名设备标识
     */
    async ensureDfid(): Promise<string> {
      if (this.dfid) return this.dfid;
      try {
        const res = await kugouRegisterDev();
        this.dfid = String(res?.data?.dfid || "");
        this.syncSession();
        return this.dfid;
      } catch (error) {
        console.error("[KuGou] 获取设备标识失败：", error);
        return "";
      }
    },
    /**
     * 保存登录信息
     */
    async saveLogin(token: string, userid: string) {
      this.token = String(token || "");
      this.userid = String(userid || "");
      this.syncSession();
      await Promise.allSettled([this.fetchUser(), this.fetchUserPlaylists()]);
    },
    /**
     * 获取用户信息
     */
    async fetchUser() {
      if (!this.isLogin) return;
      this.loading = true;
      try {
        const res = await kugouUserDetail();
        const user = formatKugouUser(res, this.userid);
        if (user) this.user = user;
      } catch (error) {
        console.error("[KuGou] 获取用户信息失败：", error);
      } finally {
        this.loading = false;
      }
    },
    /**
     * 获取用户歌单
     */
    async fetchUserPlaylists() {
      if (!this.isLogin) return;
      this.loading = true;
      try {
        const res = await kugouUserPlaylists();
        const data = res?.data || {};
        const list =
          data.info ||
          data.list ||
          data.playlists ||
          data.data ||
          (Array.isArray(data) ? data : []);
        this.userPlaylists = formatKugouPlaylists(Array.isArray(list) ? list : []);
        const favorite = this.userPlaylists.find((playlist) =>
          /我喜欢|喜欢的音乐|我喜欢听/.test(playlist.name),
        );
        this.favoritePlaylistId = favorite?.id || this.userPlaylists[0]?.id || "";
      } catch (error) {
        console.error("[KuGou] 获取用户歌单失败：", error);
      } finally {
        this.loading = false;
      }
    },
    /**
     * 退出登录
     */
    logout() {
      this.token = "";
      this.userid = "";
      this.user = null;
      this.userPlaylists = [];
      this.favoritePlaylistId = "";
      setKugouSession({ token: "", userid: "" });
      window.$message.success("已退出酷狗账号");
    },
  },
  persist: {
    key: "kugou-store",
    storage: localStorage,
    pick: ["dfid", "token", "userid", "user", "userPlaylists", "favoritePlaylistId"],
  },
});
