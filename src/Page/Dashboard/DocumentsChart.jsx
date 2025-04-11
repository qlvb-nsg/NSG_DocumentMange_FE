// import { useEffect, useState } from "react";
// import {
//   BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
// } from "recharts";
// import { getDocumentStats } from "../../api/statsAPI";
// import { isAdmin } from "../../utils/decode"; // tạo file helper riêng

// const DocumentChart = () => {
//   const [data, setData] = useState([]);
//   const [docType, setDocType] = useState("sent");
//   const [groupBy, setGroupBy] = useState("monthly");

//   const userId = isAdmin();

//   useEffect(() => {
//     if (userId) fetchData();
//   }, [docType, groupBy, userId]);

//   const fetchData = async () => {
//     try {
//       const result = await getDocumentStats(docType, groupBy, userId);
//       setData(result);
//     } catch (err) {
//       console.error("Lỗi khi lấy dữ liệu biểu đồ:", err);
//     }
//   };

//   return (
//     <div className="p-6 bg-white rounded-xl shadow-md">
//       <div className="flex justify-between items-center mb-4">
//         <h2 className="text-xl font-semibold">
//           Biểu đồ văn bản {docType === "sent" ? "đi" : "đến"} theo {groupBy === "monthly" ? "tháng" : groupBy === "quarterly" ? "quý" : "năm"}
//         </h2>

//         <div className="flex gap-3">
//           <select
//             className="border rounded px-2 py-1"
//             value={docType}
//             onChange={(e) => setDocType(e.target.value)}
//           >
//             <option value="sent">Văn bản đi</option>
//             <option value="received">Văn bản đến</option>
//           </select>

//           <select
//             className="border rounded px-2 py-1"
//             value={groupBy}
//             onChange={(e) => setGroupBy(e.target.value)}
//           >
//             <option value="monthly">Theo tháng</option>
//             <option value="quarterly">Theo quý</option>
//             <option value="yearly">Theo năm</option>
//           </select>
//         </div>
//       </div>

//       <ResponsiveContainer width="100%" height={400}>
//         <BarChart data={data}>
//           <CartesianGrid strokeDasharray="3 3" />
//           <XAxis dataKey="period" />
//           <YAxis />
//           <Tooltip />
//           <Bar dataKey="count" fill="#1890ff" name="Số lượng văn bản" />
//         </BarChart>
//       </ResponsiveContainer>
//     </div>
//   );
// };

// export default DocumentChart;
