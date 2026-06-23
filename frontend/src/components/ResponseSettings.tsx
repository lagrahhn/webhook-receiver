import { Button, Form, Input, InputNumber, message, Space } from "antd";
import { useEffect } from "react";
import type { SessionConfig } from "../types";

interface ResponseSettingsProps {
  session: SessionConfig;
  onSave: (values: {
    responseContent: string;
    responseHeaders: Record<string, unknown>;
    statusCode: number;
  }) => Promise<void>;
}

export function ResponseSettings({ session, onSave }: ResponseSettingsProps) {
  const [form] = Form.useForm();

  useEffect(() => {
    form.setFieldsValue({
      responseContent: session.responseContent,
      responseHeaders: JSON.stringify(session.responseHeaders, null, 2),
      statusCode: session.statusCode,
    });
  }, [session, form]);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      let headers: Record<string, unknown> = {};
      if (values.responseHeaders?.trim()) {
        headers = JSON.parse(values.responseHeaders);
      }
      await onSave({
        responseContent: values.responseContent || "",
        responseHeaders: headers,
        statusCode: values.statusCode ?? 200,
      });
    } catch (err) {
      if (err instanceof SyntaxError) {
        message.error("响应头 JSON 格式不正确");
      }
    }
  };

  return (
    <Form form={form} layout="vertical" style={{ maxWidth: 480 }}>
      <Form.Item label="响应状态码" name="statusCode" rules={[{ required: true }]}>
        <InputNumber min={100} max={599} style={{ width: "100%" }} />
      </Form.Item>
      <Form.Item label="响应内容" name="responseContent">
        <Input.TextArea rows={4} placeholder="返回给请求方的响应正文" />
      </Form.Item>
      <Form.Item
        label="响应头 (JSON)"
        name="responseHeaders"
        rules={[
          {
            validator: (_, value) => {
              if (!value?.trim()) return Promise.resolve();
              try {
                JSON.parse(value);
                return Promise.resolve();
              } catch {
                return Promise.reject(new Error("请输入有效的 JSON"));
              }
            },
          },
        ]}
      >
        <Input.TextArea rows={6} placeholder='{"Content-Type": "application/json"}' />
      </Form.Item>
      <Space>
        <Button type="primary" onClick={handleSave}>
          保存响应设置
        </Button>
      </Space>
    </Form>
  );
}
