/* eslint-disable no-unused-vars */
import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Table,
  Spin,
  message,
  Modal,
  Card,
  Tag,
  Button,
  Select,
  DatePicker,
  InputNumber,
} from "antd";
import {
  getAllDocuments as getAllDocumentsApi,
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
import axiosInstance from "../../api/axiosInstance";

dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault("Asia/Ho_Chi_Minh");

const { RangePicker } = DatePicker;
const { Option } = Select;
const dateFormat = "DD/MM/YYYY";

const ReportPage = () => {
  const [documents, setDocuments] = useState([]);
  const [filteredDocuments, setFilteredDocuments] = useState([]);
  const [displayedDocuments, setDisplayedDocuments] = useState([]);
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

  const [filters, setFilters] = useState({
    year: null,
    docType: null,
    createAtRange: [null, null],
    recipients: [],
    onTimeStatus: null,
    docVariant: null,
    deadlineRange: [null, null],
  });

  const fetchDocuments = useCallback(async () => {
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

      const response = await getAllDocumentsApi(currentUserId);
      if (response && response.success) {
        const allDocs = (response.data || []).map((doc) => ({
          ...doc,
          files: Array.isArray(doc.files) ? doc.files : [],
        }));
        setDocuments(allDocs);
        setFilteredDocuments(allDocs);
        setPagination((prev) => ({
          ...prev,
          total: allDocs.length,
          current: 1,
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
  }, [userId, userRole]);

  const applyFilters = useCallback(() => {
    let filtered = [...documents];

    const hasFilters = Object.values(filters).some((filter) => {
      if (Array.isArray(filter)) return filter[0] || filter[1];
      return filter !== null && filter !== undefined;
    });

    if (!hasFilters) {
      return filtered;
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
    if (filters.docType) {
      filtered = filtered.filter((doc) => doc.docType === filters.docType);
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
    if (filters.recipients.length > 0) {
      filtered = filtered.filter((doc) =>
        doc.assignedToUsers?.some((assign) =>
          filters.recipients.includes(assign.userId?._id || assign.userId)
        )
      );
    }
    if (filters.onTimeStatus) {
      filtered = filtered.filter((doc) => {
        const onTimeStatus = doc.assignedToUsers?.[0]?.onTime || doc.executors?.[0]?.onTime;
        return onTimeStatus === filters.onTimeStatus;
      });
    }
    if (filters.docVariant) {
      filtered = filtered.filter((doc) => doc.docVariant?._id === filters.docVariant);
    }

    return filtered;
  }, [documents, filters]);

  const filteredAndPaginatedDocs = useMemo(() => {
    const startIndex = (pagination.current - 1) * pagination.pageSize;
    const endIndex = startIndex + pagination.pageSize;
    return displayedDocuments.slice(startIndex, endIndex);
  }, [displayedDocuments, pagination]);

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
      fetchDocuments();
    }
  }, [fetchDocuments, userId]);

  useEffect(() => {
    const hasFilters = Object.values(filters).some((filter) => {
      if (Array.isArray(filter)) return filter[0] || filter[1];
      return filter !== null && filter !== undefined;
    });

    if (!hasFilters) {
      setDisplayedDocuments(documents);
      setPagination((prev) => ({ ...prev, total: documents.length, current: 1 }));
    }
  }, [documents, filters]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    const filtered = applyFilters();
    setDisplayedDocuments(filtered);
    setPagination((prev) => ({ ...prev, total: filtered.length, current: 1 }));
  };

  const handleTableChange = (paginationConfig, filtersFromTable) => {
    setPagination((prev) => ({
      ...prev,
      current: paginationConfig.current,
      pageSize: paginationConfig.pageSize,
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      year: null,
      docType: null,
      createAtRange: [null, null],
      recipients: [],
      onTimeStatus: null,
      docVariant: null,
      deadlineRange: [null, null],
    });
    setDisplayedDocuments(documents);
    setPagination((prev) => ({ ...prev, current: 1, total: documents.length }));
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

  const handleExportExcel = async () => {
    if (displayedDocuments.length === 0) {
      message.warning("Vui lòng lọc dữ liệu trước khi xuất Excel!");
      return;
    }

    setLoading(true);
    try {
      const query = {
        year: filters.year || undefined,
        docType: filters.docType || undefined,
        fromDate: filters.createAtRange[0] || undefined,
        toDate: filters.createAtRange[1] || undefined,
        fromDeadline: filters.deadlineRange[0] || undefined,
        toDeadline: filters.deadlineRange[1] || undefined,
        executorId: filters.recipients.length > 0 ? filters.recipients[0] : undefined,
        onTimeStatus: filters.onTimeStatus || undefined,
        docVariant: filters.docVariant || undefined,
      };

      Object.keys(query).forEach((key) => query[key] === undefined && delete query[key]);

      const response = await axiosInstance.get("/exports", {
        params: query,
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `bao-cao-van-ban-${dayjs().format("YYYY-MM-DD")}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      message.success("Xuất file Excel thành công!");
    } catch (error) {
      message.error("Lỗi khi xuất file Excel: " + (error.response?.data?.message || error.message));
      console.error("Error exporting to Excel:", error);
    } finally {
      setLoading(false);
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
      filterMultiple: false,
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
      render: (text, record) => (
        <div className="flex flex-col gap-2">
          <Button
            type="primary"
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              handleRowClick(record);
            }}
            className="w-full rounded-md"
          >
            Xem chi tiết
          </Button>
        </div>
      ),
      width: 150,
    },
  ];

  const disabledDate = (current) => {
    return current && (current < dayjs("1900-01-01") || current > dayjs().add(1, "year"));
  };

  return (
    <div className="p-2 sm:p-4 md:p-6 bg-gray-50 min-h-screen">
      <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800 mb-3 sm:mb-4 md:mb-6">Báo cáo văn bản</h2>

      <Card className="mb-3 sm:mb-4 md:mb-6 p-2 sm:p-3 md:p-4 shadow-sm rounded-lg border border-gray-200">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-3 md:gap-4 items-end">
          <InputNumber
            placeholder="Năm văn bản"
            value={filters.year}
            onChange={(value) => handleFilterChange("year", value)}
            className="w-full rounded-md"
            min={1900}
            max={dayjs().year() + 100}
            controls={false}
            style={{ width: "100%" }}
          />
          <RangePicker
            placeholder={["Ngày văn bản từ", "Đến ngày"]}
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
            placeholder={["Hạn xử lý từ", "Đến ngày"]}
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
          <Select
            placeholder="Kiểu văn bản"
            value={filters.docType}
            onChange={(value) => handleFilterChange("docType", value)}
            allowClear
            className="w-full rounded-md"
          >
            <Option value="sent">Văn bản đi</Option>
            <Option value="received">Văn bản đến</Option>
          </Select>
          <Select
            placeholder="Loại văn bản"
            value={filters.docVariant}
            onChange={(value) => handleFilterChange("docVariant", value)}
            allowClear
            className="w-full rounded-md"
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
          <Select
            placeholder="Đơn vị / Người nhận"
            value={filters.recipients}
            onChange={(value) => handleFilterChange("recipients", value)}
            mode="multiple"
            allowClear
            className="w-full rounded-md"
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
         
          <div className="flex flex-col sm:flex-row gap-2 col-span-full sm:col-span-1 justify-end">
            <Button type="primary" onClick={handleSearch} className="rounded-md w-full sm:w-auto">
              Tìm kiếm
            </Button>
            <Button type="default" onClick={handleResetFilters} className="rounded-md w-full sm:w-auto">
              Đặt lại
            </Button>
            <Button type="primary" onClick={handleExportExcel} className="rounded-md w-full sm:w-auto">
              Xuất Excel
            </Button>
          </div>
        </div>
      </Card>

      <Spin spinning={loading} size="large" tip="Đang tải dữ liệu...">
        {/* Mobile Card View */}
        <div className="block md:hidden space-y-4">
          {filteredAndPaginatedDocs.map((record, index) => (
            <Card
              key={record._id}
              className="cursor-pointer hover:shadow-xl transition-all duration-300 border-l-4 border-l-blue-500 hover:border-l-blue-600"
              onClick={() => handleRowClick(record)}
              bodyStyle={{ padding: '16px' }}
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-blue-700 text-base leading-tight flex-1 pr-2">
                    {record.title || "Không có tiêu đề"}
                  </h3>
                  <Tag 
                    color={record.urgency === "high" ? "orange" : record.urgency === "immediately" ? "red" : "blue"}
                    className="text-xs font-semibold"
                  >
                    {record.urgency === "high" ? "Khẩn" : record.urgency === "immediately" ? "Hỏa tốc" : "Bình thường"}
                  </Tag>
                </div>
                
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-gray-50 p-2 rounded">
                    <span className="font-semibold text-gray-600 text-xs">Số ký hiệu:</span>
                    <p className="text-blue-600 font-medium">{record.docNum || "N/A"}/{record.docCode || "N/A"}</p>
                  </div>
                  <div className="bg-gray-50 p-2 rounded">
                    <span className="font-semibold text-gray-600 text-xs">Ngày ban hành:</span>
                    <p className="font-medium">{record.createdAt ? dayjs(record.createdAt).format("DD/MM/YYYY") : "N/A"}</p>
                  </div>
                  <div className="bg-gray-50 p-2 rounded">
                    <span className="font-semibold text-gray-600 text-xs">Cơ quan:</span>
                    <p className="font-medium">{record.unit?.unitName || "Trường"}</p>
                  </div>
                  <div className="bg-gray-50 p-2 rounded">
                    <span className="font-semibold text-gray-600 text-xs">Loại VB:</span>
                    <p className="font-medium">{record.docVariant?.docVariantName || "N/A"}</p>
                  </div>
                </div>
                
                <div className="bg-blue-50 p-3 rounded">
                  <span className="font-semibold text-gray-700 text-sm">Trích yếu:</span>
                  <p className="text-gray-600 mt-1 text-sm leading-relaxed">
                    {truncateText(record.shortDescription, 120)}
                  </p>
                </div>
                
                {record.files && record.files.length > 0 && (
                  <div className="bg-green-50 p-3 rounded">
                    <span className="font-semibold text-gray-700 text-sm">📎 Tệp đính kèm:</span>
                    <div className="mt-2 space-y-1">
                      {record.files.slice(0, 2).map((file) => (
                        <a
                          key={file.fileId}
                          href={`https://drive.google.com/file/d/${file.fileId}/view?usp=sharing`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 hover:underline block text-sm font-medium"
                          onClick={(e) => e.stopPropagation()}
                        >
                          📄 {file.fileName}
                        </a>
                      ))}
                      {record.files.length > 2 && (
                        <span className="text-gray-500 text-sm">+{record.files.length - 2} tệp khác</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block">
          <Table
            columns={columns}
            dataSource={filteredAndPaginatedDocs}
            rowKey="_id"
            pagination={{
              ...pagination,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) => `${range[0]}-${range[1]} của ${total} tài liệu`,
              size: "small",
              responsive: true,
            }}
            onChange={handleTableChange}
            scroll={{ x: 600 }}
            className="shadow-md rounded-lg overflow-hidden border border-gray-200"
            rowClassName="cursor-pointer hover:bg-gray-50 transition-colors duration-150"
            onRow={(record) => ({
              onClick: () => handleRowClick(record),
            })}
            size="small"
          />
        </div>
      </Spin>

      <Modal
        title={<span className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800">📄 Chi tiết văn bản</span>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width="90%"
        style={{ maxWidth: 900 }}
        className="rounded-lg"
        destroyOnClose
      >
        {selectedDocument ? (
          <div className="space-y-4 p-4">
            <Card size="small" className="border-gray-200 rounded-lg">
              <div className="flex justify-between items-center">
                <p className="text-gray-700 mb-0">
                  Kiểu văn bản: <Tag color="cyan">{selectedDocument.docVariant?.docVariantName || "N/A"}</Tag>
                </p>
          
              </div>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card size="small" className="border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin gửi/nhận</h3>
                <p>
                  <strong>Người gửi:</strong> {selectedDocument.sentBy?.name || "N/A"}
                </p>
                <p>
                  <strong>Người ký:</strong>{" "}
                  {selectedDocument.signer?.name ||
                    (typeof selectedDocument.signer === "string"
                      ? findExecutorName(selectedDocument.signer)
                      : "N/A")}
                </p>
                <p>
                  <strong>Chức vụ:</strong>{" "}
                  {selectedDocument.signer?.position?.positionName || selectedDocument.position?.positionName || "N/A"}
                </p>
                <p>
                  <strong>Đơn vị:</strong>{" "}
                  {selectedDocument.departments?.length > 0
                    ? selectedDocument.departments.map((dept) => dept.departmentName || "N/A").join(", ")
                    : "N/A"}
                </p>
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
                <p>
                  <strong>Hạn xử lý:</strong>{" "}
                  {selectedDocument.deadlineDay
                    ? dayjs(selectedDocument.deadlineDay).format("DD/MM/YYYY")
                    : "N/A"}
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
        title={<span className="text-base sm:text-lg font-bold text-gray-800">📝 Ghi chú</span>}
        open={isNoteModalVisible}
        onCancel={() => setIsNoteModalVisible(false)}
        footer={<Button onClick={() => setIsNoteModalVisible(false)} className="rounded-md">Đóng</Button>}
        width="90%"
        style={{ maxWidth: 600 }}
        className="rounded-lg"
      >
        {selectedDocument && (
          <p className="text-gray-700 whitespace-pre-wrap">{selectedDocument.note || "Không có ghi chú"}</p>
        )}
      </Modal>

      <Modal
        title={<span className="text-base sm:text-lg font-bold text-gray-800">💡 Ý kiến lãnh đạo</span>}
        open={isPrincipalIdeaModalVisible}
        onCancel={() => setIsPrincipalIdeaModalVisible(false)}
        footer={<Button onClick={() => setIsPrincipalIdeaModalVisible(false)} className="rounded-md">Đóng</Button>}
        width="90%"
        style={{ maxWidth: 600 }}
        className="rounded-lg"
      >
        {selectedDocument && (
          <p className="text-gray-700 whitespace-pre-wrap">{selectedDocument.principalIdea || "Không có bút phê"}</p>
        )}
      </Modal>
    </div>
  );
};

export default ReportPage;