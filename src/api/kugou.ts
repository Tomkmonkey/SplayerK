import kugouRequest from "@/utils/kugouRequest";

/** 获取匿名设备标识 */
export const kugouRegisterDev = () => {
  return kugouRequest<{ data?: { dfid?: string } }>({
    url: "/register/dev",
    method: "get",
  });
};

/** 搜索 */
export const kugouSearch = (
  keywords: string,
  type: "song" | "special" | "album" | "author" | "mv" = "song",
  page: number = 1,
  pagesize: number = 30,
) => {
  return kugouRequest({
    url: "/search",
    method: "get",
    params: { keywords, type, page, pagesize },
  });
};

/** 默认搜索关键词 */
export const kugouSearchDefault = () => {
  return kugouRequest({ url: "/search/default", method: "get" });
};

/** 热搜榜 */
export const kugouSearchHot = () => {
  return kugouRequest({ url: "/search/hot", method: "get" });
};

/** 搜索建议 */
export const kugouSearchSuggest = (keywords: string) => {
  return kugouRequest({
    url: "/search/suggest",
    method: "get",
    params: { keywords },
  });
};

/** 获取歌曲播放地址 */
export const kugouSongUrl = (
  hash: string,
  quality: string = "320",
  options: { albumId?: string; albumAudioId?: string; freePart?: boolean } = {},
) => {
  return kugouRequest<{ status?: number; url?: string[]; error?: string }>({
    url: "/song/url",
    method: "get",
    params: {
      hash,
      quality,
      album_id: options.albumId || 0,
      album_audio_id: options.albumAudioId || 0,
      ...(options.freePart ? { free_part: 1 } : {}),
    },
  });
};

/** 歌单详情 */
export const kugouPlaylistDetail = (ids: string) => {
  return kugouRequest<{ data?: any[] }>({
    url: "/playlist/detail",
    method: "get",
    params: { ids },
  });
};

/** 歌单歌曲 */
export const kugouPlaylistTracks = (id: string, page: number = 1, pagesize: number = 100) => {
  return kugouRequest<{ data?: { songs?: any[]; count?: number } }>({
    url: "/playlist/track/all",
    method: "get",
    params: { id, page, pagesize },
  });
};

/** 用户歌单歌曲（新版） */
export const kugouPlaylistTracksNew = (
  listid: string | number,
  page: number = 1,
  pagesize: number = 100,
) => {
  return kugouRequest<{ data?: { songs?: any[]; count?: number } }>({
    url: "/playlist/track/all/new",
    method: "get",
    params: { listid, page, pagesize },
  });
};

/** 歌手详情 */
export const kugouArtistDetail = (id: string | number) => {
  return kugouRequest<{ data?: any }>({
    url: "/artist/detail",
    method: "get",
    params: { id },
  });
};

/** 歌手歌曲 */
export const kugouArtistSongs = (
  id: string | number,
  page: number = 1,
  pagesize: number = 100,
  sort: "hot" | "new" = "hot",
) => {
  return kugouRequest<{ data?: any[]; total?: number }>({
    url: "/artist/audios",
    method: "get",
    params: { id, page, pagesize, sort },
  });
};

/** 歌手专辑 */
export const kugouArtistAlbums = (
  id: string | number,
  page: number = 1,
  pagesize: number = 30,
  sort: "hot" | "new" = "new",
) => {
  return kugouRequest<{ data?: any[]; total?: number }>({
    url: "/artist/albums",
    method: "get",
    params: { id, page, pagesize, sort },
  });
};

/** 专辑详情 */
export const kugouAlbumDetail = (id: string | number) => {
  return kugouRequest<{ data?: any[] }>({
    url: "/album/detail",
    method: "get",
    params: { id },
  });
};

/** 专辑歌曲 */
export const kugouAlbumSongs = (id: string | number, page: number = 1, pagesize: number = 30) => {
  return kugouRequest<{ data?: { songs?: any[]; total?: number } }>({
    url: "/album/songs",
    method: "get",
    params: { id, page, pagesize },
  });
};

/** 推荐歌单 */
export const kugouTopPlaylists = (page: number = 1, pagesize: number = 20) => {
  return kugouRequest<{ data?: { special_list?: any[] } }>({
    url: "/top/playlist",
    method: "get",
    params: { category_id: 0, withsong: 0, withtag: 0, page, pagesize },
  });
};

/** 排行榜列表 */
export const kugouRankList = () => {
  return kugouRequest<{ data?: { info?: any[] } }>({
    url: "/rank/list",
    method: "get",
  });
};

/** 排行榜歌曲 */
export const kugouRankSongs = (
  rankid: string | number,
  page: number = 1,
  pagesize: number = 100,
) => {
  return kugouRequest<{ data?: { songlist?: any[]; total?: number } }>({
    url: "/rank/audio",
    method: "get",
    params: { rankid, page, pagesize },
  });
};

/** 新歌榜单 */
export const kugouTopSongs = (page: number = 1, pagesize: number = 20) => {
  return kugouRequest<{ data?: any[]; total?: number }>({
    url: "/top/song",
    method: "get",
    params: { type: 0, page, pagesize },
  });
};

/** 二维码 key */
export const kugouQrKey = () => {
  return kugouRequest<{ data?: { qrcode?: string; qrcode_img?: string } }>({
    url: "/login/qr/key",
    method: "get",
  });
};

/** 生成二维码 */
export const kugouQrCreate = (key: string) => {
  return kugouRequest<{ data?: { url?: string; base64?: string } }>({
    url: "/login/qr/create",
    method: "get",
    params: { key, qrimg: 1 },
  });
};

/** 检查二维码状态 */
export const kugouQrCheck = (key: string) => {
  return kugouRequest<{ data?: { status?: number; token?: string; userid?: string } }>({
    url: "/login/qr/check",
    method: "get",
    params: { key },
  });
};

/** 用户详情 */
export const kugouUserDetail = () => {
  return kugouRequest<{ data?: any }>({
    url: "/user/detail",
    method: "get",
  });
};

/** 用户歌单 */
export const kugouUserPlaylists = (page: number = 1, pagesize: number = 100) => {
  return kugouRequest({
    url: "/user/playlist",
    method: "get",
    params: { page, pagesize },
  });
};

/** 用户最近播放 */
export const kugouUserHistory = (page: number = 1) => {
  return kugouRequest({
    url: "/user/history",
    method: "get",
    params: { page },
  });
};

/** 搜索歌词 */
export const kugouSearchLyric = (keywords: string, hash: string, duration: number = 0) => {
  return kugouRequest<{ candidates?: any[]; proposal?: string }>({
    url: "/search/lyric",
    method: "get",
    params: { keywords, hash, duration },
  });
};

/** 获取歌词 */
export const kugouLyric = (id: string | number, accesskey: string, fmt: "krc" | "lrc" = "krc") => {
  return kugouRequest<{ content?: string; decodeContent?: string; fmt?: string }>({
    url: "/lyric",
    method: "get",
    params: { id, accesskey, fmt, decode: true, charset: "utf8" },
  });
};

/** 对歌单添加歌曲 */
export const kugouPlaylistTracksAdd = (
  listid: string | number,
  songs: Array<{ name: string; hash: string; albumId?: string | number; mixSongId?: number }>,
) => {
  const data = songs
    .map((song) => `${song.name}|${song.hash}|${song.albumId || 0}|${song.mixSongId || 0}`)
    .join(",");
  return kugouRequest({
    url: "/playlist/tracks/add",
    method: "get",
    params: { listid, data },
  });
};

/** 对歌单删除歌曲 */
export const kugouPlaylistTracksDel = (
  listid: string | number,
  fileids: Array<string | number>,
) => {
  return kugouRequest({
    url: "/playlist/tracks/del",
    method: "get",
    params: { listid, fileids: fileids.join(",") },
  });
};

/** 收藏歌单 */
export const kugouPlaylistAdd = (params: {
  name?: string;
  type?: 0 | 1;
  list_create_userid?: number;
  list_create_listid?: number;
  list_create_gid?: string;
}) => {
  return kugouRequest({
    url: "/playlist/add",
    method: "get",
    params,
  });
};

/** 取消收藏歌单 */
export const kugouPlaylistDel = (listid: string | number) => {
  return kugouRequest({
    url: "/playlist/del",
    method: "get",
    params: { listid },
  });
};
