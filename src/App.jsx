/* eslint-disable no-unused-vars */
import React from "react";
import { Outlet } from "react-router-dom";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
// Private Route
import PrivateRoute from "./Page/Authentication/PrivateRoute";
//NotAuthorized
import NotAuthorized from "./components/Notauthorized";
// Notification Context
import { NotificationProvider } from "./context/NotificationContext.jsx";

import Sidebar from "./Page/Navbar/Navbar";
import AppHeader from "./Page/Navbar/Header";

import Dashboard from "./Page/Dashboard/Dashboard";

// Documents
import CreateDocument from "./Page/Documents/CreateDocument";
// import AllDocuments from "./Page/Documents/AllDocuments";
import UpdateDocumentPage from "./Page/Documents/UpdateDocument";
import SentDocumentList from "./Page/Documents/SentDocumentList.jsx";
import ReceivedDocumentList from "./Page/Documents/ReceivedDocumentList.jsx";
//reply
 import AllRepliedDoc from "./Page/Reply/getAllRepliedDoc";
 import Replylist from "./Page/Reply/replyDoc";
 import EditRepliedDoc from "./Page/Reply/EditRepliedDoc";

// DocVariant
import DocVariantPage from "./Page/DocVariant/DocVariantPage"


//menber
import Members from "./Page/Members/Menber";
// import UnitInformation from "./Page/Members/UnitInformation";

// Login
import Login from "./Page/Authentication/Login";
//resetpass
import ResetPass from "./Page/Authentication/resetPassword";

//Department 
import DepartmentForm from "./Page/Department/DepartmentForm";
//Position
import Position from "./Page/Position/PositionFrom";
//CreateUser
import CreateUser from "./Page/CreateUser/Createuser";
import UserListPage from "./Page/CreateUser/UserListPage";
// Units
import UnitList from './Page/Units/UnitList';
//Report
import Report from './Page/Report/Report.jsx'

import ProtectedRoute from "./components/ProtectedRoute";

function App() {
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
                </div>
              </NotificationProvider>
            </PrivateRoute>
          }
        > 
           <Route path="not-authorized" element={<NotAuthorized />} /> 
          <Route index element={<Dashboard />} /> 
          <Route path="dashboard" element={<Dashboard />} /> 

          <Route path="documents/create" element={<CreateDocument />} />
          {/* <Route path="documents/all" element={<AllDocuments />} /> */}
          <Route path="documents/SentDocumentList" element={<SentDocumentList />} />
          <Route path="documents/ReceivedDocumentList" element={<ReceivedDocumentList />} />
          <Route path="/documents/edit/:documentId" element={<UpdateDocumentPage />} />


          <Route path="members" element={<Members />} />
          {/* <Route path="UnitInformation" element={<UnitInformation />} /> */}

          <Route path="replyDoc" element={<Replylist />} />
          <Route path="getAllRepliedDoc" element={<AllRepliedDoc />} />
          <Route path="/repliedDocs/edit/:id" element={<EditRepliedDoc />} />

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
