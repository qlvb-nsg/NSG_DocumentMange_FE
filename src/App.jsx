/* eslint-disable no-unused-vars */
import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Sidebar from "./Navbar/Navbar";
import AppHeader from "./Navbar/Header";

import Dashboard from "./Page/Dashboard/Dashboard";

import IncomingCategories from "./Page/Categories/incoming";
import OutgoingCategories from "./Page/Categories/outgoing";
import ReceiveCategories from "./Page/Categories/receive";
//docunment
import ReceiveDocuments from "./Page/Documents/ReceiveDocuments";
import OutgoingDocuments from "./Page/Documents/OutgoingDocuments";
import IssueDocuments from "./Page/Documents/IssueDocuments";
import IncomingDocuments from "./Page/Documents/IncomingDocuments";
// report
import OutgoingReport from "./Page/Reports/outgoingReport";
import IncomingReport from "./Page/Reports/incomingReport";
//statisic
import ImcomingStatisic from "./Page/Statistics/imcomingStatisic";
import OutgoingStatistics from "./Page/Statistics/outgoingStatistics";
import MonthlyStatistics from "./Page/Statistics/MonthlyStatistics";
//search
import SearchIncoming from "./Page/Search/incoming";
import SearchOutgoin from "./Page/Search/outgoin";

import Members from "./Page/Members/Menber";

function App() {
  return (
    <Router>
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

            <Route path="/categories/incoming" element={<IncomingCategories />} />
            <Route path="/categories/outgoing" element={<OutgoingCategories />} />
            <Route path="/categories/receive" element={<ReceiveCategories />} />

             {/* routes document */}
            <Route path="/documents/incoming" element={<IncomingDocuments />} />
            <Route path="/documents/outgoing" element={<OutgoingDocuments />} />
            <Route path="/documents/receive" element={<ReceiveDocuments />} />
            <Route path="/documents/issue" element={<IssueDocuments />} />
            {/* report */}
            <Route path="/reports/incomingRepoets" element={<IncomingReport />} />
            <Route path="/reports/outgoingRepoets" element={<OutgoingReport />} />

            {/* statisic */}
            <Route path="/statisic/incoming" element={<OutgoingStatistics />} />
            <Route path="/statisic/outgoing" element={<ImcomingStatisic />} />
            <Route path="/statistics/monthly" element={<MonthlyStatistics />} />
 
            {/* search */}
            <Route path="/search/incoming" element={<SearchIncoming />} />
            <Route path="/search/outgoing" element={<SearchOutgoin />} />

            {/* menbers */}
            <Route path="/members" element={<Members />} />

     
          </Routes>
        </div>
      </div>  
    </div>
  </Router>
  );
}

export default App;
