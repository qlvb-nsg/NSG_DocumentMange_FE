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
  Badge,
  Spin,
  Tooltip,
} from "antd";
import { EyeOutlined, EditOutlined, DeleteOutlined, CheckOutlined, CloseOutlined, SearchOutlined, ReloadOutlined } from "@ant-design/icons";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import moment from "moment";
import {
  fetchRepliedDocsByUserId,
  processRepliedDoc,
  getPendingRepliesListForRecipient,
  deleteRepliedDoc
} from "../../api/repliedDocApi";
import { getAllUsers } from "../../api/auth";
import { getAllDocVariants } from "../../api/docVariantApi";
import { getAllDocuments, getDocumentById } from "../../api/documentApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { useNotificationContext } from "../../context/NotificationContext.jsx";

const RepliedDocList = () => {
  const { refetchNotificationCounts } = useNotificationContext();
  const [allRepliedDocs, setAllRepliedDocs] = useState([]);
  // eslint-disable-next-line no-unused-vars
  const [filteredDocs, setFilteredDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [additionalDataLoading, setAdditionalDataLoading] = useState(false);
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
  const [departments, setDepartments] = useState([]);
  const [docVariants, setDocVariants] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isRejectModalVisible, setIsRejectModalVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [docToDelete, setDocToDelete] = useState(null);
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
    representFor: [],
  });
  const navigate = useNavigate();

  const isAdmin = () => userRole === "admin" || userRole === "manager";

  const fetchRepliedDocs = useCallback(async () => {
    if (!userRole || !userId) return;
    setLoading(true);
    try {
      const largePageSize = 9999;
      let response;
      if (isAdmin()) {
        response = await getPendingRepliesListForRecipient(userId, 1, largePageSize);
      } else {
        response = await fetchRepliedDocsByUserId(userId, 1, largePageSize);
      }
      const docs = response.data || [];
      setAllRepliedDocs(docs);
      setFilteredDocs(docs);
      setPagination((prev) => ({ ...prev, total: docs.length }));
    } catch (error) {
      console.error("Error fetching replied docs:", error);
      message.error("Không thể tải danh sách văn bản!");
      setAllRepliedDocs([]);
      setFilteredDocs([]);
      setPagination((prev) => ({ ...prev, total: 0 }));
    } finally {
      setLoading(false);
    }
  }, [userRole, userId]);

  const fetchAdditionalData = async () => {
    setAdditionalDataLoading(true);
    try {
      const [usersRes, docVariantsRes, documentsRes, departmentsRes] = await Promise.all([
        getAllUsers(),
        getAllDocVariants(),
        getAllDocuments(userId),
        getAllDepartments(),
      ]);
      setUsers(usersRes.users || []);
      setDocVariants(docVariantsRes || []);
      setDocuments(documentsRes.data || []);
      setDepartments(departmentsRes?.AllDepartment || []);
    } catch (error) {
      console.error("Error fetching additional data:", error);
      message.error("Không thể tải dữ liệu bổ sung!");
    } finally {
      setAdditionalDataLoading(false);
    }
  };

  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      try {
        const decodedToken = jwtDecode(token);
        setUserRole(decodedToken.role);
        setUserId(decodedToken.userId);
      } catch (error) {
        console.error("Invalid token:", error);
        message.error("Token không hợp lệ. Vui lòng đăng nhập lại.");
        // navigate("/login");
      }
    } else {
      message.info("Vui lòng đăng nhập.");
      // navigate("/login");
    }
  }, [navigate]);

  useEffect(() => {
    if (userRole && userId) {
      fetchRepliedDocs();
      fetchAdditionalData();
    }
  }, [userRole, userId, fetchRepliedDocs]);

  // Bổ sung: Tải các văn bản gốc bị thiếu theo ID để hiển thị "Số/Ký hiệu"
  useEffect(() => {
    if (!allRepliedDocs || allRepliedDocs.length === 0) return;
    const currentIds = new Set((documents || []).map((d) => d._id));
    const originalIds = Array.from(
      new Set(
        allRepliedDocs
          .map((rd) => (rd?.repliedDoc && typeof rd.repliedDoc === "object" ? rd.repliedDoc._id : rd?.repliedDoc))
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
  }, [allRepliedDocs, documents]);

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
      return doc?.shortDescription || `văn bản ${getDocCodeAndNum({ repliedDoc: docId })}`;
    },
    [getOriginalDocDetails, getDocCodeAndNum]
  );

  const getRepresentForNames = useCallback(
    (representFor) => {
      if (!representFor || !Array.isArray(representFor) || representFor.length === 0) {
        return "Không có";
      }
      return representFor
        .map((item) => {
          const { representForId, representForType } = item;
          if (representForType === "User") {
            const user = users.find((u) => u._id === representForId);
            return user ? user.name : "Không xác định";
          } else if (representForType === "Department") {
            const dept = departments.find((d) => d._id === representForId);
            return dept ? dept.departmentName : "Không xác định";
          }
          return "Không xác định";
        })
        .filter((name) => name !== "Không xác định")
        .join(", ") || "Không có";
    },
    [users, departments]
  );

  const filteredDocsComputed = useMemo(() => {
    let filtered = [...allRepliedDocs];

    if (filters.searchKeyword) {
      const lowerCaseSearch = filters.searchKeyword.toLowerCase();
      filtered = filtered.filter((doc) => {
        const replierName = getUserName(doc.replyBy);
        const originalDocInfo = getOriginalDocDetails(doc.repliedDoc?._id || doc.repliedDoc);
        const originalCodeNum = originalDocInfo
          ? `${originalDocInfo.docNum || ""}/${originalDocInfo.docCode || ""}`
          : "";
        return (
          doc.shortDescription?.toLowerCase().includes(lowerCaseSearch) ||
          replierName?.toLowerCase().includes(lowerCaseSearch) ||
          originalCodeNum.toLowerCase().includes(lowerCaseSearch)
        );
      });
    }

    if (filters.originalDocIdentifier) {
      const identifier = filters.originalDocIdentifier.trim();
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

    if (filters.replyShortDescription) {
      const lowerDesc = filters.replyShortDescription.toLowerCase();
      filtered = filtered.filter((doc) =>
        doc.shortDescription?.toLowerCase().includes(lowerDesc)
      );
    }

    if (filters.replyAtRange[0] && filters.replyAtRange[1]) {
      const startReply = moment(filters.replyAtRange[0]).startOf("day");
      const endReply = moment(filters.replyAtRange[1]).endOf("day");
      filtered = filtered.filter((doc) =>
        doc.replyAt && moment(doc.replyAt).isBetween(startReply, endReply, "day", "[]")
      );
    }

    if (filters.processedAtRange[0] && filters.processedAtRange[1]) {
      const startProcessed = moment(filters.processedAtRange[0]).startOf("day");
      const endProcessed = moment(filters.processedAtRange[1]).endOf("day");
      filtered = filtered.filter((doc) => {
        const processedTime =
          doc.status === "approved"
            ? doc.approvalTime
            : doc.status === "rejected"
            ? doc.rejectionTime
            : null;
        return (
          processedTime &&
          moment(processedTime).isBetween(startProcessed, endProcessed, "day", "[]")
        );
      });
    }

    if (filters.originalDocYear) {
      const filterYearNum = Number(filters.originalDocYear);
      filtered = filtered.filter((doc) => {
        const originalDoc = getOriginalDocDetails(doc.repliedDoc?._id || doc.repliedDoc);
        return Number(originalDoc?.year) === filterYearNum;
      });
    }

    if (filters.originalDocVariant) {
      filtered = filtered.filter((doc) => {
        const docVariantId = typeof doc.docVariant === "string" ? doc.docVariant : doc.docVariant?._id;
        return docVariantId === filters.originalDocVariant;
      });
    }

    if (filters.status) {
      filtered = filtered.filter((doc) => doc.status === filters.status);
    }

    if (filters.replyBy) {
      filtered = filtered.filter((doc) => {
        const replyById = typeof doc.replyBy === "string" ? doc.replyBy : doc.replyBy?._id;
        return replyById === filters.replyBy;
      });
    }

    if (filters.representFor && filters.representFor.length > 0) {
      filtered = filtered.filter((doc) => {
        if (!doc.representFor || !Array.isArray(doc.representFor)) return false;
        return filters.representFor.some((filterItem) => {
          const [type, id] = filterItem.split("|");
          return doc.representFor.some(
            (rep) => rep.representForType === type && rep.representForId === id
          );
        });
      });
    }

    setFilteredDocs(filtered);
    setPagination((prev) => ({ ...prev, total: filtered.length }));
    return filtered;
  }, [allRepliedDocs, filters, getUserName, getOriginalDocDetails]);

  const filteredAndPaginatedDocs = filteredDocsComputed.slice(
    (pagination.current - 1) * pagination.pageSize,
    pagination.current * pagination.pageSize
  );

  const handleApprove = async (repliedDocId) => {
    setLoading(true);
    try {
      await processRepliedDoc(repliedDocId, "approve");
      message.success("Đã phê duyệt văn bản thành công!");
      refetchNotificationCounts();
      fetchRepliedDocs();
    } catch (error) {
      message.error(error.message || "Lỗi khi phê duyệt văn bản!");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRejectModal = (repliedDocId) => {
    setSelectedDoc(allRepliedDocs.find((doc) => doc._id === repliedDocId));
    setIsRejectModalVisible(true);
  };

  const handleOpenDeleteModal = (e, repliedDocId) => {
    e.stopPropagation(); // Ngăn sự kiện lan tỏa lên phần tử cha (không mở chi tiết)
    setDocToDelete(repliedDocId);
    setIsDeleteModalVisible(true);
  };

  const handleDelete = async () => {
    try {
      await deleteRepliedDoc(docToDelete, userId);
      message.success("Đã xóa văn bản thành công!");
      setIsDeleteModalVisible(false);
      fetchRepliedDocs();
    } catch (error) {
      message.error(error.message || "Lỗi khi xóa văn bản!");
    }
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
      fetchRepliedDocs();
    } catch (error) {
      message.error(error.message || "Lỗi khi từ chối văn bản!");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = (record) => {
    setSelectedDoc(record);
    setIsModalVisible(true);
  };

  const handleTableChange = (paginationConfig, filtersFromTable) => {
    const isFiltering = Boolean(
      (filtersFromTable.replyBy && filtersFromTable.replyBy.length) ||
      (filtersFromTable.representFor && filtersFromTable.representFor.length) ||
      (filtersFromTable.docVariant && filtersFromTable.docVariant.length) ||
      (filtersFromTable.status && filtersFromTable.status.length)
    );

    const nextCurrent = isFiltering ? 1 : (paginationConfig.current || 1);
    const nextPageSize = paginationConfig.pageSize || pagination.pageSize;

    setPagination((prev) => ({
      ...prev,
      current: nextCurrent,
      pageSize: nextPageSize,
    }));

    setFilters((prev) => ({
      ...prev,
      replyBy: filtersFromTable.replyBy ? filtersFromTable.replyBy[0] : null,
      representFor: filtersFromTable.representFor || [],
      originalDocVariant: filtersFromTable.docVariant ? filtersFromTable.docVariant[0] : null,
      status: filtersFromTable.status ? filtersFromTable.status[0] : null,
    }));
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, current: 1 }));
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
      representFor: [],
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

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
              width: 150,
              filters: users.map((user) => ({
                text: user.name,
                value: user._id,
              })),
              // filterMultiple: false,
              filteredValue: filters.replyBy ? [filters.replyBy] : null,
            },
          ]
        : [
            {
              title: "Đơn vị / Người nhận",
              dataIndex: "intendedRecipient",
              key: "intendedRecipient",
              render: (intendedRecipient) => {
                if (!Array.isArray(intendedRecipient) || intendedRecipient.length === 0) {
                  return "Không có";
                }
                return intendedRecipient
                  .map((recipient) => {
                    const userId =
                      typeof recipient === "object" && recipient !== null ? recipient._id : recipient;
                    return getUserName(userId);
                  })
                  .filter((name) => name && name !== "N/A" && !name.startsWith("ID:"))
                  .join(", ") || "Không có";
              },
              width: 150,
            },
          ]),
      {
        title: "Loại văn bản",
        dataIndex: "docVariant",
        key: "docVariant",
        render: (docVariant) => (
          <Tag color="cyan">
            {additionalDataLoading ? "Đang tải loại văn bản..." : getDocVariantName(docVariant) || "Không có dữ liệu"}
          </Tag>
        ),
        width: 150,
        filters: docVariants.map((variant) => ({
          text: variant.docVariantName,
          value: variant._id,
        })),
        filterMultiple: false,
        filteredValue: filters.originalDocVariant ? [filters.originalDocVariant] : null,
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
                  {moment(time).format("DD/MM/YYYY HH:mm")}
                </div>
              )}
            </div>
          );
        },
        filters: [
          { text: "Chờ chấp nhận", value: "pending" },
          { text: "Đã chấp nhận", value: "approved" },
          { text: "Đã từ chối", value: "rejected" },
        ],
        filterMultiple: false,
        filteredValue: filters.status ? [filters.status] : null,
      },
      {
        title: "Tệp đính kèm",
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
        width: 200,
      },
      {
        title: "Thao tác",
        key: "action",
        width: 100,
        fixed: "right",
        render: (text, record) => (
          <div className="flex flex-col gap-2">
            <Tooltip title="Xem chi tiết">
              <Button
                size="small"
                type="primary"
                icon={<EyeOutlined />}
                onClick={() => handleViewDetail(record)}
                className="rounded-md text-xs"
              >
                <span className="hidden sm:inline text-xs">Xem chi tiết</span>
              </Button>
            </Tooltip>
            {userRole === "staff" && record.replyBy === userId && record.status !== "approved" && (
              <>
                <Tooltip title="Cập nhật lại">
                  <Button
                    size="small"
                    icon={<EditOutlined />}
                    className="bg-yellow-500 hover:bg-yellow-600 text-white border-yellow-500 rounded-md text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/repliedDocs/edit/${record._id}`);
                    }}
                  >
                    <span className="hidden sm:inline text-xs">Cập nhật lại</span>
                  </Button>
                </Tooltip>
                <Tooltip title="Xóa văn bản">
                  <Button
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    className="rounded-md text-xs"
                    onClick={(e) => handleOpenDeleteModal(e, record._id)}
                  >
                    <span className="hidden sm:inline text-xs">Xóa</span>
                  </Button>
                </Tooltip>
              </>
            )}
            {(userRole === "manager" || userRole === "admin") && record.status === "pending" && (
              <>
                <Tooltip title="Chấp nhận">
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
                    <span className="hidden sm:inline text-xs">Chấp nhận</span>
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
      userRole,
      userId,
      pagination.current,
      pagination.pageSize,
      loading,
      selectedDoc,
      users,
      departments,
      docVariants,
      getUserName,
      getDocCodeAndNum,
      navigate,
      handleViewDetail,
      handleApprove,
      handleOpenRejectModal,
      getRepresentForNames,
      getOriginalDocDetails,
      getDocVariantName,
      additionalDataLoading,
      handleDelete,
      handleOpenDeleteModal,
    ]
  );

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-4 md:mb-6">
        Danh sách văn bản trình ký
      </h2>

      <Card className="mb-4 md:mb-6 p-3 md:p-4 shadow-sm rounded-lg border border-gray-200">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 items-end">
          <Input
            placeholder="Tìm từ khóa chung..."
            value={filters.searchKeyword}
            onChange={(e) => handleFilterChange("searchKeyword", e.target.value)}
            className="w-full rounded-md"
            allowClear
          />
          <Input
            placeholder="Số/Ký hiệu (VD: 63/KH-NSG)"
            value={filters.originalDocIdentifier}
            onChange={(e) => handleFilterChange("originalDocIdentifier", e.target.value)}
            className="w-full rounded-md"
            allowClear
          />
          <Input
            placeholder="Trích yếu trả lời"
            value={filters.replyShortDescription}
            onChange={(e) => handleFilterChange("replyShortDescription", e.target.value)}
            className="w-full rounded-md"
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
            className="w-full rounded-md"
            format="DD/MM/YYYY"
            allowClear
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
            className="w-full rounded-md"
            format="DD/MM/YYYY"
            allowClear
          />
          <InputNumber
            placeholder="Năm văn bản (VD: 2025)"
            value={filters.originalDocYear}
            onChange={(value) => handleFilterChange("originalDocYear", value)}
            className="w-full rounded-md"
            min={1900}
            max={moment().year() + 5}
            controls={false}
            style={{ width: "100%" }}
          />
          <div className="flex gap-2 col-span-full  justify-end">
            <Tooltip title="Lọc dữ liệu">
              <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch} className="rounded-md">
                <span className="hidden sm:inline">Lọc</span>
              </Button>
            </Tooltip>
            <Tooltip title="Đặt lại bộ lọc">
              <Button type="default" icon={<ReloadOutlined />} onClick={handleResetFilters} className="rounded-md">
                <span className="hidden sm:inline">Đặt lại</span>
              </Button>
            </Tooltip>
          </div>
        </div>
      </Card>

      <Spin spinning={loading || additionalDataLoading} size="large" tip="Đang tải dữ liệu...">
        <Table
          columns={columns}
          dataSource={filteredAndPaginatedDocs}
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
        title={<span className="text-xl md:text-2xl font-bold text-gray-800">📄 Chi tiết văn bản trình ký</span>}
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
                  {additionalDataLoading ? "Đang tải loại văn bản..." : getDocVariantName(selectedDoc.docVariant) || "Không có dữ liệu"}
                </Tag>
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
              <Card size="small" className="border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin trình ký</h3>
                <p>
                  <strong>Người trình ký:</strong> {getUserName(selectedDoc.replyBy)}
                </p>
                {selectedDoc.intendedRecipient && selectedDoc.intendedRecipient.length > 0 && (
                  <p>
                    <strong>Đơn vị/Người nhận:</strong>{" "}
                    {selectedDoc.intendedRecipient
                      .map((recipientId) => getUserName(recipientId))
                      .join(", ") || "Không có"}
                  </p>
                )}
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
                {selectedDoc.status === "approved" && selectedDoc.approvalTime && (
                  <p>
                    <strong>Ngày chấp nhận:</strong>{" "}
                    {moment(selectedDoc.approvalTime).format("DD/MM/YYYY HH:mm")}
                  </p>
                )}
                {selectedDoc.status === "rejected" && selectedDoc.rejectionTime && (
                  <p>
                    <strong>Ngày từ chối:</strong>{" "}
                    {moment(selectedDoc.rejectionTime).format("DD/MM/YYYY HH:mm")}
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
        onCancel={() => setIsRejectModalVisible(false)}
        okText="Xác nhận từ chối"
        cancelText="Hủy bỏ"
        confirmLoading={loading}
        okButtonProps={{ danger: true }}
        className="rounded-lg"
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

      <Modal
        title={<span className="text-lg font-bold text-gray-800">Xác nhận xóa văn bản</span>}
        open={isDeleteModalVisible}
        onOk={handleDelete}
        onCancel={() => setIsDeleteModalVisible(false)}
        okText="Xác nhận xóa"
        cancelText="Hủy bỏ"
        okButtonProps={{ danger: true }}
        className="rounded-lg"
        destroyOnClose
      >
        <p>Bạn có chắc chắn muốn xóa văn bản này không?</p>
        <p>Thao tác này không thể hoàn tác.</p>
      </Modal>
    </div>
  );
};

export default RepliedDocList;