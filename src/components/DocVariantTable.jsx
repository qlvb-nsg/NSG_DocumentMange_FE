import { Table, Button, Popconfirm, Spin } from "antd";

// eslint-disable-next-line react/prop-types
const DocVariantTable = ({ data, onEdit, onDelete, loading }) => {
  const columns = [
    {
      title: "STT",
      dataIndex: "index",
      key: "index",
      render: (text, record, index) => index + 1,
      width: 60,
    },
    {
      title: "Tên loại văn bản",
      dataIndex: "docVariantName",
      key: "docVariantName",
      sorter: (a, b) => a.docVariantName.localeCompare(b.docVariantName),
    },
    {
      title: "Tổng văn bản đi",
      dataIndex: "sent",
      key: "sent",
      render: (sent) => sent || 0,
      sorter: (a, b) => a.sent - b.sent,
    },
    {
      title: "Tổng văn bản đến",
      dataIndex: "received",
      key: "received",
      render: (received) => received || 0,
      sorter: (a, b) => a.received - b.received,
    },
    {
      title: "Thao tác",
      key: "action",
      render: (text, record) => (
        <div className="flex gap-2">
          <Button
            type="primary"
            size="small"
            onClick={() => onEdit(record)}
            disabled={loading}
          >
            Sửa
          </Button>
          <Popconfirm
            title="Bạn chắc chắn muốn xóa?"
            onConfirm={() => onDelete(record.docVariantId)}
            okText="Xóa"
            cancelText="Hủy"
            disabled={loading}
          >
            <Button type="primary" danger size="small" disabled={loading}>
              Xóa
            </Button>
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <Spin spinning={loading}>
      <Table
        columns={columns}
        dataSource={data}
        rowKey="docVariantId"
        pagination={false}
        scroll={{ x: "max-content" }}
        className="shadow-md rounded-lg border border-gray-200"
      />
    </Spin>
  );
};

export default DocVariantTable;