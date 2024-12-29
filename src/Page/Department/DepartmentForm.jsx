/* eslint-disable no-unused-vars */
import { useEffect, useState } from "react";
import { getAllDepartments, createDepartment } from "../../api/DepartmentAPI";
import { Table, Modal, Form, Input, Button, message } from "antd";

const DepartmentPage = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  // Phân trang
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 5,
    total: 0,
  });

  useEffect(() => {
    fetchDepartments(pagination.current, pagination.pageSize);
  }, [pagination.current, pagination.pageSize]);

  const fetchDepartments = async (page = 1, pageSize = 5) => {
    setLoading(true);
    try {
      const result = await getAllDepartments({ page, limit: pageSize });
      setDepartments(result.AllDepartment);
      setPagination({
        ...pagination,
        total: result.total, // Tổng số phòng ban từ API
      });
    } catch (error) {
      message.error("Failed to fetch departments");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDepartment = async (values) => {
    try {
      await createDepartment(values);
      message.success("Department created successfully!");
      setIsModalOpen(false);
      form.resetFields();
      fetchDepartments(pagination.current, pagination.pageSize);
    } catch (error) {
      message.error("Failed to create department");
    }
  };

  // Thay đổi trang hoặc số lượng mục mỗi trang
  const handleTableChange = (pagination) => {
    setPagination({
      ...pagination,
      current: pagination.current,
      pageSize: pagination.pageSize,
    });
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
      title: "Hành Động",
      key: "actions",
      render: (_, record) => (
        <Button
          danger
          onClick={() => alert(`Xóa phòng ban: ${record.departmentCode}`)}
        >
          Xóa
        </Button>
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
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          showSizeChanger: true, // Cho phép thay đổi số lượng dòng/trang
        }}
        onChange={handleTableChange}
      />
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
            rules={[
              { required: true, message: "Vui lòng nhập mã phòng ban!" },
            ]}
          >
            <Input placeholder="Nhập mã phòng ban" />
          </Form.Item>
          <Form.Item
            label="Tên Phòng Ban"
            name="departmentName"
            rules={[
              { required: true, message: "Vui lòng nhập tên phòng ban!" },
            ]}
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
    </div>
  );
};

export default DepartmentPage;
