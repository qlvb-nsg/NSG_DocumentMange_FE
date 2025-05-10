/* eslint-disable no-unused-vars */
import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Table, Spin, message, Modal, Card, Tag, Button, Select, DatePicker, Input, InputNumber } from "antd";
import {
  getDocumentsByAssignedTo as getDocumentsByAssignedToApi,
  markAsRead as markAsReadApi,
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

const ReceivedDocumentList = () => {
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
    issuingUnit: null,
    deadlineRange: [null, null],
    createAtRange: [null, null],
    urgency: null,
    year: null,
    docVariant: null,
    isRead: null,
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

      const response = await getDocumentsByAssignedToApi(currentUserId);

      if (response && response.success) {
        const allDocs = response.data || [];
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
        setPagination((prev) => ({ ...prev, total: 0, current: 1 }));
      }
    } catch (error) {
      message.error("Lỗi khi lấy dữ liệu tài liệu: " + error.message);
      console.error("Error fetching documents:", error);
      setDocuments([]);
      setFilteredDocuments([]);
      setPagination((prev) => ({ ...prev, total: 0, current: 1 }));
    } finally {
      setLoading(false);
    }
  }, [userId, userRole]);

  const applyFilters = useCallback(() => {
    let filtered = [...documents];


    if (
      filters.docIdentifier ||
      filters.shortDescription ||
      filters.issuingUnit ||
      (filters.deadlineRange[0] && filters.deadlineRange[1]) ||
      (filters.createAtRange[0] && filters.createAtRange[1]) ||
      filters.urgency ||
      filters.year ||
      filters.docVariant ||
      filters.isRead !== null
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
      if (filters.issuingUnit) {
        filtered = filtered.filter((doc) => doc.unit?._id === filters.issuingUnit);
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
      if (filters.isRead !== null) {
        filtered = filtered.filter((doc) => {
          const userAssignment = doc.assignedToUsers?.find(
            (assignment) => (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === userId
          );
          return userAssignment?.isRead === filters.isRead;
        });
      }
    }

    return filtered;
  }, [documents, filters, userId]);

  const filteredAndPaginatedDocs = useMemo(() => {
    const filtered = applyFilters();
    setFilteredDocuments(filtered);
    setPagination((prev) => ({ ...prev, total: filtered.length }));
    const startIndex = (pagination.current - 1) * pagination.pageSize;
    const endIndex = startIndex + pagination.pageSize;
    return filtered.slice(startIndex, endIndex);
  }, [applyFilters, pagination.current, pagination.pageSize]);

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

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  const handleTableChange = (paginationConfig, filtersFromTable) => {
    setPagination((prev) => ({
      ...prev,
      current: paginationConfig.current,
      pageSize: paginationConfig.pageSize,
    }));
    setFilters((prev) => ({
      ...prev,
      urgency: filtersFromTable.urgency ? filtersFromTable.urgency[0] : null,
      isRead: filtersFromTable.isRead ? filtersFromTable.isRead[0] : null,
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      docIdentifier: "",
      shortDescription: "",
      issuingUnit: null,
      deadlineRange: [null, null],
      createAtRange: [null, null],
      urgency: null,
      year: null,
      docVariant: null,
      isRead: null,
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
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
    setSelectedDocument(record);
    setIsModalVisible(true);
    if (
      !record.assignedToUsers?.find(
        (assignment) => (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === userId
      )?.isRead
    ) {
      handleMarkAsRead(record._id);
    }
  };

  const handleMarkAsRead = async (documentId) => {
    try {
      const response = await markAsReadApi(userId, documentId);
      if (response.success) {
        message.success("Đánh dấu đã xem thành công!");
        const updateDocs = (prev) =>
          prev.map((doc) =>
            doc._id === documentId
              ? {
                ...doc,
                assignedToUsers: doc.assignedToUsers.map((assignment) =>
                  (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === userId
                    ? {
                      ...assignment,
                      isRead: true,
                      receivedDate: response.data?.receivedDate || new Date().toISOString(),
                    }
                    : assignment
                ),
              }
              : doc
          );
        setDocuments(updateDocs);
        setFilteredDocuments(updateDocs);
        refetchNotificationCounts();
      } else {
        message.error(response.message || "Đánh dấu đã xem thất bại!");
      }
    } catch (error) {
      message.error("Lỗi khi đánh dấu đã xem!");
      console.error("Error marking as read:", error);
    }
  };

  const handleReply = (document) => {
    navigate(`/replyDoc`, {
      state: { documentId: document._id, title: document.title, description: document.shortDescription },
    });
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
      render: (numOfPages) => numOfPages || "Không có",
      width: 80,
    },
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
        return (
          <div className="space-y-1 text-sm">
            {title && <strong className="text-base text-blue-700 block mb-1">{title}</strong>}
            <p className="text-gray-700">
              Số ký hiệu:{" "}
              <span className="font-semibold text-blue-600">
                {record.docNum || "Không có"}/{record.docCode || "Không có"}
              </span>
            </p>
            <p className="text-gray-700">
              Ngày văn bản:{" "}
              <span className="font-semibold">
                {record.createAt ? dayjs(record.createAt).format("DD/MM/YYYY") : "Không có"}
              </span>
            </p>
            <p className="text-gray-700">
              Ngày ban hành:{" "}
              <span className="font-semibold">
                {record.createdAt ? dayjs(record.createdAt).format("DD/MM/YYYY") : "Không có"}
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
                    .join(", ") || "Không có"
                  : "Không có"}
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
      render: (docVariantName) => (docVariantName ? <Tag color="cyan">{docVariantName}</Tag> : "Không có"),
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
      title: "Ngày hạn xử lý",
      dataIndex: "deadline",
      key: "deadline",
      render: (_, record) => {
        const { deadlineDay } = record;

        let color = "default";
        if (deadlineDay) {
          const today = dayjs().startOf("day");
          const deadline = dayjs(deadlineDay).startOf("day");

          if (deadline.isBefore(today)) {
            color = "red";
          } else if (deadline.isSame(today)) {
            color = "purple";
          } else {
            color = "green";
          }
        }

        return (
          <Tag color={color} className="text-center">
            {deadlineDay ? dayjs(deadlineDay).format("DD/MM/YYYY") : "Không có"}
          </Tag>
        );
      },
      width: 150,
    },
    {
      title: "Trạng thái đọc",
      dataIndex: "isRead",
      key: "isRead",
      width: 150,
      align: "center",
      filterMultiple: false,
      render: (_, record) => {
        const userAssignment = record.assignedToUsers?.find(
          (assignment) => (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === userId
        );
        let color = "red";
        let text = "Chưa xem";
        let time = null;

        if (userAssignment?.isRead) {
          color = "green";
          text = "Đã xem";
          time = userAssignment.receivedDate;
        }

        return (
          <div className="text-center">
            <Tag color={color}>{text}</Tag>
            {time && (
              <div className="text-gray-600 text-xs mt-1">
                {dayjs(time).format("DD/MM/YYYY HH:mm")}
              </div>
            )}
          </div>
        );
      },
      filters: [
        { text: "Đã xem", value: true },
        { text: "Chưa xem", value: false },
      ],
      filteredValue: filters.isRead !== null ? [filters.isRead] : null,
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
      width: 150,
    },
    {
      title: "Thao tác",
      key: "action",
      fixed: "right",
      render: (text, record) => {
        const currentUserId = userId;
        if (!currentUserId) return null;

        const userAssignment = record.assignedToUsers?.find(
          (assignment) => (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === currentUserId
        );
        const isRead = userAssignment?.isRead;
        const canReply = userAssignment?.onTime !== null;

        return (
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
            {!isRead && (
              <Button
                type="default"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMarkAsRead(record._id);
                }}
                className="w-full rounded-md border-green-500 text-green-500 hover:bg-green-50"
              >
                Đã xem
              </Button>
            )}
            {canReply && (
              <Button
                type="default"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleReply(record);
                }}
                className="w-full rounded-md border-blue-500 text-blue-500 hover:bg-blue-50"
              >
                Trả lời
              </Button>
            )}
          </div>
        );
      },
      width: 150,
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
            placeholder="Cơ quan ban hành"
            value={filters.issuingUnit}
            onChange={(value) => handleFilterChange("issuingUnit", value)}
            allowClear
            className="w-full"
            showSearch
            filterOption={(input, option) =>
              (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
            }
          >
            {units.map((unit) => (
              <Option key={unit._id} value={unit._id}>
                {unit.unitName}
              </Option>
            ))}
          </Select>
          <RangePicker
            placeholder={["Ngày VB từ", "đến"]}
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
            placeholder={["Hạn xử lý từ", "đến"]}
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
            <Button type="primary" onClick={handleSearch} className="rounded-md">
              Lọc
            </Button>
            <Button type="default" onClick={handleResetFilters} className="rounded-md">
              Đặt lại
            </Button>
          </div>
        </div>
      </Card>

      <Spin spinning={loading} size="large" tip="Đang tải dữ liệu...">
        <Table
          columns={columns}
          dataSource={filteredAndPaginatedDocs}
          rowKey="_id"
          pagination={{
            ...pagination,
            showSizeChanger: true,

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

      {/* Modal definitions remain unchanged */}
      <Modal
        title={<span className="text-xl md:text-2xl font-bold text-gray-800">📄 Chi tiết văn bản</span>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={900}
        className="rounded-lg"
        destroyOnClose
      >
        {selectedDocument && (
          <div className="space-y-4 p-4">
            <Card size="small" className="border-gray-200 rounded-lg">
              <div className="flex justify-between items-center">
                <p className="text-gray-700 mb-0">
                  Loại văn bản: <Tag color="cyan">{selectedDocument.docVariant?.docVariantName || "Không có"}</Tag>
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
                  <strong>Người gửi:</strong> {selectedDocument.sentBy?.name || "Không có"}
                </p>
                {selectedDocument.docType !== "received" && (
                  <>
                    <p>
                      <strong>Người ký:</strong>{" "}
                      {selectedDocument.signer?.name ||
                        (typeof selectedDocument.signer === "string"
                          ? findExecutorName(selectedDocument.signer)
                          : "Không có")}
                    </p>
                    <p>
                      <strong>Chức vụ:</strong>{" "}
                      {selectedDocument.position?.positionName ||
                        selectedDocument.signer?.position?.positionName ||
                        "Không có"}
                    </p>
                    <p>
                      <strong>Đơn vị:</strong>{" "}
                      {selectedDocument.departments?.length > 0
                        ? selectedDocument.departments
                          .map((dept) => dept.departmentName || "Không có")
                          .join(", ")
                        : "Không có"}
                    </p>
                  </>
                )}
                <p>
                  <strong>Người chủ trì:</strong>{" "}
                  {selectedDocument.assignedToUsers?.length > 0
                    ? selectedDocument.assignedToUsers
                      .filter((assign) => assign.onTime !== null)
                      .map((assign) => findExecutorName(assign.userId?._id || assign.userId))
                      .join(", ") || "Không có"
                    : "Không có"}
                </p>
                <p>
                  <strong>Người nhận:</strong>{" "}
                  {selectedDocument.executors?.map((exec) => findExecutorName(exec.executorId)).join(", ") || "Không có"}
                </p>
              </Card>
              <Card size="small" className="border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin văn bản</h3>
                <p>
                  <strong>Số/Ký hiệu:</strong> {selectedDocument.docNum || "Không có"}/{selectedDocument.docCode || "Không có"}
                </p>
                <p>
                  <strong>Ngày văn bản:</strong>{" "}
                  {selectedDocument.createAt ? dayjs(selectedDocument.createAt).format("DD/MM/YYYY") : "Không có"}
                </p>
                <p>
                  <strong>Ngày ban hành:</strong>{" "}
                  {selectedDocument.createdAt ? dayjs(selectedDocument.createdAt).format("DD/MM/YYYY") : "Không có"}
                </p>
                <div
                  className={`${!selectedDocument.deadlineDay
                      ? "bg-gray-300 border-gray-500"
                      : dayjs(selectedDocument.deadlineDay).isBefore(dayjs(), 'day')
                        ? "bg-red-300 border-red-500"
                        : dayjs(selectedDocument.deadlineDay).isSame(dayjs(), 'day')
                          ? "bg-purple-300 border-purple-500"
                          : "bg-green-300 border-green-500"
                    } border-2 rounded-md p-2`}
                >
                  <p>
                    <strong>Hạn xử lý:</strong>{" "}
                    {selectedDocument.deadlineDay
                      ? dayjs(selectedDocument.deadlineDay).format("DD/MM/YYYY")
                      : "Không có"}
                  </p>
                </div>
                <p>
                  <strong>Số lượng phát hành:</strong> {selectedDocument.numOfPages || "Không có"}
                </p>
                <p>
                  <strong>Năm:</strong> {selectedDocument.year || "Không có"}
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

export default ReceivedDocumentList;

// in đậm chưa xem 
/*
import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Table, Spin, message, Modal, Card, Tag, Button, Select, DatePicker, Input, InputNumber } from "antd";
import {
  getDocumentsByAssignedTo as getDocumentsByAssignedToApi,
  markAsRead as markAsReadApi,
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
import "./ReceivedDocumentList.css"; // New CSS file for styling

dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault("Asia/Ho_Chi_Minh");

const { RangePicker } = DatePicker;
const { Option } = Select;
const dateFormat = "DD/MM/YYYY";

const ReceivedDocumentList = () => {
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
    issuingUnit: null,
    deadlineRange: [null, null],
    createAtRange: [null, null],
    urgency: null,
    year: null,
    docVariant: null,
    isRead: null,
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

      const response = await getDocumentsByAssignedToApi(currentUserId);

      if (response && response.success) {
        const allDocs = response.data || [];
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
        setPagination((prev) => ({ ...prev, total: 0, current: 1 }));
      }
    } catch (error) {
      message.error("Lỗi khi lấy dữ liệu tài liệu: " + error.message);
      console.error("Error fetching documents:", error);
      setDocuments([]);
      setFilteredDocuments([]);
      setPagination((prev) => ({ ...prev, total: 0, current: 1 }));
    } finally {
      setLoading(false);
    }
  }, [userId, userRole]);

  const applyFilters = useCallback(() => {
    let filtered = [...documents];

    if (
      filters.docIdentifier ||
      filters.shortDescription ||
      filters.issuingUnit ||
      (filters.deadlineRange[0] && filters.deadlineRange[1]) ||
      (filters.createAtRange[0] && filters.createAtRange[1]) ||
      filters.urgency ||
      filters.year ||
      filters.docVariant ||
      filters.isRead !== null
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
      if (filters.issuingUnit) {
        filtered = filtered.filter((doc) => doc.unit?._id === filters.issuingUnit);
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
      if (filters.isRead !== null) {
        filtered = filtered.filter((doc) => {
          const userAssignment = doc.assignedToUsers?.find(
            (assignment) => (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === userId
          );
          return userAssignment?.isRead === filters.isRead;
        });
      }
    }

    return filtered;
  }, [documents, filters, userId]);

  const filteredAndPaginatedDocs = useMemo(() => {
    const filtered = applyFilters();
    setFilteredDocuments(filtered);
    setPagination((prev) => ({ ...prev, total: filtered.length }));
    const startIndex = (pagination.current - 1) * pagination.pageSize;
    const endIndex = startIndex + pagination.pageSize;
    return filtered.slice(startIndex, endIndex);
  }, [applyFilters, pagination.current, pagination.pageSize]);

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

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  const handleTableChange = (paginationConfig, filtersFromTable) => {
    setPagination((prev) => ({
      ...prev,
      current: paginationConfig.current,
      pageSize: paginationConfig.pageSize,
    }));
    setFilters((prev) => ({
      ...prev,
      urgency: filtersFromTable.urgency ? filtersFromTable.urgency[0] : null,
      isRead: filtersFromTable.isRead ? filtersFromTable.isRead[0] : null,
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      docIdentifier: "",
      shortDescription: "",
      issuingUnit: null,
      deadlineRange: [null, null],
      createAtRange: [null, null],
      urgency: null,
      year: null,
      docVariant: null,
      isRead: null,
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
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
    setSelectedDocument(record);
    setIsModalVisible(true);
    if (
      !record.assignedToUsers?.find(
        (assignment) => (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === userId
      )?.isRead
    ) {
      handleMarkAsRead(record._id);
    }
  };

  const handleMarkAsRead = async (documentId) => {
    try {
      const response = await markAsReadApi(userId, documentId);
      if (response.success) {
        message.success("Đánh dấu đã xem thành công!");
        const updateDocs = (prev) =>
          prev.map((doc) =>
            doc._id === documentId
              ? {
                  ...doc,
                  assignedToUsers: doc.assignedToUsers.map((assignment) =>
                    (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === userId
                      ? {
                          ...assignment,
                          isRead: true,
                          receivedDate: response.data?.receivedDate || new Date().toISOString(),
                        }
                      : assignment
                  ),
                }
              : doc
          );
        setDocuments(updateDocs);
        setFilteredDocuments(updateDocs);
        refetchNotificationCounts();
      } else {
        message.error(response.message || "Đánh dấu đã xem thất bại!");
      }
    } catch (error) {
      message.error("Lỗi khi đánh dấu đã xem!");
      console.error("Error marking as read:", error);
    }
  };

  const handleReply = (document) => {
    navigate(`/replyDoc`, {
      state: { documentId: document._id, title: document.title, description: document.shortDescription },
    });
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
      render: (numOfPages) => numOfPages || "Không có",
      width: 80,
    },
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
        return (
          <div className="space-y-1 text-sm">
            {title && <strong className="text-base text-blue-700 block mb-1">{title}</strong>}
            <p className="text-gray-700">
              Số ký hiệu:{" "}
              <span className="font-semibold text-blue-600">
                {record.docNum || "Không có"}/{record.docCode || "Không có"}
              </span>
            </p>
            <p className="text-gray-700">
              Ngày văn bản:{" "}
              <span className="font-semibold">
                {record.createAt ? dayjs(record.createAt).format("DD/MM/YYYY") : "Không có"}
              </span>
            </p>
            <p className="text-gray-700">
              Ngày ban hành:{" "}
              <span className="font-semibold">
                {record.createdAt ? dayjs(record.createdAt).format("DD/MM/YYYY") : "Không có"}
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
                      .join(", ") || "Không có"
                  : "Không có"}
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
      render: (docVariantName) => (docVariantName ? <Tag color="cyan">{docVariantName}</Tag> : "Không có"),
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
      title: "Ngày hạn xử lý",
      dataIndex: "deadline",
      key: "deadline",
      render: (_, record) => {
        const { deadlineDay } = record;

        let color = "default";
        if (deadlineDay) {
          const today = dayjs().startOf("day");
          const deadline = dayjs(deadlineDay).startOf("day");

          if (deadline.isBefore(today)) {
            color = "red";
          } else if (deadline.isSame(today)) {
            color = "purple";
          } else {
            color = "green";
          }
        }

        return (
          <Tag color={color} className="text-center">
            {deadlineDay ? dayjs(deadlineDay).format("DD/MM/YYYY") : "Không có"}
          </Tag>
        );
      },
      width: 150,
    },
    {
      title: "Trạng thái đọc",
      dataIndex: "isRead",
      key: "isRead",
      width: 150,
      align: "center",
      filterMultiple: false,
      render: (_, record) => {
        const userAssignment = record.assignedToUsers?.find(
          (assignment) => (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === userId
        );
        let color = "red";
        let text = "Chưa xem";
        let time = null;

        if (userAssignment?.isRead) {
          color = "green";
          text = "Đã xem";
          time = userAssignment.receivedDate;
        }

        return (
          <div className="text-center">
            <Tag color={color}>{text}</Tag>
            {time && (
              <div className="text-gray-600 text-xs mt-1">
                {dayjs(time).format("DD/MM/YYYY HH:mm")}
              </div>
            )}
          </div>
        );
      },
      filters: [
        { text: "Đã xem", value: true },
        { text: "Chưa xem", value: false },
      ],
      filteredValue: filters.isRead !== null ? [filters.isRead] : null,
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
      width: 150,
    },
    {
      title: "Thao tác",
      key: "action",
      fixed: "right",
      render: (text, record) => {
        const currentUserId = userId;
        if (!currentUserId) return null;

        const userAssignment = record.assignedToUsers?.find(
          (assignment) => (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === currentUserId
        );
        const isRead = userAssignment?.isRead;
        const canReply = userAssignment?.onTime !== null;

        return (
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
            {!isRead && (
              <Button
                type="default"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMarkAsRead(record._id);
                }}
                className="w-full rounded-md border-green-500 text-green-500 hover:bg-green-50"
              >
                Đã xem
              </Button>
            )}
            {canReply && (
              <Button
                type="default"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleReply(record);
                }}
                className="w-full rounded-md border-blue-500 text-blue-500 hover:bg-blue-50"
              >
                Trả lời
              </Button>
            )}
          </div>
        );
      },
      width: 150,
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
            placeholder="Cơ quan ban hành"
            value={filters.issuingUnit}
            onChange={(value) => handleFilterChange("issuingUnit", value)}
            allowClear
            className="w-full"
            showSearch
            filterOption={(input, option) =>
              (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
            }
          >
            {units.map((unit) => (
              <Option key={unit._id} value={unit._id}>
                {unit.unitName}
              </Option>
            ))}
          </Select>
          <RangePicker
            placeholder={["Ngày VB từ", "đến"]}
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
            placeholder={["Hạn xử lý từ", "đến"]}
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
            <Button type="primary" onClick={handleSearch} className="rounded-md">
              Lọc
            </Button>
            <Button type="default" onClick={handleResetFilters} className="rounded-md">
              Đặt lại
            </Button>
          </div>
        </div>
      </Card>

      <Spin spinning={loading} size="large" tip="Đang tải dữ liệu...">
        <Table
          columns={columns}
          dataSource={filteredAndPaginatedDocs}
          rowKey="_id"
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} của ${total} tài liệu`,
          }}
          onChange={handleTableChange}
          scroll={{ x: "max-content" }}
          className="shadow-md rounded-lg overflow-hidden border border-gray-200"
          rowClassName={(record) => {
            const userAssignment = record.assignedToUsers?.find(
              (assignment) => (typeof assignment.userId === "object" ? assignment.userId._id : assignment.userId) === userId
            );
            return userAssignment?.isRead ? "readed-row" : "unread-row";
          }}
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
        {selectedDocument && (
          <div className="space-y-4 p-4">
            <Card size="small" className="border-gray-200 rounded-lg">
              <div className="flex justify-between items-center">
                <p className="text-gray-700 mb-0">
                  Loại văn bản: <Tag color="cyan">{selectedDocument.docVariant?.docVariantName || "Không có"}</Tag>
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
                  <strong>Người gửi:</strong> {selectedDocument.sentBy?.name || "Không có"}
                </p>
                {selectedDocument.docType !== "received" && (
                  <>
                    <p>
                      <strong>Người ký:</strong>{" "}
                      {selectedDocument.signer?.name ||
                        (typeof selectedDocument.signer === "string"
                          ? findExecutorName(selectedDocument.signer)
                          : "Không có")}
                    </p>
                    <p>
                      <strong>Chức vụ:</strong>{" "}
                      {selectedDocument.position?.positionName ||
                        selectedDocument.signer?.position?.positionName ||
                        "Không có"}
                    </p>
                    <p>
                      <strong>Đơn vị:</strong>{" "}
                      {selectedDocument.departments?.length > 0
                        ? selectedDocument.departments
                            .map((dept) => dept.departmentName || "Không có")
                            .join(", ")
                        : "Không có"}
                    </p>
                  </>
                )}
                <p>
                  <strong>Người chủ trì:</strong>{" "}
                  {selectedDocument.assignedToUsers?.length > 0
                    ? selectedDocument.assignedToUsers
                        .filter((assign) => assign.onTime !== null)
                        .map((assign) => findExecutorName(assign.userId?._id || assign.userId))
                        .join(", ") || "Không có"
                    : "Không có"}
                </p>
                <p>
                  <strong>Người nhận:</strong>{" "}
                  {selectedDocument.executors?.map((exec) => findExecutorName(exec.executorId)).join(", ") || "Không có"}
                </p>
              </Card>
              <Card size="small" className="border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin văn bản</h3>
                <p>
                  <strong>Số/Ký hiệu:</strong> {selectedDocument.docNum || "Không có"}/{selectedDocument.docCode || "Không có"}
                </p>
                <p>
                  <strong>Ngày văn bản:</strong>{" "}
                  {selectedDocument.createAt ? dayjs(selectedDocument.createAt).format("DD/MM/YYYY") : "Không có"}
                </p>
                <p>
                  <strong>Ngày ban hành:</strong>{" "}
                  {selectedDocument.createdAt ? dayjs(selectedDocument.createdAt).format("DD/MM/YYYY") : "Không có"}
                </p>
                <div
                  className={`${!selectedDocument.deadlineDay
                      ? "bg-gray-300 border-gray-500"
                      : dayjs(selectedDocument.deadlineDay).isBefore(dayjs(), 'day')
                        ? "bg-red-300 border-red-500"
                        : dayjs(selectedDocument.deadlineDay).isSame(dayjs(), 'day')
                          ? "bg-purple-300 border-purple-500"
                          : "bg-green-300 border-green-500"
                    } border-2 rounded-md p-2`}
                >
                  <p>
                    <strong>Hạn xử lý:</strong>{" "}
                    {selectedDocument.deadlineDay
                      ? dayjs(selectedDocument.deadlineDay).format("DD/MM/YYYY")
                      : "Không có"}
                  </p>
                </div>
                <p>
                  <strong>Số lượng phát hành:</strong> {selectedDocument.numOfPages || "Không có"}
                </p>
                <p>
                  <strong>Năm:</strong> {selectedDocument.year || "Không có"}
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

export default ReceivedDocumentList; 
*/
 