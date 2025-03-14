import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom"; 
import { Table, Spin, message, Radio, Modal, Card, Tag, Button, Popconfirm, Select, DatePicker, Input } from "antd";
import { getAllDocuments, getDocumentsByUserAndType, deleteDocument, markAsRead } from "../../api/documentApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";

const { Option } = Select;

const DocumentList = () => {  
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
    pageSizeOptions: [10, 20, 50, 100],
  });
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filterType, setFilterType] = useState("all");
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isNoteModalVisible, setIsNoteModalVisible] = useState(false);
  const [isPrincipalIdeaModalVisible, setIsPrincipalIdeaModalVisible] = useState(false);
  const [isShortDescriptionModalVisible, setIsShortDescriptionModalVisible] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    docType: "",
    docCode: "",
    shortDescription: "",
    departments: [],
    sentBy: "",
    docNum: "",
    deadlineDay: "",
  });

  const fetchDocuments = useCallback(async (page = 1, size = pagination.pageSize) => {
    setLoading(true);
    try {
      const accessToken = Cookies.get("accessToken");
      if (!accessToken) {
        message.error("Không tìm thấy accessToken!");
        return;
      }

      const decodedToken = jwtDecode(accessToken);
      const userId = decodedToken?.userId;
      const role = decodedToken?.role;

      if (!userId) {
        message.error("Không tìm thấy userId trong token!");
        return;
      }

      let response;
      if (role === "staff") {
        response = await getDocumentsByUserAndType(userId, "received", page, size, filters);
      } else {
        if (filterType === "all") {
          response = await getAllDocuments(page, size, userId, filters);
        } else if (filterType === "sent") {
          response = await getDocumentsByUserAndType(userId, "sent", page, size, filters);
        } else if (filterType === "received") {
          response = await getDocumentsByUserAndType(userId, "received", page, size, filters);
        }
      }

      if (response.success) {
        setDocuments(response.data);
        setPagination(prev => ({
          ...prev,
          current: page,
          total: response.totalDocuments,
          pageSize: size
        }));
      } else {
        message.error("Không thể lấy dữ liệu tài liệu");
      }
    } catch (error) {
      message.error("Lỗi khi lấy dữ liệu tài liệu");
      console.error("Error:", error);
    }
    setLoading(false);
  }, [filterType, filters]);

  useEffect(() => {
    fetchUserRole();
    fetchDocuments(pagination.current, pagination.pageSize);
  }, [fetchDocuments]);

  useEffect(() => {
    fetchUsers();
    fetchDepartments();
  }, []);

  const fetchUserRole = () => {
    const accessToken = Cookies.get("accessToken");
    if (accessToken) {
      const decodedToken = jwtDecode(accessToken);
      setUserRole(decodedToken.role);
    }
  };

  const handleMarkAsRead = async (documentId) => {
    try {
      const accessToken = Cookies.get("accessToken");
      const decodedToken = jwtDecode(accessToken);
      const userId = decodedToken?.userId;

      const response = await markAsRead(userId, documentId);
      if (response.success) {
        message.success("Đánh dấu đã xem thành công!");
        fetchDocuments(pagination.current, pagination.pageSize);
      } else {
        message.error("Không thể đánh dấu đã xem!");
      }
    } catch (error) {
      message.error("Lỗi khi đánh dấu đã xem!");
      console.error("Error:", error);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleTableChange = (paginationConfig) => {
    fetchDocuments(paginationConfig.current, paginationConfig.pageSize);
  };

  const handleSearch = () => {
    fetchDocuments(1, pagination.pageSize);
  };

  const handleResetFilters = () => {
    setFilters({
      docType: "",
      docCode: "",
      shortDescription: "",
      departments: [],
      sentBy: "",
      docNum: "",
      deadlineDay: "",
    });
    fetchDocuments(1, pagination.pageSize);
  };

  const fetchUsers = async () => {
    try {
      const response = await getAllUsers();
      setUsers(response.users || []);
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Lỗi khi tải danh sách người dùng!");
    }
  };

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const result = await getAllDepartments();
      setDepartments(result.AllDepartment);
    } catch {
      message.error("Lỗi khi lấy dữ liệu phòng ban");
    } finally {
      setLoading(false);
    }
  };

  const findExecutorName = (executorId) => {
    const user = users.find((user) => user._id === executorId);
    if (user) return user.name;

    const department = departments.find((dept) => dept._id === executorId);
    if (department) return department.departmentName;

    return "Không xác định";
  };

  const handleRowClick = (record) => {
    setSelectedDocument(record);
    setIsModalVisible(true);
  };

  const handleEdit = (documentId) => {
    navigate(`/documents/edit/${documentId}`);
  };

  const handleReply = (documentId) => {
    navigate(`/replyDoc`, { state: { documentId } });
  };

  const handleDelete = async (documentId) => {
    try {
      const response = await deleteDocument(documentId);
      if (response.success) {
        message.success("Xóa văn bản thành công!");
        fetchDocuments(pagination.current, pagination.pageSize);
      } else {
        message.error("Xóa văn bản thất bại!");
      }
    } catch (error) {
      message.error("Lỗi khi xóa văn bản!");
      console.error("Error:", error);
    }
  };

  const truncateText = (text, maxLength = 50) => {
    if (!text) return "Không có";
    return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
  };

  const columns = [
    {
      title: "STT",
      dataIndex: "index",
      key: "index",
      render: (text, record, index) => index + 1,
      width: 30,
    },
    {
      title: "Số lượng phát hành",
      dataIndex: "numOfPages",
      key: "numOfPages",
      render: (numOfPages) => numOfPages || "Không có",
      width: 100,
    },
    {
      title: "Ngày tạo",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (createdAt) => new Date(createdAt).toLocaleString(),
      width: 120,
    },
    ...(filterType === "all" && userRole !== "staff" ? [{
      title: "Loại văn bản",
      dataIndex: "docType",
      key: "docType",
      render: (docType) => (
        <Tag color={docType === "sent" ? "green" : "purple"}>
          {docType === "sent" ? "Văn bản đi" : "Văn bản đến"}
        </Tag>
      ),
      width: 120,
    }] : []),
    {
      title: "Thông tin văn bản",
      dataIndex: "title",
      key: "title",
      render: (title, record) => (
        <div className="space-y-1">
          <strong className="text-lg text-blue-600">{title}</strong>
          <p className="text-gray-600">{record.description}</p>
          <p className="text-gray-600">Số ký hiệu: <span className="font-semibold text-blue-500">{record.docNum}/{record.docCode}</span></p>
          <p className="text-gray-600">Người gửi: <span className="font-semibold">{record.sentBy?.name}</span></p>
          <p className="text-gray-600">Ngày ban hành: <span className="font-semibold">{new Date(record.createdAt).toLocaleString()}</span></p>
          <p className="text-gray-600">Trích yếu: 
            <span 
              className="text-blue-500 cursor-pointer font-semibold" 
              onClick={() => { setSelectedDocument(record); setIsShortDescriptionModalVisible(true); }}
            >
              {truncateText(record.shortDescription)}
            </span>
          </p>
          <p className="text-gray-600">Ghi chú: 
            <span 
              className="text-blue-500 cursor-pointer font-semibold" 
              onClick={() => { setSelectedDocument(record); setIsNoteModalVisible(true); }}
            >
              {truncateText(record.note)}
            </span>
          </p>
          <p className="text-gray-600">Trình ký: 
            <span 
              className="text-blue-500 cursor-pointer font-semibold" 
              onClick={() => { setSelectedDocument(record); setIsPrincipalIdeaModalVisible(true); }}
            >
              {truncateText(record.principalIdea)}
            </span>
          </p>
        </div>
      ),
    },
    {
      title: "Loại tài liệu",
      dataIndex: ["docVariant", "docVariantName"],
      key: "docVariant",
      render: (docVariant) => (
        <Tag color="blue" className="rounded-full px-3 py-1">
          {docVariant || "Không có"}
        </Tag>
      ),
      width: 150,
    },
    {
      title: "Độ khẩn",
      dataIndex: "urgency",
      key: "urgency",
      render: (urgency) => {
        const urgencyColors = {
          normal: { bg: "#E6F7FF", text: "#096DD9", label: "Bình thường" },
          high: { bg: "#FFF7E6", text: "#D48806", label: "Khẩn" },
          immediately: { bg: "#FFE6E6", text: "#CF1322", label: "Hỏa tốc" },
        };
        const { bg, text, label } = urgencyColors[urgency] || { bg: "#F5F5F5", text: "#595959", label: "Không có" };
        return (
          <Tag className="rounded-full px-3 py-1" style={{ backgroundColor: bg, color: text }}>
            {label}
          </Tag>
        );
      },
      width: 120,
    },
    {
      title: "Trạng thái",
      dataIndex: "isRead",
      key: "isRead",
      render: (isRead, record) => {
        console.log("Record:", record);
        console.log("AssignedToUsers:", record.assignedToUsers);
        if (record.docType === "sent") { // Chỉ hiển thị trạng thái cho docType "received"
          const accessToken = Cookies.get("accessToken");
          const decodedToken = jwtDecode(accessToken);
          const userId = decodedToken?.userId;
          console.log("UserID from token:", userId);
          const userAssignment = record.assignedToUsers?.find(
            (assignment) => {
              console.log("Checking assignment.userId._id:", assignment.userId._id);
              return assignment.userId._id === userId; // So sánh _id trong userId object
            }
          );
          console.log("UserAssignment:", userAssignment);
          const isUserRead = userAssignment?.isRead || false;
          console.log("isUserRead:", isUserRead);
          return (
            <Tag color={isUserRead ? "green" : "red"} className="rounded-full px-3 py-1">
              {isUserRead ? "Đã xem" : "Chưa xem"}
            </Tag>
          );
        }
        return null;
      },
      width: 120,
    },
    {
      title: "Tệp đính kèm",
      dataIndex: "files",
      key: "files",
      render: (files) =>
        files && files.length > 0 ? (
          <ul className="list-disc pl-4">
            {files.map((file) => (
              <li key={file.fileId}>
                <a href={`https://drive.google.com/file/d/${file.fileId}/view`} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                  {file.fileName}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          "Không có"
        ),
      width: 200,
    },
    {
      title: "Thao tác",
      key: "action",
      render: (text, record) => {
        const accessToken = Cookies.get("accessToken");
        const decodedToken = jwtDecode(accessToken);
        const userId = decodedToken?.userId;
        const userAssignment = record.assignedToUsers?.find(
          (assignment) => assignment.userId.toString() === userId
        );
        const isUserRead = userAssignment?.isRead || false;

        return (
          <div className="flex gap-2 flex-wrap">
            <Button 
              type="primary" 
              size="small" 
              className="rounded" 
              onClick={() => handleRowClick(record)}
            >
              Xem chi tiết
            </Button>
       
            {filterType === "sent" && userRole !== "staff" && (
              <>
                <Button 
                  type="primary" 
                  size="small" 
                  className="rounded" 
                  onClick={() => handleEdit(record._id)}
                >
                  Cập nhật
                </Button>
                <Popconfirm
                  title="Bạn chắc chắn muốn xóa?"
                  onConfirm={() => handleDelete(record._id)}
                  okText="Có"
                  cancelText="Không"
                >
                  <Button 
                    type="primary" 
                    size="small" 
                    danger 
                    className="rounded"
                  >
                    Xóa
                  </Button>
                </Popconfirm>
              </>
            )}
        {(filterType === "received" || (userRole === "staff")) && !isUserRead && (
              <Button 
                type="default" 
                size="small" 
                className="rounded bg-yellow-500 hover:bg-yellow-600 text-white" 
                onClick={() => handleMarkAsRead(record._id)}
              >
                Đánh dấu đã xem
              </Button>
            )}
        
            {userRole === "staff" && (
              <Button 
                type="default" 
                size="small" 
                className="rounded" 
                onClick={() => handleReply(record._id)}
              >
                Trả lời văn bản
              </Button>
            )}
          </div>
        );
      },
      width: 300,
    },
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Danh sách tài liệu</h2>
      <Card className="mb-6 p-4 shadow-sm">
        <div className="flex flex-wrap gap-4">
          <Input
            placeholder="Số ký hiệu"
            value={filters.docCode}
            onChange={(e) => handleFilterChange("docCode", e.target.value)}
            className="w-48 rounded-lg"
          />
          <Input
            placeholder="Trích yếu"
            value={filters.shortDescription}
            onChange={(e) => handleFilterChange("shortDescription", e.target.value)}
            className="w-48 rounded-lg"
          />
          <Select
            placeholder="Loại văn bản"
            value={filters.docType}
            onChange={(value) => handleFilterChange("docType", value)}
            className="w-48"
          >
            <Option value="received">Văn bản đến</Option>
            {userRole !== "staff" && <Option value="sent">Văn bản đi</Option>}
          </Select>
          <Select
            placeholder="Phòng ban"
            value={filters.departments}
            onChange={(value) => handleFilterChange("departments", value)}
            mode="multiple"
            className="w-48"
          >
            {departments.map((dept) => (
              <Option key={dept._id} value={dept._id}>
                {dept.departmentName}
              </Option>
            ))}
          </Select>
          <DatePicker
            placeholder="Hạn chót"
            value={filters.deadlineDay}
            onChange={(date) => handleFilterChange("deadlineDay", date)}
            className="w-48 rounded-lg"
          />
          <Button type="primary" onClick={handleSearch} className="rounded-lg">
            Tìm kiếm
          </Button>
          <Button type="default" onClick={handleResetFilters} className="rounded-lg">
            Reset
          </Button>
        </div>
      </Card>

      {userRole !== "staff" && (
        <Card className="mb-6 p-4 shadow-sm">
          <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)} className="space-x-4">
            <Radio.Button value="all" className="rounded-lg">Tất cả</Radio.Button>
            <Radio.Button value="sent" className="rounded-lg">Văn bản đi</Radio.Button>
            <Radio.Button value="received" className="rounded-lg">Văn bản đến</Radio.Button>
          </Radio.Group>
        </Card>
      )}

      {loading ? (
        <Spin size="large" className="flex justify-center mt-20" />
      ) : (
        <Table
          columns={columns}
          dataSource={documents}
          rowKey="_id"
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `Tổng ${total} tài liệu`,
            onChange: (page, pageSize) => handleTableChange({ current: page, pageSize }),
            onShowSizeChange: (current, size) => handleTableChange({ current: 1, pageSize: size }),
          }}
          scroll={{ x: "max-content" }}
          className="shadow-sm rounded-lg"
        />
      )}

      <Modal
        title={<span className="text-2xl font-bold text-gray-800">📄 Chi tiết văn bản</span>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={900}
        className="rounded-xl"
      >
        {selectedDocument && (
          <div className="space-y-6 p-4">
            <Card className="shadow-md border-gray-100 rounded-lg">
              <p className="text-gray-700">Loại tài liệu: <Tag color="blue" className="rounded-full px-3 py-1">{selectedDocument.docVariant.docVariantName}</Tag></p>
            </Card>
            <div className="grid grid-cols-2 gap-6">
              <Card className="p-5 border-gray-100 rounded-lg shadow-sm">
                <p><strong>📌 Người gửi:</strong> {selectedDocument.sentBy?.name || "Không có"}</p>
                <p><strong>✍️ Người ký:</strong> {selectedDocument.signer?.name || "Không có"}</p>
                <p><strong>🏢 Phòng ban:</strong> {selectedDocument.departments.map((dept) => dept.departmentName).join(", ")}</p>
                <p><strong>👥 Đơn vị nhận:</strong> {selectedDocument.executors.map((exec) => findExecutorName(exec.executorId)).join(", ")}</p>
                <p><strong>👥 Người nhận:</strong> {selectedDocument.assignedToUsers.map((exec) => findExecutorName(exec.userId._id || exec.userId)).join(", ")}</p>
              </Card>
              <Card className="p-5 border-gray-100 rounded-lg shadow-sm">
                <p><strong>📜 Năm:</strong> {selectedDocument.year}</p>
                <p><strong>📜 Số lượng phát hành:</strong> {selectedDocument.numOfPages}</p>
                <p><strong>#️⃣ Số ký hiệu:</strong> {selectedDocument.docNum}/{selectedDocument.docCode}</p>
                <p><strong>📅 Ngày tạo:</strong> {new Date(selectedDocument.createdAt).toLocaleString()}</p>
                <p><strong>📆 Hạn chót:</strong> {new Date(selectedDocument.deadlineDay).toLocaleString()}</p>
              </Card>
            </div>
            <Card className="border-gray-100 rounded-lg shadow-sm">
              <p>
                <strong>📖 Trích yếu: </strong>
                <span 
                  className="text-blue-500 cursor-pointer" 
                  onClick={() => setIsShortDescriptionModalVisible(true)}
                >
                  {truncateText(selectedDocument.shortDescription)}
                </span>
              </p>
              <p><strong>💡 Ý kiến bút phê chỉ của lãnh đạo:</strong> {selectedDocument.principalIdea || "Không có"}</p>
              <p>
                <strong>📝 Ghi chú: </strong>
                <span 
                  className="text-blue-500 cursor-pointer" 
                  onClick={() => setIsNoteModalVisible(true)}
                >
                  {truncateText(selectedDocument.note)}
                </span>
              </p>
            </Card>
            <Card
              className={`border rounded-lg p-4 shadow-sm ${
                selectedDocument.urgency
                  ? {
                      normal: "bg-blue-50 border-blue-200",
                      high: "bg-orange-50 border-orange-200",
                      immediately: "bg-red-50 border-red-200",
                    }[selectedDocument.urgency] || "bg-gray-50 border-gray-200"
                  : "bg-gray-50 border-gray-200"
              }`}
            >
              <p>
                <strong>❗ Độ Khẩn: </strong>
                <span
                  className={
                    selectedDocument.urgency
                      ? {
                          normal: "text-blue-700",
                          high: "text-orange-700",
                          immediately: "text-red-700",
                        }[selectedDocument.urgency] || "text-gray-700"
                      : "text-gray-700"
                  }
                >
                  {selectedDocument.urgency
                    ? {
                        normal: "Bình thường",
                        high: "Khẩn",
                        immediately: "Hỏa tốc",
                      }[selectedDocument.urgency] || "Không có"
                    : "Không có"}
                </span>
              </p>
            </Card>
            <Card className="border-gray-100 rounded-lg shadow-sm">
              <p className="text-lg font-semibold text-gray-800">📎 Tệp đính kèm:</p>
              <ul className="list-disc pl-6 text-blue-600">
                {selectedDocument.files.map((file) => (
                  <li key={file.fileId} className="hover:underline">
                    <a href={`https://drive.google.com/file/d/${file.fileId}/view`} target="_blank" rel="noopener noreferrer">
                      {file.fileName}
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        )}
      </Modal>

      <Modal
        title={<span className="text-xl font-bold text-gray-800">📝 Ghi chú</span>}
        open={isNoteModalVisible}
        onCancel={() => setIsNoteModalVisible(false)}
        footer={null}
        width={600}
        className="rounded-xl"
      >
        {selectedDocument && (
          <p className="text-gray-700">{selectedDocument.note || "Không có ghi chú"}</p>
        )}
      </Modal>
      <Modal
        title={<span className="text-xl font-bold text-gray-800">📖 Trích yếu</span>}
        open={isShortDescriptionModalVisible}
        onCancel={() => setIsShortDescriptionModalVisible(false)}
        footer={null}
        width={600}
        className="rounded-xl"
      >
        {selectedDocument && (
          <p className="text-gray-700">{selectedDocument.shortDescription || "Không có trích yếu"}</p>
        )}
      </Modal>
      <Modal
        title={<span className="text-xl font-bold text-gray-800">💡 Ý kiến bút phê chỉ của lãnh đạo</span>}
        open={isPrincipalIdeaModalVisible}
        onCancel={() => setIsPrincipalIdeaModalVisible(false)}
        footer={null}
        width={600}
        className="rounded-xl"
      >
        {selectedDocument && (
          <p className="text-gray-700">{selectedDocument.principalIdea || "Không có ý kiến"}</p>
        )}
      </Modal>
    </div>
  );
};

export default DocumentList;