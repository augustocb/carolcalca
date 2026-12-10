/* Entrada do Cloudflare Worker que recebe os pedidos de impressão (ver servidor/pedido.ts). */
import { tratarPedido, type Env } from "./pedido";

// limite de envios por endereço IP (configurado em wrangler.toml)
type Limite = { limit: (o: { key: string }) => Promise<{ success: boolean }> };

export default {
  fetch: (req: Request, env: Env & { LIMITE: Limite }) =>
    tratarPedido(req, env, async () =>
      (await env.LIMITE.limit({ key: req.headers.get("CF-Connecting-IP") || "?" })).success),
};
