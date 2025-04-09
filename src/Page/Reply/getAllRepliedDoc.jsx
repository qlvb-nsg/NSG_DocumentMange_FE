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
  const [repliedDocs, setRepliedDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalDocs, setTotalDocs] = useState(0);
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
    if (userRole && userId) {
      // Lọc client-side nên không cần truyền searchTerm ở đây
      fetchRepliedDocs(currentPage, pageSize);
      fetchAdditionalData();
    }
    // Dependencies: Chạy lại khi trang, size, hoặc user thay đổi
  }, [currentPage, pageSize, userRole, userId]);

  // Functions
  const fetchAdditionalData = async () => {
    // Lấy dữ liệu phụ (users, variants, documents) để hiển thị tên, loại văn bản, số/ký hiệu
    try {
      const [usersRes, docVariantsRes, documentsRes] = await Promise.all([
        getAllUsers(),
        getAllDocVariants(),
        // Lấy nhiều documents hơn để tăng khả năng tra cứu thành công
        getAllDocuments(1, 1000, userId), // Giả sử API hỗ trợ limit lớn
      ]);
      setUsers(usersRes.users || []);
      setDocVariants(docVariantsRes || []);
      setDocuments(documentsRes.data || []);
    } catch (error) {
      console.error("Error fetching additional data:", error);
      message.error("Không thể tải dữ liệu bổ sung!");
    }
  };

  const fetchRepliedDocs = async (page, size) => {
    // Lấy danh sách repliedDocs dựa trên role
    if (!userRole || !userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      let response;
      // Nếu là manager/admin, lấy tất cả. Ngược lại, lấy theo userId.
      // API chưa cần searchTerm ở đây vì lọc client-side.
      if (userRole === "manager" || userRole === "admin") {
        response = await fetchAllRepliedDocs(page, size);
      } else {
        response = await fetchRepliedDocsByUserId(userId, page, size);
      }
      console.log("API Response (Replied Docs):", response); // Log để debug
      setRepliedDocs(response.data || []);
      setTotalDocs(response.total || 0);
    } catch (error) {
      console.error("Error fetching replied docs:", error);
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
      fetchRepliedDocs(currentPage, pageSize); // Tải lại danh sách
    } catch (error) {
      message.error(error.response?.data?.message || error.message || "Lỗi khi phê duyệt tài liệu!");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRejectModal = (repliedDocId) => {
    // Mở modal nhập lý do từ chối
    setSelectedDoc(repliedDocs.find((doc) => doc._id === repliedDocId));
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
      fetchRepliedDocs(currentPage, pageSize); // Tải lại danh sách
    } catch (error) {
       message.error(error.response?.data?.message || error.message || "Lỗi khi từ chối tài liệu!");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = (record) => {
    // Mở modal xem chi tiết
    setSelectedDoc(record);
    setIsModalVisible(true);
  };

  const handlePageChange = (page, newPageSize) => {
    // Xử lý chuyển trang hoặc thay đổi kích thước trang
    setCurrentPage(page);
    if (newPageSize !== pageSize) {
      setPageSize(newPageSize);
      // Khi thay đổi size, thường nên quay về trang 1
      setCurrentPage(1);
    }
    // Dữ liệu sẽ được fetch lại bởi useEffect phụ thuộc vào currentPage, pageSize
  };

  // Helper Functions (để lấy tên từ ID)
  const getUserName = (id) => {
    const user = users.find((u) => u._id === id);
    return user ? user.name : id; // Trả về ID nếu không tìm thấy user
  };

  const getDocVariantName = (id) => {
    const variant = docVariants.find((v) => v._id === id);
    return variant ? variant.docVariantName : id; // Trả về ID nếu không tìm thấy
  };

  const getRepliedDocInfo = (id) => {
    // Lấy thông tin (trích yếu hoặc số/ký hiệu) của văn bản gốc được trả lời
    const doc = documents.find((d) => d._id === id);
     // Ưu tiên trích yếu, sau đó đến số/ký hiệu
    return doc ? doc.shortDescription || getDocCodeAndNum({ repliedDoc: id }) : id;
  };

   const getDocCodeAndNum = (record) => {
     // Lấy và ghép Số + Ký hiệu của văn bản gốc (nếu có)
     if (record?.repliedDoc) {
       const originalDoc = documents.find((d) => d._id === record.repliedDoc);
       if (originalDoc) {
         // Xử lý trường hợp docCode có thể là object (đã populate) hoặc string (chỉ là ID)
         const code = typeof originalDoc.docCode === 'object' ? originalDoc.docCode?.docCode : originalDoc.docCode;
         const num = originalDoc.docNum;

         if (num && code) return `${num}/${code}`;
         if (code) return code;
         if (num) return String(num); // Chuyển số thành chuỗi
       }
     }
     return "Không có"; // Trả về nếu không có thông tin
   };

  // Filtering Logic (Client-Side) using useMemo
  const filteredDocs = useMemo(() => {
    if (!searchTerm) {
      return repliedDocs; // Không tìm kiếm -> trả về list gốc
    }
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return repliedDocs.filter(doc => {
      // Kiểm tra khớp với Trích yếu
      const shortDescMatch = doc.shortDescription?.toLowerCase().includes(lowerCaseSearchTerm);

      // Kiểm tra khớp với Người trình ký (dùng hàm helper)
      const replierName = getUserName(doc.replyBy);
      const replierMatch = replierName?.toLowerCase().includes(lowerCaseSearchTerm);

      // Kiểm tra khớp với Số/Ký hiệu văn bản (dùng hàm helper)
      const docCodeNum = getDocCodeAndNum(doc);
      const codeNumMatch = docCodeNum?.toLowerCase().includes(lowerCaseSearchTerm);

      // Trả về true nếu khớp bất kỳ điều kiện nào
      return shortDescMatch || replierMatch || codeNumMatch;
    });
    // Dependencies: Lọc lại khi dữ liệu gốc, searchTerm, hoặc dữ liệu tra cứu thay đổi
  }, [repliedDocs, searchTerm, users, documents]);

  // Table Columns Definition
  const columns = [
    {
      title: "STT",
      key: "stt",
      render: (text, record, index) => (currentPage - 1) * pageSize + index + 1,
      width: 60, // Độ rộng cột STT
      align: 'center',
    },
    {
      title: "Người trình ký",
      dataIndex: "replyBy",
      key: "replyBy",
      render: (replyBy) => getUserName(replyBy), // Dùng hàm helper
    },
    {
      title: "Số ký hiệu văn bản gốc", // Số ký hiệu của văn bản được trả lời
      key: "docCodeAndNum",
      render: (text, record) => getDocCodeAndNum(record), // Dùng hàm helper
    },
    {
      title: "Trích yếu (Trả lời)", // Trích yếu của văn bản trả lời
      dataIndex: "shortDescription",
      key: "shortDescription",
      ellipsis: true, // Rút gọn nếu quá dài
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
      width: 150, // Đặt độ rộng cố định cho cột thao tác
      align: 'center',
      render: (text, record) => (
        // Dùng Space để các nút cách đều nhau
        <Space direction="vertical" size="small" style={{ width: '100%' }}>
          <Button
            size="small"
            type="primary" // Đổi thành primary cho nút chính
            block // Chiếm toàn bộ chiều rộng
            onClick={() => handleViewDetail(record)}
          >
            Xem chi tiết
          </Button>

          {/* Nút Cập nhật lại: Chỉ hiện cho staff, người tạo, và status chưa duyệt */}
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

          {/* Nút Duyệt/Từ chối: Chỉ hiện cho manager/admin và status là pending */}
          {(userRole === "manager" || userRole === "admin") && record.status === "pending" && (
            <>
              <Button
                size="small"
                block
                className="bg-green-500 hover:bg-green-600 text-white border-green-500"
                onClick={() => handleApprove(record._id)}
                loading={loading && selectedDoc?._id === record._id} // Chỉ loading nút đang xử lý
              >
                Chấp nhận
              </Button>
              <Button
                size="small"
                danger // Nút đỏ mặc định cho hành động nguy hiểm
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
          loading={loading && !searchTerm} // Chỉ loading nếu đang tải dữ liệu gốc
        />
      </div>
      {/* --- End Search Input --- */}

      {/* --- Table --- */}
      <div className="bg-white p-4 rounded-md shadow-sm overflow-x-auto">
        <Table
          columns={columns}
          dataSource={filteredDocs} // Sử dụng dữ liệu đã lọc
          rowKey="_id"
          loading={loading}
          pagination={false} // Tắt pagination của table
          scroll={{ x: 1200 }} // Cho phép cuộn ngang nếu cần
          bordered // Thêm đường viền cho bảng
        />
      </div>
      {/* --- End Table --- */}

      {/* --- Pagination --- */}
      <div className="mt-4 flex justify-center md:justify-end bg-white p-4 rounded-md shadow-sm">
        <Pagination
          current={currentPage}
          total={totalDocs} // Tổng số item (chưa lọc) từ server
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
         footer={null} // Không cần nút OK/Cancel mặc định
         width={850} // Độ rộng modal
         destroyOnClose // Reset trạng thái bên trong modal khi đóng
       >
         {selectedDoc && (
           <div className="space-y-4 p-2">
             {/* Card thông tin cơ bản */}
             <Card size="small" bordered={false} className="bg-gray-50 rounded">
               <p><strong>Loại văn bản (Gốc):</strong> <Tag color="cyan">{getDocVariantName(selectedDoc.docVariant)}</Tag></p>
               <p><strong>Văn bản gốc được trả lời:</strong> {getRepliedDocInfo(selectedDoc.repliedDoc)}</p>
               <p><strong>Số/Ký hiệu (Gốc):</strong> {getDocCodeAndNum(selectedDoc)}</p>
             </Card>

             {/* Grid thông tin người trình, ngày tháng */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <Card size="small" title="Thông tin trình ký">
                  <p><strong>Người trình ký:</strong> {getUserName(selectedDoc.replyBy)}</p>
                  {/* Hiển thị đơn vị đại diện nếu có */}
                  {selectedDoc.representFor && selectedDoc.representFor.length > 0 && (
                    <>
                      <p className="mt-2"><strong>Đại diện cho:</strong></p>
                      <ul className="list-disc pl-5 text-sm">
                        {selectedDoc.representFor.map((item) => (
                          <li key={item._id || item.representForId}>
                            {item.representForType === "User" ? "Cá nhân" : "Phòng ban"}:{' '}
                            {/* Cần hàm để lấy tên phòng ban nếu có */}
                            {getUserName(item.representForId) /* Hoặc hàm getDepartmentName */}
                          </li>
                        ))}
                      </ul>
                    </>
                   )}
               </Card>
               <Card size="small" title="Thời gian">
                  <p><strong>Ngày trình ký:</strong> {selectedDoc.replyAt ? dayjs(selectedDoc.replyAt).format("DD/MM/YYYY HH:mm") : "N/A"}</p>
                  <p><strong>Ngày tạo phiếu:</strong> {selectedDoc.createdAt ? dayjs(selectedDoc.createdAt).format("DD/MM/YYYY HH:mm") : "N/A"}</p>
                  {/* Hiển thị thời gian duyệt/từ chối */}
                  {selectedDoc.status === 'approved' && selectedDoc.approvalTime && (
                     <p><strong>Ngày chấp nhận:</strong> {dayjs(selectedDoc.approvalTime).format("DD/MM/YYYY HH:mm")}</p>
                  )}
                   {selectedDoc.status === 'rejected' && selectedDoc.rejectionTime && (
                     <p><strong>Ngày từ chối:</strong> {dayjs(selectedDoc.rejectionTime).format("DD/MM/YYYY HH:mm")}</p>
                  )}
               </Card>
             </div>

             {/* Card trích yếu */}
             <Card size="small" title="Trích yếu (Nội dung trả lời)">
                <p>{selectedDoc.shortDescription || "Không có"}</p>
             </Card>

              {/* Card tệp đính kèm */}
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

             {/* Card Trạng thái & Lý do từ chối */}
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
                {/* Chỉ hiển thị lý do nếu bị từ chối */}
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
        onOk={handleReject} // Gọi hàm xử lý khi nhấn OK
        onCancel={() => setIsRejectModalVisible(false)} // Đóng modal khi nhấn Cancel
        okText="Xác nhận từ chối"
        cancelText="Hủy bỏ"
        confirmLoading={loading} // Hiển thị loading trên nút OK khi đang xử lý
        okButtonProps={{ danger: true }} // Nút OK màu đỏ
        destroyOnClose // Reset trạng thái bên trong modal khi đóng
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