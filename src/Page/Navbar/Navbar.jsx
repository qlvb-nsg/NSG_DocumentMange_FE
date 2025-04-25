/* eslint-disable no-unused-vars */
import React, { useEffect, useState } from "react";
import { Menu, Badge, Button } from "antd";
import { DashboardOutlined, FileTextOutlined, TeamOutlined, AppstoreAddOutlined, MenuFoldOutlined, MenuUnfoldOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { useNotificationContext } from "../../context/NotificationContext.jsx";
import { getPendingRepliesForRecipient } from "../../api/repliedDocApi.js";

const Sidebar = () => {
  const { unreadDocCount, myPendingReplyCount, userRole, userId } = useNotificationContext();
  const [totalPendingReplies, setTotalPendingReplies] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isAdmin = userRole === "admin" || userRole === "manager";
  const isStaff = userRole === "staff";

  // Fetch pending replies
  useEffect(() => {
    let interval;
    const fetchPendingReplies = async () => {
      if (isAdmin && userId) {
        try {
          const count = await getPendingRepliesForRecipient(userId);
          setTotalPendingReplies(count);
        } catch (error) {
          setTotalPendingReplies(0);
        }
      }
    };

    fetchPendingReplies();
    interval = setInterval(fetchPendingReplies, 30000);

    return () => clearInterval(interval);
  }, [userId, isAdmin]);

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  const createLinkItem = (path, label, badgeCount = null) => ({
    key: path,
    label: (
      <Link to={path} className="flex justify-between items-center">
        {label}
        {badgeCount !== null && (
          <Badge className="mr-5" count={badgeCount} showZero overflowCount={99} size="small" offset={[5, 0]} />
        )}
      </Link>
    ),
  });

  const menuItems = [
    { key: "/", icon: <DashboardOutlined />, label: <Link to="/">Dashboard</Link> },
    {
      key: "/documents",
      icon: <FileTextOutlined />,
      label: "Văn bản",
      children: [
        createLinkItem("/documents/ReceivedDocumentList", "Văn bản đến", unreadDocCount),
        ...(isAdmin
          ? [
              createLinkItem("/documents/SentDocumentList", "Tất cả văn bản"),
              { key: "/documents/create", label: <Link to="/documents/create">Ban hành văn bản</Link> },
            ]
          : []),
      ],
    },
    {
      key: "/reply",
      icon: <FileTextOutlined />,
      label: "Văn bản trình ký",
      children: [
        createLinkItem("/getAllRepliedDoc", "Tất cả văn bản", isAdmin ? totalPendingReplies : myPendingReplyCount),
        ...(isStaff ? [{ key: "/replyDoc", label: <Link to="/replyDoc">Trình ký</Link> }] : []),
      ],
    },
    ...(isAdmin
      ? [
          {
            key: "/MenberManager",
            icon: <AppstoreAddOutlined />,
            label: "Quản trị",
            children: [
              { key: "/MenberManager/DepartmentForm", label: <Link to="/DepartmentForm">Quản lý phòng ban</Link> },
              { key: "/MenberManager/Position", label: <Link to="/Position">Quản lý Chức vụ</Link> },
              { key: "/MenberManager/Listusers", label: <Link to="/Listusers">Quản lý người dùng</Link> },
              { key: "/MenberManager/DocVariantPage", label: <Link to="/DocVariantPage">Quản lý loại văn bản</Link> },
              { key: "/Units", label: <Link to="/Units">Cơ quan ban hành</Link> },
            ],
          },
          { key: "/report", icon: <AppstoreAddOutlined />, label: <Link to="/report">Báo cáo</Link> },
        ]
      : []),
    { key: "/members", icon: <TeamOutlined />, label: <Link to="/members">Thông tin cá nhân</Link> },
  ];

  return (
    <div className="h-full bg-gray-800 text-white flex flex-col" style={{ width: isCollapsed ? "80px" : "300px", transition: "width 0.3s" }}>
      <div className="flex justify-end p-2">
        <Button
          type="text"
          icon={isCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={toggleSidebar}
          className="text-white hover:text-gray-300"
        />
      </div>
      <Menu
        mode="inline"
        theme="dark"
        inlineCollapsed={isCollapsed}
        defaultSelectedKeys={["/"]}
        className="flex-1 border-none bg-gray-800"
        style={{ fontSize: "16px", fontWeight: "bold" }}
        items={menuItems}
      />
    </div>
  );
};

export default Sidebar;