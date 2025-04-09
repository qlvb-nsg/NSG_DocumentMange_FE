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
  const getUserRole = () => {
    const token = Cookies.get('accessToken'); 
    if (!token) return null;

    try {
      const decodedToken = jwtDecode(token); 
      return decodedToken.role; // Returns the role (e.g., "admin", "staff", "manager")
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      return null;
    }
  };

  const isAdmin = () => {
    const role = getUserRole();
    return role === "admin" || role === "manager";
  };

  const isStaff = () => {
    const role = getUserRole();
    return role === "staff";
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
        { key: "/documents/all", label: <Link to="/documents/all">Tất cả văn bản</Link> },
        ...(isAdmin() ? [{ key: "/documents/create", label: <Link to="/documents/create">Ban hành văn bản</Link> }] : [])
      ],
    },
    
    {
      key: "/reply",
      icon: <FileTextOutlined />,
      label: "Trả lời văn bản", 
      children: [
        { key: "/getAllRepliedDoc", label: <Link to="/getAllRepliedDoc">Tất cả văn bản trả lời</Link> },
        ...(isStaff() ? [
          { key: "/replyDoc", label: <Link to="/replyDoc">Trả lời văn bản </Link> },
        ] : []),
      
      ],
    },

    // Chỉ hiển thị menu "Quản lý thành viên" nếu người dùng là admin hoặc manager
    ...(isAdmin() ? [{
      key: "/MenberManager",
      icon: <AppstoreAddOutlined />,
      label: "Quản trị",
      children: [
        { key: "/MenberManager/DepartmentForm", label: <Link to="/DepartmentForm">Quản lý phòng ban</Link> },
        { key: "/MenberManager/Position", label: <Link to="/Position">Quản lý Chức vụ</Link> },
        { key: "/MenberManager/Listusers", label: <Link to="/Listusers">Quản lý người dùng </Link> },
        { key: "/MenberManager/DocVariantPage", label: <Link to="/DocVariantPage">Quản lý loại văn bản </Link> },
        { key: "/Units", label: <Link to="/Units">Cơ quan ban hành  </Link> },
     
      ],
    }] : []),
    {
      key: "/members",
      icon: <TeamOutlined />,
      label: "Thông tin",
      children: [
        {Key:"Menber",label: <Link to="/members">Thông tin cá nhân</Link>},
        {key: "/UnitInformation",label: <Link to="/UnitInformation">Thông tin đơn vị</Link>},
      ]
    },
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