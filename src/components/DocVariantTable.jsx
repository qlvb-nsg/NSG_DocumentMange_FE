// eslint-disable-next-line no-unused-vars
import React from "react";
import { Table, Button, Popconfirm } from "antd";

// eslint-disable-next-line react/prop-types
const DocVariantTable = ({ data, onEdit, onDelete }) => {
    const columns = [
        {
            title: "Tên Document Variant",
            dataIndex: "docVariantName",
            key: "docVariantName",
        },
        {
            title: "Hành động",
            key: "actions",
            render: (text, record) => (
                <div className="flex gap-2">
                    <Button type="primary" onClick={() => onEdit(record)}>
                        Sửa
                    </Button>
                    <Popconfirm
                        title="Bạn có chắc chắn muốn xóa?"
                        onConfirm={() => onDelete(record._id)}
                        okText="Có"
                        cancelText="Không"
                    >
                        <Button danger>Xóa</Button>
                    </Popconfirm>
                </div>
            ),
        },
    ];

    return <Table columns={columns} dataSource={data} rowKey="_id" />;
};

export default DocVariantTable;
