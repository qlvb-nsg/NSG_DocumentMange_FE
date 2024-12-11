/* eslint-disable no-unused-vars */
import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Sidebar from "./Navbar/Navbar";
import AppHeader from "./Navbar/Header";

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
import Login from "./Authentication/login";

function App() {
  return (
    <Router>
      {/* Login Route */}
      <Routes>
        <Route path="/login" element={<Login />} />
      </Routes>

      {/* Main Layout */}
      <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
        {/* Header */}
        <AppHeader />

        <div style={{ display: "flex", flex: 1 }}>
          {/* Sidebar */}
          <Sidebar />

          {/* Content */}
          <div
            style={{
              flex: 1,
              padding: "20px",
              overflowY: "auto",
              backgroundColor: "#f0f2f5",
            }}
          >
            <Routes>
              <Route path="/" element={<Dashboard />} />

              {/* Categories */}
              <Route path="/categories/incoming" element={<IncomingCategories />} />
              <Route path="/categories/outgoing" element={<OutgoingCategories />} />
              <Route path="/categories/receive" element={<ReceiveCategories />} />

              {/* Documents */}
              <Route path="/documents/incoming" element={<IncomingDocuments />} />
              <Route path="/documents/outgoing" element={<OutgoingDocuments />} />
              <Route path="/documents/receive" element={<ReceiveDocuments />} />
              <Route path="/documents/issue" element={<IssueDocuments />} />

              {/* Reports */}
              <Route path="/reports/incomingReports" element={<IncomingReport />} />
              <Route path="/reports/outgoingReports" element={<OutgoingReport />} />

              {/* Statistics */}
              <Route path="/statistics/incoming" element={<IncomingStatistics />} />
              <Route path="/statistics/outgoing" element={<OutgoingStatistics />} />
              <Route path="/statistics/monthly" element={<MonthlyStatistics />} />

              {/* Search */}
              <Route path="/search/incoming" element={<SearchIncoming />} />
              <Route path="/search/outgoing" element={<SearchOutgoing />} />

              {/* Members */}
              <Route path="/members" element={<Members />} />
            </Routes>
          </div>
        </div>
      </div>
    </Router>
  );
}

export default App;
