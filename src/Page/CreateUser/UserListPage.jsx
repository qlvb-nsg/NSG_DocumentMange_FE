import { useState, useEffect } from "react";
import { Form,Button, Table, message, Typography, Spin } from "antd";
import { getAllUsers } from "../../api/auth"; // Import API
import { Link } from "react-router-dom";

const { Title } = Typography;

const UserListPage = () => {
  const [users, setUsers] = useState([]); // State lưu danh sách người dùng
  const [loading, setLoading] = useState(true); // State hiển thị loading

  // Gọi API lấy danh sách người dùng
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await getAllUsers();
        console.log("User List:", response); 
        setUsers(response.users || []); // Cập nhật danh sách nếu API trả về đúng định dạng
      } catch (error) {
        message.error("Lỗi khi tải danh sách người dùng!");
        console.error("Error fetching users:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Cấu hình cột hiển thị trong bảng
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
    },
    {
      title: "Số Điện Thoại",
      dataIndex: "mobile",
      key: "mobile",
    },
    {
      title: "Vị Trí",
      dataIndex: ["position", "positionName"], // Nếu API có populate vị trí
      key: "position",
      render: (position) => (position ? position : "Chưa có"),
    },
    {
      title: "Phòng Ban",
      dataIndex: ["department", "departmentName"], // Nếu API có populate phòng ban
      key: "department",
      render: (department) => (department ? department : "Chưa có"),
    },
    {
      title: "Vai Trò",
      dataIndex: "role",
      key: "role",
      render: (role) => (role ? role : "Chưa có"),
    },
  ];

  return (
    <div style={{ padding: "20px", backgroundColor: "#f9f9f9", minHeight: "100vh" }}>
      <Title level={3} style={{ textAlign: "center", color: "#2C3E50" }}>
        Danh Sách Người Dùng
      </Title>
      <Form.Item>
                <Link to="/CreateUser">
                  <Button
                  type="primary"
     
                    style={{
                      width: '20%',
                      borderColor: '#2C3E50',
                      borderRadius: '6px',
                      padding: '12px 0',
                      fontSize: '16px',
                      fontWeight: '600',
                    }}
                  >
                   Tạo tài khoản
                  </Button>
                </Link>
              </Form.Item>
      {loading ? (
        <div style={{ textAlign: "center", marginTop: "20px" }}>
          <Spin size="large" />
        </div>
      ) : (
        <Table
          columns={columns}
          dataSource={users}
          rowKey="_id" // Đảm bảo mỗi hàng có key duy nhất
          bordered
          pagination={{ pageSize: 5 }}
        />
      )}
    </div>
  );
};

export default UserListPage;
