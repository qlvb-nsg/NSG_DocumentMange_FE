import { useEffect, useState, useCallback } from "react";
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

  // Sử dụng useCallback để tránh tạo lại hàm không cần thiết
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
          <p className="text-gray-500"> Ngày ban hành: <span className="text-black font-bold">{new Date(record.createdAt).toLocaleDateString()}</span></p>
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
        <span className="flex gap-2">
          <Button type="primary" size="small" onClick={() => handleRowClick(record)}>
            Xem chi tiết
          </Button>
          {filterType === "sent" && userRole !== "staff" && (
            <>
              <Button type="primary" size="small" onClick={() => handleEdit(record._id)}>
                Cập nhật
              </Button>
              <Popconfirm
                title="Bạn chắc chắn muốn xóa?"
                onConfirm={() => handleDelete(record._id)}
                okText="Có"
                cancelText="Không"
              >
                <Button type="danger" size="small">
                  Xóa
                </Button>
              </Popconfirm>
            </>
          )}
          {userRole === "staff" && (
            <Button type="default" size="small" onClick={() => handleReply(record._id)}>
              Trả lời văn bản
            </Button>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Danh sách tài liệu</h2>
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

      {userRole !== "staff" && (
        <div className="mb-4">
          <Radio.Group value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <Radio.Button className="mr-2" value="all">Tất cả</Radio.Button>
            <Radio.Button className="mx-2" value="sent">Văn bản đi</Radio.Button>
            <Radio.Button className="mx-2" value="received">Văn bản đến</Radio.Button>
          </Radio.Group>
        </div>
      )}


     {loading ? (
        <Spin size="large" className="flex justify-center" />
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
          scroll={{ x: 'max-content' }}
        />
      )}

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