import axios from "axios";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { serverLog } from "../../main/logger";

/**
 * 酷狗 API 地址
 * 开发环境可通过 KUGOU_API_URL 指向本地 KuGouMusicApi
 */
const KUGOU_API_URL = process.env["KUGOU_API_URL"] || "http://127.0.0.1:3000";

/**
 * 初始化酷狗 API 代理
 */
export const initKugouAPI = async (fastify: FastifyInstance) => {
  // 主信息
  fastify.get("/kugou", (_, reply) => {
    reply.send({
      name: "KuGouMusicApi",
      description: "KuGou Music API proxy",
      url: KUGOU_API_URL,
      list: ["/api/kugou/search", "/api/kugou/song/url"],
    });
  });

  /**
   * 代理请求
   */
  const proxyHandler = async (req: FastifyRequest, reply: FastifyReply) => {
    const { "*": requestPath } = req.params as { "*": string };
    try {
      const response = await axios.request({
        baseURL: KUGOU_API_URL,
        url: `/${requestPath || ""}`,
        method: req.method as "GET" | "POST",
        params: req.query,
        data: req.body,
        timeout: 30000,
        validateStatus: () => true,
        headers: {
          "User-Agent": String(req.headers["user-agent"] || "SPlayer"),
        },
      });
      return reply.status(response.status).send(response.data);
    } catch (error) {
      serverLog.error("❌ KuGou API Error:", error);
      return reply.status(502).send({ error: "KuGou API request failed" });
    }
  };

  fastify.get("/kugou/*", proxyHandler);
  fastify.post("/kugou/*", proxyHandler);

  serverLog.info("🌐 Register KuGou API successfully");
};
