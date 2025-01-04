import { useEffect, useState } from "react";
import { Table, Modal, Form, Input, Button, message } from "antd";
import { getAllPositions, createPosition, deletePosition, updatePosition } from "../../api/PositionAPI";

const PositionPage = () => {
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [selectedPosition, setSelectedPosition] = useState(null);

  useEffect(() => {
    fetchPositions();
  }, []);

  const fetchPositions = async () => {
    setLoading(true);
    try {
      const result = await getAllPositions();
      setPositions(result.AllPosition);
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể tải danh sách vị trí");
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePosition = async (values) => {
    try {
      await createPosition(values);
      message.success("Vị trí đã được tạo thành công!");
      setIsModalOpen(false);
      form.resetFields();
      fetchPositions();
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể tạo vị trí");
    }
  };

  const handleUpdatePosition = async (values) => {
    try {
      await updatePosition({ ...values, positionID: selectedPosition._id });
      message.success("Vị trí đã được cập nhật thành công!");
      setIsEditModalOpen(false);
      setSelectedPosition(null);
      fetchPositions();
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể cập nhật vị trí");
    }
  };

  const handleDeletePosition = (positionID) => {
    Modal.confirm({
      title: "Xác nhận xóa vị trí",
      content: "Bạn có chắc chắn muốn xóa vị trí này?",
      okText: "Có",
      okType: "danger",
      cancelText: "Không",
      onOk: async () => {
        try {
          await deletePosition(positionID);
          message.success("Vị trí đã được xóa thành công!");
          fetchPositions();
        // eslint-disable-next-line no-unused-vars
        } catch (error) {
          message.error("Không thể xóa vị trí");
        }
      },
    });
  };

  const columns = [
    {
      title: "Mã Vị Trí",
      dataIndex: "positionCode",
      key: "positionCode",
    },
    {
      title: "Tên Vị Trí",
      dataIndex: "positionName",
      key: "positionName",
    },
    {
      title: "Số Lượng Người Dùng",
      dataIndex: "userCount",
      key: "userCount",
    },
    {
      title: "Hành Động",
      key: "actions",
      render: (_, record) => (
        <>
          <Button
            onClick={() => {
              setSelectedPosition(record);
              form.setFieldsValue({ positionCode: record.positionCode, positionName: record.positionName });
              setIsEditModalOpen(true);
            }}
            style={{ marginRight: 8 }}
          >
            Chỉnh Sửa
          </Button>
          <Button danger onClick={() => handleDeletePosition(record._id)}>
            Xóa
          </Button>
        </>
      ),
    },
  ];

  return (
    <div style={{ padding: "20px" }}>
      <Button
        type="primary"
        onClick={() => setIsModalOpen(true)}
        style={{ marginBottom: "20px" }}
      >
        Thêm Vị Trí
      </Button>

      <Table
        dataSource={positions}
        columns={columns}
        rowKey="_id"
        loading={loading}
        pagination={{ pageSize: 5 }}
        locale={{
          emptyText: "Không có dữ liệu", // Thêm thông báo khi không có dữ liệu
        }}
      />

      {/* Modal Thêm Vị Trí */}
      <Modal
        title="Thêm Vị Trí Mới"
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          form.resetFields(); // Reset form khi đóng modal
        }}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreatePosition}>
          <Form.Item
            label="Mã Vị Trí"
            name="positionCode"
            rules={[{ required: true, message: "Vui lòng nhập mã vị trí!" }]}
          >
            <Input placeholder="Nhập mã vị trí" />
          </Form.Item>
          <Form.Item
            label="Tên Vị Trí"
            name="positionName"
            rules={[{ required: true, message: "Vui lòng nhập tên vị trí!" }]}
          >
            <Input placeholder="Nhập tên vị trí" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" style={{ width: "100%" }}>
              Tạo
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Chỉnh Sửa Vị Trí */}
      <Modal
        title="Chỉnh Sửa Vị Trí"
        open={isEditModalOpen}
        onCancel={() => {
          setIsEditModalOpen(false);
          setSelectedPosition(null); // Reset selected position khi đóng modal
          form.resetFields(); // Reset form
        }}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleUpdatePosition}>
          <Form.Item
            label="Mã Vị Trí"
            name="positionCode"
            rules={[{ required: true, message: "Vui lòng nhập mã vị trí!" }]}
          >
            <Input placeholder="Nhập mã vị trí" />
          </Form.Item>
          <Form.Item
            label="Tên Vị Trí"
            name="positionName"
            rules={[{ required: true, message: "Vui lòng nhập tên vị trí!" }]}
          >
            <Input placeholder="Nhập tên vị trí" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" style={{ width: "100%" }}>
              Cập Nhật
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PositionPage;
