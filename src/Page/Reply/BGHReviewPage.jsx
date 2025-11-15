import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  Button,
  message,
  Tag,
  Modal,
  Card,
  Badge,
  Spin,
  Tooltip,
  Input,
} from "antd";
import { EyeOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import moment from "moment";
import { getReviewedDocs, reviewerAction } from "../../api/repliedDocApi";
import { getUserInfo } from "../../api/auth";
import { getAllUsers } from "../../api/auth";
import { getAllDocVariants } from "../../api/docVariantApi";
import { getAllDocuments, getDocumentById } from "../../api/documentApi";

const BGHReviewPage = () => {
  const [reviewedDocs, setReviewedDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [additionalDataLoading, setAdditionalDataLoading] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
    pageSizeOptions: [10, 20, 50],
  });
  const [userId, setUserId] = useState(null);
  const [userDepartment, setUserDepartment] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isRejectModalVisible, setIsRejectModalVisible] = useState(false);
  const [rejectingDocId, setRejectingDocId] = useState(null);
  const [reviewerNotes, setReviewerNotes] = useState("");
  const [users, setUsers] = useState([]);
  const [docVariants, setDocVariants] = useState([]);
  const [documents, setDocuments] = useState([]);
  const navigate = useNavigate();

  // Kiểm tra user có thuộc department BGH hoặc là manager/admin
  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      try {
        const decodedToken = jwtDecode(token);
        const currentUserId = decodedToken.userId;
        const role = decodedToken.role;
        setUserId(currentUserId);
        
        // Lấy thông tin user để kiểm tra department
        getUserInfo(currentUserId)
          .then((response) => {
            if (response.success && response.data) {
              const department = response.data.department;
              if (department && typeof department === "object") {
                const departmentCode = department.departmentCode;
                // Cho phép vào nếu: thuộc BGH (bất kỳ role nào) hoặc là manager/admin
                if (departmentCode === "BGH") {
                  setUserDepartment("BGH");
                } else if (role === "manager" || role === "admin") {
                  // Manager hoặc admin không phải BGH vẫn được vào
                  setUserDepartment("OTHER");
                } else {
                  // Staff không thuộc BGH thì không được vào
                  message.error("Bạn không có quyền truy cập trang này!");
                  navigate("/");
                }
              } else {
                // Nếu không có department
                if (role === "manager" || role === "admin") {
                  setUserDepartment("OTHER");
                } else {
                  message.error("Bạn không có quyền truy cập trang này!");
                  navigate("/");
                }
              }
            } else {
              // Nếu không lấy được thông tin
              if (role === "manager" || role === "admin") {
                setUserDepartment("OTHER");
              } else {
                message.error("Không thể lấy thông tin người dùng!");
                navigate("/");
              }
            }
          })
          .catch((error) => {
            console.error("Error fetching user info:", error);
            // Nếu lỗi nhưng là manager/admin, vẫn cho phép vào
            if (role === "manager" || role === "admin") {
              setUserDepartment("OTHER");
            } else {
              message.error("Không thể kiểm tra quyền truy cập!");
              navigate("/");
            }
          });
      } catch (error) {
        console.error("Invalid token:", error);
        message.error("Token không hợp lệ. Vui lòng đăng nhập lại.");
        navigate("/login");
      }
    } else {
      message.info("Vui lòng đăng nhập.");
      navigate("/login");
    }
  }, [navigate]);

  const fetchReviewedDocs = useCallback(async () => {
    if (!userId || !userDepartment) return;
    setLoading(true);
    try {
      // Nếu là BGH thì truyền userId, nếu không thì truyền null để gọi endpoint không có param reviewerUser
      const reviewerUserId = userDepartment === "BGH" ? userId : null;
      const response = await getReviewedDocs(reviewerUserId);
      if (response.success) {
        const docs = response.data || [];
        setReviewedDocs(docs);
        setPagination((prev) => ({
          ...prev,
          total: docs.length,
        }));
      } else {
        message.error(response.message || "Không thể tải danh sách văn bản!");
        setReviewedDocs([]);
      }
    } catch (error) {
      console.error("Error fetching reviewed docs:", error);
      message.error("Không thể tải danh sách văn bản!");
      setReviewedDocs([]);
    } finally {
      setLoading(false);
    }
  }, [userId, userDepartment]);

  const fetchAdditionalData = useCallback(async () => {
    setAdditionalDataLoading(true);
    try {
      const [usersRes, docVariantsRes, documentsRes] = await Promise.all([
        getAllUsers(),
        getAllDocVariants(),
        getAllDocuments(userId),
      ]);
      setUsers(usersRes.users || []);
      setDocVariants(docVariantsRes || []);
      setDocuments(documentsRes.data || []);
    } catch (error) {
      console.error("Error fetching additional data:", error);
      message.error("Không thể tải dữ liệu bổ sung!");
    } finally {
      setAdditionalDataLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (userId && userDepartment) {
      // Cho phép cả BGH và OTHER (manager) fetch dữ liệu
      fetchReviewedDocs();
      fetchAdditionalData();
    }
  }, [userId, userDepartment, fetchReviewedDocs, fetchAdditionalData]);

  // Bổ sung: Tải các văn bản gốc bị thiếu theo ID
  useEffect(() => {
    if (!reviewedDocs || reviewedDocs.length === 0) return;
    const currentIds = new Set((documents || []).map((d) => d._id));
    const originalIds = Array.from(
      new Set(
        reviewedDocs
          .map((rd) => {
            if (!rd?.repliedDoc) return null;
            if (typeof rd.repliedDoc === "object") {
              return rd.repliedDoc._id || rd.repliedDoc.id;
            }
            return rd.repliedDoc;
          })
          .filter((id) => !!id)
      )
    );
    const missingIds = originalIds.filter((id) => !currentIds.has(id));
    if (missingIds.length === 0) return;

    let isCancelled = false;
    setAdditionalDataLoading(true);
    Promise.all(
      missingIds.map((id) =>
        getDocumentById(id)
          .then((res) => (res && res.success ? res.data : null))
          .catch(() => null)
      )
    )
      .then((foundDocs) => {
        if (isCancelled) return;
        const validDocs = foundDocs.filter(Boolean);
        if (validDocs.length > 0) {
          setDocuments((prev) => {
            const map = new Map((prev || []).map((d) => [d._id, d]));
            validDocs.forEach((doc) => map.set(doc._id, doc));
            return Array.from(map.values());
          });
        }
      })
      .finally(() => {
        if (!isCancelled) setAdditionalDataLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [reviewedDocs, documents]);

  const getUserName = useCallback(
    (user) => {
      if (!user) return "N/A";
      if (typeof user === "string") {
        const foundUser = users.find((u) => u._id === user);
        return foundUser ? (foundUser.name || foundUser.email || "Không xác định") : "Không xác định";
      }
      // Nếu là object, ưu tiên name hoặc fullName, nếu không có thì dùng email
      if (typeof user === "object") {
        return user.name || user.fullName || user.email || "Không xác định";
      }
      return "Không xác định";
    },
    [users]
  );

  const getDocVariantName = useCallback(
    (variant) => {
      if (!variant) return "N/A";
      if (typeof variant === "string") {
        const foundVariant = docVariants.find((v) => v._id === variant);
        return foundVariant ? foundVariant.docVariantName : "Không xác định";
      }
      return variant.docVariantName || "Không xác định";
    },
    [docVariants]
  );

  const getOriginalDocDetails = useMemo(() => {
    const docMap = new Map();
    documents.forEach((doc) => docMap.set(doc._id, doc));
    return (originalDocId) => {
      const foundDoc = docMap.get(originalDocId);
      return foundDoc || {
        docCode: "N/A",
        shortDescription: "Không tìm thấy",
        docNum: "",
        year: null,
        docVariant: null,
      };
    };
  }, [documents]);

  const getDocCodeAndNum = useCallback(
    (record) => {
      // Nếu có repliedDoc (có thể là object hoặc string ID)
      if (record?.repliedDoc) {
        const originalDocId = typeof record.repliedDoc === "object" 
          ? record.repliedDoc._id || record.repliedDoc.id
          : record.repliedDoc;
        
        if (originalDocId) {
          const originalDoc = getOriginalDocDetails(originalDocId);
          const code = originalDoc.docCode || "N/A";
          const num = originalDoc.docNum || "";
          if (num && code !== "N/A") return `${num}/${code}`;
          if (code !== "N/A") return code;
          if (num) return String(num);
        }
      }
      return "Không có";
    },
    [getOriginalDocDetails]
  );

  const getDocumentAuthor = useCallback(
    (record) => {
      // Lấy người soạn thảo từ document gốc
      if (record?.repliedDoc) {
        const originalDocId = typeof record.repliedDoc === "object" 
          ? record.repliedDoc._id || record.repliedDoc.id
          : record.repliedDoc;
        
        if (originalDocId) {
          const originalDoc = getOriginalDocDetails(originalDocId);
          if (originalDoc?.sentBy) {
            return getUserName(originalDoc.sentBy);
          }
        }
      }
      return "N/A";
    },
    [getOriginalDocDetails, getUserName]
  );

  const handleViewDetail = useCallback((record) => {
    setSelectedDoc(record);
    setIsModalVisible(true);
  }, []);

  const handleApprove = useCallback(async (repliedDocId) => {
    setLoading(true);
    try {
      const response = await reviewerAction(repliedDocId, "approvedByReviewer");
      if (response?.isSuccess !== false) {
        message.success("Đã duyệt văn bản thành công!");
        // Refresh lại danh sách để hiển thị ngày xét duyệt mới
        await fetchReviewedDocs();
        // Đóng modal nếu đang mở
        if (selectedDoc?._id === repliedDocId) {
          setIsModalVisible(false);
          setSelectedDoc(null);
        }
      } else {
        message.error(response.message || "Lỗi khi duyệt văn bản!");
      }
    } catch (error) {
      message.error(error.message || "Lỗi khi duyệt văn bản!");
    } finally {
      setLoading(false);
    }
  }, [fetchReviewedDocs, selectedDoc]);

  const handleOpenRejectModal = useCallback((repliedDocId) => {
    setRejectingDocId(repliedDocId);
    setReviewerNotes("");
    setIsRejectModalVisible(true);
  }, []);

  const handleReject = useCallback(async () => {
    if (!reviewerNotes || reviewerNotes.trim() === "") {
      message.error("Vui lòng nhập lý do từ chối!");
      return;
    }
    if (!rejectingDocId) {
      message.error("Không tìm thấy văn bản!");
      return;
    }
    setLoading(true);
    try {
      const response = await reviewerAction(rejectingDocId, "rejectedByReviewer", reviewerNotes);
      if (response?.isSuccess !== false) {
        message.success("Đã từ chối văn bản thành công!");
        setIsRejectModalVisible(false);
        setReviewerNotes("");
        setRejectingDocId(null);
        // Refresh lại danh sách để hiển thị ngày từ chối mới
        await fetchReviewedDocs();
        // Đóng modal chi tiết nếu đang mở
        if (selectedDoc?._id === rejectingDocId) {
          setIsModalVisible(false);
          setSelectedDoc(null);
        }
      } else {
        message.error(response.message || "Lỗi khi từ chối văn bản!");
      }
    } catch (error) {
      message.error(error.message || "Lỗi khi từ chối văn bản!");
    } finally {
      setLoading(false);
    }
  }, [reviewerNotes, rejectingDocId, fetchReviewedDocs, selectedDoc]);

  const handleTableChange = useCallback((paginationConfig) => {
    setPagination((prev) => ({
      ...prev,
      current: paginationConfig.current || 1,
      pageSize: paginationConfig.pageSize || prev.pageSize,
    }));
  }, []);

  const columns = useMemo(
    () => [
      {
        title: "STT",
        key: "stt",
        render: (text, record, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
        width: 60,
        align: "center",
      },
      {
        title: "Người trình ký",
        dataIndex: "replyBy",
        key: "replyBy",
        render: (replyBy) => getUserName(replyBy),
        width: 150,
      },
      {
        title: "Người soạn thảo",
        key: "documentAuthor",
        render: (text, record) => getDocumentAuthor(record),
        width: 150,
      },
      {
        title: "Loại văn bản",
        dataIndex: "docVariant",
        key: "docVariant",
        render: (docVariant) => (
          <Tag color="cyan">
            {additionalDataLoading ? "Đang tải..." : getDocVariantName(docVariant) || "N/A"}
          </Tag>
        ),
        width: 150,
      },
      {
        title: "Số ký hiệu văn bản",
        key: "docCodeAndNum",
        render: (text, record) => getDocCodeAndNum(record),
        width: 150,
      },
      {
        title: "Trích yếu",
        dataIndex: "shortDescription",
        key: "shortDescription",
        ellipsis: true,
        width: 200,
        render: (text) => {
          if (!text) return "Không có";
          return text.length > 50 ? `${text.substring(0, 50)}...` : text;
        },
      },
      {
        title: "Ngày trình ký",
        dataIndex: "replyAt",
        key: "replyAt",
        render: (date) => (date ? moment(date).format("DD/MM/YYYY HH:mm") : "N/A"),
        width: 150,
        align: "center",
      },
      {
        title: "Ngày xét duyệt",
        key: "reviewDate",
        width: 150,
        align: "center",
        render: (text, record) => {
          // Nếu đã duyệt (approvedByReviewer) → hiển thị reviewTime
          if (record.status === "approvedByReviewer" && record.reviewTime) {
            return moment(record.reviewTime).format("DD/MM/YYYY HH:mm");
          }
          // Nếu đã từ chối (rejectedByReviewer) → hiển thị reviewRejectionTime
          if (record.status === "rejectedByReviewer" && record.reviewRejectionTime) {
            return moment(record.reviewRejectionTime).format("DD/MM/YYYY HH:mm");
          }
          return "N/A";
        },
      },
      {
        title: "Trạng thái",
        dataIndex: "status",
        key: "status",
        width: 150,
        align: "center",
        render: (_, record) => {
          let color = "blue",
            text = "Chờ chấp nhận";
          // Kiểm tra theo thứ tự: approvedByReviewer, rejectedByReviewer, inReview, approved, rejected, pending
          if (record.status === "approvedByReviewer") {
            color = "green";
            text = "Đã duyệt (BGH)";
          } else if (record.status === "rejectedByReviewer") {
            color = "red";
            text = "Đã từ chối (BGH)";
          } else if (record.status === "inReview") {
            color = "orange";
            text = "Đang xét duyệt";
          } else if (record.status === "approved") {
            color = "green";
            text = "Đã chấp nhận";
          } else if (record.status === "rejected") {
            color = "red";
            text = "Đã từ chối";
          } else if (record.status === "pending") {
            color = "blue";
            text = "Chờ chấp nhận";
          }
          return <Tag color={color}>{text}</Tag>;
        },
      },
      {
        title: "Thao tác",
        key: "action",
        width: 200,
        fixed: "right",
        render: (text, record) => (
          <div className="flex flex-col gap-2">
            <Tooltip title="Xem chi tiết">
              <Button
                size="small"
                type="primary"
                icon={<EyeOutlined />}
                onClick={(e) => {
                  e.stopPropagation();
                  handleViewDetail(record);
                }}
                className="rounded-md text-xs"
              >
                <span className="hidden sm:inline text-xs">Xem chi tiết</span>
              </Button>
            </Tooltip>
            {(record.status === "inReview" || record.status === "pending") && userDepartment === "BGH" && (
              <>
                <Tooltip title="Duyệt">
                  <Button
                    size="small"
                    icon={<CheckOutlined />}
                    className="bg-green-500 hover:bg-green-600 text-white border-green-500 rounded-md text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleApprove(record._id);
                    }}
                    loading={loading && selectedDoc?._id === record._id}
                  >
                    <span className="hidden sm:inline text-xs">Duyệt</span>
                  </Button>
                </Tooltip>
                <Tooltip title="Từ chối">
                  <Button
                    size="small"
                    danger
                    icon={<CloseOutlined />}
                    className="rounded-md text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenRejectModal(record._id);
                    }}
                  >
                    <span className="hidden sm:inline text-xs">Từ chối</span>
                  </Button>
                </Tooltip>
              </>
            )}
          </div>
        ),
      },
    ],
    [
      pagination,
      getUserName,
      getDocVariantName,
      getDocCodeAndNum,
      getDocumentAuthor,
      handleViewDetail,
      additionalDataLoading,
      loading,
      selectedDoc,
      handleApprove,
      handleOpenRejectModal,
      userDepartment,
    ]
  );

  // Cho phép tất cả user có userDepartment (BGH hoặc OTHER) truy cập
  if (!userDepartment) {
    return null;
  }

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-4 md:mb-6">
        Ban Giám Hiệu Xét duyệt
      </h2>

      <Spin spinning={loading || additionalDataLoading} size="large" tip="Đang tải dữ liệu...">
        <Table
          columns={columns}
          dataSource={reviewedDocs}
          rowKey="_id"
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} của ${total} văn bản`,
          }}
          onChange={handleTableChange}
          scroll={{ x: "max-content" }}
          className="shadow-md rounded-lg overflow-hidden border border-gray-200"
          rowClassName="cursor-pointer hover:bg-gray-50 transition-colors duration-150"
          onRow={(record) => ({
            onClick: (e) => {
              if (e.target.tagName !== 'BUTTON' && 
                  !e.target.closest('button') && 
                  e.target.tagName !== 'A' && 
                  !e.target.closest('a')) {
                handleViewDetail(record);
              }
            },
          })}
        />
      </Spin>

      <Modal
        title={<span className="text-xl md:text-2xl font-bold text-gray-800">📄 Chi tiết văn bản xét duyệt</span>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={900}
        className="rounded-lg"
        destroyOnClose
      >
        {selectedDoc ? (
          <div className="space-y-4 p-4">
            <Card size="small" className="border-gray-200 rounded-lg">
              <p>
                <strong>Loại văn bản:</strong>{" "}
                <Tag color="cyan">
                  {additionalDataLoading ? "Đang tải..." : getDocVariantName(selectedDoc.docVariant) || "N/A"}
                </Tag>
              </p>
              <p>
                <strong>Trích yếu văn bản:</strong>{" "}
                {selectedDoc.shortDescription || "Không có"}
              </p>
              {selectedDoc.repliedDoc && (
                <p>
                  <strong>Số/Ký hiệu:</strong> {getDocCodeAndNum(selectedDoc)}
                </p>
              )}
              {selectedDoc.reviewer && (
                <p>
                  <strong>Người xét duyệt:</strong> {getUserName(selectedDoc.reviewer)}
                </p>
              )}
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card size="small" className="border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin trình ký</h3>
                <p>
                  <strong>Người trình ký:</strong> {getUserName(selectedDoc.replyBy)}
                </p>
                <p>
                  <strong>Người soạn thảo:</strong> {getDocumentAuthor(selectedDoc)}
                </p>
              </Card>
              <Card size="small" className="border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thời gian</h3>
                <p>
                  <strong>Ngày trình ký:</strong>{" "}
                  {selectedDoc.replyAt ? moment(selectedDoc.replyAt).format("DD/MM/YYYY HH:mm") : "N/A"}
                </p>
                <p>
                  <strong>Ngày tạo phiếu:</strong>{" "}
                  {selectedDoc.createdAt
                    ? moment(selectedDoc.createdAt).format("DD/MM/YYYY HH:mm")
                    : "N/A"}
                </p>
                {selectedDoc.status === "approvedByReviewer" && selectedDoc.reviewTime && (
                  <p>
                    <strong>Ngày duyệt (BGH):</strong>{" "}
                    {moment(selectedDoc.reviewTime).format("DD/MM/YYYY HH:mm")}
                  </p>
                )}
                {selectedDoc.status === "rejectedByReviewer" && selectedDoc.reviewRejectionTime && (
                  <p>
                    <strong>Ngày từ chối (BGH):</strong>{" "}
                    {moment(selectedDoc.reviewRejectionTime).format("DD/MM/YYYY HH:mm")}
                  </p>
                )}
              </Card>
            </div>

            <Card size="small" className="border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">
                Trích yếu (tóm tắt nội dung trình ký)
              </h3>
              <p>{selectedDoc.shortDescription || "Không có"}</p>
            </Card>

            <Card size="small" className="border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">📎 Tệp đính kèm</h3>
              {selectedDoc.files && selectedDoc.files.length > 0 ? (
                <ul className="list-disc pl-5 text-blue-600">
                  {selectedDoc.files.map((file) => (
                    <li key={file.fileId} className="hover:underline">
                      <a
                        href={`https://drive.google.com/file/d/${file.fileId}/view`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {file.fileName}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Không có tệp đính kèm.</p>
              )}
            </Card>

            <Card
              size="small"
              className={`border rounded ${
                selectedDoc.status === "approvedByReviewer" || selectedDoc.status === "approved"
                  ? "bg-green-50 border-green-300"
                  : selectedDoc.status === "rejectedByReviewer" || selectedDoc.status === "rejected"
                  ? "bg-red-50 border-red-300"
                  : selectedDoc.status === "inReview"
                  ? "bg-orange-50 border-orange-300"
                  : "bg-blue-50 border-blue-300"
              }`}
            >
              <p>
                <strong>Trạng thái:</strong>{" "}
                <Badge
                  color={
                    selectedDoc.status === "approvedByReviewer" || selectedDoc.status === "approved"
                      ? "green"
                      : selectedDoc.status === "rejectedByReviewer" || selectedDoc.status === "rejected"
                      ? "red"
                      : selectedDoc.status === "inReview"
                      ? "orange"
                      : "blue"
                  }
                  text={
                    selectedDoc.status === "approvedByReviewer"
                      ? "Đã duyệt (BGH)"
                      : selectedDoc.status === "rejectedByReviewer"
                      ? "Đã từ chối (BGH)"
                      : selectedDoc.status === "inReview"
                      ? "Đang xét duyệt"
                      : selectedDoc.status === "approved"
                      ? "Đã chấp nhận"
                      : selectedDoc.status === "rejected"
                      ? "Đã từ chối"
                      : "Chờ chấp nhận"
                  }
                />
              </p>
              {(selectedDoc.status === "rejectedByReviewer" || selectedDoc.status === "rejected") && (selectedDoc.reviewerNotes || selectedDoc.rejectionReason) && (
                <p className="mt-2 text-red-700">
                  <strong>Lý do từ chối:</strong> {selectedDoc.reviewerNotes || selectedDoc.rejectionReason}
                </p>
              )}
            </Card>
            <div className="text-right mt-4">
              <Button onClick={() => setIsModalVisible(false)} className="rounded-md">
                Đóng
              </Button>
            </div>
          </div>
        ) : (
          <p>Không có dữ liệu để hiển thị.</p>
        )}
      </Modal>

      <Modal
        title={<span className="text-lg font-bold text-gray-800">Xác nhận từ chối văn bản</span>}
        open={isRejectModalVisible}
        onOk={handleReject}
        onCancel={() => {
          setIsRejectModalVisible(false);
          setReviewerNotes("");
          setRejectingDocId(null);
        }}
        okText="Xác nhận từ chối"
        cancelText="Hủy bỏ"
        confirmLoading={loading}
        okButtonProps={{ danger: true }}
        className="rounded-lg"
        destroyOnClose
      >
        <p className="mb-2">Vui lòng nhập lý do từ chối văn bản:</p>
        <Input.TextArea
          value={reviewerNotes}
          onChange={(e) => setReviewerNotes(e.target.value)}
          placeholder="Lý do từ chối..."
          rows={4}
          required
        />
      </Modal>
    </div>
  );
};

export default BGHReviewPage;

