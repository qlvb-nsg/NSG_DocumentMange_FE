import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Table, Button, message, Tag, Modal, Card, Input, Badge, Pagination } from "antd";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import dayjs from "dayjs";
import {
  fetchAllRepliedDocs,
  fetchRepliedDocsByUserId,
  processRepliedDoc,
} from "../../api/repliedDocApi";
import { getAllUsers } from "../../api/auth";
import { getAllDocVariants } from "../../api/docVariantApi";
import { getAllDocuments } from "../../api/documentApi";

const RepliedDocList = () => {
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
  const navigate = useNavigate();

  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      const decodedToken = jwtDecode(token);
      setUserRole(decodedToken.role);
      setUserId(decodedToken.userId);
    }
  }, []);

  useEffect(() => {
    if (userRole && userId) {
      fetchRepliedDocs(currentPage, pageSize);
      fetchAdditionalData();
    }
  }, [currentPage, pageSize, userRole, userId]);

  const fetchAdditionalData = async () => {
    try {
      const [usersRes, docVariantsRes, documentsRes] = await Promise.all([
        getAllUsers(),
        getAllDocVariants(),
        getAllDocuments(1, 100, userId), // Lấy danh sách documents
      ]);
      setUsers(usersRes.users || []);
      setDocVariants(docVariantsRes || []);
      setDocuments(documentsRes.data || []);
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể tải dữ liệu bổ sung!");
    }
  };

  const fetchRepliedDocs = async (page, size) => {
    if (!userRole || !userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      let response;
      if (userRole === "manager" || userRole === "admin") {
        response = await fetchAllRepliedDocs(page, size);
      } else {
        response = await fetchRepliedDocsByUserId(userId, page, size);
      }
      console.log("API Response:", response);
      setRepliedDocs(response.data || []);
      setTotalDocs(response.total || 0);
    } catch (error) {
      console.error("Error fetching replied docs:", error);
      message.error("Không thể tải danh sách văn bản trình ký!");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (repliedDocId) => {
    setLoading(true);
    try {
      const response = await processRepliedDoc(repliedDocId, "approve");
      message.success(response.message || "Đã phê duyệt văn bản thành công!");
      fetchRepliedDocs(currentPage, pageSize);
    } catch (error) {
      message.error(error.message || "Lỗi khi phê duyệt tài liệu!");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRejectModal = (repliedDocId) => {
    setSelectedDoc(repliedDocs.find((doc) => doc._id === repliedDocId));
    setIsRejectModalVisible(true);
  };

  const handleReject = async () => {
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
      fetchRepliedDocs(currentPage, pageSize);
    } catch (error) {
      message.error(error.message || "Lỗi khi từ chối tài liệu!");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = (record) => {
    setSelectedDoc(record);
    setIsModalVisible(true);
  };

  const handlePageChange = (page, newPageSize) => {
    setCurrentPage(page);
    if (newPageSize !== pageSize) {
      setPageSize(newPageSize);
      setCurrentPage(1);
    }
  };

  const getUserName = (userId) => {
    const user = users.find((u) => u._id === userId);
    return user ? user.name : userId;
  };

  const getDocVariantName = (variantId) => {
    const variant = docVariants.find((v) => v._id === variantId);
    return variant ? variant.docVariantName : variantId;
  };

  const getRepliedDocInfo = (docId) => {
    const doc = documents.find((d) => d._id === docId);
    return doc ? doc.shortDescription || doc.docCode : docId;
  };

  const getDocCodeAndNum = (record) => {
    if (record.repliedDoc) {
      const originalDoc = documents.find((d) => d._id === record.repliedDoc);
      if (originalDoc) {
        if (originalDoc.docNum && originalDoc.docCode) {
          return `${originalDoc.docNum}/${originalDoc.docCode}`;
        } else if (originalDoc.docCode) {
          return originalDoc.docCode;
        } else if (originalDoc.docNum) {
          return originalDoc.docNum;
        }
      }
    }
    return "Không có";
  };

  const columns = [
    { title: "STT", render: (text, record, index) => (currentPage - 1) * pageSize + index + 1 },
    {
      title: "Người trình ký",
      dataIndex: "replyBy",
      key: "replyBy",
      render: (replyBy) => getUserName(replyBy),
    },
    {
      title: "Số ký hiệu văn bản",
      key: "docCodeAndNum",
      render: (text, record) => getDocCodeAndNum(record),
    },
    { title: "Trích yếu", dataIndex: "shortDescription", key: "shortDescription" },
    {
      title: "Ngày trình ký",
      dataIndex: "replyAt",
      key: "replyAt",
      render: (date) => (date ? dayjs(date).format("DD/MM/YYYY HH:mm") : "Chưa có"),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (_, record) => (
        <div>
          <Tag color={record.status === "approved" ? "green" : record.status === "rejected" ? "red" : "blue"}>
            {record.status === "approved" ? "Đã chấp nhận" : record.status === "rejected" ? "Đã từ chối" : "Chờ chấp nhận"}
          </Tag>
          <div style={{ fontSize: "12px", color: "#666", marginTop: "4px" }}>
            {record.status === "approved" && record.approvalTime
              ? `${dayjs(record.approvalTime).format("DD/MM/YYYY HH:mm")}`
              : record.status === "rejected" && record.rejectionTime
              ? `${dayjs(record.rejectionTime).format("DD/MM/YYYY HH:mm")}`
              : "Chưa có thời gian"}
          </div>
        </div>
      ),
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
        <div className="flex gap-2">
          {userRole === "staff" && record.replyBy === userId && record.status !== "approved" && (
            <Button size="small" onClick={() => navigate(`/repliedDocs/edit/${record._id}`)}>
              Cập nhật lại
            </Button>
          )}
          {(userRole === "manager" || userRole === "admin") && record.status === "pending" && (
            <>
              <Button
                size="small"
                style={{ backgroundColor: "#16a34a", borderColor: "#15803d" }}
                type="primary"
                onClick={() => handleApprove(record._id)}
              >
                Chấp nhận
              </Button>
              <Button
                size="small"
                danger
                style={{ backgroundColor: "#dc2626", borderColor: "#b91c1c", color: "#fff" }}
                onClick={() => handleOpenRejectModal(record._id)}
              >
                Từ chối
              </Button>
            </>
          )}
          <Button
            size="small"
            style={{ backgroundColor: "#2563eb", borderColor: "#1d4ed8" }}
            type="primary"
            onClick={() => handleViewDetail(record)}
          >
            Xem chi tiết
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Danh sách văn bản trình ký</h2>

      <Table
        columns={columns}
        dataSource={repliedDocs}
        rowKey="_id"
        loading={loading}
        pagination={false}
        scroll={{ x: "max-content" }}
      />
      <Pagination
        className="mt-4 flex justify-end"
        current={currentPage}
        total={totalDocs}
        pageSize={pageSize}
        pageSizeOptions={[10, 20, 50, 100]}
        showSizeChanger
        showTotal={(total) => `Tổng ${total} văn bản`}
        onChange={handlePageChange}
        onShowSizeChange={handlePageChange}
      />

      {/* Modal chi tiết */}
      <Modal
        title={<span className="text-xl font-semibold text-gray-800">📄 Chi tiết văn bản trình ký</span>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={850}
        className="rounded-lg"
      >
        {selectedDoc && (
          <div className="space-y-4 p-2">
            <Card className="shadow-md border border-gray-200 rounded-lg p-4">
              <p className="text-gray-600">
                <strong>Loại văn bản:</strong>{" "}
                <Tag color="blue">{getDocVariantName(selectedDoc.docVariant)}</Tag>
              </p>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Card className="p-4 border border-gray-200 rounded-lg">
                <p>
                  <strong>📌 Người trình ký:</strong> {getUserName(selectedDoc.replyBy)}
                </p>
                <p>
                  <strong>👥 Đơn vị đại diện:</strong>
                </p>
                {selectedDoc.representFor && selectedDoc.representFor.length > 0 ? (
                  <ul className="list-disc pl-5">
                    {selectedDoc.representFor.map((item) => (
                      <li key={item._id}>
                        {item.representForType === "User" ? "Người dùng" : "Phòng ban"}:{" "}
                        {getUserName(item.representForId)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Không có</p>
                )}
              </Card>
              <Card className="p-4 border border-gray-200 rounded-lg">
                <p>
                  <strong>📜 Văn bản trả lời:</strong> {getRepliedDocInfo(selectedDoc.repliedDoc)}
                </p>
                <p>
                  <strong>#️⃣ Số ký hiệu văn bản:</strong> {getDocCodeAndNum(selectedDoc)}
                </p>
                <p>
                  <strong>📅 Ngày trả lời:</strong>{" "}
                  {selectedDoc.replyAt ? dayjs(selectedDoc.replyAt).format("DD/MM/YYYY HH:mm") : "Chưa có"}
                </p>
                <p>
                  <strong>📅 Ngày tạo:</strong>{" "}
                  {selectedDoc.createdAt ? dayjs(selectedDoc.createdAt).format("DD/MM/YYYY HH:mm") : "Chưa có"}
                </p>
              </Card>
            </div>

            <Card className="border border-gray-200 rounded-lg p-4">
              <p>
                <strong>📖 Trích yếu:</strong> {selectedDoc.shortDescription || "Không có"}
              </p>
            </Card>

            <Card className="border border-gray-200 rounded-lg p-4">
              <p>
                <strong>📎 Tệp đính kèm:</strong>
              </p>
              <ul className="list-disc pl-5 text-blue-600">
                {selectedDoc.files && selectedDoc.files.length > 0 ? (
                  selectedDoc.files.map((file) => (
                    <li key={file.fileId} className="hover:underline">
                      <a
                        href={`https://drive.google.com/file/d/${file.fileId}/view`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {file.fileName}
                      </a>
                    </li>
                  ))
                ) : (
                  <li>Không có</li>
                )}
              </ul>
            </Card>

            <Card
              className={`border rounded-lg p-3 ${
                selectedDoc.status === "approved"
                  ? "bg-green-100 border-green-500"
                  : selectedDoc.status === "rejected"
                  ? "bg-red-100 border-red-500"
                  : "bg-blue-100 border-blue-500"
              }`}
            >
              <p>
                <strong>❗ Trạng thái:</strong>{" "}
                <Badge
                  color={selectedDoc.status === "approved" ? "green" : selectedDoc.status === "rejected" ? "red" : "blue"}
                  text={
                    selectedDoc.status === "approved"
                      ? "Đã chấp nhận"
                      : selectedDoc.status === "rejected"
                      ? "Đã từ chối"
                      : "Chờ chấp nhận"
                  }
                />
              </p>
            </Card>

            {selectedDoc.status === "rejected" && selectedDoc.rejectionReason && (
              <Card className="border border-gray-200 rounded-lg p-4 bg-red-50">
                <p className="text-red-700">
                  <strong>❌ Lý do từ chối:</strong> {selectedDoc.rejectionReason}
                </p>
              </Card>
            )}
          </div>
        )}
      </Modal>

      <Modal
        title="Từ chối văn bản"
        open={isRejectModalVisible}
        onOk={handleReject}
        onCancel={() => setIsRejectModalVisible(false)}
        okText="Xác nhận từ chối"
        cancelText="Hủy"
        okButtonProps={{ danger: true }}
      >
        <Input.TextArea
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          placeholder="Nhập lý do từ chối"
          rows={4}
        />
      </Modal>
    </div>
  );
};

export default RepliedDocList;