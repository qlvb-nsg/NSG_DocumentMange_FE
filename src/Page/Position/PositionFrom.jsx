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
      message.error("Không thể tải danh sách chức vụ ");
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePosition = async (values) => {
    try {
      await createPosition(values);
      message.success("chức vụ  đã được tạo thành công!");
      setIsModalOpen(false);
      form.resetFields();
      fetchPositions();
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể tạo chức vụ ");
    }
  };

  const handleUpdatePosition = async (values) => {
    try {
      await updatePosition({ ...values, positionID: selectedPosition._id });
      message.success("chức vụ  đã được cập nhật thành công!");
      setIsEditModalOpen(false);
      setSelectedPosition(null);
      fetchPositions();
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể cập nhật chức vụ ");
    }
  };

  const handleDeletePosition = (positionID) => {
    Modal.confirm({
      title: "Xác nhận xóa chức vụ ",
      content: "Bạn có chắc chắn muốn xóa chức vụ  này?",
      okText: "Có",
      okType: "danger",
      cancelText: "Không",
      onOk: async () => {
        try {
          await deletePosition(positionID);
          message.success("chức vụ  đã được xóa thành công!");
          fetchPositions();
        // eslint-disable-next-line no-unused-vars
        } catch (error) {
          message.error("Không thể xóa chức vụ ");
        }
      },
    });
  };

  const columns = [
    {
      title: "Mã chức vụ ",
      dataIndex: "positionCode",
      key: "positionCode",
    },
    {
      title: "Tên chức vụ ",
      dataIndex: "positionName",
      key: "positionName",
    },
    {
      title: "Số lượng người dùng",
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
        Thêm chức vụ 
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

      {/* Modal Thêm chức vụ  */}
      <Modal
        title="Thêm chức vụ  Mới"
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          form.resetFields(); // Reset form khi đóng modal
        }}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreatePosition}>
          <Form.Item
            label="Mã chức vụ "
            name="positionCode"
            rules={[{ required: true, message: "Vui lòng nhập mã chức vụ !" }]}
          >
            <Input placeholder="Nhập mã chức vụ " />
          </Form.Item>
          <Form.Item
            label="Tên chức vụ "
            name="positionName"
            rules={[{ required: true, message: "Vui lòng nhập tên chức vụ !" }]}
          >
            <Input placeholder="Nhập tên chức vụ " />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" style={{ width: "100%" }}>
              Tạo
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Chỉnh Sửa chức vụ  */}
      <Modal
        title="Chỉnh Sửa chức vụ "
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
            label="Mã chức vụ "
            name="positionCode"
            rules={[{ required: true, message: "Vui lòng nhập mã chức vụ !" }]}
          >
            <Input placeholder="Nhập mã chức vụ " />
          </Form.Item>
          <Form.Item
            label="Tên chức vụ "
            name="positionName"
            rules={[{ required: true, message: "Vui lòng nhập tên chức vụ !" }]}
          >
            <Input placeholder="Nhập tên chức vụ " />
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
