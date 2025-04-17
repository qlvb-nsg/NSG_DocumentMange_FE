import { useEffect, useState, useMemo, useCallback } from "react";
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
  Spin,
} from "antd";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import dayjs from "dayjs";
import moment from "moment";
import {
  fetchRepliedDocsByUserId,
  processRepliedDoc,
  getPendingRepliesListForRecipient,
} from "../../api/repliedDocApi";
import { getAllUsers } from "../../api/auth";
import { getAllDocVariants } from "../../api/docVariantApi";
import { getAllDocuments } from "../../api/documentApi";
import { useNotificationContext } from "../../context/NotificationContext.jsx";

const { Option } = Select;

const RepliedDocList = () => {
  const { refetchNotificationCounts } = useNotificationContext();
  const [repliedDocs, setRepliedDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
    pageSizeOptions: [10, 20, 50, 100],
  });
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
  const isAdmin = () => userRole === "admin" || userRole === "manager";
  const navigate = useNavigate();

  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      try {
        const decodedToken = jwtDecode(token);
        setUserRole(decodedToken.role);
        setUserId(decodedToken.userId);
      } catch (error) {
        console.error("Invalid token:", error);
        message.error("Token không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.");
      }
    } else {
      message.info("Vui lòng đăng nhập để xem danh sách.");
    }
  }, [navigate]);

  const fetchRepliedDocs = useCallback(
    async (page = 1, size = 10, currentFilters = filters) => {
      if (!userRole || !userId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setPagination((prev) => ({ ...prev, current: page, pageSize: size }));

      console.log("Fetching with filters:", currentFilters); // Debug filters

      try {
        let response;
        if (userRole === "manager" || userRole === "admin") {
          response = await getPendingRepliesListForRecipient(userId, page, size, currentFilters);
          if (response.success) {
            setRepliedDocs(response.data || []);
            setPagination((prev) => ({
              ...prev,
              total: response.total || 0,
            }));
          } else {
            message.error(response.message || "Không thể tải danh sách văn bản chờ xử lý.");
            setRepliedDocs([]);
            setPagination((prev) => ({ ...prev, total: 0 }));
          }
        } else {
          response = await fetchRepliedDocsByUserId(userId, 1, 9999);
          const staffDocs = response.data || [];
          const filteredStaffDocs = applyStaffFilters(staffDocs, currentFilters);
          setRepliedDocs(filteredStaffDocs);
          setPagination((prev) => ({
            ...prev,
            total: filteredStaffDocs.length,
            current: page,
            pageSize: size,
          }));
        }
      } catch (error) {
        console.error("Error fetching replied docs:", error);
        message.error(`Lỗi khi tải danh sách: ${error.message || "Lỗi không xác định"}`);
        setRepliedDocs([]);
        setPagination((prev) => ({ ...prev, total: 0, current: 1 }));
      } finally {
        setLoading(false);
      }
    },
    [userId, userRole, filters]
  );

  const applyStaffFilters = (docs, currentFilters) => {
    let filtered = [...docs];
    if (currentFilters.searchKeyword) {
      const lowerCaseSearch = currentFilters.searchKeyword.toLowerCase();
      filtered = filtered.filter((doc) => {
        const originalDocInfo = getOriginalDocDetails(doc.repliedDoc?._id || doc.repliedDoc);
        const originalCodeNum = originalDocInfo
          ? `${originalDocInfo.docNum || ""}/${originalDocInfo.docCode || ""}`
          : "";
        return (
          doc.shortDescription?.toLowerCase().includes(lowerCaseSearch) ||
          originalCodeNum.toLowerCase().includes(lowerCaseSearch)
        );
      });
    }
    if (currentFilters.originalDocIdentifier) {
      const identifier = currentFilters.originalDocIdentifier.trim();
      const parts = identifier.split("/").map((s) => s.trim());
      const numPart = parts[0];
      const codePart = parts.length > 1 ? parts[1] : null;
      filtered = filtered.filter((doc) => {
        const originalDoc = getOriginalDocDetails(doc.repliedDoc?._id || doc.repliedDoc);
        if (!originalDoc) return false;
        let docNumMatch = true;
        let docCodeMatch = true;
        if (numPart) {
          docNumMatch = originalDoc.docNum?.toString().startsWith(numPart);
        } else if (identifier.startsWith("/")) {
          docNumMatch = !originalDoc.docNum;
        }
        if (codePart !== null || (identifier.startsWith("/") && !numPart)) {
          docCodeMatch = originalDoc.docCode?.toLowerCase().includes((codePart || "").toLowerCase());
        }
        if (identifier.includes("/")) {
          return docNumMatch && docCodeMatch;
        } else {
          return docNumMatch;
        }
      });
    }
    if (currentFilters.replyShortDescription) {
      const lowerDesc = currentFilters.replyShortDescription.toLowerCase();
      filtered = filtered.filter((doc) => doc.shortDescription?.toLowerCase().includes(lowerDesc));
    }
    if (currentFilters.replyAtRange?.[0] && currentFilters.replyAtRange?.[1]) {
      const startReply = moment(currentFilters.replyAtRange[0]).startOf("day");
      const endReply = moment(currentFilters.replyAtRange[1]).endOf("day");
      filtered = filtered.filter((doc) =>
        doc.replyAt && moment(doc.replyAt).isBetween(startReply, endReply, "day", "[]")
      );
    }
    if (currentFilters.processedAtRange?.[0] && currentFilters.processedAtRange?.[1]) {
      const startProcessed = moment(currentFilters.processedAtRange[0]).startOf("day");
      const endProcessed = moment(currentFilters.processedAtRange[1]).endOf("day");
      filtered = filtered.filter((doc) => {
        const processedTime =
          doc.status === "approved" ? doc.approvalTime : doc.status === "rejected" ? doc.rejectionTime : null;
        return processedTime && moment(processedTime).isBetween(startProcessed, endProcessed, "day", "[]");
      });
    }
    if (currentFilters.originalDocYear) {
      const filterYearNum = Number(currentFilters.originalDocYear);
      filtered = filtered.filter((doc) => {
        const originalDoc = getOriginalDocDetails(doc.repliedDoc?._id || doc.repliedDoc);
        const originalDocYear = originalDoc?.year;
        const originalDocYearNum =
          originalDocYear !== null && originalDocYear !== undefined ? Number(originalDocYear) : undefined;
        return originalDocYearNum === filterYearNum;
      });
    }
    if (currentFilters.originalDocVariant) {
      filtered = filtered.filter((doc) => {
        const originalDoc = getOriginalDocDetails(doc.repliedDoc?._id || doc.repliedDoc);
        return (
          originalDoc?.docVariant?._id === currentFilters.originalDocVariant ||
          originalDoc?.docVariant === currentFilters.originalDocVariant
        );
      });
    }
    if (currentFilters.status) {
      filtered = filtered.filter((doc) => doc.status === currentFilters.status);
    }
    if (currentFilters.replyBy) {
      filtered = filtered.filter((doc) => {
        const replyById = typeof doc.replyBy === "string" ? doc.replyBy : doc.replyBy?._id;
        return replyById === currentFilters.replyBy;
      });
    }
    return filtered;
  };

  useEffect(() => {
    if (userRole && userId) {
      fetchRepliedDocs(1, pagination.pageSize, filters);
      fetchAdditionalData();
    }
  }, [userRole, userId, filters, fetchRepliedDocs]); // Thêm filters vào dependencies

  const fetchAdditionalData = async () => {
    try {
      const [usersRes, docVariantsRes, documentsRes] = await Promise.all([
        getAllUsers(),
        getAllDocVariants(),
        getAllDocuments(1, 9999, userId),
      ]);
      setUsers(usersRes.users || []);
      setDocVariants(docVariantsRes || []);
      setDocuments(documentsRes.data || []);
    } catch (error) {
      console.error("Error fetching additional data:", error);
      message.error("Không thể tải dữ liệu bổ sung!");
    }
  };

  const handleApprove = async (repliedDocId) => {
    setLoading(true);
    try {
      await processRepliedDoc(repliedDocId, "approve");
      message.success("Đã phê duyệt văn bản thành công!");
      refetchNotificationCounts();
      fetchRepliedDocs(pagination.current, pagination.pageSize, filters);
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
      await processRepliedDoc(selectedDoc._id, "reject", rejectionReason);
      message.success("Đã từ chối văn bản thành công!");
      setRejectionReason("");
      setIsRejectModalVisible(false);
      refetchNotificationCounts();
      fetchRepliedDocs(pagination.current, pagination.pageSize, filters);
    } catch (error) {
      message.error(error.message || "Lỗi khi từ chối tài liệu!");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = (record) => {
    console.log("Selected record:", record);
    setSelectedDoc(record);
    setIsModalVisible(true);
  };

  const handlePageChange = (page, newPageSize) => {
    fetchRepliedDocs(page, newPageSize || pagination.pageSize, filters);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    fetchRepliedDocs(1, pagination.pageSize, filters);
  };

  const handleResetFilters = () => {
    const resetFiltersState = {
      searchKeyword: "",
      originalDocIdentifier: "",
      replyShortDescription: "",
      replyAtRange: [null, null],
      processedAtRange: [null, null],
      originalDocYear: null,
      originalDocVariant: null,
      status: null,
      replyBy: null,
    };
    setFilters(resetFiltersState);
    fetchRepliedDocs(1, pagination.pageSize, resetFiltersState);
  };

  const getUserName = useCallback(
    (user) => {
      if (!user) return "N/A";
      if (typeof user === "string") {
        const foundUser = users.find((u) => u._id === user);
        return foundUser ? foundUser.name : "Không xác định";
      }
      return user.name || "Không xác định";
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
      return foundDoc || { docCode: "N/A", shortDescription: "Không tìm thấy", docNum: "" };
    };
  }, [documents]);

  const getDocCodeAndNum = useCallback(
    (record) => {
      if (record?.repliedDoc) {
        const originalDoc = getOriginalDocDetails(record.repliedDoc._id || record.repliedDoc);
        const code = originalDoc.docCode || "N/A";
        const num = originalDoc.docNum || "";
        if (num && code !== "N/A") return `${num}/${code}`;
        if (code !== "N/A") return code;
        if (num) return String(num);
      }
      return "Không có";
    },
    [getOriginalDocDetails]
  );

  const getRepliedDocInfo = useCallback(
    (docId) => {
      const doc = getOriginalDocDetails(docId);
      return doc.shortDescription || `văn bản ${getDocCodeAndNum({ repliedDoc: docId })}`;
    },
    [getOriginalDocDetails, getDocCodeAndNum]
  );

  const columns = useMemo(
    () => [
      {
        title: "STT",
        key: "stt",
        render: (text, record, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
        width: 60,
        align: "center",
      },
      ...(isAdmin()
      ? [
          {
            title: "Người trình ký",
            dataIndex: "replyBy",
            key: "replyBy",
            render: (replyBy) => getUserName(replyBy),
            filters: users.map((user) => ({ text: user.name, value: user._id })),
            onFilter: (value, record) => {
              const replyById = typeof record.replyBy === "string" ? record.replyBy : record.replyBy?._id;
              return replyById === value;
            },
            filterSearch: true,
          },
        ]
      : [
        {
          title: "Đơn vị/Người nhận", // Giữ title
          dataIndex: "intendedRecipient", // <-- SỬA Ở ĐÂY: dataIndex đúng
          key: "intendedRecipient",      // <-- SỬA Ở ĐÂY: key tương ứng
          render: (intendedRecipient) => { // <-- SỬA Ở ĐÂY: Tham số là intendedRecipient
            // Kiểm tra xem có phải là mảng và không rỗng không
            if (!Array.isArray(intendedRecipient) || intendedRecipient.length === 0) {
              return "Không có";
            }
            // Map qua mảng người nhận để lấy tên
            return intendedRecipient
              .map(recipient => {
                // Lấy ID từ object hoặc string
                const userId = (typeof recipient === 'object' && recipient !== null) ? recipient._id : recipient;
                return getUserName(userId); // Sử dụng hàm getUserName đã có
              })
              .filter(name => name && name !== 'N/A' && !name.startsWith('ID:')) // Lọc bỏ kết quả không mong muốn nếu cần
              .join(", ") || "Không có"; // Nối tên lại
          },
          filters: users.map((user) => ({ text: user.name, value: user._id })), // Bộ lọc giữ nguyên
          onFilter: (value, record) => { // <-- SỬA Ở ĐÂY: Lọc trên intendedRecipient
            // Value là user._id được chọn từ bộ lọc
            // Kiểm tra xem record.intendedRecipient có tồn tại và là mảng không
            if (!Array.isArray(record.intendedRecipient)) {
              return false;
            }
            // Lấy danh sách ID người nhận từ record
            const recipientIds = record.intendedRecipient.map(recipient =>
              (typeof recipient === 'object' && recipient !== null) ? recipient._id : recipient
            );
            // Kiểm tra xem ID được chọn (value) có nằm trong danh sách ID người nhận không
            return recipientIds.includes(value);
          },
          filterSearch: true,
        },
      ]
          ),
      {
        title: "Số ký hiệu văn bản ",
        key: "docCodeAndNum",
        render: (text, record) => getDocCodeAndNum(record),
      },
      {
        title: "Trích yếu",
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
        align: "center",
      },
      {
        title: "Trạng thái",
        dataIndex: "status",
        key: "status",
        width: 150,
        align: "center",
        render: (_, record) => {
          let color = "blue",
            text = "Chờ chấp nhận",
            time = null;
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
        filters: [
          { text: 'Chờ chấp nhận', value: 'pending' },
          { text: 'Đã chấp nhận', value: 'approved' },
          { text: 'Đã từ chối', value: 'rejected' },
        ],
        onFilter: (value, record) => record.status === value,
      },
      {
        title: "Tệp đính kèm ",
        dataIndex: "files",
        key: "files",
        render: (files) =>
          files && files.length > 0 ? (
            <ul style={{ paddingLeft: 0, listStyle: "none", margin: 0 }}>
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
        align: "center",
        render: (text, record) => (
          <Space direction="vertical" size="small" style={{ width: "100%" }}>
            <Button size="small" type="primary" block onClick={() => handleViewDetail(record)}>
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
    ],
    [
      userRole,
      userId,
      pagination.current,
      pagination.pageSize,
      loading,
      selectedDoc,
      getUserName,
      getDocCodeAndNum,
      navigate,
      handleViewDetail,
      handleApprove,
      handleOpenRejectModal,
      users,
    ]
  );

  const displayDocs = useMemo(() => {
    if (userRole === "staff") {
      const startIndex = (pagination.current - 1) * pagination.pageSize;
      return repliedDocs.slice(startIndex, startIndex + pagination.pageSize);
    }
    return repliedDocs;
  }, [repliedDocs, userRole, pagination.current, pagination.pageSize]);

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <h2 className="text-xl md:text-2xl font-bold mb-4 text-gray-800">
        {userRole === "staff" ? "Danh sách văn bản" : "Danh sách văn bản"}
      </h2>

      <Card className="mb-4 bg-white p-4 rounded-md shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-end">
          <Input
            placeholder="Tìm từ khóa chung..."
            value={filters.searchKeyword}
            onChange={(e) => handleFilterChange("searchKeyword", e.target.value)}
            allowClear
          />
          <Input
            placeholder="Số/Ký hiệu văn bản "
            value={filters.originalDocIdentifier}
            onChange={(e) => handleFilterChange("originalDocIdentifier", e.target.value)}
            allowClear
          />
          <Input
            placeholder="Trích yếu trả lời"
            value={filters.replyShortDescription}
            onChange={(e) => handleFilterChange("replyShortDescription", e.target.value)}
            allowClear
          />
          <DatePicker.RangePicker
            placeholder={["Ngày trình từ", "đến"]}
            value={
              filters.replyAtRange[0] && filters.replyAtRange[1]
                ? [moment(filters.replyAtRange[0]), moment(filters.replyAtRange[1])]
                : null
            }
            onChange={(dates) =>
              handleFilterChange(
                "replyAtRange",
                dates ? [dates[0]?.format("YYYY-MM-DD"), dates[1]?.format("YYYY-MM-DD")] : [null, null]
              )
            }
            format="DD/MM/YYYY"
            allowClear
            style={{ width: "100%" }}
          />
          <DatePicker.RangePicker
            placeholder={["Ngày xử lý từ", "đến"]}
            value={
              filters.processedAtRange[0] && filters.processedAtRange[1]
                ? [moment(filters.processedAtRange[0]), moment(filters.processedAtRange[1])]
                : null
            }
            onChange={(dates) =>
              handleFilterChange(
                "processedAtRange",
                dates ? [dates[0]?.format("YYYY-MM-DD"), dates[1]?.format("YYYY-MM-DD")] : [null, null]
              )
            }
            format="DD/MM/YYYY"
            allowClear
            style={{ width: "100%" }}
          />
          <InputNumber
            placeholder="Năm văn bản "
            value={filters.originalDocYear}
            onChange={(value) => handleFilterChange("originalDocYear", value)}
            min={1900}
            max={moment().year() + 5}
            controls={false}
            style={{ width: "100%" }}
          />
          <Select
            placeholder="Loại văn bản "
            value={filters.originalDocVariant}
            onChange={(value) => handleFilterChange("originalDocVariant", value)}
            allowClear
            showSearch
            filterOption={(input, option) => (option?.children ?? "").toLowerCase().includes(input.toLowerCase())}
            style={{ width: "100%" }}
          >
            {docVariants.map((variant) => (
              <Option key={variant._id} value={variant._id}>
                {variant.docVariantName}
              </Option>
            ))}
          </Select>
          <Select
            placeholder="Trạng thái"
            value={filters.status}
            onChange={(value) => handleFilterChange("status", value)}
            allowClear
            style={{ width: "100%" }}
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
            style={{ width: "100%" }}
          >
            {users.map((user) => (
              <Option key={user._id} value={user._id}>
                {user.name}
              </Option>
            ))}
          </Select>

          <div className="flex gap-2 col-span-full sm:col-span-1 justify-end">
            <Button type="primary" onClick={handleSearch}>
              Lọc
            </Button>
            <Button onClick={handleResetFilters}>Đặt lại</Button>
          </div>
        </div>
      </Card>

      <div className="bg-white p-4 rounded-md shadow-sm overflow-x-auto">
        <Spin spinning={loading}>
          <Table
            columns={columns}
            dataSource={displayDocs}
            rowKey="_id"
            pagination={false}
            scroll={{ x: 1200 }}
            bordered
          />
        </Spin>
      </div>

      <div className="mt-4 flex justify-center md:justify-end bg-white p-4 rounded-md shadow-sm">
        <Pagination
          current={pagination.current}
          total={pagination.total}
          pageSize={pagination.pageSize}
          pageSizeOptions={pagination.pageSizeOptions}
          showSizeChanger
          showTotal={(total, range) => `Hiển thị ${range[0]}-${range[1]} của ${total} mục`}
          onChange={handlePageChange}
          onShowSizeChange={handlePageChange}
        />
      </div>

      <Modal
        title={<span className="text-xl font-semibold text-gray-800">📄 Chi tiết văn bản trình ký</span>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={850}
        destroyOnClose
      >
        {selectedDoc ? (
          <div className="space-y-4 p-2">
            <Card size="small" bordered={false} className="bg-gray-50 rounded">
              <p>
                <strong>Loại văn bản:</strong>{" "}
                <Tag color="cyan">{getDocVariantName(selectedDoc.docVariant)}</Tag>
              </p>
              <p>
                <strong>Trích yếu văn bản:</strong>{" "}
                {getRepliedDocInfo(selectedDoc.repliedDoc?._id || selectedDoc.repliedDoc)}
              </p>
              <p>
                <strong>Số/Ký hiệu:</strong> {getDocCodeAndNum(selectedDoc)}
              </p>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card size="small" title="Thông tin trình ký">
                <p>
                  <strong>Người trình ký:</strong> {getUserName(selectedDoc.replyBy)}
                </p>
                {selectedDoc.representFor && selectedDoc.representFor.length > 0 && (
                  <>
                     <p className="mt-2">
                                          <strong>Đơn vị/Người nhận:</strong>
                                      </p>
                                      <ul className="list-disc pl-5 text-sm">
                                          {selectedDoc.intendedRecipient.map((recipientId) => (
                                              <li key={recipientId}>
                                                  {getUserName(recipientId)}
                                              </li>
                                          ))}
                                      </ul>
                  </>
                )}
              </Card>
              <Card size="small" title="Thời gian">
                <p>
                  <strong>Ngày trình ký:</strong>{" "}
                  {selectedDoc.replyAt ? dayjs(selectedDoc.replyAt).format("DD/MM/YYYY HH:mm") : "N/A"}
                </p>
                <p>
                  <strong>Ngày tạo phiếu:</strong>{" "}
                  {selectedDoc.createdAt ? dayjs(selectedDoc.createdAt).format("DD/MM/YYYY HH:mm") : "N/A"}
                </p>
                {selectedDoc.status === "approved" && selectedDoc.approvalTime && (
                  <p>
                    <strong>Ngày chấp nhận:</strong>{" "}
                    {dayjs(selectedDoc.approvalTime).format("DD/MM/YYYY HH:mm")}
                  </p>
                )}
                {selectedDoc.status === "rejected" && selectedDoc.rejectionTime && (
                  <p>
                    <strong>Ngày từ chối:</strong>{" "}
                    {dayjs(selectedDoc.rejectionTime).format("DD/MM/YYYY HH:mm")}
                  </p>
                )}
              </Card>
            </div>

            <Card size="small" title="Trích yếu (tóm tắt nội dung trình ký)">
              <p>{selectedDoc.shortDescription || "Không có"}</p>
            </Card>

            <Card size="small" title="Tệp đính kèm">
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
                selectedDoc.status === "approved"
                  ? "bg-green-50 border-green-300"
                  : selectedDoc.status === "rejected"
                  ? "bg-red-50 border-red-300"
                  : "bg-blue-50 border-blue-300"
              }`}
            >
              <p>
                <strong>Trạng thái:</strong>{" "}
                <Badge
                  color={
                    selectedDoc.status === "approved"
                      ? "green"
                      : selectedDoc.status === "rejected"
                      ? "red"
                      : "blue"
                  }
                  text={
                    selectedDoc.status === "approved"
                      ? "Đã chấp nhận"
                      : selectedDoc.status === "rejected"
                      ? "Đã từ chối"
                      : "Chờ chấp nhận"
                  }
                />
              </p>
              {selectedDoc.status === "rejected" && selectedDoc.rejectionReason && (
                <p className="mt-2 text-red-700">
                  <strong>Lý do từ chối:</strong> {selectedDoc.rejectionReason}
                </p>
              )}
            </Card>
          </div>
        ) : (
          <p>Không có dữ liệu để hiển thị.</p>
        )}
      </Modal>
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
    </div>
  );
};

export default RepliedDocList;