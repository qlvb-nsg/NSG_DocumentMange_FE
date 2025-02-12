/* eslint-disable no-unused-vars */
import React from "react";
import { Outlet } from "react-router-dom";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
// Private Route
import PrivateRoute from "./Page/Authentication/PrivateRoute";
//NotAuthorized
import NotAuthorized from "./components/Notauthorized";

import Sidebar from "./Page/Navbar/Navbar";
import AppHeader from "./Page/Navbar/Header";

import Dashboard from "./Page/Dashboard/Dashboard";
import IncomingCategories from "./Page/Categories/incoming";
import OutgoingCategories from "./Page/Categories/outgoing";
import ReceiveCategories from "./Page/Categories/receive";

// Documents
import ReceiveDocuments from "./Page/Documents/ReceiveDocuments";
import OutgoingDocuments from "./Page/Documents/OutgoingDocuments";
import IssueDocuments from "./Page/Documents/IssueDocuments";
import IncomingDocuments from "./Page/Documents/IncomingDocuments";

// DocVariant
import DocVariantPage from "./Page/DocVariant/DocVariantPage"

// Reports
import OutgoingReport from "./Page/Reports/outgoingReports";
import IncomingReport from "./Page/Reports/incomingReports";

// Statistics
import IncomingStatistics from "./Page/Statistics/imcomingStatisic";
import OutgoingStatistics from "./Page/Statistics/outgoingStatistics";
import MonthlyStatistics from "./Page/Statistics/MonthlyStatistics";

// Search
import SearchIncoming from "./Page/Search/incoming";
import SearchOutgoing from "./Page/Search/outgoing";

import Members from "./Page/Members/Menber";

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
            </PrivateRoute>
          }
        > 
           <Route path="not-authorized" element={<NotAuthorized />} /> 
          <Route index element={<Dashboard />} /> 
          <Route path="dashboard" element={<Dashboard />} /> 
          <Route path="categories/incoming" element={<IncomingCategories />} />
          <Route path="categories/outgoing" element={<OutgoingCategories />} />
          <Route path="categories/receive" element={<ReceiveCategories />} />
          <Route path="documents/incoming" element={<IncomingDocuments />} />
          <Route path="documents/outgoing" element={<OutgoingDocuments />} />
          <Route path="documents/receive" element={<ReceiveDocuments />} />
          <Route path="documents/issue" element={<IssueDocuments />} />
          <Route path="reports/incomingReports" element={<IncomingReport />} />
          <Route path="reports/outgoingReports" element={<OutgoingReport />} />
          <Route path="statistics/incoming" element={<IncomingStatistics />} />
          <Route path="statistics/outgoing" element={<OutgoingStatistics />} />
          <Route path="statistics/monthly" element={<MonthlyStatistics />} />
          <Route path="search/incoming" element={<SearchIncoming />} />
          <Route path="search/outgoing" element={<SearchOutgoing />} />
          <Route path="members" element={<Members />} />
          <Route element={<ProtectedRoute />}>
          <Route path="DepartmentForm" element={<DepartmentForm />} />
          <Route path="Position" element={<Position />} />
          <Route path="DocVariantPage" element={<DocVariantPage />} />
          <Route path="CreateUser" element={<CreateUser />} />
          <Route path="Listusers" element={<UserListPage />} />
          </Route>
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
