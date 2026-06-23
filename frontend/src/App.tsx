import {
  CopyOutlined,
  DeleteOutlined,
  LinkOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Col,
  InputNumber,
  Layout,
  message,
  Modal,
  Row,
  Space,
  Switch,
  Tabs,
  Typography,
} from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as api from "./api/client";
import { RequestDetail } from "./components/RequestDetail";
import { RequestList } from "./components/RequestList";
import { ResponseSettings } from "./components/ResponseSettings";
import { useSocket } from "./hooks/useSocket";
import type { RequestRecord, SessionConfig } from "./types";

const { Header, Content } = Layout;
const { Title, Text, Paragraph } = Typography;

const UUID_STORAGE_KEY = "webhook_uuid";

function isValidUuid(uuid: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid);
}

function getWebhookUrl(uuid: string): string {
  const base = import.meta.env.VITE_WEBHOOK_BASE_URL || window.location.origin;
  return `${base.replace(/\/$/, "")}/webhook/${uuid}`;
}

export default function App() {
  const { uuid: routeUuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<SessionConfig | null>(null);
  const [requests, setRequests] = useState<RequestRecord[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<RequestRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  const uuid = session?.uuid ?? routeUuid ?? null;
  const webhookUrl = useMemo(() => (uuid ? getWebhookUrl(uuid) : ""), [uuid]);

  const loadSession = useCallback(async (id: string) => {
    const data = await api.getSession(id);
    setSession(data);
    return data;
  }, []);

  const loadRequests = useCallback(async (id: string) => {
    const data = await api.listRequests(id);
    setRequests(data);
    return data;
  }, []);

  const init = useCallback(async () => {
    setLoading(true);
    try {
      let id = routeUuid;
      // 验证是否是有效的 UUID，如果不是（比如 "hooks"），则忽略
      if (id && !isValidUuid(id)) {
        id = undefined;
      }
      if (!id) {
        id = localStorage.getItem(UUID_STORAGE_KEY) || undefined;
        if (!id || !isValidUuid(id)) {
          const created = await api.createSession();
          id = created.uuid;
        }
        // 使用相对路径导航，basename 会自动处理
        navigate(`/${id}`, { replace: true });
      }
      if (id) {
        localStorage.setItem(UUID_STORAGE_KEY, id);
        await loadSession(id);
        await loadRequests(id);
      }
    } catch {
      message.error("加载失败，请刷新重试");
    } finally {
      setLoading(false);
    }
  }, [routeUuid, navigate, loadSession, loadRequests]);

  useEffect(() => {
    init();
  }, [init]);

  useSocket({
    uuid,
    onNewRequest: (request) => {
      setRequests((prev) => [request, ...prev.filter((r) => r.id !== request.id)]);
    },
    onListeningStopped: () => {
      setSession((prev) => {
        if (!prev) return prev;
        message.warning(`监听已自动关闭（${prev.inactivityMinutes} 分钟无活动）`);
        return { ...prev, isListening: false };
      });
    },
  });

  const handleRefresh = async () => {
    if (!uuid) return;
    const data = await loadRequests(uuid);
    message.success(`已刷新，共 ${data.length} 条请求`);
  };

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(webhookUrl);
    message.success("Webhook URL 已复制");
  };

  const handleClear = async () => {
    if (!uuid) return;
    try {
      await api.clearRequests(uuid);
      setRequests([]);
      setSelectedRequest(null);
      setClearModalOpen(false);
      message.success("列表已清空");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "清空失败，请重试";
      message.error(msg);
    }
  };

  const handleToggleListening = async (listening: boolean) => {
    if (!uuid) return;
    const updated = await api.updateSession(uuid, { isListening: listening });
    setSession(updated);
    message.success(listening ? "已开始监听" : "已停止监听");
  };

  const handleSaveResponse = async (values: {
    responseContent: string;
    responseHeaders: Record<string, unknown>;
    statusCode: number;
  }) => {
    if (!uuid) return;
    try {
      const updated = await api.updateSession(uuid, values);
      setSession(updated);
      message.success("响应设置已保存");
    } catch {
      message.error("保存响应设置失败，请重试");
    }
  };

  const handleInactivityChange = async (value: number | null) => {
    if (!uuid || value === null || value < 1) return;
    const updated = await api.updateSession(uuid, { inactivityMinutes: value });
    setSession(updated);
    message.success(`活动时间已更新为 ${value} 分钟`);
  };

  if (loading || !session || !uuid) {
    return (
      <Layout style={{ minHeight: "100vh" }}>
        <Content style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Text>加载中...</Text>
        </Content>
      </Layout>
    );
  }

  const tabItems = [
    {
      key: "requests",
      label: "请求列表",
      children: (
        <Row gutter={16}>
          <Col xs={24} lg={10}>
            <Card
              title="接收记录"
              size="small"
              styles={{ body: { padding: 0, maxHeight: "calc(100vh - 280px)", overflow: "auto" } }}
            >
              <RequestList
                requests={requests}
                selectedId={selectedRequest?.id ?? null}
                onSelect={setSelectedRequest}
              />
            </Card>
          </Col>
          <Col xs={24} lg={14}>
            <Card size="small" styles={{ body: { minHeight: 400 } }}>
              <RequestDetail request={selectedRequest} />
            </Card>
          </Col>
        </Row>
      ),
    },
    {
      key: "settings",
      label: "响应设置",
      children: <ResponseSettings session={session} onSave={handleSaveResponse} />,
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh", background: "#f5f5f5" }}>
      <Header style={{ background: "#fff", padding: "0 24px", borderBottom: "1px solid #f0f0f0" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <Title level={4} style={{ margin: 0 }}>
            Webhook 接收器
          </Title>
          <Space wrap>
            <Text type="secondary">监听状态</Text>
            <Switch
              checked={session.isListening}
              checkedChildren={<PlayCircleOutlined />}
              unCheckedChildren={<PauseCircleOutlined />}
              onChange={handleToggleListening}
            />
            <Text type="secondary">自动关闭(分钟)</Text>
            <InputNumber
              min={1}
              max={1440}
              value={session.inactivityMinutes}
              onChange={handleInactivityChange}
              style={{ width: 80 }}
            />
          </Space>
        </div>
      </Header>

      <Content style={{ padding: 24, maxWidth: 1400, margin: "0 auto", width: "100%" }}>
        <Card style={{ marginBottom: 16 }}>
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            <div>
              <Text type="secondary">你的 Webhook 地址</Text>
              <Paragraph copyable={{ text: webhookUrl }} style={{ margin: "8px 0 0" }}>
                <LinkOutlined /> {webhookUrl}
              </Paragraph>
            </div>
            <Space wrap>
              <Button icon={<CopyOutlined />} onClick={handleCopyUrl}>
                复制 URL
              </Button>
              <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
                刷新列表
              </Button>
              <Button icon={<DeleteOutlined />} danger onClick={() => setClearModalOpen(true)}>
                清空列表
              </Button>
            </Space>
          </Space>
        </Card>

        <Card>
          <Tabs items={tabItems} />
        </Card>
      </Content>

      <Modal
        title="清空列表"
        open={clearModalOpen}
        onOk={handleClear}
        onCancel={() => setClearModalOpen(false)}
        okText="确定"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        确定删除当前会话下的所有请求记录吗？
      </Modal>
    </Layout>
  );
}
