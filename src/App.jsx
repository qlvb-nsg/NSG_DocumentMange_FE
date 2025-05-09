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
  const zaloWidgetRef = useRef(null);
  const [isZaloOpen, setIsZaloOpen] = useState(false);
  const [isTawkOpen, setIsTawkOpen] = useState(false);
  const [isButtonGroupOpen, setIsButtonGroupOpen] = useState(false);
  const [vchatInitialized, setVchatInitialized] = useState(true);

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
        console.log('Zalo SDK initialized');
      };
      script.onerror = () => console.error('Failed to load Zalo SDK');
      document.body.appendChild(script);
    }
  }, [ZaloOAID]);

  // Load Vchat and hide default widget
  useEffect(() => {
    if (!document.getElementById('vchat-script')) {
      const preScript = document.createElement('script');
      preScript.text = `
        window.__vnp = window.__vnp || {};
        window.__vnp.onLoad = function() {
          console.log('Vchat onLoad triggered');
          if (window.__vnp && window.__vnp.hide) {
            window.__vnp.hide();
            console.log('Vchat widget hidden on load');
          } else {
            console.log('Vchat hide method not available on load');
          }
        };
      `;
      document.head.appendChild(preScript);

      const s1 = document.createElement('script');
      s1.id = 'vchat-script';
      s1.async = true;
      s1.defer = true;
      s1.text = `var __vnp = {code: 24959, key: '', secret: 'e4340c303537edfea172e14a89cbfc80'};`;
      document.head.appendChild(s1);

      const s2 = document.createElement('script');
      s2.src = '//core.vchat.vn/code/tracking.js?v=87136';
      s2.async = true;
      s2.defer = true;
      s2.onload = () => {
        console.log('Vchat script loaded');
        const checkVchatReady = (attempts = 5, delay = 1000) => {
          if (attempts <= 0) {
            console.error('Vchat initialization failed after retries');
            setVchatInitialized(false);
            return;
          }
          if (window.__vnp && window.__vnp.hide) {
            window.__vnp.hide();
            console.log('Vchat widget hidden after script load');
            setVchatInitialized(true);
          } else {
            console.log('Vchat hide method not available, retrying...');
            setTimeout(() => checkVchatReady(attempts - 1, delay), delay);
          }
        };
        checkVchatReady();
      };
      s2.onerror = () => {
        console.error('Failed to load Vchat script');
        setVchatInitialized(false);
      };
      document.head.appendChild(s2);
    } else if (window.__vnp && window.__vnp.hide) {
      window.__vnp.hide();
      console.log('Vchat widget hidden (script already loaded)');
      setVchatInitialized(true);
    }

    return () => {
      if (window.__vnp && window.__vnp.hide) {
        window.__vnp.hide();
        console.log('Vchat widget hidden on cleanup');
      }
    };
  }, []);

  const toggleZaloWidget = () => {
    if (!isZaloOpen) {
      // Hide Vchat
      if (window.__vnp && window.__vnp.hide) {
        window.__vnp.hide();
        console.log('Vchat widget hidden when opening Zalo');
      }
      setIsTawkOpen(false);
      setIsZaloOpen(true);
      if (window.Zalo && zaloWidgetRef.current) {
        try {
          window.Zalo.ChatWidget?.show();
          console.log('Zalo widget shown');
        } catch (error) {
          console.error('Failed to show Zalo widget:', error);
        }
      }
    } else {
      setIsZaloOpen(false);
      if (window.Zalo) {
        try {
          window.Zalo.ChatWidget?.hide();
          console.log('Zalo widget hidden');
        } catch (error) {
          console.error('Failed to hide Zalo widget:', error);
        }
      }
    }
  };

  const toggleTawkWidget = () => {
    if (!vchatInitialized) {
      console.warn('Vchat not initialized, cannot toggle');
      return;
    }
    if (!isTawkOpen) {
      // Hide Zalo
      if (window.Zalo && window.Zalo.ChatWidget) {
        window.Zalo.ChatWidget.hide();
        console.log('Zalo widget hidden when opening Vchat');
      }
      setIsZaloOpen(false);
      setIsTawkOpen(true);
      if (window.__vnp && window.__vnp.show) {
        try {
          window.__vnp.show();
          console.log('Vchat widget shown');
        } catch (error) {
          console.error('Failed to show Vchat widget:', error);
        }
      } else {
        console.error('Vchat show method not available');
      }
    } else {
      if (window.__vnp && window.__vnp.hide) {
        try {
          window.__vnp.hide();
          console.log('Vchat widget hidden');
        } catch (error) {
          console.error('Failed to hide Vchat widget:', error);
        }
      }
      setIsTawkOpen(false);
    }
  };

  const toggleButtonGroup = (open) => {
    setIsButtonGroupOpen(open);
    if (!open) {
      if (isZaloOpen) {
        setIsZaloOpen(false);
        if (window.Zalo && window.Zalo.ChatWidget) {
          window.Zalo.ChatWidget.hide();
          console.log('Zalo widget hidden on button group close');
        }
      }
      if (isTawkOpen && window.__vnp && window.__vnp.hide) {
        window.__vnp.hide();
        console.log('Vchat widget hidden on button group close');
        setIsTawkOpen(false);
      }
    }
  };

  const renderFloatingButtonGroup = () => {
    return (
      <>
        <style>
          {`
            .custom-float-button .ant-float-btn-primary {
              width: 60px !important;
              height: 60px !important;
              font-size: 24px !important;
              background-color: #1890ff !important;
              color: #fff !important;
              border: none !important;
            }
            .custom-float-button .ant-float-btn-primary .ant-float-btn-body {
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .custom-float-button .ant-float-btn {
              width: 50px !important;
              height: 50px !important;
              font-size: 16px !important;
              background-color: #1890ff !important;
              color: #fff !important;
              border: none !important;
            }
            .vchat-container {
              display: ${isTawkOpen ? 'block' : 'none'} !important;
              z-index: 1999 !important;
              position: fixed;
              bottom: 100px;
              right: 200px;
            }
          `}
        </style>
        <Draggable defaultPosition={{ x: 20, y: 20 }} bounds="body" handle=".draggable-handle">
          <div
            style={{
              position: 'fixed',
              zIndex: 2500,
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
              className="draggable-handle custom-float-button ant-float-btn-primary"
            >
            
              <FloatButton
                icon={<CustomerServiceOutlined />}
                description="Vchat"
                size="large"
                style={{ backgroundColor: '#1890ff', color: '#fff' }}
                onClick={toggleTawkWidget}
              />
                <FloatButton
                icon={<MessageOutlined />}
                description="Zalo"
                size="large"
                style={{ backgroundColor: '#1890ff', color: '#fff' }}
                onClick={toggleZaloWidget}
              />
            </FloatButton.Group>
          </div>
        </Draggable>
      </>
    );
  };

  const renderChatWidgets = () => {
    return (
      <div
        style={{
          position: 'fixed',
          zIndex: 1999,
          bottom: '100px',
          right: '200px',
          display: isZaloOpen ? 'block' : 'none',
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