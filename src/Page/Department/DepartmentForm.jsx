import { useEffect, useState } from "react";
import { Table, Modal, Form, Input, Button, message, Popconfirm } from "antd";
import { getAllDepartments, createDepartment, deleteDepartment, updateDepartment } from "../../api/DepartmentAPI";

const DepartmentPage = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [selectedDepartment, setSelectedDepartment] = useState(null);

  // Fetch all departments from API
  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const result = await getAllDepartments();
      setDepartments(result.AllDepartment);
    } catch {
      message.error("Lỗi khi lấy dữ liệu phòng ban");
      window.location.reload();
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDepartment = async (values) => {
    try {
      await createDepartment(values);
      message.success("Tạo phòng ban thành công!");
      setIsModalOpen(false);
      form.resetFields();
      fetchDepartments();
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Tạo phòng ban thất bại");
    }
  };

  const handleUpdateDepartment = async (values) => {
    try {
      await updateDepartment({ ...values, departmentID: selectedDepartment._id });
      message.success("Cập nhật phòng ban thành công!");
      setIsEditModalOpen(false);
      setSelectedDepartment(null);
      fetchDepartments();
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Cập nhật phòng ban thất bại");
    }
  };

  const handleDeleteDepartment = async (departmentID) => {
    try {
      await deleteDepartment(departmentID);
      message.success("Xóa phòng ban thành công!");
      fetchDepartments();
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Xóa phòng ban thất bại");
    }
  };

  const columns = [
    {
      title: "Mã Phòng Ban",
      dataIndex: "departmentCode",
      key: "departmentCode",
    },
    {
      title: "Tên Phòng Ban",
      dataIndex: "departmentName",
      key: "departmentName",
    },
    {
      title: "Số lượng User",
      dataIndex: "userCount",  // Cột này sẽ hiển thị userCount từ backend
      key: "userCount",
      render: (userCount) => userCount || 0, // Hiển thị 0 nếu không có user
    },
    {
      title: "Hành Động",
      key: "actions",
      render: (_, record) => (
        <>
          <Button
            onClick={() => {
              setSelectedDepartment(record);
              form.setFieldsValue({ departmentCode: record.departmentCode, departmentName: record.departmentName });
              setIsEditModalOpen(true);
            }}
            style={{ marginRight: 8 }}
          >
            Chỉnh Sửa
          </Button>
          <Popconfirm
            title="Bạn có chắc chắn muốn xóa phòng ban này không?"
            onConfirm={() => handleDeleteDepartment(record._id)}
            okText="Có"
            cancelText="Không"
          >
            <Button danger>
              Xóa
            </Button>
          </Popconfirm>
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
        Thêm Phòng Ban
      </Button>

      <Table
        dataSource={departments}
        columns={columns}
        rowKey="_id"
        loading={loading}
        pagination={{ pageSize: 5 }}
      />

      {/* Modal Thêm Phòng Ban */}
      <Modal
        title="Thêm Phòng Ban Mới"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreateDepartment}>
          <Form.Item
            label="Mã Phòng Ban"
            name="departmentCode"
            rules={[{ required: true, message: "Vui lòng nhập mã phòng ban!" }]}
          >
            <Input placeholder="Nhập mã phòng ban" />
          </Form.Item>
          <Form.Item
            label="Tên Phòng Ban"
            name="departmentName"
            rules={[{ required: true, message: "Vui lòng nhập tên phòng ban!" }]}
          >
            <Input placeholder="Nhập tên phòng ban" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" style={{ width: "100%" }}>
              Tạo
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Chỉnh Sửa Phòng Ban */}
      <Modal
        title="Chỉnh Sửa Phòng Ban"
        open={isEditModalOpen}
        onCancel={() => setIsEditModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleUpdateDepartment}>
          <Form.Item
            label="Mã Phòng Ban"
            name="departmentCode"
            rules={[{ required: true, message: "Vui lòng nhập mã phòng ban!" }]}
          >
            <Input placeholder="Nhập mã phòng ban" />
          </Form.Item>
          <Form.Item
            label="Tên Phòng Ban"
            name="departmentName"
            rules={[{ required: true, message: "Vui lòng nhập tên phòng ban!" }]}
          >
            <Input placeholder="Nhập tên phòng ban" />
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

export default DepartmentPage;
