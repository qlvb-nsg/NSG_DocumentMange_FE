import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  Button,
  message,
  Tag,
  Modal,
  Card,
  Input,
  InputNumber,
  DatePicker,
  Select,
  Badge,
  Pagination,
  Space,
} from "antd";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import dayjs from "dayjs";
import moment from "moment";
import {
  fetchAllRepliedDocs,
  fetchRepliedDocsByUserId,
  processRepliedDoc,
} from "../../api/repliedDocApi"; // Đảm bảo đường dẫn đúng
import { getAllUsers } from "../../api/auth"; // Đảm bảo đường dẫn đúng
import { getAllDocVariants } from "../../api/docVariantApi"; // Đảm bảo đường dẫn đúng
import { getAllDocuments } from "../../api/documentApi"; // Đảm bảo đường dẫn đúng
import { useNotificationContext } from "../../context/NotificationContext.jsx";

const { Option } = Select;

const RepliedDocList = () => {
  // Get refetch function from context
  const { refetchNotificationCounts } = useNotificationContext();

  // States
  const [allRepliedDocs, setAllRepliedDocs] = useState([]); // State lưu toàn bộ dữ liệu
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filteredTotalDocs, setFilteredTotalDocs] = useState(0); // State cho tổng số sau khi lọc
  const [userRole, setUserRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [users, setUsers] = useState([]);
  const [docVariants, setDocVariants] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isRejectModalVisible, setIsRejectModalVisible] = useState(false);
  const [filters, setFilters] = useState({
    searchKeyword: "",
    originalDocIdentifier: "",
    replyShortDescription: "",
    replyAtRange: [null, null],
    processedAtRange: [null, null],
    originalDocYear: null,
    originalDocVariant: null,
    status: null,
    replyBy: null,
  });
  const navigate = useNavigate();

  // Effects
  useEffect(() => {
    // Lấy thông tin user từ token
    const token = Cookies.get("accessToken");
    if (token) {
      try {
        const decodedToken = jwtDecode(token);
        setUserRole(decodedToken.role);
        setUserId(decodedToken.userId);
      } catch (error) {
         console.error("Invalid token:", error);
         message.error("Token không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.");
         // Chuyển hướng về trang đăng nhập nếu token lỗi
         // navigate("/login");
      }
    } else {
       message.info("Vui lòng đăng nhập để xem danh sách.");
       // Chuyển hướng về trang đăng nhập nếu không có token
       // navigate("/login");
    }
  }, [navigate]); // Thêm navigate vào dependencies nếu dùng trong effect

  useEffect(() => {
    // Fetch dữ liệu chính và phụ khi có thông tin user
    // Không còn phụ thuộc vào currentPage, pageSize
    if (userRole && userId) {
      fetchRepliedDocs(); // Chỉ gọi fetch 1 lần
      fetchAdditionalData();
    }
    // Chỉ chạy lại khi user thay đổi
  }, [userRole, userId]);

  // Functions
  const fetchAdditionalData = async () => {
    // Lấy dữ liệu phụ (users, variants, documents) để hiển thị tên, loại văn bản, số/ký hiệu
    try {
      const [usersRes, docVariantsRes, documentsRes] = await Promise.all([
        getAllUsers(),
        getAllDocVariants(),
        // Cố gắng lấy nhiều documents hơn để tra cứu client-side thành công
        getAllDocuments(1, 1000, userId), // Lấy tối đa 1000 documents
      ]);
      setUsers(usersRes.users || []);
      setDocVariants(docVariantsRes || []);
      setDocuments(documentsRes.data || []);
    } catch (error) {
      console.error("Error fetching additional data:", error);
      message.error("Không thể tải dữ liệu bổ sung!");
    }
  };

  // Hàm fetch giờ đây lấy tất cả dữ liệu, không cần page, size
  const fetchRepliedDocs = async () => {
    // Lấy toàn bộ danh sách repliedDocs dựa trên role
    if (!userRole || !userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      let response;
      // Gọi API để lấy TẤT CẢ (truyền page=1, size lớn hoặc bỏ qua nếu API hỗ trợ)
      // Giả sử API trả về hết nếu không có page/size hoặc page=1, size lớn
      const largePageSize = 9999; // Hoặc một số đủ lớn
      if (userRole === "manager" || userRole === "admin") {
        response = await fetchAllRepliedDocs(1, largePageSize); // Lấy trang 1 với size lớn
      } else {
        response = await fetchRepliedDocsByUserId(userId, 1, largePageSize); // Lấy trang 1 với size lớn
      }
      console.log("API Response (All Replied Docs):", response); // Log để debug
      setAllRepliedDocs(response.data || []); // Lưu toàn bộ dữ liệu
      setFilteredTotalDocs(response.total || response.data?.length || 0); // Cập nhật tổng số ban đầu
    } catch (error) {
      console.error("Error fetching all replied docs:", error);
      message.error("Không thể tải danh sách văn bản trả lời!");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (repliedDocId) => {
    // Xử lý phê duyệt
    setLoading(true);
    try {
      const response = await processRepliedDoc(repliedDocId, "approve");
      message.success(response.message || "Đã phê duyệt văn bản thành công!");
      refetchNotificationCounts(); // Refetch counts after approving
      fetchRepliedDocs(); // Tải lại toàn bộ danh sách
    } catch (error) {
      message.error(error.response?.data?.message || error.message || "Lỗi khi phê duyệt tài liệu!");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRejectModal = (repliedDocId) => {
    // Mở modal nhập lý do từ chối
    // Tìm trong allRepliedDocs thay vì repliedDocs
    setSelectedDoc(allRepliedDocs.find((doc) => doc._id === repliedDocId));
    setIsRejectModalVisible(true);
  };

  const handleReject = async () => {
    // Xử lý từ chối
    if (!rejectionReason) {
      message.error("Vui lòng nhập lý do từ chối!");
      return;
    }
    setLoading(true);
    try {
      const response = await processRepliedDoc(selectedDoc._id, "reject", rejectionReason);
      message.success(response.message || "Đã từ chối văn bản thành công!");
      setRejectionReason("");
      setIsRejectModalVisible(false);
      refetchNotificationCounts(); // Refetch counts after rejecting
      fetchRepliedDocs(); // Tải lại toàn bộ danh sách
    } catch (error) {
       message.error(error.response?.data?.message || error.message || "Lỗi khi từ chối tài liệu!");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = (record) => {
    // Mở modal xem chi tiết
    setSelectedDoc(record); // Record này đã là từ trang hiện tại
    setIsModalVisible(true);
  };

  const handlePageChange = (page, newPageSize) => {
    // Chỉ cập nhật state, không fetch lại
    setCurrentPage(page);
    if (newPageSize && newPageSize !== pageSize) {
      setPageSize(newPageSize);
      setCurrentPage(1); // Reset về trang 1 khi thay đổi size
    }
  };

  // Helper Functions (để lấy tên từ ID)
  const getUserName = (id) => {
    const user = users.find((u) => u._id === id);
    return user ? user.name : id;
  };

  const getDocVariantName = (id) => {
    const variant = docVariants.find((v) => v._id === id);
    return variant ? variant.docVariantName : id;
  };

  const getOriginalDocDetails = useMemo(() => {
    const docMap = new Map();
    documents.forEach(doc => docMap.set(doc._id, doc));
    return (originalDocId) => docMap.get(originalDocId);
  }, [documents]);

  const getRepliedDocInfo = (id) => {
    const doc = getOriginalDocDetails(id);
    return doc ? doc.shortDescription || `VB ${getDocCodeAndNum({ repliedDoc: id })}` : id;
  };

   const getDocCodeAndNum = (record) => {
     if (record?.repliedDoc) {
       const originalDoc = getOriginalDocDetails(record.repliedDoc);
       if (originalDoc) {
         const code = typeof originalDoc.docCode === 'object' ? originalDoc.docCode?.docCode : originalDoc.docCode;
         const num = originalDoc.docNum;
         if (num && code) return `${num}/${code}`;
         if (code) return code;
         if (num) return String(num);
       }
     }
     return "Không có";
   };

  // Handlers for new filters
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    setCurrentPage(1); // Reset to first page on search
    // Filtering is handled by useMemo, this button might just trigger re-render if needed
    // Or could trigger an API call if filtering were server-side.
  };

  const handleResetFilters = () => {
    setFilters({
      searchKeyword: "",
      originalDocIdentifier: "",
      replyShortDescription: "",
      replyAtRange: [null, null],
      processedAtRange: [null, null],
      originalDocYear: null,
      originalDocVariant: null,
      status: null,
      replyBy: null,
    });
    setCurrentPage(1);
  };

  // Filtering and Slicing Logic (Client-Side) using useMemo
  const filteredAndPaginatedDocs = useMemo(() => {
    let filtered = [...allRepliedDocs];

    // Apply new filters sequentially
    // General Keyword Search (similar to old searchTerm)
    if (filters.searchKeyword) {
      const lowerCaseSearch = filters.searchKeyword.toLowerCase();
      filtered = filtered.filter(doc => {
        const replierName = getUserName(doc.replyBy); // Requires users state
        const originalDocInfo = getOriginalDocDetails(doc.repliedDoc); // Requires documents state
        const originalCodeNum = originalDocInfo ? `${originalDocInfo.docNum || ''}/${originalDocInfo.docCode || ''}` : '';

        return (
          doc.shortDescription?.toLowerCase().includes(lowerCaseSearch) ||
          replierName?.toLowerCase().includes(lowerCaseSearch) ||
          originalCodeNum.toLowerCase().includes(lowerCaseSearch)
          // Add more fields to search here if needed
        );
      });
    }

    // Original Document Identifier (Số/Ký hiệu VB gốc)
    if (filters.originalDocIdentifier) {
        const identifier = filters.originalDocIdentifier.trim();
        const parts = identifier.split('/').map(s => s.trim());
        const numPart = parts[0];
        const codePart = parts.length > 1 ? parts[1] : null;

        filtered = filtered.filter(doc => {
            const originalDoc = getOriginalDocDetails(doc.repliedDoc);
            if (!originalDoc) return false;

            let docNumMatch = true;
            let docCodeMatch = true;

            if (numPart) {
                docNumMatch = originalDoc.docNum?.toString().startsWith(numPart);
            } else if (identifier.startsWith('/')) {
                docNumMatch = !originalDoc.docNum;
            }

            if (codePart !== null || (identifier.startsWith('/') && !numPart)) {
                docCodeMatch = originalDoc.docCode?.toLowerCase().includes((codePart || '').toLowerCase());
            }

            if (identifier.includes('/')) {
                return docNumMatch && docCodeMatch;
            } else {
                return docNumMatch;
            }
        });
    }

    // Replied Document Short Description (Trích yếu trả lời)
    if (filters.replyShortDescription) {
        const lowerDesc = filters.replyShortDescription.toLowerCase();
        filtered = filtered.filter(doc => doc.shortDescription?.toLowerCase().includes(lowerDesc));
    }

    // Reply At Range (Ngày trình ký)
    if (filters.replyAtRange[0] && filters.replyAtRange[1]) {
        const startReply = moment(filters.replyAtRange[0]).startOf('day');
        const endReply = moment(filters.replyAtRange[1]).endOf('day');
        filtered = filtered.filter(doc =>
            doc.replyAt && moment(doc.replyAt).isBetween(startReply, endReply, 'day', '[]')
        );
    }

     // Processed At Range (Ngày xử lý - Chấp nhận/Từ chối)
     if (filters.processedAtRange[0] && filters.processedAtRange[1]) {
         const startProcessed = moment(filters.processedAtRange[0]).startOf('day');
         const endProcessed = moment(filters.processedAtRange[1]).endOf('day');
         filtered = filtered.filter(doc => {
             const processedTime = doc.status === 'approved' ? doc.approvalTime : doc.status === 'rejected' ? doc.rejectionTime : null;
             return processedTime && moment(processedTime).isBetween(startProcessed, endProcessed, 'day', '[]');
         });
     }

    // Original Document Year (Năm VB gốc)
    if (filters.originalDocYear) {
        filtered = filtered.filter(doc => {
            const originalDoc = getOriginalDocDetails(doc.repliedDoc);
            return originalDoc?.year === filters.originalDocYear;
        });
    }

    // Original Document Variant (Loại VB gốc)
    if (filters.originalDocVariant) {
        filtered = filtered.filter(doc => {
            const originalDoc = getOriginalDocDetails(doc.repliedDoc);
            return originalDoc?.docVariant?._id === filters.originalDocVariant || originalDoc?.docVariant === filters.originalDocVariant; // Handle if variant is ID or object
        });
    }

    // Status (Trạng thái VB trả lời)
    if (filters.status) {
        filtered = filtered.filter(doc => doc.status === filters.status);
    }

    // Replied By (Người trình ký)
    if (filters.replyBy) {
        filtered = filtered.filter(doc => doc.replyBy === filters.replyBy);
    }

    // --- Filtering Done ---

    // Update total count (will be moved to useEffect below)
    // const finalFilteredCount = filtered.length;

    // 2. Phân trang (Cắt slice)
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filtered.slice(startIndex, endIndex); // Trả về dữ liệu cho trang hiện tại

  }, [allRepliedDocs, filters, users, documents, currentPage, pageSize, getOriginalDocDetails, getUserName]); // Updated dependencies

  // Effect để cập nhật tổng số sau khi lọc, dùng cho Pagination
  useEffect(() => {
      // Re-apply filtering logic here just to get the count
      let filtered = [...allRepliedDocs];

     if (filters.searchKeyword) {
       const lowerCaseSearch = filters.searchKeyword.toLowerCase();
       filtered = filtered.filter(doc => {
         const replierName = getUserName(doc.replyBy);
         const originalDocInfo = getOriginalDocDetails(doc.repliedDoc);
         const originalCodeNum = originalDocInfo ? `${originalDocInfo.docNum || ''}/${originalDocInfo.docCode || ''}` : '';
         return (
           doc.shortDescription?.toLowerCase().includes(lowerCaseSearch) ||
           replierName?.toLowerCase().includes(lowerCaseSearch) ||
           originalCodeNum.toLowerCase().includes(lowerCaseSearch)
         );
       });
     }
     if (filters.originalDocIdentifier) {
         const identifier = filters.originalDocIdentifier.trim();
         const parts = identifier.split('/').map(s => s.trim());
         const numPart = parts[0];
         const codePart = parts.length > 1 ? parts[1] : null;
         filtered = filtered.filter(doc => {
             const originalDoc = getOriginalDocDetails(doc.repliedDoc);
             if (!originalDoc) return false;
             let docNumMatch = true;
             let docCodeMatch = true;
             if (numPart) { docNumMatch = originalDoc.docNum?.toString().startsWith(numPart); } else if (identifier.startsWith('/')) { docNumMatch = !originalDoc.docNum; }
             if (codePart !== null || (identifier.startsWith('/') && !numPart)) { docCodeMatch = originalDoc.docCode?.toLowerCase().includes((codePart || '').toLowerCase()); }
             if (identifier.includes('/')) { return docNumMatch && docCodeMatch; } else { return docNumMatch; }
         });
     }
     if (filters.replyShortDescription) { const lowerDesc = filters.replyShortDescription.toLowerCase(); filtered = filtered.filter(doc => doc.shortDescription?.toLowerCase().includes(lowerDesc)); }
     if (filters.replyAtRange[0] && filters.replyAtRange[1]) { const startReply = moment(filters.replyAtRange[0]).startOf('day'); const endReply = moment(filters.replyAtRange[1]).endOf('day'); filtered = filtered.filter(doc => doc.replyAt && moment(doc.replyAt).isBetween(startReply, endReply, 'day', '[]')); }
     if (filters.processedAtRange[0] && filters.processedAtRange[1]) { const startProcessed = moment(filters.processedAtRange[0]).startOf('day'); const endProcessed = moment(filters.processedAtRange[1]).endOf('day'); filtered = filtered.filter(doc => { const processedTime = doc.status === 'approved' ? doc.approvalTime : doc.status === 'rejected' ? doc.rejectionTime : null; return processedTime && moment(processedTime).isBetween(startProcessed, endProcessed, 'day', '[]'); }); }
     if (filters.originalDocYear) { filtered = filtered.filter(doc => getOriginalDocDetails(doc.repliedDoc)?.year === filters.originalDocYear); }
     if (filters.originalDocVariant) { filtered = filtered.filter(doc => { const od = getOriginalDocDetails(doc.repliedDoc); return od?.docVariant?._id === filters.originalDocVariant || od?.docVariant === filters.originalDocVariant; }); }
     if (filters.status) { filtered = filtered.filter(doc => doc.status === filters.status); }
     if (filters.replyBy) { filtered = filtered.filter(doc => doc.replyBy === filters.replyBy); }

     // Update total count
     setFilteredTotalDocs(filtered.length);

     // Reset page if current page becomes invalid
     if (currentPage > 1 && (currentPage - 1) * pageSize >= filtered.length) {
         setCurrentPage(1);
     }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRepliedDocs, filters, users, documents, pageSize, getOriginalDocDetails, getUserName]); // Dependencies for count update

  // Table Columns Definition
  const columns = [
    {
      title: "STT",
      key: "stt",
      render: (text, record, index) => (currentPage - 1) * pageSize + index + 1,
      width: 60,
      align: 'center',
    },
    {
      title: "Người trình ký",
      dataIndex: "replyBy",
      key: "replyBy",
      render: (replyBy) => getUserName(replyBy),
    },
    {
      title: "Số ký hiệu văn bản gốc",
      key: "docCodeAndNum",
      render: (text, record) => getDocCodeAndNum(record),
    },
    {
      title: "Trích yếu (Trả lời)",
      dataIndex: "shortDescription",
      key: "shortDescription",
      ellipsis: true,
    },
    {
      title: "Ngày trình ký",
      dataIndex: "replyAt",
      key: "replyAt",
      render: (date) => (date ? dayjs(date).format("DD/MM/YYYY HH:mm") : "N/A"),
      width: 150,
      align: 'center',
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 150,
      align: 'center',
      render: (_, record) => {
        let color = "blue";
        let text = "Chờ chấp nhận";
        let time = null;

        if (record.status === "approved") {
          color = "green";
          text = "Đã chấp nhận";
          time = record.approvalTime;
        } else if (record.status === "rejected") {
          color = "red";
          text = "Đã từ chối";
          time = record.rejectionTime;
        }

        return (
          <div>
            <Tag color={color}>{text}</Tag>
            {time && (
              <div style={{ fontSize: "12px", color: "#666", marginTop: "4px" }}>
                {dayjs(time).format("DD/MM/YYYY HH:mm")}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Tệp đính kèm (Trả lời)",
      dataIndex: "files",
      key: "files",
      render: (files) =>
        files && files.length > 0 ? (
          <ul style={{ paddingLeft: 0, listStyle: 'none', margin: 0 }}>
            {files.map((file) => (
              <li key={file.fileId}>
                <a
                  href={`https://drive.google.com/file/d/${file.fileId}/view`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  {file.fileName}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          "Không có"
        ),
    },
    {
      title: "Thao tác",
      key: "action",
      width: 150,
      align: 'center',
      render: (text, record) => (
        <Space direction="vertical" size="small" style={{ width: '100%' }}>
          <Button
            size="small"
            type="primary"
            block
            onClick={() => handleViewDetail(record)}
          >
            Xem chi tiết
          </Button>

          {userRole === "staff" && record.replyBy === userId && record.status !== "approved" && (
            <Button
              size="small"
              block
              className="bg-yellow-500 hover:bg-yellow-600 text-white border-yellow-500"
              onClick={() => navigate(`/repliedDocs/edit/${record._id}`)}
            >
              Cập nhật lại
            </Button>
          )}

          {(userRole === "manager" || userRole === "admin") && record.status === "pending" && (
            <>
              <Button
                size="small"
                block
                className="bg-green-500 hover:bg-green-600 text-white border-green-500"
                onClick={() => handleApprove(record._id)}
                loading={loading && selectedDoc?._id === record._id}
              >
                Chấp nhận
              </Button>
              <Button
                size="small"
                danger
                block
                onClick={() => handleOpenRejectModal(record._id)}
              >
                Từ chối
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  // JSX Return
  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <h2 className="text-xl md:text-2xl font-bold mb-4 text-gray-800">
      Danh sách văn bản trả lời
      </h2>

      {/* --- Filter Section --- */}
      <Card className="mb-4 bg-white p-4 rounded-md shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-end">
          <Input
            placeholder="Tìm từ khóa chung..."
            value={filters.searchKeyword}
            onChange={(e) => handleFilterChange("searchKeyword", e.target.value)}
            allowClear
          />
          <Input
            placeholder="Số/Ký hiệu VB gốc"
            value={filters.originalDocIdentifier}
            onChange={(e) => handleFilterChange("originalDocIdentifier", e.target.value)}
            allowClear
          />
           <Input
            placeholder="Trích yếu VB trả lời"
            value={filters.replyShortDescription}
            onChange={(e) => handleFilterChange("replyShortDescription", e.target.value)}
            allowClear
          />
          <DatePicker.RangePicker
            placeholder={["Ngày trình từ", "đến"]}
            value={filters.replyAtRange[0] && filters.replyAtRange[1] ? [moment(filters.replyAtRange[0]), moment(filters.replyAtRange[1])] : null}
            onChange={(dates) => handleFilterChange("replyAtRange", dates ? [dates[0]?.format("YYYY-MM-DD"), dates[1]?.format("YYYY-MM-DD")] : [null, null])}
            format="DD/MM/YYYY"
            allowClear
            style={{ width: '100%' }}
          />
          <DatePicker.RangePicker
            placeholder={["Ngày xử lý từ", "đến"]}
            value={filters.processedAtRange[0] && filters.processedAtRange[1] ? [moment(filters.processedAtRange[0]), moment(filters.processedAtRange[1])] : null}
            onChange={(dates) => handleFilterChange("processedAtRange", dates ? [dates[0]?.format("YYYY-MM-DD"), dates[1]?.format("YYYY-MM-DD")] : [null, null])}
            format="DD/MM/YYYY"
            allowClear
            style={{ width: '100%' }}
          />
          <InputNumber
            placeholder="Năm VB gốc"
            value={filters.originalDocYear}
            onChange={(value) => handleFilterChange("originalDocYear", value)}
            min={1900}
            max={moment().year() + 5}
            controls={false}
            style={{ width: '100%' }}
          />
           <Select
            placeholder="Loại VB gốc"
            value={filters.originalDocVariant}
            onChange={(value) => handleFilterChange("originalDocVariant", value)}
            allowClear
            showSearch
            filterOption={(input, option) => (option?.children ?? "").toLowerCase().includes(input.toLowerCase())}
            style={{ width: '100%' }}
          >
            {docVariants.map((variant) => (
              <Option key={variant._id} value={variant._id}>{variant.docVariantName}</Option>
            ))}
          </Select>
           <Select
            placeholder="Trạng thái"
            value={filters.status}
            onChange={(value) => handleFilterChange("status", value)}
            allowClear
            style={{ width: '100%' }}
          >
              <Option value="pending">Chờ chấp nhận</Option>
              <Option value="approved">Đã chấp nhận</Option>
              <Option value="rejected">Đã từ chối</Option>
          </Select>
          <Select
            placeholder="Người trình ký"
            value={filters.replyBy}
            onChange={(value) => handleFilterChange("replyBy", value)}
            allowClear
            showSearch
            filterOption={(input, option) => (option?.children ?? "").toLowerCase().includes(input.toLowerCase())}
            style={{ width: '100%' }}
          >
            {users.map((user) => (
              <Option key={user._id} value={user._id}>{user.name}</Option>
            ))}
          </Select>

          {/* Search and Reset Buttons */}
          <div className="flex gap-2 col-span-full sm:col-span-1 justify-end">
            <Button type="primary" onClick={handleSearch}>
              Lọc
            </Button>
            <Button onClick={handleResetFilters}>
              Đặt lại
            </Button>
          </div>
        </div>
      </Card>
      {/* --- End Filter Section --- */}

      {/* --- Table --- */}
      <div className="bg-white p-4 rounded-md shadow-sm overflow-x-auto">
        <Table
          columns={columns}
          dataSource={filteredAndPaginatedDocs}
          rowKey="_id"
          loading={loading && allRepliedDocs.length === 0}
          pagination={false}
          scroll={{ x: 1200 }}
          bordered
        />
      </div>
      {/* --- End Table --- */}

      {/* --- Pagination --- */}
      <div className="mt-4 flex justify-center md:justify-end bg-white p-4 rounded-md shadow-sm">
        <Pagination
          current={currentPage}
          total={filteredTotalDocs}
          pageSize={pageSize}
          pageSizeOptions={[10, 20, 50, 100]}
          showSizeChanger
          showTotal={(total, range) => `Hiển thị ${range[0]}-${range[1]} của ${total} mục`}
          onChange={handlePageChange}
          onShowSizeChange={handlePageChange}
        />
      </div>
      {/* --- End Pagination --- */}

      {/* --- Modals --- */}
      {/* Modal chi tiết */}
       <Modal
         title={<span className="text-xl font-semibold text-gray-800">📄 Chi tiết văn bản trình ký</span>}
         open={isModalVisible}
         onCancel={() => setIsModalVisible(false)}
         footer={null}
         width={850}
         destroyOnClose
       >
         {selectedDoc && (
           <div className="space-y-4 p-2">
             <Card size="small" bordered={false} className="bg-gray-50 rounded">
               <p><strong>Loại văn bản:</strong> <Tag color="cyan">{getDocVariantName(selectedDoc.docVariant)}</Tag></p>
               <p><strong>Trích yếu văn bản: </strong> {getRepliedDocInfo(selectedDoc.repliedDoc)}</p>
               <p><strong>Số/Ký hiệu:</strong> {getDocCodeAndNum(selectedDoc)}</p>
             </Card>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <Card size="small" title="Thông tin trình ký">
                  <p><strong>Người trình ký:</strong> {getUserName(selectedDoc.replyBy)}</p>
                  {selectedDoc.representFor && selectedDoc.representFor.length > 0 && (
                    <>
                      <p className="mt-2"><strong>Đơn vị/Người nhận: </strong></p>
                      <ul className="list-disc pl-5 text-sm">
                        {selectedDoc.representFor.map((item) => (
                          <li key={item._id || item.representForId}>
                            {item.representForType === "User" ? "Cá nhân" : "Phòng ban"}:{' '}
                            {getUserName(item.representForId)}
                          </li>
                        ))}
                      </ul>
                    </>
                   )}
               </Card>
               <Card size="small" title="Thời gian">
                  <p><strong>Ngày trình ký:</strong> {selectedDoc.replyAt ? dayjs(selectedDoc.replyAt).format("DD/MM/YYYY HH:mm") : "N/A"}</p>
                  <p><strong>Ngày tạo phiếu:</strong> {selectedDoc.createdAt ? dayjs(selectedDoc.createdAt).format("DD/MM/YYYY HH:mm") : "N/A"}</p>
                  {selectedDoc.status === 'approved' && selectedDoc.approvalTime && (
                     <p><strong>Ngày chấp nhận:</strong> {dayjs(selectedDoc.approvalTime).format("DD/MM/YYYY HH:mm")}</p>
                  )}
                   {selectedDoc.status === 'rejected' && selectedDoc.rejectionTime && (
                     <p><strong>Ngày từ chối:</strong> {dayjs(selectedDoc.rejectionTime).format("DD/MM/YYYY HH:mm")}</p>
                  )}
               </Card>
             </div>

             <Card size="small" title="Trích yếu (Nội dung trả lời)">
                <p>{selectedDoc.shortDescription || "Không có"}</p>
             </Card>

             <Card size="small" title="Tệp đính kèm (Trả lời)">
               {selectedDoc.files && selectedDoc.files.length > 0 ? (
                 <ul className="list-disc pl-5 text-blue-600">
                   {selectedDoc.files.map((file) => (
                     <li key={file.fileId} className="hover:underline">
                       <a href={`https://drive.google.com/file/d/${file.fileId}/view`} target="_blank" rel="noopener noreferrer">
                         {file.fileName}
                       </a>
                     </li>
                   ))}
                 </ul>
               ) : (
                 <p>Không có tệp đính kèm.</p>
               )}
             </Card>

             <Card size="small"
               className={`border rounded ${
                 selectedDoc.status === "approved" ? "bg-green-50 border-green-300"
                 : selectedDoc.status === "rejected" ? "bg-red-50 border-red-300"
                 : "bg-blue-50 border-blue-300"
               }`}
             >
               <p><strong>Trạng thái:</strong>{' '}
                 <Badge
                   color={selectedDoc.status === "approved" ? "green" : selectedDoc.status === "rejected" ? "red" : "blue"}
                   text={selectedDoc.status === "approved" ? "Đã chấp nhận" : selectedDoc.status === "rejected" ? "Đã từ chối" : "Chờ chấp nhận"}
                 />
               </p>
               {selectedDoc.status === "rejected" && selectedDoc.rejectionReason && (
                 <p className="mt-2 text-red-700">
                   <strong>Lý do từ chối:</strong> {selectedDoc.rejectionReason}
                 </p>
               )}
             </Card>

           </div>
         )}
       </Modal>

      {/* Modal từ chối */}
      <Modal
        title="Xác nhận từ chối văn bản"
        open={isRejectModalVisible}
        onOk={handleReject}
        onCancel={() => setIsRejectModalVisible(false)}
        okText="Xác nhận từ chối"
        cancelText="Hủy bỏ"
        confirmLoading={loading}
        okButtonProps={{ danger: true }}
        destroyOnClose
      >
        <p className="mb-2">Vui lòng nhập lý do từ chối văn bản:</p>
        <Input.TextArea
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          placeholder="Lý do..."
          rows={4}
          required
        />
      </Modal>
      {/* --- End Modals --- */}
    </div>
  );
};

export default RepliedDocList;