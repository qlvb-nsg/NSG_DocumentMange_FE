// import { useEffect, useState, useCallback } from "react";
// import { useNavigate } from "react-router-dom";
// import { Table, Spin, message, Modal, Card, Tag, Button, Popconfirm, Select, DatePicker, Input, InputNumber } from "antd";
// import {
//   getAllDocuments as getAllDocumentsApi,
//   getDocumentsByUserAndType as getDocumentsByUserAndTypeApi,
//   deleteDocument as deleteDocumentApi,
//   markAsRead as markAsReadApi,
// } from "../../api/documentApi";
// import { getAllDepartments } from "../../api/DepartmentAPI";
// import { getAllUsers } from "../../api/auth";
// import { getAllDocVariants } from "../../api/docVariantApi";
// import Cookies from "js-cookie";
// import { jwtDecode } from "jwt-decode";
// import moment from "moment";
// import { getAllUnits } from "../../api/unitApi.js";
// import { useNotificationContext } from "../../context/NotificationContext.jsx";

// const { Option } = Select;

// const DocumentList = () => {
//   const { refetchNotificationCounts } = useNotificationContext();
//   const [documents, setDocuments] = useState([]);
//   const [filteredDocuments, setFilteredDocuments] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [pagination, setPagination] = useState({
//     current: 1,
//     pageSize: 10,
//     total: 0,
//     pageSizeOptions: [10, 20, 50, 100],
//   });
//   const [users, setUsers] = useState([]);
//   const [departments, setDepartments] = useState([]);
//   // eslint-disable-next-line no-unused-vars
//   const [units, setUnits] = useState([]);
//   const [docVariants, setDocVariants] = useState([]);
//   // eslint-disable-next-line no-unused-vars
//   const [filterType, setFilterType] = useState("all");
//   const [selectedDocument, setSelectedDocument] = useState(null);
//   const [isModalVisible, setIsModalVisible] = useState(false);
//   const [isNoteModalVisible, setIsNoteModalVisible] = useState(false);
//   const [isPrincipalIdeaModalVisible, setIsPrincipalIdeaModalVisible] = useState(false);
//   const [userRole, setUserRole] = useState(null);
//   const [userId, setUserId] = useState(null);
//   const navigate = useNavigate();

//   const [filters, setFilters] = useState({
//     docType: null,
//     docIdentifier: "",
//     shortDescription: "",
//     departments: [],
//     deadlineRange: [null, null],
//     createdAtRange: [null, null],
//     unit: null,
//     urgency: null,
//     year: null,
//     docVariant: null,
//   });

//   const areFiltersActive = useCallback(() => {
//     return Object.values(filters).some((value) => {
//       if (Array.isArray(value)) return value.length > 0;
//       return value !== null && value !== "";
//     });
//   }, [filters]);

//   const fetchDocuments = useCallback(
//     async (page = 1, size = pagination.pageSize) => {
//       setLoading(true);
//       let fetchPage = page;
//       let fetchSize = size;

//       try {
//         const accessToken = Cookies.get("accessToken");
//         if (!accessToken) {
//           message.error("Không tìm thấy accessToken!");
//           setLoading(false);
//           return;
//         }

//         let currentUserId = userId;
//         let currentUserRole = userRole;
//         if (!currentUserId || !currentUserRole) {
//           const decodedToken = jwtDecode(accessToken);
//           currentUserId = decodedToken?.userId;
//           currentUserRole = decodedToken?.role;
//           setUserId(currentUserId);
//           setUserRole(currentUserRole);
//         }

//         if (!currentUserId) {
//           message.error("Không tìm thấy userId trong token!");
//           setLoading(false);
//           return;
//         }

//         // For staff, fetch ALL received documents for client-side pagination/filtering
//         if (currentUserRole === "staff") {
//           fetchPage = 1;
//           fetchSize = 9999; // Fetch a large number to get all documents
//         }

//         let response;
//         if (currentUserRole === "staff") {
//           response = await getDocumentsByUserAndTypeApi(currentUserId, "received", fetchPage, fetchSize);
//         } else {
//           // For non-staff, continue fetching server-side paginated data
//           // Note: This assumes non-staff might have too many documents for client-side pagination
//           // If non-staff should also use client-side pagination, fetch all here too.
//           response = await getAllDocumentsApi(fetchPage, fetchSize, currentUserId);
//         }

//         if (response && response.success) {
//           const allDocs = response.data || [];
//           setDocuments(allDocs);
//           applyFilters(allDocs);
//           setPagination((prev) => ({
//             ...prev,
//             current: page,
//             total: allDocs.length,
//             pageSize: size,
//           }));
//         } else {
//           message.error(response?.message || "Không thể lấy dữ liệu tài liệu");
//           setDocuments([]);
//           setFilteredDocuments([]);
//           setPagination((prev) => ({ ...prev, total: 0, current: 1 }));
//         }
//       } catch (error) {
//         message.error("Lỗi khi lấy dữ liệu tài liệu: " + error.message);
//         console.error("Error fetching documents:", error);
//         setDocuments([]);
//         setFilteredDocuments([]);
//         setPagination((prev) => ({ ...prev, total: 0, current: 1 }));
//       } finally {
//         setLoading(false);
//       }
//     },
//     [filterType, pagination.pageSize, userId, userRole]
//   );

//   const applyFilters = useCallback(
//     (docsToFilter) => {
//       let filtered = [...docsToFilter];
//       const filtersActive = areFiltersActive();

//       if (filtersActive) {
//         if (filters.docType) {
//           filtered = filtered.filter((doc) => doc.docType === filters.docType);
//         }
//         if (filters.docIdentifier) {
//           const identifier = filters.docIdentifier.trim();
//           const parts = identifier.split('/').map(s => s.trim());
//           const numPart = parts[0];
//           const codePart = parts.length > 1 ? parts[1] : null;

//           filtered = filtered.filter((doc) => {
//             let docNumMatch = true;
//             let docCodeMatch = true;

//             if (numPart) {
//               docNumMatch = doc.docNum?.toString().startsWith(numPart);
//             } else if (identifier.startsWith('/')) {
//               docNumMatch = !doc.docNum;
//             }

//             if (codePart !== null || (identifier.startsWith('/') && !numPart)) {
//               docCodeMatch = doc.docCode?.toLowerCase().includes((codePart || '').toLowerCase());
//             }

//             if (identifier.includes('/')) {
//                 return docNumMatch && docCodeMatch;
//             } else {
//                 return docNumMatch;
//             }
//           });
//         }
//         if (filters.shortDescription) {
//           filtered = filtered.filter((doc) =>
//             doc.shortDescription?.toLowerCase().includes(filters.shortDescription.toLowerCase())
//           );
//         }
//         if (filters.departments.length > 0) {
//           filtered = filtered.filter((doc) =>
//             doc.departments?.some((dept) => filters.departments.includes(dept._id))
//           );
//         }
//         if (filters.deadlineRange[0] && filters.deadlineRange[1]) {
//           const startDeadline = moment(filters.deadlineRange[0]).startOf('day');
//           const endDeadline = moment(filters.deadlineRange[1]).endOf('day');
//           filtered = filtered.filter((doc) => {
//             return doc.deadlineDay && moment(doc.deadlineDay).isBetween(startDeadline, endDeadline, 'day', '[]');
//           });
//         }
//         if (filters.createdAtRange[0] && filters.createdAtRange[1]) {
//           const startCreatedAt = moment(filters.createdAtRange[0]).startOf('day');
//           const endCreatedAt = moment(filters.createdAtRange[1]).endOf('day');
//           filtered = filtered.filter((doc) => {
//             return doc.createdAt && moment(doc.createdAt).isBetween(startCreatedAt, endCreatedAt, 'day', '[]');
//           });
//         }
//         if (filters.unit) {
//           filtered = filtered.filter((doc) => doc.unit?._id === filters.unit);
//         }
//         if (filters.urgency) {
//           filtered = filtered.filter((doc) => doc.urgency === filters.urgency);
//         }
//         if (filters.year) {
//           filtered = filtered.filter((doc) => {
//             return doc.year !== null && doc.year !== undefined && Number(doc.year) === Number(filters.year);
//           });
//         }
//         if (filters.docVariant) {
//           filtered = filtered.filter((doc) => doc.docVariant?._id === filters.docVariant);
//         }
//       }

//       setFilteredDocuments(filtered);
//       setPagination((prev) => ({ ...prev, total: filtered.length }));
//     },
//     [filters, areFiltersActive]
//   );

//   useEffect(() => {
//     const accessToken = Cookies.get("accessToken");
//     if (accessToken) {
//       try {
//         const decodedToken = jwtDecode(accessToken);
//         setUserId(decodedToken?.userId);
//         setUserRole(decodedToken.role);
//       } catch (error) {
//         console.error("Error decoding token:", error);
//         message.error("Token không hợp lệ!");
//       }
//     }
//     fetchUsers();
//     fetchDepartments();
//     fetchUnits();
//     fetchDocVariants();
//   }, []);

//   useEffect(() => {
//     if (userId) {
//       fetchDocuments(pagination.current, pagination.pageSize);
//     }
//   }, [fetchDocuments, userId]);

//   useEffect(() => {
//     applyFilters(documents);
//   }, [filters, documents, applyFilters]);

//   const handleMarkAsRead = async (documentId) => {
//     if (!userId) {
//       message.error("Không tìm thấy User ID.");
//       return;
//     }
//     try {
//       const response = await markAsReadApi(userId, documentId);
//       if (response.success) {
//         message.success("Đánh dấu đã xem thành công!");
//         setDocuments((prevDocs) =>
//           prevDocs.map((doc) => {
//             if (doc._id === documentId) {
//               const updatedAssignedUsers = doc.assignedToUsers.map((assign) => {
//                 const assignUserId = typeof assign.userId === "object" ? assign.userId._id : assign.userId;
//                 if (assignUserId === userId) {
//                   return { ...assign, isRead: true };
//                 }
//                 return assign;
//               });
//               return { ...doc, assignedToUsers: updatedAssignedUsers };
//             }
//             return doc;
//           })
//         );
//         applyFilters(documents);
//         refetchNotificationCounts();
//       } else {
//         message.error(response.message || "Không thể đánh dấu đã xem!");
//       }
//     } catch (error) {
//       message.error("Lỗi khi đánh dấu đã xem!");
//       console.error("Error marking as read:", error);
//     }
//   };

//   const handleFilterChange = (key, value) => {
//     setFilters((prev) => ({ ...prev, [key]: value }));
//   };

//   const handleTableChange = (paginationConfig) => {
//     if (userRole === 'staff') {
//       setPagination(prev => ({
//         ...prev,
//         current: paginationConfig.current,
//         pageSize: paginationConfig.pageSize,
//       }));
//     } else {
//       fetchDocuments(paginationConfig.current, paginationConfig.pageSize);
//     }
//   };

//   const handleSearch = () => {
//     setPagination((prev) => ({ ...prev, current: 1 }));
//     applyFilters(documents);
//   };

//   const handleResetFilters = () => {
//     setFilters({
//       docType: null,
//       docIdentifier: "",
//       shortDescription: "",
//       departments: [],
//       deadlineRange: [null, null],
//       createdAtRange: [null, null],
//       unit: null,
//       urgency: null,
//       year: null,
//       docVariant: null,
//     });
//     setPagination((prev) => ({ ...prev, current: 1 }));
//     setFilteredDocuments(documents);
//   };

//   const fetchUsers = async () => {
//     try {
//       const response = await getAllUsers();
//       setUsers(response.users || []);
//     } catch (error) {
//       message.error("Lỗi khi tải danh sách người dùng!");
//       console.error("Error fetching users:", error);
//     }
//   };

//   const fetchDepartments = async () => {
//     try {
//       const result = await getAllDepartments();
//       setDepartments(result.AllDepartment || []);
//     } catch (error) {
//       message.error("Lỗi khi lấy dữ liệu Đơn vị");
//       console.error("Error fetching departments:", error);
//     }
//   };

//   const fetchUnits = async () => {
//     try {
//       const result = await getAllUnits();
//       setUnits(result || []);
//     } catch (error) {
//       message.error("Lỗi khi tải danh sách cơ quan ban hành!");
//       console.error("Error fetching units:", error);
//     }
//   };

//   const fetchDocVariants = async () => {
//     try {
//       const result = await getAllDocVariants();
//       setDocVariants(result || []);
//     } catch (error) {
//       message.error("Lỗi khi tải danh sách loại văn bản!");
//       console.error("Error fetching doc variants:", error);
//     }
//   };

//   const findExecutorName = useCallback(
//     (executorId) => {
//       if (!executorId) return "Không xác định";
//       const user = users.find((user) => user._id === executorId);
//       if (user) return user.name;
//       const department = departments.find((dept) => dept._id === executorId);
//       if (department) return department.departmentName;
//       return "Không xác định";
//     },
//     [users, departments]
//   );

//   const checkAndMarkAsRead = (record) => {
//     if (!userId || !record || !record.assignedToUsers) return;

//     const userAssignment = record.assignedToUsers.find(
//       (assignment) => (typeof assignment.userId === "object" ? assignment.userId?._id : assignment.userId) === userId
//     );

//     if (userAssignment && !userAssignment.isRead) {
//       handleMarkAsRead(record._id);
//     }
//   };

//   const handleRowClick = (record) => {
//     checkAndMarkAsRead(record);
//     setSelectedDocument(record);
//     setIsModalVisible(true);
//   };

//   const handleEdit = (documentId) => {
//     navigate(`/documents/edit/${documentId}`);
//   };

//   const handleReply = (documentId) => {
//     const record = documents.find(doc => doc._id === documentId);
//     checkAndMarkAsRead(record);
//     navigate(`/replyDoc`, { state: { documentId } });
//   };

//   const handleDelete = async (documentId) => {
//     try {
//       const response = await deleteDocumentApi(documentId);
//       if (response.success) {
//         message.success("Xóa văn bản thành công!");
//         const updatedDocs = documents.filter((doc) => doc._id !== documentId);
//         setDocuments(updatedDocs);
//         applyFilters(updatedDocs);
//       } else {
//         message.error(response.message || "Xóa văn bản thất bại!");
//       }
//     } catch (error) {
//       message.error("Lỗi khi xóa văn bản!");
//       console.error("Error deleting document:", error);
//     }
//   };

//   const truncateText = (text, maxLength = 50) => {
//     if (!text) return "Không có";
//     return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
//   };

//   const columns = [
//     {
//       title: "STT",
//       dataIndex: "index",
//       key: "index",
//       render: (text, record, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
//       width: 60,
//     },
//     {
//       title: "Số lượng phát hành",
//       dataIndex: "numOfPages",
//       key: "numOfPages",
//       render: (numOfPages) => numOfPages || "N/A",
//       width: 80,
//     },
//     {
//       title: "Ngày văn bản",
//       dataIndex: "createdAt",
//       key: "createdAt",
//       render: (createdAt) => (createdAt ? moment(createdAt).format("DD/MM/YYYY") : "N/A"),
//       sorter: (a, b) => moment(a.createdAt).unix() - moment(b.createdAt).unix(),
//       width: 140,
//     },
//     ...(filterType === "all" && userRole !== "staff"
//       ? [
//           {
//             title: "Loại văn bản",
//             dataIndex: "docType",
//             key: "docType",
//             render: (docType) => {
//               return (
//                 <Tag color={docType === "sent" ? "green" : "purple"}>
//                   {docType === "sent" ? "Văn bản đi" : "Văn bản đến"}
//                 </Tag>
//               );
//             },
//             filters: [
//               { text: "Văn bản đi", value: "sent" },
//               { text: "Văn bản đến", value: "received" },
//             ],
//             onFilter: (value, record) => record.docType === value,
//             width: 130,
//           },
//         ]
//       : []),
//     {
//       title: "Cơ quan ban hành",
//       dataIndex: ["unit", "unitName"],
//       key: "unit",
//       render: (unitName, record) => {
//         if (record.docType === "received") {
//           return unitName || "N/A";
//         } else if (record.docType === "sent") {
//           return "Trường";
//         }
//         return "-";
//       },
//       width: 150,
//     },
//     {
//       title: "Thông tin văn bản",
//       dataIndex: "title",
//       key: "info",
//       render: (title, record) => (
//         <div className="space-y-1 text-sm">
//           {title && <strong className="text-base text-blue-700 block mb-1">{title}</strong>}
//           <p className="text-gray-700">
//             Số ký hiệu:{" "}
//             <span className="font-semibold text-blue-600">{record.docNum || "N/A"}/{record.docCode || "N/A"}</span>
//           </p>
//           <p className="text-gray-700">
//             Người gửi: <span className="font-semibold">{record.sentBy?.name || "Không rõ"}</span>
//           </p>
//           <p className="text-gray-700">
//             Ngày ban hành:{" "}
//             <span className="font-semibold">{record.createdAt ? moment(record.createdAt).format("DD/MM/YYYY") : "N/A"}</span>
//           </p>
//           <p className="text-gray-700">
//             Trích yếu:
//             <span
//               className="text-blue-500 hover:underline cursor-pointer font-semibold ml-1"
//               onClick={(e) => {
//                 e.stopPropagation();
//                 setSelectedDocument(record);
//                 Modal.info({
//                   title: "Trích yếu",
//                   content: <p className="whitespace-pre-wrap">{record.shortDescription || "Không có"}</p>,
//                   okText: "Đóng",
//                   centered: true,
//                 });
//               }}
//             >
//               {truncateText(record.shortDescription)}
//             </span>
//           </p>
//           {record.note && (
//             <p className="text-gray-700">
//               Ghi chú:
//               <span
//                 className="text-blue-500 hover:underline cursor-pointer font-semibold ml-1"
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   setSelectedDocument(record);
//                   setIsNoteModalVisible(true);
//                 }}
//               >
//                 {truncateText(record.note)}
//               </span>
//             </p>
//           )}
//           {record.principalIdea && (
//             <p className="text-gray-700">
//               Bút phê:
//               <span
//                 className="text-blue-500 hover:underline cursor-pointer font-semibold ml-1"
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   setSelectedDocument(record);
//                   setIsPrincipalIdeaModalVisible(true);
//                 }}
//               >
//                 {truncateText(record.principalIdea)}
//               </span>
//             </p>
//           )}
//         </div>
//       ),
//       width: 350,
//     },
//     {
//       title: "Loại tài liệu",
//       dataIndex: ["docVariant", "docVariantName"],
//       key: "docVariant",
//       render: (docVariantName) => (docVariantName ? <Tag color="cyan">{docVariantName}</Tag> : "N/A"),
//       width: 150,
//     },
//     {
//       title: "Độ khẩn",
//       dataIndex: "urgency",
//       key: "urgency",
//       render: (urgency) => {
//         const urgencyMap = {
//           normal: { color: "blue", label: "Bình thường" },
//           high: { color: "orange", label: "Khẩn" },
//           immediately: { color: "red", label: "Hỏa tốc" },
//         };
//         const { color, label } = urgencyMap[urgency] || { color: "default", label: "Không" };
//         return <Tag color={color}>{label}</Tag>;
//       },
//       filters: [
//         { text: "Bình thường", value: "normal" },
//         { text: "Khẩn", value: "high" },
//         { text: "Hỏa tốc", value: "immediately" },
//       ],
//       onFilter: (value, record) => record.urgency === value,
//       width: 120,
//     },
//     ...(userRole === "staff" || filterType === "received"
//       ? [
//           {
//             title: "Trạng thái đọc",
//             dataIndex: "isRead",
//             key: "isRead",
//             render: (text, record) => {
//               if (!userId) return <Tag color="default">N/A</Tag>;
//               const userAssignment = record.assignedToUsers?.find(
//                 (assignment) => (typeof assignment.userId === "object" ? assignment.userId?._id : assignment.userId) === userId
//               );
//               const isUserRead = userAssignment?.isRead || false;
//               return (
//                 <Tag color={isUserRead ? "green" : "red"} className="rounded-full px-2 py-0.5 text-xs">
//                   {isUserRead ? "Đã xem" : "Chưa xem"}
//                 </Tag>
//               );
//             },
//             filters: [
//               { text: "Đã xem", value: true },
//               { text: "Chưa xem", value: false },
//             ],
//             width: 120,
//           },
//         ]
//       : []),
//     {
//       title: "Tệp đính kèm",
//       dataIndex: "files",
//       key: "files",
//       render: (files) =>
//         files && files.length > 0 ? (
//           <ul className="list-none p-0 m-0 space-y-1">
//             {files.map((file) => (
//               <li key={file.fileId}>
//                 <a
//                   href={`https://drive.google.com/file/d/${file.fileId}/view?usp=sharing`}
//                   target="_blank"
//                   rel="noopener noreferrer"
//                   className="text-blue-600 hover:underline text-sm break-all"
//                 >
//                   {file.fileName}
//                 </a>
//               </li>
//             ))}
//           </ul>
//         ) : (
//           "Không có"
//         ),
//       width: 200,
//     },
//     {
//       title: "Thao tác",
//       key: "action",
//       fixed: "right",
//       render: (text, record) => {
//         const currentUserId = userId;
//         if (!currentUserId) return null;

//         const userAssignment = record.assignedToUsers?.find(
//           (assignment) => (typeof assignment.userId === "object" ? assignment.userId?._id : assignment.userId) === currentUserId
//         );
//         const isUserRead = userAssignment?.isRead || false;
//         const isSender = (typeof record.sentBy === "object" ? record.sentBy?._id : record.sentBy) === currentUserId;
//         const canDelete = userRole !== "staff" && (isSender || record.docType === "received");

//         return (
//           <div className="flex flex-col gap-2">
//             <Button
//               type="primary"
//               size="small"
//               onClick={(e) => {
//                 e.stopPropagation();
//                 handleRowClick(record);
//               }}
//               className="w-full rounded-md"
//             >
//               Xem chi tiết
//             </Button>
//             {canDelete && (
//               <Button
//                 type="default"
//                 size="small"
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   handleEdit(record._id);
//                 }}
//                 className="w-full rounded-md border-blue-500 text-blue-500 hover:bg-blue-50"
//               >
//                 Cập nhật
//               </Button>
//             )}
//             {canDelete && (
//               <Popconfirm
//                 title="Bạn chắc chắn muốn xóa?"
//                 onConfirm={(e) => {
//                   e.stopPropagation();
//                   handleDelete(record._id);
//                 }}
//                 onCancel={(e) => e?.stopPropagation?.()}
//                 okText="Xóa"
//                 cancelText="Hủy"
//                 okButtonProps={{ danger: true, size: "small" }}
//                 cancelButtonProps={{ size: "small" }}
//               >
//                 <Button
//                   type="default"
//                   size="small"
//                   danger
//                   onClick={(e) => e.stopPropagation()}
//                   className="w-full rounded-md"
//                 >
//                   Xóa
//                 </Button>
//               </Popconfirm>
//             )}
//             {/* Show "Đã xem" button only for staff and if the document is unread */}
//             {userRole === "staff" && !isUserRead && (
//               <Button
//                 type="default"
//                 size="small"
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   handleMarkAsRead(record._id);
//                 }}
//                 className="w-full rounded-md border-yellow-500 text-yellow-500 hover:bg-yellow-50"
//               >
//                 Đã xem
//               </Button>
//             )}
//             {userRole === "staff" && (
//               <Button
//                 type="default"
//                 size="small"
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   handleReply(record._id);
//                 }}
//                 className="w-full rounded-md border-green-500 text-green-500 hover:bg-green-50"
//               >
//                 Trả lời
//               </Button>
//             )}
//           </div>
//         );
//       },
//       width: 150,
//     },
//   ];

//   return (
//     <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
//       <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-4 md:mb-6">Danh sách tài liệu</h2>

//       <Card className="mb-4 md:mb-6 p-3 md:p-4 shadow-sm rounded-lg border border-gray-200">
//         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3 md:gap-4 items-end">
//           <Input
//             placeholder="Số/Ký hiệu (VD: 63/KH-NSG)"
//             value={filters.docIdentifier}
//             onChange={(e) => handleFilterChange("docIdentifier", e.target.value)}
//             className="w-full rounded-md"
//             allowClear
//           />
//           <Input
//             placeholder="Trích yếu (từ khóa)"
//             value={filters.shortDescription}
//             onChange={(e) => handleFilterChange("shortDescription", e.target.value)}
//             className="w-full rounded-md"
//             allowClear
//           />
//           <Select
//             placeholder=" Đơn vị liên quan"
//             value={filters.departments}
//             onChange={(value) => handleFilterChange("departments", value)}
//             mode="multiple"
//             allowClear
//             className="w-full"
//             maxTagCount="responsive"
//           >
//             {departments.map((dept) => (
//               <Option key={dept._id} value={dept._id}>
//                 {dept.departmentName}
//               </Option>
//             ))}
//           </Select>
//           <DatePicker.RangePicker
//             placeholder={["Ngày VB từ", "đến"]}
//             value={filters.createdAtRange[0] && filters.createdAtRange[1] ? [moment(filters.createdAtRange[0]), moment(filters.createdAtRange[1])] : null}
//             onChange={(dates) => handleFilterChange("createdAtRange", dates ? [dates[0]?.format("YYYY-MM-DD"), dates[1]?.format("YYYY-MM-DD")] : [null, null])}
//             className="w-full rounded-md"
//             format="DD/MM/YYYY"
//             allowClear
//           />
//           <DatePicker.RangePicker
//             placeholder={["Hạn xử lý từ", "đến"]}
//             value={filters.deadlineRange[0] && filters.deadlineRange[1] ? [moment(filters.deadlineRange[0]), moment(filters.deadlineRange[1])] : null}
//             onChange={(dates) => handleFilterChange("deadlineRange", dates ? [dates[0]?.format("YYYY-MM-DD"), dates[1]?.format("YYYY-MM-DD")] : [null, null])}
//             className="w-full rounded-md"
//             format="DD/MM/YYYY"
//             allowClear
//           />
//           <InputNumber
//             placeholder="Năm VB (VD: 2025)"
//             value={filters.year}
//             onChange={(value) => handleFilterChange("year", value)}
//             className="w-full rounded-md"
//             min={1900}
//             max={moment().year() + 100}
//             controls={false}
//             style={{ width: "100%" }}
//           />
//           <Select
//             placeholder="Loại văn bản"
//             value={filters.docVariant}
//             onChange={(value) => handleFilterChange("docVariant", value)}
//             allowClear
//             className="w-full"
//             showSearch
//             filterOption={(input, option) => (option?.children ?? "").toLowerCase().includes(input.toLowerCase())}
//           >
//             {docVariants.map((variant) => (
//               <Option key={variant._id} value={variant._id}>
//                 {variant.docVariantName}
//               </Option>
//             ))}
//           </Select>
//           <div className="flex gap-2 col-span-full sm:col-span-1 justify-end">
//             <Button type="primary" onClick={handleSearch} className="rounded-md">
//               Tìm kiếm
//             </Button>
//             <Button type="default" onClick={handleResetFilters} className="rounded-md">
//               Đặt lại
//             </Button>
//           </div>
//         </div>
//       </Card>

//       <Spin spinning={loading} size="large" tip="Đang tải dữ liệu...">
//         <Table
//           columns={columns}
//           dataSource={filteredDocuments}
//           rowKey="_id"
//           pagination={{
//             ...pagination,
//             showSizeChanger: true,
//             showQuickJumper: true,
//             showTotal: (total, range) => `${range[0]}-${range[1]} của ${total} tài liệu`,
//           }}
//           onChange={handleTableChange}
//           scroll={{ x: "max-content" }}
//           className="shadow-md rounded-lg overflow-hidden border border-gray-200"
//           rowClassName="cursor-pointer hover:bg-gray-50 transition-colors duration-150"
//           onRow={(record) => ({
//             onClick: () => handleRowClick(record),
//           })}
//         />
//       </Spin>

//       <Modal
//         title={<span className="text-xl md:text-2xl font-bold text-gray-800">📄 Chi tiết văn bản</span>}
//         open={isModalVisible}
//         onCancel={() => setIsModalVisible(false)}
//         footer={null}
//         width={900}
//         className="rounded-lg"
//         destroyOnClose
//       >
//         {selectedDocument && (
//           <div className="space-y-4 p-4">
//             <Card size="small" className="border-gray-200 rounded-lg">
//               <div className="flex justify-between items-center">
//                 <p className="text-gray-700 mb-0">
//                   Loại tài liệu: <Tag color="cyan">{selectedDocument.docVariant?.docVariantName || "N/A"}</Tag>
//                 </p>
//                 <p className="text-gray-700 mb-0">
//                   Độ khẩn:
//                   <Tag
//                     color={
//                       selectedDocument.urgency === "high"
//                         ? "orange"
//                         : selectedDocument.urgency === "immediately"
//                         ? "red"
//                         : selectedDocument.urgency === "normal"
//                         ? "blue"
//                         : "default"
//                     }
//                   >
//                     {selectedDocument.urgency === "high"
//                       ? "Khẩn"
//                       : selectedDocument.urgency === "immediately"
//                       ? "Hỏa tốc"
//                       : selectedDocument.urgency === "normal"
//                       ? "Bình thường"
//                       : "Không"}
//                   </Tag>
//                 </p>
//               </div>
//             </Card>
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <Card size="small" className="border-gray-200 rounded-lg">
//                 <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin gửi/nhận</h3>
//                 <p>
//                   <strong>Người gửi:</strong> {selectedDocument.sentBy?.name || "N/A"}
//                 </p>
//                 <p>
//                   <strong>Người ký:</strong> {selectedDocument.signer?.name || (typeof selectedDocument.signer === 'string' ? findExecutorName(selectedDocument.signer) : "N/A")}
//                 </p>
//                 <p>
//                   <strong>Chức vụ:</strong> {selectedDocument.position?.positionName || selectedDocument.signer?.position?.positionName || "N/A"}
//                 </p>
//                 <p>
//                   <strong>Đơn vị:</strong> {selectedDocument.departments?.length > 0 ? selectedDocument.departments.map((dept) => dept.departmentName || "N/A").join(", ") : "N/A"}
//                 </p>
//                 <p>
//                   <strong>Đơn vị nhận:</strong> {selectedDocument.executors?.map((exec) => findExecutorName(exec.executorId)).join(", ") || "N/A"}
//                 </p>
//                 {selectedDocument.docType === "received" && (
//                   <p>
//                     <strong>Cơ quan ban hành:</strong> {selectedDocument.unit?.unitName || "N/A"}
//                   </p>
//                 )}
//                 <p>
//                   <strong>Người nhận:</strong> {selectedDocument.assignedToUsers?.map((assign) => findExecutorName(assign.userId?._id || assign.userId)).join(", ") || "N/A"}
//                 </p>
//               </Card>
//               <Card size="small" className="border-gray-200 rounded-lg">
//                 <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin văn bản</h3>
//                 <p>
//                   <strong>Số/Ký hiệu:</strong> {selectedDocument.docNum || "N/A"}/{selectedDocument.docCode || "N/A"}
//                 </p>
//                 <p>
//                   <strong>Ngày ban hành:</strong> {selectedDocument.createdAt ? moment(selectedDocument.createdAt).format("DD/MM/YYYY") : "N/A"}
//                 </p>
//                 <p>
//                   <strong>Hạn xử lý:</strong> {selectedDocument.deadlineDay ? moment(selectedDocument.deadlineDay).format("DD/MM/YYYY") : "N/A"}
//                 </p>
//                 <p>
//                   <strong>Số lượng phát hành:</strong> {selectedDocument.numOfPages || "N/A"}
//                 </p>
//                 <p>
//                   <strong>Năm:</strong> {selectedDocument.year || "N/A"}
//                 </p>
//               </Card>
//             </div>
//             <Card size="small" className="border-gray-200 rounded-lg">
//               <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Nội dung</h3>
//               <p>
//                 <strong>Trích yếu:</strong> {selectedDocument.shortDescription || "Không có"}
//               </p>
//               <p>
//                 <strong>Bút phê:</strong> {selectedDocument.principalIdea || "Không có"}
//               </p>
//               <p>
//                 <strong>Ghi chú:</strong> {selectedDocument.note || "Không có"}
//               </p>
//             </Card>
//             <Card size="small" className="border-gray-200 rounded-lg">
//               <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">📎 Tệp đính kèm</h3>
//               {selectedDocument.files && selectedDocument.files.length > 0 ? (
//                 <ul className="list-disc pl-5 space-y-1">
//                   {selectedDocument.files.map((file) => (
//                     <li key={file.fileId}>
//                       <a
//                         href={`https://drive.google.com/file/d/${file.fileId}/view?usp=sharing`}
//                         target="_blank"
//                         rel="noopener noreferrer"
//                         className="text-blue-600 hover:underline break-all"
//                       >
//                         {file.fileName}
//                       </a>
//                     </li>
//                   ))}
//                 </ul>
//               ) : (
//                 <p>Không có tệp đính kèm.</p>
//               )}
//             </Card>
//             <div className="text-right mt-4">
//               <Button onClick={() => setIsModalVisible(false)} className="rounded-md">
//                 Đóng
//               </Button>
//             </div>
//           </div>
//         )}
//       </Modal>

//       <Modal
//         title={<span className="text-lg font-bold text-gray-800">📝 Ghi chú</span>}
//         open={isNoteModalVisible}
//         onCancel={() => setIsNoteModalVisible(false)}
//         footer={<Button onClick={() => setIsNoteModalVisible(false)} className="rounded-md">Đóng</Button>}
//         width={600}
//         className="rounded-lg"
//       >
//         {selectedDocument && <p className="text-gray-700 whitespace-pre-wrap">{selectedDocument.note || "Không có ghi chú"}</p>}
//       </Modal>

//       <Modal
//         title={<span className="text-lg font-bold text-gray-800">💡 Ý kiến lãnh đạo</span>}
//         open={isPrincipalIdeaModalVisible}
//         onCancel={() => setIsPrincipalIdeaModalVisible(false)}
//         footer={<Button onClick={() => setIsPrincipalIdeaModalVisible(false)} className="rounded-md">Đóng</Button>}
//         width={600}
//         className="rounded-lg"
//       >
//         {selectedDocument && (
//           <p className="text-gray-700 whitespace-pre-wrap">{selectedDocument.principalIdea || "Không có bút phê"}</p>
//         )}
//       </Modal>
//     </div>
//   );
// };

// export default DocumentList;