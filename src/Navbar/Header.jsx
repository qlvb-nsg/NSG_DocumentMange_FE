/* eslint-disable no-unused-vars */
import React from "react";
import { Layout, Avatar, Dropdown, Menu } from "antd";
import { UserOutlined, BellOutlined, LogoutOutlined, LockOutlined } from "@ant-design/icons";

const { Header } = Layout;

const AppHeader = () => {
  const userName = "Huỳnh Quốc Bảo";

  const menu = (
    <Menu
      items={[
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
      ]}
    />
  );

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
        <span className="hover:text-gray-300 transition duration-300 cursor-pointer">
          Hệ Thống Quản Lý
        </span>
      </div>

      {/* Phần bên phải */}
      <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        <span className=" font-bold text-white">{userName}</span>
        <Dropdown overlay={menu} placement="bottomRight">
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
