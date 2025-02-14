import { useEffect, useState } from "react";
import { Table, Pagination, Spin, message, Radio, Modal,Card,Tag } from "antd";
import { getAllDocuments, getDocumentsByUserAndType } from "../../api/documentApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";

const DocumentList = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalDocuments, setTotalDocuments] = useState(0);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filterType, setFilterType] = useState("all"); // "all", "sent", "received"
  const [selectedDocument, setSelectedDocument] = useState(null); // Lưu trữ thông tin văn bản được chọn
  const [isModalVisible, setIsModalVisible] = useState(false); // Hiển thị modal chi tiết

  const pageSize = 10;

  useEffect(() => {
    fetchDocuments(currentPage);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, filterType]);

  useEffect(() => {
    fetchUsers();
    fetchDepartments();
  }, []);

  const fetchDocuments = async (page) => {
    setLoading(true);
    try {
      const accessToken = Cookies.get("accessToken"); // Lấy accessToken từ cookies
      if (!accessToken) {
        message.error("Không tìm thấy accessToken!");
        return;
      }

      const decodedToken = jwtDecode(accessToken); // Giải mã token
      const userId = decodedToken?.userId; // Lấy userId từ token

      if (!userId) {
        message.error("Không tìm thấy userId trong token!");
        return;
      }

      let response;
      if (filterType === "all") {
        // Gọi API lấy tất cả tài liệu
        response = await getAllDocuments(page, pageSize, userId);
      } else if (filterType === "sent") {
        // Gọi API lấy tài liệu đã gửi
        response = await getDocumentsByUserAndType(userId, "sent", page, pageSize);
      } else if (filterType === "received") {
        // Gọi API lấy tài liệu đã nhận
        response = await getDocumentsByUserAndType(userId, "received", page, pageSize);
      }

      if (response.success) {
        setDocuments(response.data);
        setTotalDocuments(response.totalDocuments);
        console.log("Documents:", response.data);
      } else {
        message.error("Không thể lấy dữ liệu tài liệu");
      }
    } catch (error) {
      message.error("Lỗi khi lấy dữ liệu tài liệu");
      console.error("Error:", error);
    }
    setLoading(false);
  };

  const fetchUsers = async () => {
    try {
      const response = await getAllUsers();
      console.log("User List:", response);
      setUsers(response.users || []);
    } catch (error) {
      message.error("Lỗi khi tải danh sách người dùng!");
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const result = await getAllDepartments();
      setDepartments(result.AllDepartment);
    } catch {
      message.error("Lỗi khi lấy dữ liệu phòng ban");
      window.location.reload();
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

  // Hàm xử lý khi người dùng bấm vào một hàng
  const handleRowClick = (record) => {
    setSelectedDocument(record); // Lưu thông tin văn bản được chọn
    setIsModalVisible(true); // Hiển thị modal
  };

  // Cấu hình các cột của bảng
  const columns = [
    { title: "Tên tài liệu", dataIndex: "shortDescription", key: "shortDescription" },
    { title: "Loại tài liệu", dataIndex: "docType", key: "docType" },
    {
      title: "Người ký",
      dataIndex: ["signer", "name"],
      key: "signer",
      render: (signer) => signer || "Không có",
    },
    {
      title: "Chức vụ",
      dataIndex: "position",
      key: "position",
      render: (position) => position?.positionName || "Không có",
    },
    {
      title: "Phòng ban",
      dataIndex: "departments",
      key: "departments",
      render: (departments) =>
        Array.isArray(departments) && departments.length > 0
          ? departments.map((dept) => dept.departmentName).join(", ")
          : "Không có",
    },
    {
      title: "Người thực hiện",
      dataIndex: "executors",
      key: "executors",
      render: (executors) =>
        Array.isArray(executors) && executors.length > 0
          ? executors.map((exec) => findExecutorName(exec.executorId)).join(", ")
          : "Không có",
    },
    {
      title: "Người được giao",
      dataIndex: "assignedToUsers",
      key: "assignedToUsers",
      render: (assignedToUsers) =>
        Array.isArray(assignedToUsers) && assignedToUsers.length > 0
          ? assignedToUsers.map((user) => user.userId?.name).join(", ")
          : "Không có",
    },
    {
      title: "Ngày tạo",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (createdAt) => new Date(createdAt).toLocaleDateString(),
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
                <a
                  href={`https://drive.google.com/uc?id=${file.fileId}`}
                  target="_blank"
                  rel="noopener noreferrer"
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
  ];

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Danh sách tài liệu</h2>
      <div className="mb-4">
        <Radio.Group
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <Radio.Button value="all">Tất cả</Radio.Button>
          <Radio.Button value="sent">Văn bản đi</Radio.Button>
          <Radio.Button value="received">Văn bản đến</Radio.Button>
        </Radio.Group>
      </div>
      {loading ? (
        <Spin size="large" />
      ) : (
        <>
          <Table
            columns={columns}
            dataSource={documents}
            rowKey="_id"
            pagination={false}
            onRow={(record) => ({
              onClick: () => handleRowClick(record), // Thêm sự kiện click vào hàng
            })}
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
          {/* Thông tin tổng quan */}
          <Card className="shadow-md border border-gray-200 rounded-lg">
            <h2 className="text-lg font-semibold text-gray-800">{selectedDocument.shortDescription}</h2>
            <p className="text-gray-600">Loại tài liệu: <Tag color="blue">{selectedDocument.docType}</Tag></p>
          </Card>

          {/* Grid hiển thị thông tin */}
          <div className="grid grid-cols-2 gap-4">
            <Card className="p-4 border border-gray-200 rounded-lg">
              <p><strong>📌 Người gửi:</strong> {selectedDocument.sentBy?.name || "Không có"}</p>
              <p><strong>✍️ Người ký:</strong> {selectedDocument.signer?.name || "Không có"}</p>
              <p><strong>🏢 Phòng ban:</strong> {selectedDocument.departments.map((dept) => dept.departmentName).join(", ")}</p>
              <p><strong>👥 Người thực hiện:</strong> {selectedDocument.executors.map((exec) => findExecutorName(exec.executorId)).join(", ")}</p>
            </Card>

            <Card className="p-4 border border-gray-200 rounded-lg">
              <p><strong>📅 Ngày tạo:</strong> {new Date(selectedDocument.createdAt).toLocaleDateString()}</p>
              <p><strong>📆 Hạn chót:</strong> {new Date(selectedDocument.deadlineDay).toLocaleDateString()}</p>
              <p><strong>📜 Số trang:</strong> {selectedDocument.numOfPages}</p>
              <p><strong>🆔 Số văn bản:</strong> {selectedDocument.docNum}</p>
            </Card>
          </div>

          {/* Ý chính và ghi chú */}
          <Card className="border border-gray-200 rounded-lg">
            <p><strong>💡 Ý chính:</strong> {selectedDocument.principalIdea || "Không có"}</p>
            <p><strong>📝 Ghi chú:</strong> {selectedDocument.note || "Không có"}</p>
          </Card>

          {/* Danh sách tệp đính kèm */}
          <Card className="border border-gray-200 rounded-lg">
            <p className="text-lg font-semibold">📎 Tệp đính kèm:</p>
            <ul className="list-disc pl-5 text-blue-600">
              {selectedDocument.files.map((file) => (
                <li key={file.fileId} className="hover:underline">
                  <a href={`https://drive.google.com/uc?id=${file.fileId}`} target="_blank" rel="noopener noreferrer">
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