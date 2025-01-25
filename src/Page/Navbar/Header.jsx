import { useEffect, useState } from "react";
import { Layout, Avatar, Dropdown, Menu, message } from "antd";
import { Link } from "react-router-dom";
import { UserOutlined, LockOutlined, LogoutOutlined } from "@ant-design/icons";
import Cookies from "js-cookie"; // Import js-cookie để làm việc với cookies

const { Header } = Layout;

const AppHeader = () => {
  const [userName, setUserName] = useState("");

  // Lấy tên người dùng từ cookie khi component được mount
  useEffect(() => {
    const storedUserName = Cookies.get("currentUser"); // Lấy tên người dùng từ cookie
    if (storedUserName) {
      setUserName(storedUserName); // Cập nhật tên người dùng vào state
    }
  }, []);

  // Hàm đăng xuất
  const handleLogout = () => {
    Cookies.remove("accessToken"); // Xóa token khỏi cookie
    Cookies.remove("currentUser"); // Xóa tên người dùng khỏi cookie
    message.success("Đăng xuất thành công!");
    setTimeout(() => {
      window.location.reload();
    }, 1000); 
  };
  
  const menuItems = [
    {
      key: "1",
      icon: <UserOutlined />,
      label: <Link to="/members">Hồ sơ</Link>,
    },
    {
      key: "2",
      icon: <LockOutlined />,
      label: <span>Đổi mật khẩu</span>,
    },
    {
      key: "3",
      icon: <LogoutOutlined />,
      label: <span onClick={handleLogout}>Đăng xuất</span>, // Gọi hàm đăng xuất khi click
    },
  ];

  return (
    <Header
      className="bg-gray-800"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "0 20px",
        color: "#fff",
        height: "64px",
      }}
    >
      {/* Logo */}
      <div className="text-white text-lg font-bold">
        <Link to="/" className="hover:text-gray-300 transition duration-300 cursor-pointer">
          Hệ Thống Quản Lý
        </Link>
      </div>

      {/* Phần bên phải */}
      <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        <span className="font-bold text-white">{userName}</span>
        <Dropdown
          overlay={<Menu items={menuItems} />}
          placement="bottomRight"
          trigger={["click"]}
        >
          <Avatar
            style={{ backgroundColor: "#87d068", cursor: "pointer" }}
            icon={<UserOutlined />}
          />
        </Dropdown>
      </div>
    </Header>
  );
};

export default AppHeader;
