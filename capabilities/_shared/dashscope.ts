import type { ErrorRule } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN } from "./ark.js";

/** 阿里云百炼 DashScope 官方北京地域 API base URL */
export const DASHSCOPE_BASE_URL = "https://dashscope.aliyuncs.com/api/v1";

export const DASHSCOPE_DOCS = {
  qwenImage: "https://help.aliyun.com/zh/model-studio/qwen-image-api",
  wanImage: "https://help.aliyun.com/zh/model-studio/wan2-7-image-api-reference",
  wanVideo: "https://help.aliyun.com/zh/model-studio/text-to-video-api-reference",
  wanI2v: "https://help.aliyun.com/zh/model-studio/image-to-video-api-reference",
  errors: "https://help.aliyun.com/zh/model-studio/error-code",
};

export { BASE_URL_PATTERN };

export const DASHSCOPE_COMMON_ERRORS: ErrorRule[] = [
  {
    id: "invalid-image",
    match: { regex: "URL hostname cannot be resolved|Failed to download image|Failed to establish a new connection|InvalidURL" },
    hint: "参考图片或媒体 URL 无法下载：检查链接是否公网可访问、是否过期或域名拼写错误。",
    nextAction: "fix_input",
  },
  {
    id: "content-safety",
    match: { regex: "DataInspectionFailed|InputDataInspectionFailed|OutputDataInspectionFailed" },
    hint: "输入或输出未通过阿里云内容安全审核。修改提示词或参考素材后再试。",
    nextAction: "fix_input",
  },
  {
    id: "invalid-parameter",
    match: { contains: "InvalidParameter" },
    hint: "请求参数不合法：检查 size（使用星号 width*height）、duration、n 或图片格式限制。",
    nextAction: "fix_input",
  },
  {
    id: "account-overdue",
    match: { regex: "Arrearage|AllocationQuota\\.FreeTierOnly" },
    hint: "阿里云百炼账户欠费或免费额度已用尽：请到控制台充值或开通按量付费。",
    nextAction: "ask_user",
    retryable: false,
  },
  {
    id: "rate-limited",
    match: { status: 429 },
    hint: "触发百炼限流（Throttling）。SDK 已退避重试，仍失败请稍后再试或提高配额。",
    nextAction: "wait",
  },
  {
    id: "auth",
    match: { status: [401, 403] },
    hint: "DASHSCOPE_API_KEY 无效、过期或无权访问该模型：检查百炼控制台 API Key 与地域（北京/新加坡密钥不通用）。",
    nextAction: "ask_user",
  },
  {
    id: "outcome-unknown",
    match: { status: [500, 502, 503, 504] },
    hint: "结果不明：任务可能已受理并计费。不要自动重发，请到百炼控制台核对任务状态后再用 resolve() 结单。",
  },
];
