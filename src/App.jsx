/* eslint-disable no-unused-vars */
import React, { useEffect, useRef, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';
import Draggable from 'react-draggable';
import { FloatButton } from 'antd';
import { MessageOutlined, CustomerServiceOutlined } from '@ant-design/icons';

import PrivateRoute from './Page/Authentication/PrivateRoute';
import ProtectedRoute from './components/ProtectedRoute';
import NotAuthorized from './components/Notauthorized';
import { NotificationProvider } from './context/NotificationContext.jsx';

import Sidebar from './Page/Navbar/Navbar';
import AppHeader from './Page/Navbar/Header';
import Dashboard from './Page/Dashboard/Dashboard';
import CreateDocument from './Page/Documents/CreateDocument';
import UpdateDocumentPage from './Page/Documents/UpdateDocument';
import SentDocumentList from './Page/Documents/SentDocumentList.jsx';
import ReceivedDocumentList from './Page/Documents/ReceivedDocumentList.jsx';
import AllRepliedDoc from './Page/Reply/getAllRepliedDoc';
import Replylist from './Page/Reply/replyDoc';
import EditRepliedDoc from './Page/Reply/EditRepliedDoc';
import DocVariantPage from './Page/DocVariant/DocVariantPage';
import Members from './Page/Members/Menber';
import Login from './Page/Authentication/Login';
import ResetPass from './Page/Authentication/resetPassword';
import DepartmentForm from './Page/Department/DepartmentForm';
import Position from './Page/Position/PositionFrom';
import CreateUser from './Page/CreateUser/Createuser';
import UserListPage from './Page/CreateUser/UserListPage';
import UnitList from './Page/Units/UnitList';
import Report from './Page/Report/Report.jsx';
import AllWork from './Page/Task/Allwork.jsx';
import PersonalWork from './Page/Task/PersonalWork.jsx';
import AssignedWork from './Page/Task/AssignedWork.jsx';
import WorkinProgress from './Page/Task/WorkinProgress.jsx';
import CompletedWork from './Page/Task/CompletedWork.jsx';
import Statistics from './Page/Statistics/statistics.jsx';

function App() {
  const ZaloOAID = import.meta.env.VITE_ZALO_OAID;
  const VITE_TAWK_ID = import.meta.env.VITE_TAWK_ID;
  const VITE_TAWK_OAID = import.meta.env.VITE_TAWK_OAID;
  const zaloWidgetRef = useRef(null);
  const [isZaloOpen, setIsZaloOpen] = useState(false);
  const [isTawkOpen, setIsTawkOpen] = useState(false);
  const [isButtonGroupOpen, setIsButtonGroupOpen] = useState(false);

  // Load Zalo SDK
  useEffect(() => {
    if (!document.getElementById('zalo-sdk')) {
      const script = document.createElement('script');
      script.id = 'zalo-sdk';
      script.src = 'https://sp.zalo.me/plugins/sdk.js';
      script.async = true;
      script.onload = () => {
        window.Zalo?.init({
          oaid: ZaloOAID,
          welcomeMessage: 'Rất vui khi được hỗ trợ bạn!',
          autopopup: 0,
        });
      };
      script.onerror = () => console.error('Failed to load Zalo SDK');
      document.body.appendChild(script);
    }
  }, [ZaloOAID]);

  // Load Tawk.to and hide default widget
  useEffect(() => {
    if (!document.getElementById('tawk-script')) {
      const s1 = document.createElement('script');
      s1.id = 'tawk-script';
      s1.async = true;
      s1.src = `https://embed.tawk.to/${VITE_TAWK_ID}/${VITE_TAWK_OAID}`;
      s1.charset = 'UTF-8';
      s1.setAttribute('crossorigin', '*');
      s1.onload = () => {
        if (window.Tawk_API) {
          window.Tawk_API.onLoad = () => {
            window.Tawk_API.hideWidget();
          };
          window.Tawk_API.hideWidget();
        }
      };
      document.head.appendChild(s1);
    } else if (window.Tawk_API) {
      window.Tawk_API.hideWidget();
    }

    return () => {
      window.Tawk_API?.hideWidget();
    };
  }, []);

  const toggleZaloWidget = () => {
    if (!isZaloOpen) {
      if (isTawkOpen) {
        window.Tawk_API?.hideWidget();
        setIsTawkOpen(false);
      }
      setIsZaloOpen(true);
      // Ensure Zalo widget is shown
      if (window.Zalo && zaloWidgetRef.current) {
        try {
          window.Zalo.ChatWidget?.show();
        } catch (error) {
          console.error('Failed to show Zalo widget:', error);
        }
      }
    } else {
      setIsZaloOpen(false);
      if (window.Zalo) {
        try {
          window.Zalo.ChatWidget?.hide();
        } catch (error) {
          console.error('Failed to hide Zalo widget:', error);
        }
      }
    }
  };

  const toggleTawkWidget = () => {
    if (!isTawkOpen) {
      if (isZaloOpen) {
        setIsZaloOpen(false);
        window.Zalo?.ChatWidget?.hide();
      }
      window.Tawk_API?.showWidget();
      setIsTawkOpen(true);
    } else {
      window.Tawk_API?.hideWidget();
      setIsTawkOpen(false);
    }
  };

  const toggleButtonGroup = (open) => {
    setIsButtonGroupOpen(open);
    if (!open) {
      if (isZaloOpen) {
        setIsZaloOpen(false);
        window.Zalo?.ChatWidget?.hide();
      }
      if (isTawkOpen) {
        window.Tawk_API?.hideWidget();
        setIsTawkOpen(false);
      }
    }
  };

  const renderFloatingButtonGroup = () => {
    return (
      <Draggable defaultPosition={{ x: 20, y: 20 }} bounds="body" handle=".draggable-handle">
        <div
          style={{
            position: 'fixed',
            zIndex: 2500, // Higher than widgets
            bottom: '20px',
            right: '20px',
          }}
        >
          <FloatButton.Group
            open={isButtonGroupOpen}
            trigger="click"
            style={{ bottom: 0, right: 0 }}
            icon={<MessageOutlined />}
            onOpenChange={toggleButtonGroup}
            className="draggable-handle"
          >
            <FloatButton
              icon={<MessageOutlined />}
              description="Zalo"
              onClick={toggleZaloWidget}
            />
            <FloatButton
              icon={<CustomerServiceOutlined />}
              description="Tawk.to"
              onClick={toggleTawkWidget}
            />
          </FloatButton.Group>
        </div>
      </Draggable>
    );
  };

  const renderChatWidgets = () => {
    return (
      <div
        style={{
          position: 'fixed',
          zIndex: 1999, // Below button group
          bottom: '100px', // Above button group
          right: '50px',
          display: isZaloOpen ? 'block' : 'none', // Control visibility
        }}
      >
        <div
          className="zalo-chat-widget-container"
          ref={zaloWidgetRef}

        >
          <div
            className="zalo-chat-widget"
            data-oaid={ZaloOAID}
            data-welcome-message="Rất vui khi được hỗ trợ bạn!"
            data-autopopup="0"
            data-width="350"
            data-height="420"
            style={{ width: '100%', height: '100%' }}
          />
        </div>
      </div>
    );
  };

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPass />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <NotificationProvider>
                <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
                  <AppHeader />
                  <div style={{ display: 'flex', flex: 1 }}>
                    <Sidebar />
                    <div
                      style={{
                        flex: 1,
                        padding: '20px',
                        overflowY: 'auto',
                        backgroundColor: '#f0f2f5',
                      }}
                    >
                      <Outlet />
                    </div>
                  </div>
                  {renderChatWidgets()}
                  {renderFloatingButtonGroup()}
                </div>
              </NotificationProvider>
            </PrivateRoute>
          }
        >
          <Route path="not-authorized" element={<NotAuthorized />} />
          <Route index element={<Dashboard />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="documents/create" element={<CreateDocument />} />
          <Route path="documents/SentDocumentList" element={<SentDocumentList />} />
          <Route
            path="documents/ReceivedDocumentList"
            element={<ReceivedDocumentList />}
          />
          <Route path="/documents/edit/:documentId" element={<UpdateDocumentPage />} />
          <Route path="members" element={<Members />} />
          <Route path="replyDoc" element={<Replylist />} />
          <Route path="getAllRepliedDoc" element={<AllRepliedDoc />} />
          <Route path="/repliedDocs/edit/:id" element={<EditRepliedDoc />} />

          {/* Task routes */}
          <Route path="task/AllWork" element={<AllWork />} />
          <Route path="task/CompletedWork" element={<CompletedWork />} />
          <Route path="task/WorkinProgress" element={<WorkinProgress />} />
          <Route path="task/AssignedWork" element={<AssignedWork />} />
          <Route path="task/PersonalWork" element={<PersonalWork />} />

          <Route element={<ProtectedRoute />}>
            <Route path="DepartmentForm" element={<DepartmentForm />} />
            <Route path="Position" element={<Position />} />
            <Route path="DocVariantPage" element={<DocVariantPage />} />
            <Route path="CreateUser" element={<CreateUser />} />
            <Route path="Listusers" element={<UserListPage />} />
            <Route path="Units" element={<UnitList />} />
            <Route path="Report" element={<Report />} />
            <Route path="Statistics" element={<Statistics />} />
          </Route>
        </Route>
      </Routes>
    </Router>
  );
}

export default App;