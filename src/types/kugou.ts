/**
 * 酷狗音乐相关类型
 */

/** 酷狗歌曲元数据 */
export interface KugouSongMeta {
  /** 主 hash，获取播放地址用 */
  hash: string;
  /** 320k hash */
  hqHash?: string;
  /** 无损 hash */
  sqHash?: string;
  /** 专辑 ID */
  albumId?: string;
  /** 专辑音频 ID */
  albumAudioId?: string;
  /** 混音歌曲 ID */
  mixSongId?: number;
  /** 权限标记 */
  privilege?: number;
  /** 付费类型 */
  payType?: number;
}

/** 酷狗歌单 */
export interface KugouPlaylist {
  /** 全局歌单 ID */
  id: string;
  /** 歌单名称 */
  name: string;
  /** 封面 */
  cover: string;
  /** 简介 */
  description?: string;
  /** 歌曲数量 */
  count?: number;
  /** 创建者 */
  creator?: string;
  /** 创建者 ID */
  creatorId?: number;
  /** 播放量 */
  playCount?: number;
  /** 标签 */
  tags?: string[];
  /** 用户歌单 listid */
  listid?: string;
  /** 是否为用户自建/收藏歌单 */
  isUser?: boolean;
}

/** 酷狗歌手 */
export interface KugouArtist {
  id: string;
  name: string;
  avatar?: string;
  fansCount?: number;
  songCount?: number;
  albumCount?: number;
  intro?: string;
}

/** 酷狗专辑 */
export interface KugouAlbum {
  id: string;
  name: string;
  cover?: string;
  artist?: string;
  artistId?: string;
  publishTime?: string;
  songCount?: number;
  description?: string;
}

/** 酷狗排行榜 */
export interface KugouRank {
  id: string;
  name: string;
  cover: string;
  playCount?: number;
  intro?: string;
}

/** 酷狗用户 */
export interface KugouUser {
  userid: string;
  nickname: string;
  avatar?: string;
  vipType?: number;
}

/** 酷狗二维码状态 */
export interface KugouQrState {
  /** 0 过期，1 等待扫码，2 待确认，4 登录成功 */
  status: number;
  token?: string;
  userid?: string;
}

/** 酷狗卡片数据 */
export interface KugouCardItem {
  id: string;
  name: string;
  cover?: string;
  avatar?: string;
  creator?: string;
  artist?: string;
  playCount?: number;
  fansCount?: number;
  songCount?: number;
  publishTime?: string;
}

/** 酷狗接口原始数据 */
export type KugouRaw = Record<string, any>;
