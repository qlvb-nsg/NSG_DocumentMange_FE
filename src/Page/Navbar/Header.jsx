/* eslint-disable no-unused-vars */
import React, { useEffect, useState } from "react";
import { Layout, Avatar, Dropdown, Menu } from "antd";
import { Link } from "react-router-dom";
import { UserOutlined, LockOutlined, LogoutOutlined } from "@ant-design/icons";

const { Header } = Layout;

const AppHeader = () => {
  const [userName, setUserName] = useState("");

  // Lấy tên người dùng từ localStorage khi component được mount
  useEffect(() => {
    const storedUserName = localStorage.getItem("currentUser"); // Giả sử tên người dùng được lưu trong localStorage dưới khóa 'userName'
    if (storedUserName) {
      setUserName(storedUserName); // Cập nhật tên người dùng vào state
    }
  }, []);

  const menuItems = [
    {
      key: "1",
      icon: <UserOutlined />,
      label: <span>Hồ sơ</span>,
    },
    {
      key: "2",
      icon: <LockOutlined />,
      label: <span>Đổi mật khẩu</span>,
    },
    {
      key: "3",
      icon: <LogoutOutlined />,
      label: <span>Đăng xuất</span>,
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
