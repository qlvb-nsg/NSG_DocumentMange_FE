// eslint-disable-next-line no-unused-vars
import React from "react";
import { Menu } from "antd";
import {
  DashboardOutlined,
  FolderOutlined,
  FileTextOutlined,
  BarChartOutlined,
  PieChartOutlined,
  TeamOutlined,
  SearchOutlined,
  AppstoreAddOutlined
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import { jwtDecode } from 'jwt-decode';

function Sidebar() {
   const isAdmin = () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return false;
  
    try {
      const decodedToken = jwtDecode(token); 
      return decodedToken.role === 'admin';
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      return false;
    }
  };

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
        items={[
          {
            key: "/",
            icon: <DashboardOutlined />,
            label: <Link to="/">Dashboard</Link>,
          },
          {
            key: "/categories",
            icon: <FolderOutlined />,
            label: "Danh mục hồ sơ",
            children: [ 
              {
                key: "/categories/incoming",
                label: <Link to="/categories/incoming">Văn bản đến</Link>,
              },
              {
                key: "/categories/outgoing",
                label: <Link to="/categories/outgoing">Văn bản đi</Link>,
              },
              {
                key: "/categories/receive",
                label: <Link to="/categories/receive">Văn bản nội bộ</Link>,
              },
            ],
          },
          {
            key: "/documents",
            icon: <FileTextOutlined />,
            label: "Văn bản", 
            children: [ 
              {
                key: "/documents/issue",
                label: <Link to="/documents/issue">Ban hành văn bản</Link>,
              },
              {
                key: "/documents/receive",
                label: <Link to="/documents/receive">Tiếp nhận văn bản</Link>,
              },
              {
                key: "/documents/outgoing",
                label: <Link to="/documents/outgoing">Sổ văn bản đi</Link>,
              },
              {
                key: "/documents/incoming",
                label: <Link to="/documents/incoming">Sổ văn bản đến</Link>,
              },
            ],
          },
          {
            key: "/reports",
            icon: <BarChartOutlined />,
            label: "Báo cáo",
            children: [ 
              {
                key: "/reports/outgoingReports",
                label: <Link to="/reports/outgoingReports">Văn bản đi</Link>,
              },
              {
                key: "/reports/incomingReports",
                label: <Link to="/reports/incomingReports">Văn bản đến</Link>,
              },
            ],
          },
          {
            key: "/search",
            icon: <SearchOutlined />,
            label: "Tìm kiếm và tra cứu",
            children: [ 
              {
                key: "/search/outgoing",
                label: <Link to="/search/outgoing">Văn bản đi</Link>,
              },
              {
                key: "/search/incoming",
                label: <Link to="/search/incoming">Văn bản đến</Link>,
              },
            ],
          },
          {
            key: "/statistics",
            icon: <PieChartOutlined />,
            label: "Thống kê",
            children: [ 
              {
                key: "/statistics/incoming",
                label: <Link to="/statistics/outgoing">Văn bản đi </Link>,
              },
              {
                key: "/statistics/outgoing",
                label: <Link to="/statistics/incoming">Văn bản đến</Link>,
              },
              {
                key: "/statistics/monthly",
                label: <Link to="/statistics/monthly">Gửi theo từng tháng</Link>,
              },
            ],
          },
          {
            key: "/members",
            icon: <TeamOutlined />,
            label: <Link to="/members">Thông tin cá nhân</Link>,
          },
          // Chỉ hiển thị menu "Quản lý thành viên" nếu người dùng là admin
          isAdmin() && {
            key: "/MenberManager",
            icon: <AppstoreAddOutlined />,
            label: "Quản lý thành viên",
            children: [ 
              {
                key: "/MenberManager/DepartmentForm",
                label: <Link to="/DepartmentForm">Tạo phòng ban</Link>,
              },
              {
                key: "/MenberManager/Position",
                label: <Link to="/Position">Chức vụ</Link>,
              },   
              {
                key: "/MenberManager/CreateUser",
                label: <Link to="/CreateUser">Thêm người dùng </Link>,
              },     
            ],
          },
        ].filter(Boolean)} // Loại bỏ các phần tử là `false` nếu không phải admin
      />
    </div>
  );
}

export default Sidebar;
