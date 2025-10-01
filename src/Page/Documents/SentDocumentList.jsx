/* eslint-disable no-unused-vars */
import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  Spin,
  message,
  Modal,
  Card,
  Tag,
  Button,
  Popconfirm,
  Select,
  DatePicker,
  Input,
  InputNumber,
  Tooltip,
} from "antd";
import { EyeOutlined, EditOutlined, DeleteOutlined, SearchOutlined, ReloadOutlined } from "@ant-design/icons";
import {
  getAllDocuments as getAllDocumentsApi,
  deleteDocument as deleteDocumentApi,
} from "../../api/documentApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import { getAllDocVariants } from "../../api/docVariantApi";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { getAllUnits } from "../../api/unitApi.js";
import { useNotificationContext } from "../../context/NotificationContext.jsx";

dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault("Asia/Ho_Chi_Minh");

const { RangePicker } = DatePicker;
const { Option } = Select;
const dateFormat = "DD/MM/YYYY";

const SentDocumentList = () => {
  const { refetchNotificationCounts } = useNotificationContext();
  const [documents, setDocuments] = useState([]);
  const [filteredDocuments, setFilteredDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
    pageSizeOptions: [10, 20, 50, 100],
  });
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [units, setUnits] = useState([]);
  const [filterType, setFilterType] = useState("all");
  const [docVariants, setDocVariants] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isNoteModalVisible, setIsNoteModalVisible] = useState(false);
  const [isPrincipalIdeaModalVisible, setIsPrincipalIdeaModalVisible] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    docIdentifier: "",
    shortDescription: "",
    recipients: [],
    deadlineRange: [null, null],
    createAtRange: [null, null],
    unit: null,
    urgency: null,
    year: null,
    docVariant: null,
  });

  const fetchDocuments = useCallback(async (page = 1, pageSize = pagination.pageSize) => {
    setLoading(true);
    try {
      const accessToken = Cookies.get("accessToken");
      if (!accessToken) {
        message.error("Không tìm thấy accessToken!");
        return;
      }

      let currentUserId = userId;
      let currentUserRole = userRole;
      if (!currentUserId || !currentUserRole) {
        const decodedToken = jwtDecode(accessToken);
        currentUserId = decodedToken?.userId;
        currentUserRole = decodedToken?.role;
        setUserId(currentUserId);
        setUserRole(currentUserRole);
      }

      if (!currentUserId) {
        message.error("Không tìm thấy userId trong token!");
        return;
      }

      const response = await getAllDocumentsApi(currentUserId, 1, 9999, filters);
      if (response && response.success) {
        const allDocs = (response.data || []).map((doc) => ({
          ...doc,
          files: Array.isArray(doc.files) ? doc.files : [],
        }));
        setDocuments(allDocs);
        setFilteredDocuments(allDocs);
        setPagination((prev) => ({
          ...prev,
          total: response.totalDocuments || 0,
          current: page,
          pageSize: pageSize,
        }));
      } else {
        message.error(response?.message || "Không thể lấy dữ liệu tài liệu");
        setDocuments([]);
        setFilteredDocuments([]);
      }
    } catch (error) {
      message.error("Lỗi khi lấy dữ liệu tài liệu: " + error.message);
      setDocuments([]);
      setFilteredDocuments([]);
    } finally {
      setLoading(false);
    }
  }, [userId, userRole, pagination.pageSize, filters]);

  const applyFilters = useCallback(() => {
    let filtered = [...documents];

    if (
      filters.docIdentifier ||
      filters.shortDescription ||
      filters.recipients.length > 0 ||
      (filters.deadlineRange[0] && filters.deadlineRange[1]) ||
      (filters.createAtRange[0] && filters.createAtRange[1]) ||
      filters.unit ||
      filters.urgency ||
      filters.year ||
      filters.docVariant
    ) {
      if (filters.docIdentifier) {
        const identifier = filters.docIdentifier.trim();
        const parts = identifier.split("/").map((s) => s.trim());
        const numPart = parts[0];
        const codePart = parts.length > 1 ? parts[1] : null;

        filtered = filtered.filter((doc) => {
          let docNumMatch = true;
          let docCodeMatch = true;

          if (numPart) {
            docNumMatch = doc.docNum?.toString().startsWith(numPart);
          } else if (identifier.startsWith("/")) {
            docNumMatch = !doc.docNum;
          }

          if (codePart !== null || (identifier.startsWith("/") && !numPart)) {
            docCodeMatch = doc.docCode?.toLowerCase().includes((codePart || "").toLowerCase());
          }

          if (identifier.includes("/")) {
            return docNumMatch && docCodeMatch;
          } else {
            return docNumMatch;
          }
        });
      }
      if (filters.shortDescription) {
        filtered = filtered.filter((doc) =>
          doc.shortDescription?.toLowerCase().includes(filters.shortDescription.toLowerCase())
        );
      }
      if (filters.recipients.length > 0) {
        filtered = filtered.filter((doc) =>
          doc.assignedToUsers?.some((assign) =>
            filters.recipients.includes(assign.userId?._id || assign.userId)
          )
        );
      }
      if (filters.deadlineRange[0] && filters.deadlineRange[1]) {
        const startDeadline = dayjs(filters.deadlineRange[0]).startOf("day");
        const endDeadline = dayjs(filters.deadlineRange[1]).endOf("day");
        filtered = filtered.filter((doc) => {
          const deadline = doc.deadlineDay ? dayjs(doc.deadlineDay) : null;
          return (
            deadline &&
            deadline.isValid() &&
            !deadline.isBefore(startDeadline) &&
            !deadline.isAfter(endDeadline)
          );
        });
      }
      if (filters.createAtRange[0] && filters.createAtRange[1]) {
        const startCreateAt = dayjs(filters.createAtRange[0]).startOf("day");
        const endCreateAt = dayjs(filters.createAtRange[1]).endOf("day");
        filtered = filtered.filter((doc) => {
          const createAt = doc.createAt ? dayjs(doc.createAt) : null;
          return (
            createAt &&
            createAt.isValid() &&
            !createAt.isBefore(startCreateAt) &&
            !createAt.isAfter(endCreateAt)
          );
        });
      }
      if (filters.unit) {
        filtered = filtered.filter((doc) => doc.unit?._id === filters.unit);
      }
      if (filters.urgency) {
        filtered = filtered.filter((doc) => doc.urgency === filters.urgency);
      }
      if (filters.year) {
        filtered = filtered.filter((doc) => {
          return (
            doc.year !== null &&
            doc.year !== undefined &&
            Number(doc.year) === Number(filters.year)
          );
        });
      }
      if (filters.docVariant) {
        filtered = filtered.filter((doc) =>
          doc.docVariant?._id
            ? doc.docVariant._id === filters.docVariant
            : doc.docVariant === filters.docVariant
        );
      }
    }

    if (filterType !== "all") {
      filtered = filtered.filter((doc) => doc.docType === filterType);
    }

    return filtered;
  }, [documents, filters, filterType]);

  // Server-side pagination - không cần client-side filtering
  // const filteredDocs = useMemo(() => {
  //   return applyFilters();
  // }, [applyFilters]);

  // useEffect(() => {
  //   setFilteredDocuments(filteredDocs);
  //   setPagination((prev) => ({ ...prev, total: filteredDocs.length }));
  // }, [filteredDocs]);

  // Server-side pagination - không cần client-side slicing

  useEffect(() => {
    const accessToken = Cookies.get("accessToken");
    if (accessToken) {
      try {
        const decodedToken = jwtDecode(accessToken);
        setUserId(decodedToken?.userId);
        setUserRole(decodedToken.role);
      } catch (error) {
        console.error("Error decoding token:", error);
        message.error("Token không hợp lệ!");
      }
    }
    fetchUsers();
    fetchDepartments();
    fetchUnits();
    fetchDocVariants();
  }, []);

  useEffect(() => {
    if (userId) {
      fetchDocuments(1, pagination.pageSize);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, pagination.pageSize]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    // Client-side filtering
    const filtered = applyFilters();
    setFilteredDocuments(filtered);
    setPagination((prev) => ({ ...prev, total: filtered.length, current: 1 }));
  };

  const handleTableChange = (paginationConfig, filtersFromTable) => {
    const nextPage = paginationConfig.current || 1;
    const nextPageSize = paginationConfig.pageSize || pagination.pageSize;

    // Update filters for table filters (urgency, docType)
    const newFilters = {
      ...filters,
      urgency: filtersFromTable.urgency ? filtersFromTable.urgency[0] : null,
    };
    const newFilterType = filtersFromTable.docType ? filtersFromTable.docType[0] : "all";

    setFilters(newFilters);
    setFilterType(newFilterType);

    // Apply client-side filtering with new filters
    let filtered = [...documents];

    // Apply urgency filter
    if (newFilters.urgency) {
      filtered = filtered.filter((doc) => doc.urgency === newFilters.urgency);
    }

    // Apply docType filter
    if (newFilterType !== "all") {
      filtered = filtered.filter((doc) => doc.docType === newFilterType);
    }

    setFilteredDocuments(filtered);
    setPagination((prev) => ({ 
      ...prev, 
      current: nextPage, 
      pageSize: nextPageSize,
      total: filtered.length 
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      docIdentifier: "",
      shortDescription: "",
      recipients: [],
      deadlineRange: [null, null],
      createAtRange: [null, null],
      unit: null,
      urgency: null,
      year: null,
      docVariant: null,
    });
    setFilterType("all");
    // Reset to original dataset
    setFilteredDocuments(documents);
    setPagination((prev) => ({ ...prev, total: documents.length, current: 1 }));
  };

  const fetchUsers = async () => {
    try {
      const response = await getAllUsers();
      setUsers(response.users || []);
    } catch (error) {
      message.error("Lỗi khi tải danh sách người dùng!");
      console.error("Error fetching users:", error);
    }
  };

  const fetchDepartments = async () => {
    try {
      const result = await getAllDepartments();
      setDepartments(result.AllDepartment || []);
    } catch (error) {
      message.error("Lỗi khi lấy dữ liệu Đơn vị");
      console.error("Error fetching departments:", error);
    }
  };

  const fetchUnits = async () => {
    try {
      const result = await getAllUnits();
      setUnits(result || []);
    } catch (error) {
      message.error("Lỗi khi tải danh sách cơ quan ban hành!");
      console.error("Error fetching units:", error);
    }
  };

  const fetchDocVariants = async () => {
    try {
      const result = await getAllDocVariants();
      setDocVariants(result || []);
    } catch (error) {
      message.error("Lỗi khi tải danh sách loại văn bản!");
      console.error("Error fetching doc variants:", error);
    }
  };

  const findExecutorName = useCallback(
    (executorId) => {
      if (!executorId) return "Không xác định";
      const user = users.find((user) => user._id === executorId);
      if (user) return user.name;
      const department = departments.find((dept) => dept._id === executorId);
      if (department) return department.departmentName;
      return "Không xác định";
    },
    [users, departments]
  );

  const handleRowClick = (record) => {
    try {
      setSelectedDocument(record);
      setIsModalVisible(true);
    } catch (error) {
      console.error("Error opening document details:", error);
      message.error("Không thể hiển thị chi tiết văn bản.");
    }
  };

  const handleEdit = (documentId) => {
    navigate(`/documents/edit/${documentId}`);
  };

  const handleDelete = async (documentId) => {
    try {
      const response = await deleteDocumentApi(documentId, userId);
      if (response.success) {
        message.success("Xóa văn bản thành công!");
        const updatedDocs = documents.filter((doc) => doc._id !== documentId);
        setDocuments(updatedDocs);
        setFilteredDocuments(updatedDocs);
        setPagination((prev) => ({ ...prev, total: updatedDocs.length }));
        refetchNotificationCounts();
      } else {
        message.error(response.message || "Xóa văn bản thất bại!");
      }
    } catch (error) {
      message.error("Lỗi khi xóa văn bản: " + (error.response?.data?.message || error.message));
      console.error("Error deleting document:", error);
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
      render: (text, record, index) => (pagination.current - 1) * pagination.pageSize + index + 1,
      width: 60,
    },
    {
      title: "Số lượng phát hành",
      dataIndex: "numOfPages",
      key: "numOfPages",
      render: (numOfPages) => numOfPages || "N/A",
      width: 80,
    },
    ...(userRole !== "staff"
      ? [
        {
          title: "Kiểu văn bản",
          dataIndex: "docType",
          key: "docType",
          render: (docType) => (
            <Tag color={docType === "sent" ? "green" : "purple"}>
              {docType === "sent" ? "Văn bản đi" : "Văn bản đến"}
            </Tag>
          ),
          filters: [
            { text: "Văn bản đi", value: "sent" },
            { text: "Văn bản đến", value: "received" },
          ],
          filteredValue: filterType !== "all" ? [filterType] : null,
          filterMultiple: false, // Chỉ chọn một giá trị
          width: 120,
        },
      ]
      : []),
    {
      title: "Cơ quan ban hành",
      dataIndex: ["unit", "unitName"],
      key: "unit",
      render: (unitName) => unitName || "Trường",
      width: 150,
    },
    {
      title: "Thông tin văn bản",
      dataIndex: "title",
      key: "info",
      render: (title, record) => {
        const filteredAssignedToUsers = record.assignedToUsers?.filter((assignment) => assignment.onTime !== null) || [];
        const filteredExecutors = record.executors?.filter((executor) => executor.onTime !== null) || [];
        return (
          <div className="space-y-1 text-sm">
            {title && <strong className="text-base text-blue-700 block mb-1">{title}</strong>}
            <p className="text-gray-700">
              Số ký hiệu:{" "}
              <span className="font-semibold text-blue-600">
                {record.docNum || "N/A"}/{record.docCode || "N/A"}
              </span>
            </p>
            <p className="text-gray-700">
              Ngày văn bản:{" "}
              <span className="font-semibold">
                {record.createAt ? dayjs(record.createAt).format("DD/MM/YYYY") : "N/A"}
              </span>
            </p>
            <p className="text-gray-700">
              Ngày ban hành:{" "}
              <span className="font-semibold">
                {record.createdAt ? dayjs(record.createdAt).format("DD/MM/YYYY") : "N/A"}
              </span>
            </p>
            <p className="text-gray-700">
              Ngày hạn xử lý:{" "}
              <span className={`${!record.deadlineDay
                      ? " text-gray-500 font-bold"
                      : dayjs(record.deadlineDay).isBefore(dayjs(), 'day')
                        ? " text-red-500 font-bold"
                        : dayjs(record.deadlineDay).isSame(dayjs(), 'day')
                          ?  "text-blue-500 font-bold "
                          : "text-green-500 font-bold"
                    } `}>
                {record.deadlineDay ? dayjs(record.deadlineDay).format("DD/MM/YYYY") : "Không có"}
              </span>
            </p>
            <p className="text-gray-700">
              Trích yếu:
              <span
                className="text-blue-500 hover:underline cursor-pointer font-semibold ml-1"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedDocument(record);
                  Modal.info({
                    title: "Trích yếu",
                    content: <p className="whitespace-pre-wrap">{record.shortDescription || "Không có"}</p>,
                    okText: "Đóng",
                    centered: true,
                  });
                }}
              >
                {truncateText(record.shortDescription)}
              </span>
            </p>
            {record.principalIdea && (
              <p className="text-gray-700">
                Bút phê:
                <span
                  className="text-blue-500 hover:underline cursor-pointer font-semibold ml-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedDocument(record);
                    setIsPrincipalIdeaModalVisible(true);
                  }}
                >
                  {truncateText(record.principalIdea)}
                </span>
              </p>
            )}
            <p className="text-gray-700">
              Người gửi: <span className="font-semibold">{record.sentBy?.name || "Không rõ"}</span>
            </p>
            <p className="text-gray-700">
              Người chủ trì:{" "}
              <span className="font-semibold">
                {filteredAssignedToUsers.length > 0
                  ? filteredAssignedToUsers
                    .map((assign) => findExecutorName(assign.userId?._id || assign.userId))
                    .join(", ") || "N/A"
                  : "N/A"}
              </span>
            </p>
            <p className="text-gray-700">
              Người nhận:{" "}
              <span className="font-semibold">
                {filteredExecutors.length > 0
                  ? filteredExecutors
                    .map((exec) => findExecutorName(exec.executorId))
                    .join(", ") || "N/A"
                  : "N/A"}
              </span>
            </p>
            {record.note && (
              <p className="text-gray-700">
                Ghi chú:
                <span
                  className="text-blue-500 hover:underline cursor-pointer font-semibold ml-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedDocument(record);
                    setIsNoteModalVisible(true);
                  }}
                >
                  {truncateText(record.note)}
                </span>
              </p>
            )}
          </div>
        );
      },
      width: 300,
    },
    {
      title: "Loại văn bản",
      dataIndex: ["docVariant", "docVariantName"],
      key: "docVariant",
      render: (docVariantName) => (docVariantName ? <Tag color="cyan">{docVariantName}</Tag> : "N/A"),
      width: 150,
    },
  
    {
      title: "Độ khẩn",
      dataIndex: "urgency",
      key: "urgency",
      render: (urgency) => {
        const urgencyMap = {
          normal: { color: "blue", label: "Bình thường" },
          high: { color: "orange", label: "Khẩn" },
          immediately: { color: "red", label: "Hỏa tốc" },
        };
        const { color, label } = urgencyMap[urgency] || { color: "default", label: "Không" };
        return <Tag color={color}>{label}</Tag>;
      },
      filters: [
        { text: "Bình thường", value: "normal" },
        { text: "Khẩn", value: "high" },
        { text: "Hỏa tốc", value: "immediately" },
      ],
      filteredValue: filters.urgency ? [filters.urgency] : null,
      filterMultiple: false, // Chỉ chọn một giá trị
      width: 120,
    },
    {
      title: "Tệp đính kèm",
      dataIndex: "files",
      key: "files",
      render: (files) =>
        files && files.length > 0 ? (
          <ul className="list-none p-0 m-0 space-y-1">
            {files.map((file) => (
              <li key={file.fileId}>
                <a
                  href={`https://drive.google.com/file/d/${file.fileId}/view?usp=sharing`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm break-all"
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
      fixed: "right",
      render: (text, record) => {
        const currentUserId = userId;
        if (!currentUserId) return null;

        const isSender = (typeof record.sentBy === "object" ? record.sentBy?._id : record.sentBy) === currentUserId;
        const canEditDelete = userRole === "admin" || (isSender && userRole !== "staff");

        return (
          <div className="flex flex-col gap-2">
            <Tooltip title="Xem chi tiết">
              <Button
                type="primary"
                size="small"
                icon={<EyeOutlined />}
                onClick={(e) => {
                  e.stopPropagation();
                  handleRowClick(record);
                }}
                className="w-full rounded-md text-xs"
              >
                <span className="hidden sm:inline text-xs">Xem chi tiết</span>
              </Button>
            </Tooltip>
            {canEditDelete && (
              <Tooltip title="Cập nhật văn bản">
                <Button
                  type="default"
                  size="small"
                  icon={<EditOutlined />}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(record._id);
                  }}
                  className="w-full rounded-md border-blue-500 text-blue-500 hover:bg-blue-50 text-xs"
                >
                  <span className="hidden sm:inline text-xs">Cập nhật</span>
                </Button>
              </Tooltip>
            )}
            {canEditDelete && (
              <Popconfirm
                title="Bạn chắc chắn muốn xóa?"
                onConfirm={(e) => {
                  e.stopPropagation();
                  handleDelete(record._id);
                }}
                onCancel={(e) => e?.stopPropagation?.()}
                okText="Xóa"
                cancelText="Hủy"
                okButtonProps={{ danger: true, size: "small" }}
                cancelButtonProps={{ size: "small" }}
              >
                <Tooltip title="Xóa văn bản">
                  <Button
                    type="default"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full rounded-md text-xs"
                  >
                    <span className="hidden sm:inline text-xs">Xóa</span>
                  </Button>
                </Tooltip>
              </Popconfirm>
            )}
          </div>
        );
      },
      width: 100,
    },
  ];

  const disabledDate = (current) => {
    return current && (current < dayjs("1900-01-01") || current > dayjs().add(1, "year"));
  };

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-4 md:mb-6">Danh sách văn bản</h2>

      <Card className="mb-4 md:mb-6 p-3 md:p-4 shadow-sm rounded-lg border border-gray-200">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3 md:gap-4 items-end">
          <Input
            placeholder="Số/Ký hiệu (VD: 63/KH-NSG)"
            value={filters.docIdentifier}
            onChange={(e) => handleFilterChange("docIdentifier", e.target.value)}
            className="w-full rounded-md"
            allowClear
          />
          <Input
            placeholder="Trích yếu (từ khóa)"
            value={filters.shortDescription}
            onChange={(e) => handleFilterChange("shortDescription", e.target.value)}
            className="w-full rounded-md"
            allowClear
          />
          <Select
            placeholder="Đơn vị/Người nhận"
            value={filters.recipients}
            onChange={(value) => handleFilterChange("recipients", value)}
            mode="multiple"
            allowClear
            className="w-full"
            maxTagCount="responsive"
            showSearch
            filterOption={(input, option) =>
              (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
            }
          >
            {users.map((user) => (
              <Option key={user._id} value={user._id}>
                {user.name}
              </Option>
            ))}
            {departments.map((dept) => (
              <Option key={dept._id} value={dept._id}>
                {dept.departmentName}
              </Option>
            ))}
          </Select>
          <RangePicker
            placeholder={["Ngày văn bản từ", "đến"]}
            value={
              filters.createAtRange[0] && filters.createAtRange[1]
                ? [dayjs(filters.createAtRange[0]), dayjs(filters.createAtRange[1])]
                : null
            }
            onChange={(dates) =>
              handleFilterChange(
                "createAtRange",
                dates ? [dates[0]?.format("YYYY-MM-DD"), dates[1]?.format("YYYY-MM-DD")] : [null, null]
              )
            }
            className="w-full rounded-md"
            format={dateFormat}
            allowClear
            disabledDate={disabledDate}
          />
          <RangePicker
            placeholder={["Ngày hạn xử lý từ", "đến"]}
            value={
              filters.deadlineRange[0] && filters.deadlineRange[1]
                ? [dayjs(filters.deadlineRange[0]), dayjs(filters.deadlineRange[1])]
                : null
            }
            onChange={(dates) =>
              handleFilterChange(
                "deadlineRange",
                dates ? [dates[0]?.format("YYYY-MM-DD"), dates[1]?.format("YYYY-MM-DD")] : [null, null]
              )
            }
            className="w-full rounded-md"
            format={dateFormat}
            allowClear
            disabledDate={disabledDate}
          />
          <InputNumber
            placeholder="Năm VB (VD: 2025)"
            value={filters.year}
            onChange={(value) => handleFilterChange("year", value)}
            className="w-full rounded-md"
            min={1900}
            max={dayjs().year() + 100}
            controls={false}
            style={{ width: "100%" }}
          />
          <Select
            placeholder="Loại văn bản"
            value={filters.docVariant}
            onChange={(value) => handleFilterChange("docVariant", value)}
            allowClear
            className="w-full"
            showSearch
            filterOption={(input, option) =>
              (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
            }
          >
            {docVariants.map((variant) => (
              <Option key={variant._id} value={variant._id}>
                {variant.docVariantName}
              </Option>
            ))}
          </Select>
          <div className="flex gap-2 col-span-full sm:col-span-1 justify-end">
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

      <Spin spinning={loading} size="large" tip="Đang tải dữ liệu...">
        <Table
          columns={columns}
          dataSource={filteredDocuments}
          rowKey="_id"
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} của ${total} tài liệu`,
          }}
          onChange={handleTableChange}
          scroll={{ x: "max-content" }}
          className="shadow-md rounded-lg overflow-hidden border border-gray-200"
          rowClassName="cursor-pointer hover:bg-gray-50 transition-colors duration-150"
          onRow={(record) => ({
            onClick: () => handleRowClick(record),
          })}
        />
      </Spin>

      <Modal
        title={<span className="text-xl md:text-2xl font-bold text-gray-800">📄 Chi tiết văn bản</span>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={900}
        className="rounded-lg"
        destroyOnClose
      >
        {selectedDocument ? (
          <div className="space-y-4 p-4">
            <Card size="small" className="border-gray-200 rounded-lg">
              <div className="flex justify-between items-center">
                <p className="text-gray-700 mb-0">
                  Loại văn bản: <Tag color="cyan">{selectedDocument.docVariant?.docVariantName || "N/A"}</Tag>
                </p>
                <p className="text-gray-700 mb-0">
                  Độ khẩn:
                  <Tag
                    color={
                      selectedDocument.urgency === "high"
                        ? "orange"
                        : selectedDocument.urgency === "immediately"
                          ? "red"
                          : selectedDocument.urgency === "normal"
                            ? "blue"
                            : "default"
                    }
                  >
                    {selectedDocument.urgency === "high"
                      ? "Khẩn"
                      : selectedDocument.urgency === "immediately"
                        ? "Hỏa tốc"
                        : selectedDocument.urgency === "normal"
                          ? "Bình thường"
                          : "Không"}
                  </Tag>
                </p>
              </div>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card size="small" className="border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin gửi/nhận</h3>
                <p>
                  <strong>Người gửi:</strong> {selectedDocument.sentBy?.name || "N/A"}
                </p>
                {selectedDocument.docType !== "received" && (
                  <>
                    <p>
                      <strong>Người ký:</strong>{" "}
                      {selectedDocument.signer?.name ||
                        (typeof selectedDocument.signer === "string"
                          ? findExecutorName(selectedDocument.signer)
                          : "N/A")}
                    </p>
                    <p>
                      <strong>Chức vụ:</strong>{" "}
                      {selectedDocument.position?.positionName ||
                        selectedDocument.signer?.position?.positionName ||
                        "N/A"}
                    </p>
                    <p>
                      <strong>Đơn vị:</strong>{" "}
                      {selectedDocument.departments?.length > 0
                        ? selectedDocument.departments
                          .map((dept) => dept.departmentName || "N/A")
                          .join(", ")
                        : "N/A"}
                    </p>
                  </>
                )}
                <p>
                  <strong>Người chủ trì:</strong>{" "}
                  {selectedDocument.assignedToUsers?.length > 0
                    ? selectedDocument.assignedToUsers
                      .filter((assign) => assign.onTime !== null)
                      .map((assign) => findExecutorName(assign.userId?._id || assign.userId))
                      .join(", ") || "N/A"
                    : "N/A"}
                </p>
                <p>
                  <strong>Người nhận:</strong>{" "}
                  {selectedDocument.executors?.length > 0
                    ? selectedDocument.executors
                      .filter((exec) => exec.onTime !== null)
                      .map((exec) => findExecutorName(exec.executorId))
                      .join(", ") || "N/A"
                    : "N/A"}
                </p>
              </Card>
              <Card size="small" className="border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin văn bản</h3>
                <p>
                  <strong>Số/Ký hiệu:</strong> {selectedDocument.docNum || "N/A"}/{selectedDocument.docCode || "N/A"}
                </p>
                <p>
                  <strong>Ngày văn bản:</strong>{" "}
                  {selectedDocument.createAt ? dayjs(selectedDocument.createAt).format("DD/MM/YYYY") : "N/A"}
                </p>
                <p>
                  <strong>Ngày ban hành:</strong>{" "}
                  {selectedDocument.createdAt ? dayjs(selectedDocument.createdAt).format("DD/MM/YYYY") : "N/A"}
                </p>
                {selectedDocument.docType === "received" && (
                  <p>
                    <strong>Ngày nhận văn bản:</strong>{" "}
                    {selectedDocument.receivedAt ? dayjs(selectedDocument.receivedAt).format("DD/MM/YYYY") : "N/A"}
                  </p>
                )}
                <p className={`${!selectedDocument.deadlineDay
                      ? " text-gray-500 font-bold"
                      : dayjs(selectedDocument.deadlineDay).isBefore(dayjs(), 'day')
                        ? " text-red-500 font-bold"
                        : dayjs(selectedDocument.deadlineDay).isSame(dayjs(), 'day')
                          ?  "text-blue-500 font-bold "
                          : "text-green-500 font-bold"
                    } `}>
                    <strong className="text-gray-700">Hạn xử lý:</strong>{" "}
                   {selectedDocument.deadlineDay
                      ? dayjs(selectedDocument.deadlineDay).format("DD/MM/YYYY")
                      : "Không có"}
                  </p>

                <p>
                  <strong>Số lượng phát hành:</strong> {selectedDocument.numOfPages || "N/A"}
                </p>
                <p>
                  <strong>Năm:</strong> {selectedDocument.year || "N/A"}
                </p>
              </Card>
            </div>
            <Card size="small" className="border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Nội dung</h3>
              <p>
                <strong>Trích yếu:</strong> {selectedDocument.shortDescription || "Không có"}
              </p>
              <p>
                <strong>Bút phê:</strong> {selectedDocument.principalIdea || "Không có"}
              </p>
              <p>
                <strong>Ghi chú:</strong> {selectedDocument.note || "Không có"}
              </p>
            </Card>
            <Card size="small" className="border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">📎 Tệp đính kèm</h3>
              {selectedDocument.files && selectedDocument.files.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1">
                  {selectedDocument.files.map((file) => (
                    <li key={file.fileId}>
                      <a
                        href={`https://drive.google.com/file/d/${file.fileId}/view?usp=sharing`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline break-all"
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
            <div className="text-right mt-4">
              <Button onClick={() => setIsModalVisible(false)} className="rounded-md">
                Đóng
              </Button>
            </div>
          </div>
        ) : (
          <p>Không có dữ liệu văn bản.</p>
        )}
      </Modal>

      <Modal
        title={<span className="text-lg font-bold text-gray-800">📝 Ghi chú</span>}
        open={isNoteModalVisible}
        onCancel={() => setIsNoteModalVisible(false)}
        footer={<Button onClick={() => setIsNoteModalVisible(false)} className="rounded-md">Đóng</Button>}
        width={600}
        className="rounded-lg"
      >
        {selectedDocument && (
          <p className="text-gray-700 whitespace-pre-wrap">{selectedDocument.note || "Không có ghi chú"}</p>
        )}
      </Modal>

      <Modal
        title={<span className="text-lg font-bold text-gray-800">💡 Ý kiến lãnh đạo</span>}
        open={isPrincipalIdeaModalVisible}
        onCancel={() => setIsPrincipalIdeaModalVisible(false)}
        footer={<Button onClick={() => setIsPrincipalIdeaModalVisible(false)} className="rounded-md">Đóng</Button>}
        width={600}
        className="rounded-lg"
      >
        {selectedDocument && (
          <p className="text-gray-700 whitespace-pre-wrap">{selectedDocument.principalIdea || "Không có bút phê"}</p>
        )}
      </Modal>
    </div>
  );
};

export default SentDocumentList;