import { Descriptions, Tabs, Typography } from "antd";
import dayjs from "dayjs";
import type { RequestRecord } from "../types";

const { Paragraph, Text } = Typography;

function formatJson(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

interface RequestDetailProps {
  request: RequestRecord | null;
}

export function RequestDetail({ request }: RequestDetailProps) {
  if (!request) {
    return (
      <div style={{ padding: 24, color: "#999", textAlign: "center" }}>
        点击左侧请求查看详情
      </div>
    );
  }

  const tabItems = [
    {
      key: "basic",
      label: "基本信息",
      children: (
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="请求时间">
            {dayjs(request.timestamp).format("YYYY-MM-DD HH:mm:ss.SSS")}
          </Descriptions.Item>
          <Descriptions.Item label="请求方式">{request.method}</Descriptions.Item>
          <Descriptions.Item label="源 IP">{request.ip}</Descriptions.Item>
          <Descriptions.Item label="请求 URL">{request.url}</Descriptions.Item>
          <Descriptions.Item label="响应状态码">{request.statusCode}</Descriptions.Item>
          <Descriptions.Item label="响应耗时">{request.responseTime} ms</Descriptions.Item>
          <Descriptions.Item label="参数">
            <Paragraph>
              <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{formatJson(request.params)}</pre>
            </Paragraph>
          </Descriptions.Item>
        </Descriptions>
      ),
    },
    {
      key: "response",
      label: "响应内容",
      children: (
        <pre style={{ background: "#f5f5f5", padding: 12, borderRadius: 6, overflow: "auto" }}>
          {request.responseContent || "(空)"}
        </pre>
      ),
    },
    {
      key: "responseHeaders",
      label: "响应头",
      children: (
        <pre style={{ background: "#f5f5f5", padding: 12, borderRadius: 6, overflow: "auto" }}>
          {formatJson(request.responseHeaders)}
        </pre>
      ),
    },
    {
      key: "headers",
      label: "请求头",
      children: (
        <pre style={{ background: "#f5f5f5", padding: 12, borderRadius: 6, overflow: "auto" }}>
          {formatJson(request.headers)}
        </pre>
      ),
    },
    {
      key: "body",
      label: "请求体",
      children: (
        <pre style={{ background: "#f5f5f5", padding: 12, borderRadius: 6, overflow: "auto" }}>
          {formatJson(request.body) || "(空)"}
        </pre>
      ),
    },
  ];

  return (
    <div style={{ padding: "0 16px 16px" }}>
      <Text strong style={{ fontSize: 16 }}>
        请求详情
      </Text>
      <Tabs items={tabItems} style={{ marginTop: 12 }} />
    </div>
  );
}
