/* eslint-disable no-unused-vars */
import React, { useEffect, useRef } from "react";
import { Outlet } from "react-router-dom";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import PrivateRoute from "./Page/Authentication/PrivateRoute";
import NotAuthorized from "./components/Notauthorized";
import { NotificationProvider } from "./context/NotificationContext.jsx";
import Sidebar from "./Page/Navbar/Navbar";
import AppHeader from "./Page/Navbar/Header";
import Dashboard from "./Page/Dashboard/Dashboard";
import CreateDocument from "./Page/Documents/CreateDocument";
import UpdateDocumentPage from "./Page/Documents/UpdateDocument";
import SentDocumentList from "./Page/Documents/SentDocumentList.jsx";
import ReceivedDocumentList from "./Page/Documents/ReceivedDocumentList.jsx";
import AllRepliedDoc from "./Page/Reply/getAllRepliedDoc";
import Replylist from "./Page/Reply/replyDoc";
import EditRepliedDoc from "./Page/Reply/EditRepliedDoc";
import DocVariantPage from "./Page/DocVariant/DocVariantPage";
import Members from "./Page/Members/Menber";
import Login from "./Page/Authentication/Login";
import ResetPass from "./Page/Authentication/resetPassword";
import DepartmentForm from "./Page/Department/DepartmentForm";
import Position from "./Page/Position/PositionFrom";
import CreateUser from "./Page/CreateUser/Createuser";
import UserListPage from "./Page/CreateUser/UserListPage";
import UnitList from './Page/Units/UnitList';
import Report from './Page/Report/Report.jsx';
import ProtectedRoute from "./components/ProtectedRoute";
import AllWork from './Page/Task/Allwork.jsx';
import PersonalWork from './Page/Task/PersonalWork.jsx';
import AssignedWork from './Page/Task/AssignedWork.jsx';
import WorkinProgress from './Page/Task/WorkinProgress.jsx';
import CompletedWork from './Page/Task/CompletedWork.jsx';
import DocumentStatusChart from './Page/Dashboard/DocumentStatusChart.jsx'
import Draggable from "react-draggable";

function App() {
  const ZaloOAID = import.meta.env.VITE_ZALO_OAID;
  const zaloWidgetRef = useRef(null);

  // Load Zalo SDK script
  useEffect(() => {
    console.log("Checking for Zalo SDK script...");
    if (document.querySelector('script[src="https://sp.zalo.me/plugins/sdk.js"]')) {
      console.log("Zalo SDK script already exists, skipping...");
      return;
    }

    console.log("Loading Zalo SDK script...");
    const script = document.createElement("script");
    script.src = "https://sp.zalo.me/plugins/sdk.js";
    script.async = true;
    document.body.appendChild(script);

    script.onload = () => {
      console.log("Zalo SDK script loaded.");
      if (window.Zalo) {
        console.log("Initializing Zalo SDK with OAID:", ZaloOAID);
        window.Zalo.init({
          oaid: ZaloOAID,
          welcomeMessage: "Rất vui khi được hỗ trợ bạn!",
          autopopup: 0,
        });
      } else {
        console.error("Zalo SDK not available.");
      }
    };

    script.onerror = () => {
      console.error("Failed to load Zalo SDK script.");
    };

    return () => {
      console.log("Cleaning up Zalo SDK script...");
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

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
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    height: "100vh",
                  }}
                >
                  <AppHeader />
                  <div style={{ display: "flex", flex: 1 }}>
                    <Sidebar />
                    <div
                      style={{
                        flex: 1,
                        padding: "20px",
                        overflowY: "auto",
                        backgroundColor: "#f0f2f5",
                      }}
                    >
                      <Outlet />
                    </div>
                  </div>
                  {/* Zalo Widget */}
                  <Draggable
                    defaultPosition={{ x: 20, y: 20 }}
                    bounds="body"
                    handle=".zalo-chat-widget-container"
                  >
                    <div
                      className="zalo-chat-widget-container"
                      ref={zaloWidgetRef}
                      style={{
                        position: "fixed",
                        cursor: "move",
                        zIndex: 2000,
                        bottom: "20px",
                        right: "20px",
                        width: "60px", // Tăng kích thước để bao quanh icon
                        height: "60px",
                      }}
                    >
                      <div
                        className="zalo-chat-widget"
                        data-oaid={ZaloOAID}
                        data-welcome-message="Rất vui khi được hỗ trợ bạn!"
                        data-autopopup="0"
                        data-width="350"
                        data-height="420"
                        style={{
                          width: "350px",
                          height: "420px",
                        }}
                      />
                    </div>
                  </Draggable>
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
          <Route path="documents/ReceivedDocumentList" element={<ReceivedDocumentList />} />
          <Route path="/documents/edit/:documentId" element={<UpdateDocumentPage />} />
          <Route path="members" element={<Members />} />
          <Route path="replyDoc" element={<Replylist />} />
          <Route path="getAllRepliedDoc" element={<AllRepliedDoc />} />
          <Route path="/repliedDocs/edit/:id" element={<EditRepliedDoc />} />
          {/* <Route path="DocumentStatusChart" element={<DocumentStatusChart />} /> */}
        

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
          </Route>
        </Route>
      </Routes>
    </Router>
  );
}

export default App;