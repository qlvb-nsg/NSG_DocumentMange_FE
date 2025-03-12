import { useState, useEffect } from "react";
import { Select, Form, Button, Table, message, Typography, Spin, Modal, Input,Space } from "antd";
import { getAllUsers, updateUserInfo, deleteUser } from "../../api/auth";
import { Link } from "react-router-dom";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";

const { Title } = Typography;

const UserListPage = () => {
  const [users, setUsers] = useState([]); // Danh sách người dùng
  const [loading, setLoading] = useState(true); // Trạng thái loading
  const [isModalVisible, setIsModalVisible] = useState(false); // Hiển thị modal
  const [selectedUser, setSelectedUser] = useState(null); // Người dùng được chọn để chỉnh sửa
  const [form] = Form.useForm(); // Form instance
  const [currentUserRole, setCurrentUserRole] = useState(""); // Role của user hiện tại

  // Danh sách vai trò
  const roles = [
    { _id: "manager", name: "Manager" },
    { _id: "staff", name: "Staff" },
  ];

  // Lấy role của user từ token
  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      try {
        const decodedToken = jwtDecode(token);
        setCurrentUserRole(decodedToken.role || "");
      } catch (error) {
        console.error("Lỗi khi decode token:", error);
        setCurrentUserRole("");
      }
    }
  }, []);

  // Lấy danh sách người dùng từ API
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await getAllUsers();
        setUsers(response.users || []);
      } catch (error) {
        message.error("Lỗi khi tải danh sách người dùng!");
        console.error("Lỗi lấy dữ liệu người dùng:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Xóa người dùng
  const handleDelete = async (userId) => {
    Modal.confirm({
      title: "Bạn có chắc chắn muốn xóa người dùng này?",
      okText: "Xóa",
      cancelText: "Hủy",
      okType: "danger",
      onOk: async () => {
        try {
          const response = await deleteUser(userId);
          if (response.success) {
            setUsers(users.filter((user) => user._id !== userId)); // Cập nhật UI
            message.success("Xóa người dùng thành công!");
          } else {
            message.error(response.message || "Lỗi khi xóa người dùng!");
          }
        } catch (error) {
          message.error("Lỗi khi xóa người dùng!");
          console.error("Lỗi khi xóa:", error);
        }
      },
    });
  };

  // Mở modal chỉnh sửa
  const handleEdit = (user) => {
    setSelectedUser(user);
    form.setFieldsValue({
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
    });
    setIsModalVisible(true);
  };

  // Cập nhật thông tin người dùng
  const handleUpdate = async (values) => {
    if (!selectedUser) return;
    try {
      const updatedData = {
        name: values.name,
        email: values.email,
        mobile: values.mobile,
        role: values.role,
      };
      const response = await updateUserInfo(selectedUser._id, updatedData);
      if (response.success) {
        setUsers(
          users.map((user) =>
            user._id === selectedUser._id ? { ...user, ...updatedData } : user
          )
        );
        message.success("Cập nhật thông tin người dùng thành công!");
        setIsModalVisible(false);
        form.resetFields();
      } else {
        message.error(response.message || "Lỗi khi cập nhật thông tin người dùng!");
      }
    } catch (error) {
      message.error("Lỗi khi cập nhật thông tin người dùng!");
      console.error("Lỗi khi cập nhật:", error);
    }
  };
  // Kiểm tra quyền chỉnh sửa/xóa
  const hasPermission = () => {
    return currentUserRole === "admin" || currentUserRole === "manager";
  };

  // Cấu hình bảng
  const columns = [
    {
      title: "Tên Người Dùng",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      render: (email) => email || "Chưa có",
    },
    {
      title: "Số Điện Thoại",
      dataIndex: "mobile",
      key: "mobile",
    },
    {
      title: "Chức vụ",
      dataIndex: ["position", "positionName"],
      key: "position",
      render: (positionName) => positionName || "Không có",
      width: 180,
    },
    {
      title: "Phòng ban",
      dataIndex: ["department", "departmentName"],
      key: "department",
      render: (departmentName) => departmentName || "Không có",
      width: 200,
    },
    {
      title: "Vai Trò",
      dataIndex: "role",
      key: "role",
      render: (role) => role || "Chưa có",
    },
    {
      title: "Hành Động",
      key: "action",
      render: (_, record) =>
        hasPermission() && (
          <>
             <Space size="small">
            <Button type="primary" onClick={() => handleEdit(record)}>Sửa</Button>
            <Button type="default" danger onClick={() => handleDelete(record._id)}>Xóa</Button>
          </Space>
          </>
        ),
    },
  ];

  return (
    <div style={{ padding: 20, backgroundColor: "#f9f9f9", minHeight: "100vh" }}>
      <Title level={3} style={{ textAlign: "center", color: "#2C3E50" }}>
        Danh Sách Người Dùng
      </Title>
      <Form.Item>
        <Link to="/CreateUser">
          <Button type="primary" style={{ width: "20%", borderRadius: 6 }}>
            Tạo tài khoản
          </Button>
        </Link>
      </Form.Item>
      {loading ? (
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <Spin size="large" />
        </div>
      ) : (
        <Table columns={columns} dataSource={users} rowKey="_id" bordered pagination={{ pageSize: 5 }} />
      )}

      {/* Modal chỉnh sửa */}
      <Modal
        title="Chỉnh sửa thông tin"
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleUpdate} layout="vertical">
          <Form.Item name="name" label="Tên" rules={[{ required: true, message: "Vui lòng nhập tên!" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email">
            <Input disabled />
          </Form.Item>
          <Form.Item name="mobile" label="Số Điện Thoại">
            <Input />
          </Form.Item>
          <Form.Item name="role" label="Vai Trò" rules={[{ required: true, message: "Vui lòng chọn vai trò!" }]}>
            <Select placeholder="Chọn vai trò">
              {roles.map((role) => (
                <Select.Option key={role._id} value={role._id}>
                  {role.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit">Cập nhật</Button>
            <Button style={{ marginLeft: 8 }} onClick={() => setIsModalVisible(false)}>Hủy</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UserListPage;
