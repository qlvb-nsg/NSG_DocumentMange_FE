/* eslint-disable no-unused-vars */
// eslint-disable-next-line no-unused-vars
import React, { useEffect, useState } from "react";
import { Menu, Badge } from "antd";
import { DashboardOutlined, FileTextOutlined, TeamOutlined, AppstoreAddOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { useNotificationContext } from "../../context/NotificationContext.jsx";
import { getPendingRepliesForRecipient } from "../../api/repliedDocApi.js";



function Sidebar() {

  const { unreadDocCount, myPendingReplyCount, userRole, userId } = useNotificationContext(); 
  const [totalPendingReplies, setTotalPendingReplies] = useState(0);

  const isAdmin = () => userRole === "admin" || userRole === "manager";
  const isStaff = () => userRole === "staff";

  useEffect(() => {
    const fetchPendingReplies = async () => {
      if (isAdmin() && userId) {
        try {
          const count = await getPendingRepliesForRecipient(userId);
          setTotalPendingReplies(count);
        } catch (error) {
          setTotalPendingReplies(0);
        }
      } else {
        setTotalPendingReplies(0);
      }
    };
  
    fetchPendingReplies();
  
    // Polling mỗi 30 giây
    const interval = setInterval(() => {
      fetchPendingReplies();
    }, 30000);
  
    // Cleanup interval
    return () => clearInterval(interval);
  }, [userId, userRole]);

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
        {
          key: "/documents/ReceivedDocumentList",
          label: (
            <Link to="/documents/ReceivedDocumentList" className="flex justify-between items-center">
           Văn bản đến
              <Badge className="mr-5" showZero count={unreadDocCount} overflowCount={99} size="small" offset={[5, 0]} />
            </Link>
          ),
        },
        ...(isAdmin()
          ? [
              {
                key: "/documents/SentDocumentList",
                label: (
                  <Link to="/documents/SentDocumentList" className="flex justify-between items-center">
                    Tất cả văn bản
                  </Link>
                ),
              },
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
        {
          key: "/getAllRepliedDoc",
          label: (
            <Link to="/getAllRepliedDoc" className="flex justify-between items-center">
              Tất cả văn bản
              {isAdmin() && (
                <Badge
                  className="mr-5"
              
                  count={totalPendingReplies} 
                  showZero
                  overflowCount={99}
                  size="small"
                  offset={[5, 0]}
                />
              )}
          
              {isStaff() && (
                <Badge
                  className="mr-5"
                  count={myPendingReplyCount} 
                  overflowCount={99}
                  size="small"
                  offset={[5, 0]}
                />
              )}
            
            </Link>
          ),
        },
        ...(isStaff() ? [{ key: "/replyDoc", label: <Link to="/replyDoc">Trình ký</Link> }] : []),
      ],
    },
    ...(isAdmin()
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
        ]
      : []),
    {
      key: "/members",
      icon: <TeamOutlined />,
      label: <Link to="/members">Thông tin cá nhân</Link>,
    }, 
    ...(isAdmin()
    ? [
        {
          key: "/report",
          icon: <AppstoreAddOutlined />,
          label: <Link to="/report">Báo cáo</Link>,
        },
      ]
    : []),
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

