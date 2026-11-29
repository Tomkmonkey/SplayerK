/**
 * 酷狗登录态（独立于网易云）
 * 供请求模块读取，避免 store 与 request 循环依赖
 */

export interface KugouSession {
  dfid?: string;
  token?: string;
  userid?: string;
}

let session: KugouSession = {};

/**
 * 获取当前酷狗会话
 */
export const getKugouSession = (): KugouSession => {
  if (!session.dfid && !session.token) {
    // 页面刷新后从持久化数据恢复
    try {
      const raw = localStorage.getItem("kugou-store");
      if (raw) {
        const state = JSON.parse(raw) as KugouSession;
        session = {
          dfid: state.dfid || "",
          token: state.token || "",
          userid: state.userid || "",
        };
      }
    } catch {
      // 忽略解析错误
    }
  }
  return session;
};

/**
 * 更新酷狗会话
 */
export const setKugouSession = (value: KugouSession): void => {
  session = { ...session, ...value };
};

/**
 * 生成酷狗接口需要的 cookie 字符串
 */
export const getKugouCookie = (): string => {
  const current = getKugouSession();
  return Object.entries(current)
    .filter(([, value]) => Boolean(value))
    .map(([key, value]) => `${key}=${value}`)
    .join(";");
};
