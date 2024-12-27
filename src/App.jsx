/* eslint-disable no-unused-vars */
import React from "react";
import { Outlet } from "react-router-dom";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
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

// Reports
import OutgoingReport from "./Page/Reports/outgoingReport";
import IncomingReport from "./Page/Reports/incomingReport";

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

// Private Route
import PrivateRoute from "./Page/Authentication/PrivateRoute";


function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Layout Route with Outlet */}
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
                    {/* THIS IS THE KEY CHANGE */}
                    <Outlet /> {/* Content of child routes will render here */}
                  </div>
                </div>
              </div>
            </PrivateRoute>
          }
        >
          {/* Child Routes - Now nested under the layout route */}
          <Route index element={<Dashboard />} /> {/* Use index for the default route under / */}
          <Route path="dashboard" element={<Dashboard />} /> {/* Or keep it like this if you want /dashboard */}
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
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
