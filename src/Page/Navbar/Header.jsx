import { useEffect, useState } from "react";
import { Layout, Avatar, Dropdown, Menu, message } from "antd";
import { Link } from "react-router-dom";
import { UserOutlined,/* LockOutlined,*/ LogoutOutlined } from "@ant-design/icons";
import Logo from "../../assets/Logo.webp";
import Cookies from "js-cookie";

const { Header } = Layout;

const AppHeader = () => {
  const [userName, setUserName] = useState("");


  useEffect(() => {
    const storedUserName = Cookies.get("currentUser");
    if (storedUserName) {
      setUserName(storedUserName);
    }
  }, []);

  // Hàm đăng xuất
  const handleLogout = () => {
    Cookies.remove("accessToken");
    Cookies.remove("currentUser");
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
    // {
    //   key: "2",
    //   icon: <LockOutlined />,
    //   label: <span>Đổi mật khẩu</span>,
    // },
    {
      key: "3",
      icon: <LogoutOutlined />,
      label: <span onClick={handleLogout}>Đăng xuất</span>,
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
        <Link to="/" className="hover:text-gray-300 transition duration-300 cursor-pointer flex items-center space-x-2">
          <img src={Logo} alt="Company Logo" className="w-10 h-10" />
          <p>HỆ THỐNG QUẢN LÝ VĂN BẢN</p>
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
