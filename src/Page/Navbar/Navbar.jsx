// eslint-disable-next-line no-unused-vars
import React, { useContext } from "react";
import { Menu, Badge } from "antd";
import {
  DashboardOutlined,
  FileTextOutlined,
  TeamOutlined,
  AppstoreAddOutlined
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import { useNotificationContext } from "../../context/NotificationContext.jsx";

function Sidebar() {
  // Get state from context
  const { 
    unreadDocCount, 
    pendingReplyCount, 
    userRole, 
    // isLoadingCounts // Can use this to show loading state on badges if desired
  } = useNotificationContext();

  const isAdmin = () => {
    const role = userRole;
    return role === "admin" || role === "manager";
  };

  const isStaff = () => {
    const role = userRole;
    return role === "staff";
  };

  // Define menuItems *inside* the component so it uses the latest state
  // We could wrap this in useMemo if performance becomes an issue, but
  // defining it here ensures it updates when userRole changes.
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
        { key: "/documents/all", label: (
          <Link to="/documents/all" className="flex justify-between items-center">
            Tất cả văn bản
            {isStaff() && <Badge className="mr-5" count={unreadDocCount} overflowCount={99} size="small" offset={[5, 0]} />}
          </Link>
        ) },
        ...(isAdmin() ? [{ key: "/documents/create", label: <Link to="/documents/create">Ban hành văn bản</Link> }] : [])
      ],
    },
    
    {
      key: "/reply",
      icon: <FileTextOutlined />,
      label: "Trả lời văn bản", 
      children: [
        { key: "/getAllRepliedDoc", label: (
          <Link to="/getAllRepliedDoc" className="flex justify-between items-center">
            Tất cả văn bản trả lời
            {isAdmin() && <Badge className="mr-5" count={pendingReplyCount} overflowCount={99} size="small" offset={[5, 0]} />}
          </Link>
        ) },
        ...(isStaff() ? [
          { key: "/replyDoc", label: <Link to="/replyDoc">Trả lời văn bản </Link> },
        ] : []),
      
      ],
    },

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
    <div className="h-full bg-gray-800 text-white flex flex-col" style={{ width: "300px" }}>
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