import { useState, useEffect } from "react";
import { Select, Form, Button, Table, message, Typography, Spin, Modal, Input, Space } from "antd";
import { getAllUsers, updateUserInfo, deleteUser } from "../../api/auth";
import { getAllPositions } from "../../api/PositionAPI";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { Link } from "react-router-dom";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";

const { Title } = Typography;

const UserListPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [form] = Form.useForm();
  const [currentUserRole, setCurrentUserRole] = useState("");
  const [positions, setPositions] = useState([]);
  const [departments, setDepartments] = useState([]);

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

  // Lấy danh sách người dùng, positions và departments từ API
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersResponse, positionsData, departmentsData] = await Promise.all([
          getAllUsers(),
          getAllPositions(),
          getAllDepartments(),
        ]);

        setUsers(usersResponse.users || []);

        if (positionsData && Array.isArray(positionsData.AllPosition)) {
          const positionNames = positionsData.AllPosition.map((position) => ({
            _id: position._id,
            name: position.positionName,
          }));
          setPositions(positionNames);
        } else {
          message.error("Dữ liệu Chức vụ không hợp lệ");
        }

        if (departmentsData && Array.isArray(departmentsData.AllDepartment)) {
          const departmentNames = departmentsData.AllDepartment.map((department) => ({
            _id: department._id,
            name: department.departmentName,
          }));
          setDepartments(departmentNames);
        } else {
          message.error("Dữ liệu phòng ban không hợp lệ");
        }
      } catch (error) {
        message.error("Lỗi khi tải dữ liệu!");
        console.error("Lỗi lấy dữ liệu:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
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
            setUsers(users.filter((user) => user._id !== userId));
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
      position: user.position?._id, // Lấy ID của position
      department: user.department?._id, // Lấy ID của department
      description: user.description || "",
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
        position: values.position,
        department: values.department,
        description: values.description,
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
    { title: "Tên Người Dùng", dataIndex: "name", key: "name" },
    { title: "Email", dataIndex: "email", key: "email", render: (email) => email || "Chưa có" },
    { title: "Số Điện Thoại", dataIndex: "mobile", key: "mobile" },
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
    { title: "Vai Trò", dataIndex: "role", key: "role", render: (role) => role || "Chưa có" },
    {
      title: "Hành Động",
      key: "action",
      render: (_, record) =>
        hasPermission() && (
          <Space size="small">
            <Button type="primary" onClick={() => handleEdit(record)}>
              Sửa
            </Button>
            <Button type="default" danger onClick={() => handleDelete(record._id)}>
              Xóa
            </Button>
          </Space>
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
        <Table columns={columns} dataSource={users} rowKey="_id" bordered pagination={{ pageSize: 10 }} />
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
            <Input  />
          </Form.Item>
          <Form.Item name="mobile" label="Số Điện Thoại">
            <Input />
          </Form.Item>
          <Form.Item
            name="position"
            label="Chức danh / Chức vụ"
            rules={[{ required: true, message: "Vui lòng chọn Chức danh / Chức vụ!" }]}
          >
            <Select placeholder="Chọn vị trí" loading={positions.length === 0}>
              {positions.map((position) => (
                <Select.Option key={position._id} value={position._id}>
                  {position.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="department"
            label="Phòng Ban"
            rules={[{ required: true, message: "Vui lòng chọn phòng ban!" }]}
          >
            <Select placeholder="Chọn phòng ban" loading={departments.length === 0}>
              {departments.map((department) => (
                <Select.Option key={department._id} value={department._id}>
                  {department.name}
                </Select.Option>
              ))}
            </Select>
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
          <Form.Item name="description" label="Mô Tả">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit">
              Cập nhật
            </Button>
            <Button style={{ marginLeft: 8 }} onClick={() => setIsModalVisible(false)}>
              Hủy
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UserListPage;