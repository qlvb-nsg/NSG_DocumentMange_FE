import { Table, Button, Popconfirm } from "antd";

// eslint-disable-next-line react/prop-types
const DocVariantTable = ({ data, onEdit, onDelete, loading }) => {
    const columns = [
        {
            title: "Tên loại văn bản",
            dataIndex: "docVariantName",
            key: "docVariantName",
        },
        {
            title: "Tổng số",
            dataIndex: "total",
            key: "total",
        },
        {
            title: "Hành động",
            key: "actions",
            render: (text, record) => (
                <div className="flex gap-2">
                    <Button
                        type="primary"
                        onClick={() => onEdit(record)}
                        disabled={loading}
                    >
                        Sửa
                    </Button>
                    <Popconfirm
                        title="Bạn có chắc chắn muốn xóa?"
                        onConfirm={() => onDelete(record.docVariantId)}
                        okText="Có"
                        cancelText="Không"
                        disabled={loading}
                    >
                        <Button danger disabled={loading}>
                            Xóa
                        </Button>
                    </Popconfirm>
                </div>
            ),
        },
    ];

    return (
        <Table
            columns={columns}
            dataSource={data}
            rowKey="docVariantId"
            loading={loading}
        />
    );
};

export default DocVariantTable;