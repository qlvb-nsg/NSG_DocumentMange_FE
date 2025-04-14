// eslint-disable-next-line no-unused-vars
import React, { useEffect, useState } from "react";
import { Menu, Badge } from "antd";
import { DashboardOutlined, FileTextOutlined, TeamOutlined, AppstoreAddOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { useNotificationContext } from "../../context/NotificationContext.jsx";
import { getPendingRepliesForRecipient } from "../../api/repliedDocApi.js";
// Giả sử bạn có axiosInstance được cấu hình ở đâu đó
// import axiosInstance from "../../api/axiosInstance"; 

function Sidebar() {
  // Lấy thêm userId từ context (Giả định userId có sẵn trong context)
  const { unreadDocCount, myPendingReplyCount, userRole, userId } = useNotificationContext(); 
  const [totalPendingReplies, setTotalPendingReplies] = useState(0);

  const isAdmin = () => userRole === "admin" || userRole === "manager";
  const isStaff = () => userRole === "staff";

  useEffect(() => {
    const fetchPendingReplies = async () => {
      // Chỉ fetch khi là admin/manager VÀ có userId
      if (isAdmin() && userId) { 
        try {
          console.log(`Workspaceing pending replies for recipient ID: ${userId}`); // Debug log
          const count = await getPendingRepliesForRecipient(userId); // Sử dụng userId động
          setTotalPendingReplies(count);
          console.log(`Workspaceed count: ${count}`); // Debug log
        // eslint-disable-next-line no-unused-vars
        } catch (error) {
          // Lỗi đã được log bên trong getPendingRepliesForRecipient
          setTotalPendingReplies(0); // Reset về 0 nếu có lỗi
        }
      } else {
        // Nếu không phải admin hoặc không có userId, không cần fetch hoặc reset count
        setTotalPendingReplies(0); 
        console.log("Not an admin or no userId, skipping fetch."); // Debug log
      }
    };

    fetchPendingReplies();
    // Thêm userId và userRole vào dependencies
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
              Tất cả văn bản đến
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
                    Tất cả văn bản được ban hành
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
      label: "Trả lời văn bản",
      children: [
        {
          key: "/getAllRepliedDoc",
          label: (
            <Link to="/getAllRepliedDoc" className="flex justify-between items-center">
              Tất cả văn bản trả lời
              {/* === THAY ĐỔI Ở ĐÂY === */}
              {isAdmin() && (
                <Badge
                  className="mr-5"
                  // Sử dụng state totalPendingReplies từ API cho admin
                  count={totalPendingReplies} 
                  showZero
                  overflowCount={99}
                  size="small"
                  offset={[5, 0]}
                />
              )}
              {/* === GIỮ NGUYÊN CHO STAFF === */}
              {isStaff() && (
                <Badge
                  className="mr-5"
                  count={myPendingReplyCount} // Vẫn dùng myPendingReplyCount từ context cho staff
                  showZero
                  overflowCount={99}
                  size="small"
                  offset={[5, 0]}
                />
              )}
              {/* === ĐÃ XÓA BADGE THỨ 3 LUÔN HIỂN THỊ totalPendingReplies === */}
            </Link>
          ),
        },
        ...(isStaff() ? [{ key: "/replyDoc", label: <Link to="/replyDoc">Văn bản trả lời</Link> }] : []),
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

