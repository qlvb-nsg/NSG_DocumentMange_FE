import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  Button,
  message,
  Tag,
  Modal,
  Card,
  Input, // Đảm bảo đã import Input
  Badge,
  Pagination,
  Space,
} from "antd";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import dayjs from "dayjs";
import {
  fetchAllRepliedDocs,
  fetchRepliedDocsByUserId,
  processRepliedDoc,
} from "../../api/repliedDocApi"; // Đảm bảo đường dẫn đúng
import { getAllUsers } from "../../api/auth"; // Đảm bảo đường dẫn đúng
import { getAllDocVariants } from "../../api/docVariantApi"; // Đảm bảo đường dẫn đúng
import { getAllDocuments } from "../../api/documentApi"; // Đảm bảo đường dẫn đúng

const RepliedDocList = () => {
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
  const [searchTerm, setSearchTerm] = useState(""); // State cho tìm kiếm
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

  const getRepliedDocInfo = (id) => {
    const doc = documents.find((d) => d._id === id);
    return doc ? doc.shortDescription || getDocCodeAndNum({ repliedDoc: id }) : id;
  };

   const getDocCodeAndNum = (record) => {
     if (record?.repliedDoc) {
       const originalDoc = documents.find((d) => d._id === record.repliedDoc);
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

  // Filtering and Slicing Logic (Client-Side) using useMemo
  const filteredAndPaginatedDocs = useMemo(() => {
    // 1. Lọc theo searchTerm
    const searchedDocs = !searchTerm
      ? allRepliedDocs // Không tìm kiếm -> dùng list gốc
      : allRepliedDocs.filter(doc => {
          const lowerCaseSearchTerm = searchTerm.toLowerCase();
          const shortDescMatch = doc.shortDescription?.toLowerCase().includes(lowerCaseSearchTerm);
          const replierName = getUserName(doc.replyBy); // Cần users state
          const replierMatch = replierName?.toLowerCase().includes(lowerCaseSearchTerm);
          const docCodeNum = getDocCodeAndNum(doc); // Cần documents state
          const codeNumMatch = docCodeNum?.toLowerCase().includes(lowerCaseSearchTerm);
          return shortDescMatch || replierMatch || codeNumMatch;
        });

    // Cập nhật tổng số mục sau khi lọc (sẽ dùng cho Pagination)
    // !!! Quan trọng: Không gọi setState trực tiếp trong useMemo.
    // Chúng ta sẽ cập nhật filteredTotalDocs trong một useEffect riêng biệt.
    // setFilteredTotalDocs(searchedDocs.length); // <-- Không làm thế này

    // 2. Phân trang (Cắt slice)
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return searchedDocs.slice(startIndex, endIndex); // Trả về dữ liệu cho trang hiện tại

    // Dependencies: Lọc và cắt lại khi dữ liệu gốc, search term, trang, size, hoặc dữ liệu tra cứu thay đổi
  }, [allRepliedDocs, searchTerm, users, documents, currentPage, pageSize]); // Thêm currentPage, pageSize

  // Effect để cập nhật tổng số sau khi lọc, dùng cho Pagination
  useEffect(() => {
      const searchedDocs = !searchTerm
      ? allRepliedDocs
      : allRepliedDocs.filter(doc => {
          const lowerCaseSearchTerm = searchTerm.toLowerCase();
          const shortDescMatch = doc.shortDescription?.toLowerCase().includes(lowerCaseSearchTerm);
          const replierName = getUserName(doc.replyBy);
          const replierMatch = replierName?.toLowerCase().includes(lowerCaseSearchTerm);
          const docCodeNum = getDocCodeAndNum(doc);
          const codeNumMatch = docCodeNum?.toLowerCase().includes(lowerCaseSearchTerm);
          return shortDescMatch || replierMatch || codeNumMatch;
        });
       setFilteredTotalDocs(searchedDocs.length);
       // Nếu trang hiện tại trở nên không hợp lệ sau khi lọc, quay về trang 1
       if (currentPage > 1 && (currentPage - 1) * pageSize >= searchedDocs.length) {
           setCurrentPage(1);
       }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRepliedDocs, searchTerm, users, documents, pageSize]); // Chạy lại khi dữ liệu hoặc search term thay đổi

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

      {/* --- Search Input --- */}
      <div className="mb-4 bg-white p-4 rounded-md shadow-sm">
        <Input.Search
          placeholder="Tìm theo người trình, số/ký hiệu văn bản gốc, trích yếu trả lời..."
          allowClear
          enterButton="Tìm kiếm"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ maxWidth: 600, width: '100%' }}
          loading={loading && allRepliedDocs.length === 0}
        />
      </div>
      {/* --- End Search Input --- */}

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
               <p><strong>Loại văn bản (Gốc):</strong> <Tag color="cyan">{getDocVariantName(selectedDoc.docVariant)}</Tag></p>
               <p><strong>Văn bản gốc được trả lời:</strong> {getRepliedDocInfo(selectedDoc.repliedDoc)}</p>
               <p><strong>Số/Ký hiệu (Gốc):</strong> {getDocCodeAndNum(selectedDoc)}</p>
             </Card>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <Card size="small" title="Thông tin trình ký">
                  <p><strong>Người trình ký:</strong> {getUserName(selectedDoc.replyBy)}</p>
                  {selectedDoc.representFor && selectedDoc.representFor.length > 0 && (
                    <>
                      <p className="mt-2"><strong>Đại diện cho:</strong></p>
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