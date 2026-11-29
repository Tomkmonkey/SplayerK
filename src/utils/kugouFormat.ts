import type { KugouAlbum, KugouArtist, KugouPlaylist, KugouRank, KugouRaw } from "@/types/kugou";
import { QualityType, type CoverSize, type MetaData, type SongType } from "@/types/main";

/** 酷狗歌曲 ID 前缀，避免与网易云、流媒体 ID 冲突 */
const KUGOU_ID_PREFIX = "1003";

/** 默认封面 */
const DEFAULT_SONG_COVER = "/images/song.jpg?asset";

/**
 * 取第一个有效值
 */
const pick = <T = any>(...values: T[]): T | undefined => {
  return values.find((value) => value !== undefined && value !== null && value !== "") as
    | T
    | undefined;
};

/**
 * 生成命名空间数字 ID
 */
export const kugouNumericId = (key: string): number => {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    const char = key.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Number(`${KUGOU_ID_PREFIX}${Math.abs(hash)}`);
};

/**
 * 格式化酷狗封面
 */
export const formatKugouCover = (url?: string, size: number = 400): string => {
  if (!url) return DEFAULT_SONG_COVER;
  return String(url)
    .replace(/\{size\}/g, String(size))
    .replace(/^http:/, "https:");
};

/**
 * 生成封面尺寸
 */
const formatCoverSize = (url?: string): CoverSize => {
  return {
    s: formatKugouCover(url, 100),
    m: formatKugouCover(url, 300),
    l: formatKugouCover(url, 1024),
    xl: formatKugouCover(url, 1920),
  };
};

/**
 * 解析歌手
 */
const formatArtists = (item: KugouRaw): MetaData[] | string => {
  const singerinfo = item.singerinfo || item.authors || item.artists;
  if (Array.isArray(singerinfo) && singerinfo.length > 0) {
    return singerinfo
      .map((artist: KugouRaw) => {
        const name = pick(artist.name, artist.author_name, artist.singer_name, artist.singername);
        if (!name) return null;
        return {
          id: Number(pick(artist.id, artist.author_id, artist.singerid, 0)) || 0,
          name: String(name),
          cover: formatKugouCover(
            pick(artist.avatar, artist.sizable_avatar, artist.imgurl, artist.avatar_url),
            240,
          ),
        };
      })
      .filter((artist): artist is MetaData => Boolean(artist));
  }

  const singerName = pick(item.SingerName, item.author_name, item.singername, item.singer);
  if (!singerName) return "";
  const names = String(singerName)
    .split(/[、,&/]/)
    .map((name) => name.trim())
    .filter(Boolean);
  const ids: number[] = Array.isArray(item.SingerId) ? item.SingerId : [];
  return names.map((name, index) => ({
    id: Number(ids[index] || 0) || 0,
    name,
  }));
};

/**
 * 解析时长（毫秒）
 * SongType.duration 与网易云保持一致，使用毫秒
 */
const formatDuration = (item: KugouRaw, info: KugouRaw, base: KugouRaw): number => {
  // 搜索接口的 Duration 是秒
  if (Number(item.Duration) > 0) return Math.round(Number(item.Duration) * 1000);
  const raw = Number(
    pick(
      item.timelen,
      item.timelength,
      info.duration,
      info.timelength,
      base.duration,
      item.duration,
      0,
    ) || 0,
  );
  if (raw <= 0) return 0;
  // 小于 10000 的通常也是秒
  return raw > 10000 ? Math.round(raw) : Math.round(raw * 1000);
};

/**
 * 将酷狗歌曲转换为 SongType
 */
export const formatKugouSong = (item: KugouRaw): SongType | undefined => {
  if (!item) return undefined;

  // 兼容搜索、歌单、歌手、专辑、排行榜、首页推荐等不同字段结构
  const info: KugouRaw = item.audio_info || item.song_info || {};
  const base: KugouRaw = item.base || {};
  const albumInfo: KugouRaw = item.album_info || item.albuminfo || {};
  const hash = pick(
    item.FileHash,
    item.hash,
    info.hash,
    info.hash_128,
    base.hash,
    item.song_info?.hash,
  );
  if (!hash) return undefined;

  const rawName = String(
    pick(
      item.SongName,
      item.songname,
      item.audio_name,
      item.name,
      info.name,
      base.audio_name,
      item.song_info?.songname,
      "",
    ) || "",
  );
  // 歌单歌曲的 name 常见格式为 “歌手 - 歌名”
  const name =
    Array.isArray(item.singerinfo) && rawName.includes(" - ")
      ? rawName.split(" - ").slice(1).join(" - ")
      : rawName;

  const artists = formatArtists(item);
  const albumName = String(
    pick(
      item.AlbumName,
      item.album_name,
      albumInfo.album_name,
      albumInfo.name,
      base.album_name,
      item.album_name,
      "",
    ) || "",
  );
  const albumId = pick(
    item.AlbumID,
    item.album_id,
    albumInfo.id,
    albumInfo.album_id,
    base.album_id,
    item.album_info?.album_id,
  );
  const albumAudioId = pick(item.album_audio_id, item.AlbumAudioID, base.album_audio_id);
  const mixSongId = pick(item.MixSongID, item.mixsongid, item.mixsong_id, base.mixsongid);

  const coverUrl = pick(
    item.Image,
    item.cover,
    item.album_cover,
    item.cover_url,
    albumInfo.cover,
    albumInfo.sizable_cover,
    item.album_info?.cover,
    item.album_info?.sizable_cover,
    item.trans_param?.union_cover,
    item.trans_param?.album_cover,
    item.song_info?.album_cover,
    item.song_info?.cover,
  );

  // 音质 hash
  let hqHash = pick(
    item.HQFileHash,
    item.hash_320,
    info.hash_320,
    base.hash_320,
    item.song_info?.hash_320,
  );
  let sqHash = pick(
    item.SQFileHash,
    item.hash_flac,
    info.hash_flac,
    base.hash_flac,
    item.song_info?.hash_flac,
  );
  // 歌单接口通过 relate_goods 提供多音质
  if (Array.isArray(item.relate_goods)) {
    for (const goods of item.relate_goods) {
      if (Number(goods.bitrate) >= 900 && !sqHash) sqHash = goods.hash;
      else if (Number(goods.bitrate) >= 300 && !hqHash) hqHash = goods.hash;
    }
  }

  const privilege = Number(pick(item.Privilege, item.privilege, info.privilege, 0)) || 0;
  const payType = Number(pick(item.PayType, item.pay_type, item.pay_type_320, 0)) || 0;
  const quality = sqHash ? QualityType.SQ : hqHash ? QualityType.HQ : QualityType.LQ;
  const cover = formatKugouCover(coverUrl);

  return {
    id: kugouNumericId(String(hash)),
    name: name.trim() || "未知歌曲",
    artists,
    album: {
      id: Number(albumId || 0) || 0,
      name: albumName || "未知专辑",
      cover,
    },
    cover,
    coverSize: formatCoverSize(coverUrl),
    duration: formatDuration(item, info, base),
    free: privilege >= 10 || payType > 0 ? 1 : 0,
    mv: null,
    size: Number(pick(item.FileSize, item.filesize, info.filesize, base.filesize, 0)) || 0,
    type: "song",
    source: "kugou",
    originalId: String(hash),
    kugou: {
      hash: String(hash),
      hqHash: hqHash ? String(hqHash) : undefined,
      sqHash: sqHash ? String(sqHash) : undefined,
      albumId: albumId ? String(albumId) : undefined,
      albumAudioId: albumAudioId ? String(albumAudioId) : undefined,
      mixSongId: mixSongId ? Number(mixSongId) : undefined,
      privilege,
      payType,
    },
    quality,
    playCount: Number(pick(item.playcount, item.play_count, item.heat, 0)) || 0,
  };
};

/**
 * 批量转换酷狗歌曲
 */
export const formatKugouSongs = (items: KugouRaw[] = []): SongType[] => {
  return items
    .map((item) => formatKugouSong(item))
    .filter((song): song is SongType => Boolean(song));
};

/**
 * 格式化酷狗歌单
 */
export const formatKugouPlaylist = (item: KugouRaw): KugouPlaylist | undefined => {
  if (!item) return undefined;
  const globalId = pick(
    item.global_collection_id,
    item.parent_global_collection_id,
    item.gid,
    item.list_create_gid,
  );
  const listid = pick(item.listid, item.list_create_listid);
  const id = globalId || (listid ? `user_${listid}` : undefined);
  if (!id) return undefined;
  const tags = Array.isArray(item.tags)
    ? item.tags.map((tag: KugouRaw) => tag.tag_name || tag.name).filter(Boolean)
    : Array.isArray(item.musiclib_tags)
      ? item.musiclib_tags.map((tag: KugouRaw) => tag.tag_name).filter(Boolean)
      : String(item.tag_str || "")
          .split(",")
          .filter(Boolean);
  return {
    id: String(id),
    name: String(pick(item.specialname, item.name, item.listname, "未知歌单")),
    cover: formatKugouCover(
      pick(item.img, item.imgurl, item.pic, item.flexible_cover, item.cover, item.front_cover),
    ),
    description: String(pick(item.intro, item.description, item.desc, "")),
    count: Number(pick(item.songcount, item.song_count, item.count, item.percount, 0)) || 0,
    creator: String(pick(item.nickname, item.list_create_username, item.singername, "")),
    creatorId: Number(pick(item.suid, item.list_create_userid, 0)) || 0,
    playCount: Number(pick(item.play_count, item.playcount, item.collectcount, 0)) || 0,
    tags,
    listid: listid ? String(listid) : undefined,
    isUser: !globalId,
  };
};

/**
 * 格式化酷狗歌单列表
 */
export const formatKugouPlaylists = (items: KugouRaw[] = []): KugouPlaylist[] => {
  return items
    .map((item) => formatKugouPlaylist(item))
    .filter((playlist): playlist is KugouPlaylist => Boolean(playlist));
};

/**
 * 格式化酷狗歌手
 */
export const formatKugouArtist = (item: KugouRaw): KugouArtist | undefined => {
  if (!item) return undefined;
  const id = pick(item.AuthorId, item.author_id, item.id);
  if (!id) return undefined;
  const intro = Array.isArray(item.long_intro)
    ? item.long_intro.map((part: KugouRaw) => part.content).join("\n")
    : String(pick(item.intro, item.short_intro, ""));
  return {
    id: String(id),
    name: String(pick(item.AuthorName, item.author_name, item.name, "未知歌手")),
    avatar: formatKugouCover(
      pick(item.Avatar, item.sizable_avatar, item.avatar, item.imgurl, item.pic),
      240,
    ),
    fansCount: Number(pick(item.FansNum, item.fansnums, item.fans_num, 0)) || 0,
    songCount: Number(pick(item.AudioCount, item.audio_count, item.song_count, 0)) || 0,
    albumCount: Number(pick(item.AlbumCount, item.album_count, 0)) || 0,
    intro,
  };
};

/**
 * 格式化酷狗专辑
 */
export const formatKugouAlbum = (item: KugouRaw): KugouAlbum | undefined => {
  if (!item) return undefined;
  const id = pick(item.albumid, item.album_id, item.id);
  if (!id) return undefined;
  const authors = item.authors || item.singerinfo;
  const artist = pick(
    item.singer,
    item.author_name,
    Array.isArray(authors)
      ? authors.map((author: KugouRaw) => author.author_name || author.name).join("、")
      : undefined,
  );
  return {
    id: String(id),
    name: String(pick(item.albumname, item.album_name, item.name, "未知专辑")),
    cover: formatKugouCover(
      pick(item.img, item.sizable_cover, item.cover, item.album_cover, item.pic),
    ),
    artist: String(pick(artist, "")),
    artistId: item.singerid ? String(item.singerid) : undefined,
    publishTime: String(pick(item.publish_time, item.publish_date, "")),
    songCount: Number(pick(item.songcount, item.song_count, item.count, 0)) || 0,
    description: String(pick(item.intro, item.description, "")),
  };
};

/**
 * 格式化酷狗排行榜
 */
export const formatKugouRank = (item: KugouRaw): KugouRank | undefined => {
  if (!item) return undefined;
  const id = pick(item.rankid, item.rank_id, item.id);
  if (!id) return undefined;
  return {
    id: String(id),
    name: String(pick(item.rankname, item.rank_name, item.name, "排行榜")),
    cover: formatKugouCover(
      pick(item.album_img_9, item.img_9, item.imgurl, item.img_cover, item.banner_9),
    ),
    playCount: Number(pick(item.play_times, item.play_count, 0)) || 0,
    intro: String(pick(item.intro, "")),
  };
};

/**
 * 格式化酷狗搜索建议
 */
export const formatKugouSuggestions = (res: KugouRaw): string[] => {
  const groups = res?.data;
  const result = new Set<string>();
  if (Array.isArray(groups)) {
    for (const group of groups) {
      const records = group?.RecordDatas;
      if (!Array.isArray(records)) continue;
      for (const record of records) {
        const text = pick(record?.HintInfo, record?.hint, record?.keyword);
        if (text) result.add(String(text));
      }
    }
  }
  return [...result].slice(0, 10);
};

/**
 * 格式化酷狗热搜词
 */
export const formatKugouHotSearch = (res: KugouRaw): string[] => {
  const list = res?.data?.list;
  const result = new Set<string>();
  if (Array.isArray(list)) {
    for (const group of list) {
      const keywords = group?.keywords;
      if (!Array.isArray(keywords)) continue;
      for (const item of keywords) {
        const text = pick(item?.keyword, item?.word, item?.name);
        if (text) result.add(String(text));
      }
    }
  }
  return [...result].slice(0, 12);
};

/**
 * 格式化酷狗用户
 * 酷狗 /user/detail 不返回 userid，需要从登录态传入兜底
 */
export const formatKugouUser = (data: KugouRaw, fallbackUserid?: string) => {
  if (!data) return undefined;
  const user = data.data || data;
  const userid = pick(user.userid, user.user_id, user.id, fallbackUserid);
  if (!userid) return undefined;
  return {
    userid: String(userid),
    nickname: String(
      pick(user.nickname, user.k_nickname, user.user_name, user.username, "酷狗用户"),
    ),
    avatar: formatKugouCover(
      pick(user.pic, user.k_pic, user.avatar, user.user_pic, user.img, user.sizable_avatar),
      240,
    ),
    vipType: Number(pick(user.vip_type, user.vipType, 0)) || 0,
  };
};
