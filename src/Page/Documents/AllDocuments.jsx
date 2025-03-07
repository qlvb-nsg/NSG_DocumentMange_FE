import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"; 
import { Table, Pagination, Spin, message, Radio, Modal, Card, Tag, Button, Popconfirm, Select, DatePicker, Input } from "antd";
import { getAllDocuments, getDocumentsByUserAndType, deleteDocument } from "../../api/documentApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";

const { Option } = Select;

const DocumentList = () => {  
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalDocuments, setTotalDocuments] = useState(0);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filterType, setFilterType] = useState("received"); // Mặc định là "received" cho staff
  const [selectedDocument, setSelectedDocument] = useState(null); 
  const [isModalVisible, setIsModalVisible] = useState(false); 
  const [userRole, setUserRole] = useState(null); // Lưu vai trò người dùng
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

  const pageSize = 10;

  useEffect(() => {
    fetchUserRole(); // Lấy vai trò người dùng khi component mount
    fetchDocuments(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, filterType]);

  useEffect(() => {
    fetchUsers();
    fetchDepartments();
  }, [currentPage, filterType, filters]);

  // Lấy vai trò người dùng từ token
  const fetchUserRole = () => {
    const accessToken = Cookies.get("accessToken");
    if (accessToken) {
      const decodedToken = jwtDecode(accessToken);
      setUserRole(decodedToken.role); // Giả sử role nằm trong token
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters({ ...filters, [key]: value });
  };

  const handleDelete = async (documentId) => {
    try {
      const result = await deleteDocument(documentId);
      message.success(result.message || "Xóa tài liệu thành công!");
      fetchDocuments(currentPage); // Cập nhật lại danh sách sau khi xóa
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể xóa tài liệu!");
    }
  };

  const fetchDocuments = async (page) => {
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

      // Logic lọc dữ liệu theo vai trò
      if (role === "staff") {
        // Staff chỉ được xem văn bản đến
        response = await getDocumentsByUserAndType(userId, "received", page, pageSize, filters);
      } else {
        // Admin và Manager có thể xem theo filterType
        if (filterType === "all") {
          response = await getAllDocuments(page, pageSize, userId, filters);
        } else if (filterType === "sent") {
          response = await getDocumentsByUserAndType(userId, "sent", page, pageSize, filters);
        } else if (filterType === "received") {
          response = await getDocumentsByUserAndType(userId, "received", page, pageSize, filters);
        }
      }

      if (response.success) {
        setDocuments(response.data);
        setTotalDocuments(response.totalDocuments);
      } else {
        message.error("Không thể lấy dữ liệu tài liệu");
      }
    } catch (error) {
      message.error("Lỗi khi lấy dữ liệu tài liệu");
      console.error("Error:", error);
    }
    setLoading(false);
  };

  const handleSearch = () => {
    setCurrentPage(1);
    fetchDocuments(1);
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
    setCurrentPage(1);
    fetchDocuments(1);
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

  const columns = [
    {
      title: "STT",
      dataIndex: "index",
      key: "index",
      render: (text, record, index) => index + 1,
    },
    {
      title: "Số trang",
      dataIndex: "numOfPages",
      key: "numOfPages",
      render: (numOfPages) => numOfPages || "Không có",
    },
    {
      title: "Ngày tạo",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (createdAt) => new Date(createdAt).toLocaleDateString(),
    },
    {
      title: "Thông tin văn bản",
      dataIndex: "title",
      key: "title",
      render: (title, record) => (
        <div>
          <strong>{title}</strong>
          <p className="text-gray-500">{record.description}</p>
          <p className="text-gray-500"> Số ký hiệu: <span className="text-blue-500 font-bold">{record.docNum}/{record.docCode}</span></p>
          <p className="text-gray-500"> Người gửi: <span className="text-black font-bold">{record.sentBy?.name}</span></p>
          <p className="text-gray-500"> Ngày bản bản: <span className="text-black font-bold">{new Date(record.createdAt).toLocaleDateString()}</span></p>
          <p className="text-gray-500"> Trích yếu: <span className="text-black font-bold">{record.shortDescription}</span></p>
        </div>
      ),
    },
    {
      title: "Loại tài liệu",
      dataIndex: ["docVariant", "docVariantName"],
      key: "docVariant",
      render: (docVariant) => (
        <Tag color="blue" style={{ backgroundColor: "#E6F7FF", color: "#096DD9", fontWeight: 500 }}>
          {docVariant || "Không có"}
        </Tag>
      ),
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
          <Tag style={{ backgroundColor: bg, color: text, fontWeight: 500 }}>
            {label}
          </Tag>
        );
      },
    },
    {
      title: "Tệp đính kèm",
      dataIndex: "files",
      key: "files",
      render: (files) =>
        files && files.length > 0 ? (
          <ul>
            {files.map((file) => (
              <li key={file.fileId}>
                <a href={`https://drive.google.com/file/d/${file.fileId}/view`} target="_blank" rel="noopener noreferrer">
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
      render: (text, record) => (
        <span>
          <Button type="primary" size="small" onClick={() => handleRowClick(record)}>
            Xem chi tiết
          </Button>
          {filterType === "sent" && userRole !== "staff" && (
            <>
              <Button type="primary" size="small" onClick={() => handleEdit(record._id)}>
                Sửa
              </Button>
              <Popconfirm
                title="Bạn chắc chắn muốn xóa?"
                onConfirm={() => handleDelete(record._id)}
                okText="Có"
                cancelText="Không"
              >
                <Button type="danger" size="small" className="ml-2">
                  Xóa
                </Button>
              </Popconfirm>
            </>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Danh sách tài liệu</h2>
      {/* Form tìm kiếm và bộ lọc */}
      <div className="mb-4">
        <Input
          placeholder="Số ký hiệu"
          value={filters.docCode}
          onChange={(e) => handleFilterChange("docCode", e.target.value)}
          style={{ width: 200, marginRight: 8 }}
        />
        <Input
          placeholder="Trích yếu"
          value={filters.shortDescription}
          onChange={(e) => handleFilterChange("shortDescription", e.target.value)}
          style={{ width: 200, marginRight: 8 }}
        />
        <Select
          placeholder="Loại văn bản"
          value={filters.docType}
          onChange={(value) => handleFilterChange("docType", value)}
          style={{ width: 200, marginRight: 8 }}
        >
          <Option value="received">Văn bản đến</Option>
          {userRole !== "staff" && <Option value="sent">Văn bản đi</Option>}
        </Select>
        <Select
          placeholder="Phòng ban"
          value={filters.departments}
          onChange={(value) => handleFilterChange("departments", value)}
          mode="multiple"
          style={{ width: 200, marginRight: 8 }}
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
          style={{ width: 200, marginRight: 8 }}
        />
        <Button type="primary" onClick={handleSearch}>
          Tìm kiếm
        </Button>
        <Button type="default" onClick={handleResetFilters} style={{ marginLeft: 8 }}>
          Reset
        </Button>
      </div>

      {/* Chỉ hiển thị Radio.Group nếu không phải staff */}
      {userRole !== "staff" && (
        <div className="mb-4">
          <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <Radio.Button value="all">Tất cả</Radio.Button>
            <Radio.Button value="sent">Văn bản đi</Radio.Button>
            <Radio.Button value="received">Văn bản đến</Radio.Button>
          </Radio.Group>
        </div>
      )}

      {loading ? (
        <Spin size="large" />
      ) : (
        <>
          <Table
            columns={columns}
            dataSource={documents}
            rowKey="_id"
            pagination={false}
          />
          <Pagination
            className="mt-4 flex justify-end"
            current={currentPage}
            total={totalDocuments}
            pageSize={pageSize}
            onChange={(page) => setCurrentPage(page)}
            showSizeChanger={false}
          />
        </>
      )}

      {/* Modal hiển thị chi tiết văn bản */}
      <Modal
        title={<span className="text-xl font-bold text-gray-700">📄 Chi tiết văn bản</span>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={850}
        className="rounded-lg"
      >
        {selectedDocument && (
          <div className="space-y-4 p-2">
            <Card className="shadow-md border border-gray-200 rounded-lg">
              <p className="text-gray-600">Loại tài liệu: <Tag color="blue">{selectedDocument.docVariant.docVariantName}</Tag></p>
            </Card>
            <div className="grid grid-cols-2 gap-4">
              <Card className="p-4 border border-gray-200 rounded-lg">
                <p><strong>📌 Người gửi:</strong> {selectedDocument.sentBy?.name || "Không có"}</p>
                <p><strong>✍️ Người ký:</strong> {selectedDocument.signer?.name || "Không có"}</p>
                <p><strong>🏢 Phòng ban:</strong> {selectedDocument.departments.map((dept) => dept.departmentName).join(", ")}</p>
                <p><strong>👥 Đơn vị nhận:</strong> {selectedDocument.executors.map((exec) => findExecutorName(exec.executorId)).join(", ")}</p>
                <p><strong>👥 Người nhận:</strong> {selectedDocument.assignedToUsers.map((exec) => findExecutorName(exec.userId._id)).join(", ")}</p>
              </Card>
              <Card className="p-4 border border-gray-200 rounded-lg">
                <p><strong>📜 Năm:</strong> {selectedDocument.year}</p>
                <p><strong>📜 Số trang:</strong> {selectedDocument.numOfPages}</p>
                <p><strong>#️⃣ Số ký hiệu:</strong> {selectedDocument.docNum}/{selectedDocument.docCode}</p>
                <p><strong>📅 Ngày tạo:</strong> {new Date(selectedDocument.createdAt).toLocaleDateString()}</p>
                <p><strong>📆 Hạn chót:</strong> {new Date(selectedDocument.deadlineDay).toLocaleDateString()}</p>
              </Card>
            </div>
            <Card className="border border-gray-200 rounded-lg">
              <p><strong>📖 Trích yếu </strong>{selectedDocument.shortDescription || "không có"}</p>
              <p><strong>💡 Ý kiến bút phê chỉ của lãnh đạo:</strong> {selectedDocument.principalIdea || "Không có"}</p>
              <p><strong>📝 Ghi chú:</strong> {selectedDocument.note || "Không có"}</p>
            </Card>
            <Card
              className={`border rounded-lg p-3 ${
                selectedDocument.urgency
                  ? {
                      normal: "bg-blue-100 border-blue-500",
                      high: "bg-orange-100 border-orange-500",
                      immediately: "bg-red-100 border-red-500",
                    }[selectedDocument.urgency] || "bg-gray-100 border-gray-500"
                  : "bg-gray-100 border-gray-500"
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
            <Card className="border border-gray-200 rounded-lg">
              <p className="text-lg font-semibold">📎 Tệp đính kèm:</p>
              <ul className="list-disc pl-5 text-blue-600">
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
    </div>
  );
};

export default DocumentList;