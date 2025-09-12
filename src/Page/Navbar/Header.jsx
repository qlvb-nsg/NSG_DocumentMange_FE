import { useEffect, useState } from "react";
import { Layout, Avatar, Dropdown, Menu, message, Button } from "antd";
import { Link } from "react-router-dom";
import { UserOutlined,/* LockOutlined,*/ LogoutOutlined, MenuOutlined } from "@ant-design/icons";
import Logo from "../../assets/Logo.webp";
import Cookies from "js-cookie";
import PropTypes from "prop-types";

const { Header } = Layout;

const AppHeader = ({ onMenuClick }) => {
  const [userName, setUserName] = useState("");
  const [isMobile, setIsMobile] = useState(false);


  useEffect(() => {
    const storedUserName = Cookies.get("currentUser");
    if (storedUserName) {
      setUserName(storedUserName);
    }
  }, []);

  // Check if mobile screen
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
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
                    padding: isMobile ? "0 15px" : "0 25px",
                    color: "#fff",
                    height: isMobile ? "70px" : "80px",
                    minHeight: isMobile ? "70px" : "80px",
                  }}
                >
      {/* Left side - Menu button and Logo */}
      <div className="flex items-center space-x-3">
        {/* Mobile menu button */}
        {isMobile && (
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={onMenuClick}
            style={{ color: "#fff", border: "none" }}
            className="hover:bg-gray-700"
          />
        )}
        
        {/* Logo */}
        <div className="text-white text-lg font-bold">
          <Link to="/" className="hover:text-gray-300 transition duration-300 cursor-pointer flex items-center space-x-3">
            <img src={Logo} alt="Company Logo" className="w-10 h-10 sm:w-12 sm:h-12" />
            <p className={`${isMobile ? 'text-base' : 'text-xl'} hidden sm:block`}>
              HỆ THỐNG QUẢN LÝ VĂN BẢN
            </p>
            <p className={`${isMobile ? 'text-sm' : 'hidden'} sm:hidden`}>
              QLVB
            </p>
          </Link>
        </div>
      </div>

      {/* Right side - User info and dropdown */}
      <div className="flex items-center gap-2 sm:gap-5">
        {!isMobile && (
          <span className="font-bold text-white">{userName}</span>
        )}
        <Dropdown
          overlay={<Menu items={menuItems} />}
          placement="bottomRight"
          trigger={["click"]}
        >
          <div className="flex items-center space-x-2 cursor-pointer hover:bg-gray-700 rounded px-3 py-2">
            {isMobile && (
              <span className="font-bold text-white text-sm">{userName}</span>
            )}
            <Avatar
              style={{ backgroundColor: "#87d068", cursor: "pointer" }}
              icon={<UserOutlined />}
              size={isMobile ? "default" : "large"}
            />
          </div>
        </Dropdown>
      </div>
    </Header>
  );
};

AppHeader.propTypes = {
  onMenuClick: PropTypes.func.isRequired,
};

export default AppHeader;
