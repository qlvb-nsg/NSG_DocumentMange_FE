// eslint-disable-next-line no-unused-vars
import React from "react";
import { Menu } from "antd";
import {
  DashboardOutlined,
  FileTextOutlined,
  TeamOutlined,
  AppstoreAddOutlined
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import Cookies from 'js-cookie'; 
import { jwtDecode } from 'jwt-decode';

function Sidebar() {
  const isAdmin = () => {
    const token = Cookies.get('accessToken'); 
    if (!token) return false;

    try {
      const decodedToken = jwtDecode(token); 
      return decodedToken.role === "admin" || decodedToken.role === "manager";
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      return false;
    }
  };

  const menuItems = [
    {
      key: "/",
      icon: <DashboardOutlined />,
      label: <Link to="/">Dashboard</Link>,
    },
    
    {
      key: "/documents",
      icon: <FileTextOutlined />,
      label: "Văn bản", 
      children: [
    
        { key: "/documents/all", label: <Link to="/documents/all">Tất cả văn bản </Link> },
        
      ],
    },
    {
      key: "/reply",
      icon: <FileTextOutlined />,
      label: "trả lời văn bản", 
      children: [
    
        { key: "/replyDoc", label: <Link to="/replyDoc">Trình ký văn bản </Link> },
        { key: "/getAllRepliedDoc", label: <Link to="/getAllRepliedDoc">Tất cả trình ký </Link> },
        
      ],
    },
    {
      key: "/members",
      icon: <TeamOutlined />,
      label: <Link to="/members">Thông tin cá nhân</Link>,
    },
    // Chỉ hiển thị menu "Quản lý thành viên" nếu người dùng là admin
    ...(isAdmin() ? [{
      key: "/MenberManager",
      icon: <AppstoreAddOutlined />,
      label: "Quản trị",
      children: [
        { key: "/MenberManager/DepartmentForm", label: <Link to="/DepartmentForm">Quản lý phòng ban</Link> },
        { key: "/MenberManager/Position", label: <Link to="/Position">Quản lý Chức vụ</Link> },
        { key: "/MenberManager/Listusers", label: <Link to="/Listusers">Quản lý người dùng </Link> },
        { key: "/MenberManager/DocVariantPage", label: <Link to="/DocVariantPage">Quản lý loại văn bản </Link> },
        { key: "/documents/create", label: <Link to="/documents/create">Ban hành văn bản</Link> },
      ],
    }] : []),
  ];

  return (
    <div className="h-full bg-gray-800 text-white flex flex-col" style={{ width: "250px" }}>
      <Menu
        mode="inline"
        theme="dark"
        className="h-full border-none bg-gray-800"
        defaultSelectedKeys={["/"]}
        style={{
          fontSize: "16px",
          fontWeight: "bold",
        }}
        items={menuItems}
      />
    </div>
  );
}

export default Sidebar;
