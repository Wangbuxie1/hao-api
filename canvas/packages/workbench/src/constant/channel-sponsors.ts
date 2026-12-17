// 豪API 二开：原项目在这里列出赞助商渠道。豪API 内置版只推荐本站，
// 服务地址取进入画布时豪API 写下的站点地址，没有时用当前域名。
export type ChannelSponsor = {
    id: string;
    name: string;
    description: string;
    baseUrl: string;
    website: string;
    logo: string;
};

export const HAO_BASE_URL_KEY = "hao-canvas:base-url";

function haoBaseUrl() {
    if (typeof window === "undefined") return "";
    try {
        const saved = window.localStorage.getItem(HAO_BASE_URL_KEY);
        if (saved && /^https?:\/\//i.test(saved)) return saved.replace(/\/+$/, "");
    } catch {
        // 浏览器不允许读本地存储时退回当前域名。
    }
    return window.location.origin;
}

const base = typeof window === "undefined" ? "/" : (import.meta.env?.BASE_URL ?? "/");

export const channelSponsors: ChannelSponsor[] = [
    {
        id: "hao",
        name: "豪API",
        description: "本站接口，用你在豪API 的密钥生图，按正常价格扣费",
        baseUrl: haoBaseUrl(),
        website: typeof window === "undefined" ? "" : window.location.origin,
        logo: `${base}hao-logo.svg`,
    },
];
