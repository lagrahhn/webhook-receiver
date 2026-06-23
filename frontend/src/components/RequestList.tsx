import { List, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { RequestRecord } from "../types";

const { Text } = Typography;

const METHOD_COLORS: Record<string, string> = {
  GET: "green",
  POST: "blue",
  PUT: "orange",
  PATCH: "purple",
  DELETE: "red",
};

interface RequestListProps {
  requests: RequestRecord[];
  selectedId: string | null;
  onSelect: (request: RequestRecord) => void;
}

export function RequestList({ requests, selectedId, onSelect }: RequestListProps) {
  return (
    <List
      dataSource={requests}
      locale={{ emptyText: "暂无请求，向 Webhook URL 发送请求即可" }}
      renderItem={(item, index) => (
        <List.Item
          onClick={() => onSelect(item)}
          style={{
            cursor: "pointer",
            padding: "12px 16px",
            background: selectedId === item.id ? "#e6f4ff" : undefined,
            borderBottom: "1px solid #f0f0f0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", flexWrap: "wrap" }}>
            <Text type="secondary" style={{ minWidth: 28 }}>
              {requests.length - index}
            </Text>
            <Tag color={METHOD_COLORS[item.method] || "default"}>{item.method}</Tag>
            <Text ellipsis style={{ flex: 1, minWidth: 80 }}>
              {item.ip}
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {dayjs(item.timestamp).format("YYYY-MM-DD HH:mm:ss")}
            </Text>
          </div>
        </List.Item>
      )}
    />
  );
}
