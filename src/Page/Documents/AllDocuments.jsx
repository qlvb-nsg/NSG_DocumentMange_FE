import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Table, Spin, message, Radio, Modal, Card, Tag, Button, Popconfirm, Select, DatePicker, Input } from "antd";
import {
  getAllDocuments as getAllDocumentsApi,
  getDocumentsByUserAndType as getDocumentsByUserAndTypeApi,
  deleteDocument as deleteDocumentApi,
  markAsRead as markAsReadApi,
} from "../../api/documentApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import moment from "moment";
import { getAllUnits } from "../../api/unitApi.js";

const { Option } = Select;

const DocumentList = () => {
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
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isNoteModalVisible, setIsNoteModalVisible] = useState(false);
  const [isPrincipalIdeaModalVisible, setIsPrincipalIdeaModalVisible] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    docType: null,
    docCode: "",
    shortDescription: "",
    departments: [],
    docNum: "",
    deadlineDay: null,
    unit: null,
    urgency: null,
  });

  const areFiltersActive = useCallback(() => {
    return Object.values(filters).some((value) => {
      if (Array.isArray(value)) return value.length > 0;
      return value !== null && value !== "";
    });
  }, [filters]);

  const fetchDocuments = useCallback(
    async (page = 1, size = pagination.pageSize) => {
      setLoading(true);
      try {
        const accessToken = Cookies.get("accessToken");
        if (!accessToken) {
          message.error("Không tìm thấy accessToken!");
          setLoading(false);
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
          setLoading(false);
          return;
        }

        let response;
        if (currentUserRole === "staff") {
          response = await getDocumentsByUserAndTypeApi(currentUserId, "received", page, size);
        } else {
          if (filterType === "all") {
            response = await getAllDocumentsApi(page, size, currentUserId);
          } else if (filterType === "sent") {
            response = await getDocumentsByUserAndTypeApi(currentUserId, "sent", page, size);
          } else if (filterType === "received") {
            response = await getDocumentsByUserAndTypeApi(currentUserId, "received", page, size);
          }
        }

        if (response && response.success) {
          const allDocs = response.data || [];
          setDocuments(allDocs);
          applyFilters(allDocs);
          setPagination((prev) => ({
            ...prev,
            current: page,
            total: response.totalDocuments || 0,
            pageSize: size,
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
    },
    [filterType, pagination.pageSize, userId, userRole]
  );

  const applyFilters = useCallback(
    (docs) => {
      let filtered = [...docs];
      const filtersActive = areFiltersActive();

      if (filtersActive) {
        if (filters.docType) {
          filtered = filtered.filter((doc) => doc.docType === filters.docType);
        }
        if (filters.docCode) {
          filtered = filtered.filter((doc) =>
            doc.docCode?.toLowerCase().includes(filters.docCode.toLowerCase())
          );
        }
        if (filters.shortDescription) {
          filtered = filtered.filter((doc) =>
            doc.shortDescription?.toLowerCase().includes(filters.shortDescription.toLowerCase())
          );
        }
        if (filters.departments.length > 0) {
          filtered = filtered.filter((doc) =>
            doc.departments?.some((dept) => filters.departments.includes(dept._id))
          );
        }
        if (filters.docNum) {
          filtered = filtered.filter((doc) =>
            doc.docNum?.toString().includes(filters.docNum)
          );
        }
        if (filters.deadlineDay) {
          const filterDeadline = moment(filters.deadlineDay).format("YYYY-MM-DD"); // Chuẩn hóa thành YYYY-MM-DD
          filtered = filtered.filter((doc) => {
            if (!doc.deadlineDay) return false; // Loại bỏ nếu không có deadlineDay
            const docDeadline = moment(doc.deadlineDay).format("YYYY-MM-DD"); // Chuẩn hóa ngày từ dữ liệu
            return docDeadline === filterDeadline; // So sánh chuỗi ngày
          });
        }
        if (filters.unit) {
          filtered = filtered.filter((doc) => doc.unit?._id === filters.unit);
        }
        if (filters.urgency) {
          filtered = filtered.filter((doc) => doc.urgency === filters.urgency);
        }
      }

      setFilteredDocuments(filtered);
      setPagination((prev) => ({ ...prev, total: filtered.length }));
    },
    [filters, areFiltersActive]
  );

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
  }, []);

  useEffect(() => {
    if (userId) {
      fetchDocuments(pagination.current, pagination.pageSize);
    }
  }, [fetchDocuments, userId]);

  useEffect(() => {
    applyFilters(documents);
  }, [filters, documents, applyFilters]);

  const handleMarkAsRead = async (documentId) => {
    if (!userId) {
      message.error("Không tìm thấy User ID.");
      return;
    }
    try {
      const response = await markAsReadApi(userId, documentId);
      if (response.success) {
        message.success("Đánh dấu đã xem thành công!");
        setDocuments((prevDocs) =>
          prevDocs.map((doc) => {
            if (doc._id === documentId) {
              const updatedAssignedUsers = doc.assignedToUsers.map((assign) => {
                const assignUserId = typeof assign.userId === "object" ? assign.userId._id : assign.userId;
                if (assignUserId === userId) {
                  return { ...assign, isRead: true };
                }
                return assign;
              });
              return { ...doc, assignedToUsers: updatedAssignedUsers };
            }
            return doc;
          })
        );
        applyFilters(documents);
      } else {
        message.error(response.message || "Không thể đánh dấu đã xem!");
      }
    } catch (error) {
      message.error("Lỗi khi đánh dấu đã xem!");
      console.error("Error marking as read:", error);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleTableChange = (paginationConfig) => {
    fetchDocuments(paginationConfig.current, paginationConfig.pageSize);
  };

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, current: 1 }));
    applyFilters(documents);
  };

  const handleResetFilters = () => {
    setFilters({
      docType: null,
      docCode: "",
      shortDescription: "",
      departments: [],
      docNum: "",
      deadlineDay: null,
      unit: null,
      urgency: null,
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
    setFilteredDocuments(documents);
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
      message.error("Lỗi khi lấy dữ liệu phòng ban");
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
  };

  const handleEdit = (documentId) => {
    navigate(`/documents/edit/${documentId}`);
  };

  const handleReply = (documentId) => {
    navigate(`/replyDoc`, { state: { documentId } });
  };

  const handleDelete = async (documentId) => {
    try {
      const response = await deleteDocumentApi(documentId);
      if (response.success) {
        message.success("Xóa văn bản thành công!");
        const updatedDocs = documents.filter((doc) => doc._id !== documentId);
        setDocuments(updatedDocs);
        applyFilters(updatedDocs);
      } else {
        message.error(response.message || "Xóa văn bản thất bại!");
      }
    } catch (error) {
      message.error("Lỗi khi xóa văn bản!");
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
      title: "Số Lượng phát hành",
      dataIndex: "numOfPages",
      key: "numOfPages",
      render: (numOfPages) => numOfPages || "N/A",
      width: 80,
    },
    {
      title: "Ngày văn bản",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (createdAt) => (createdAt ? moment(createdAt).format("DD/MM/YYYY") : "N/A"),
      sorter: (a, b) => moment(a.createdAt).unix() - moment(b.createdAt).unix(),
      width: 140,
    },
    ...(filterType === "all"  && userRole !== "staff"
      ? [
          {
            title: "Loại văn bản",
            dataIndex: "docType",
            key: "docType",
            render: (docType) => {
              return (
                <Tag color={docType === "sent" ? "green" : "purple"}>
                  {docType === "sent" ? "Văn bản đi" : "Văn bản đến"}
                </Tag>
              );
            },
            filters: [
              { text: "Văn bản đi", value: "sent" },
              { text: "Văn bản đến", value: "received" },
            ],
            onFilter: (value, record) => record.docType === value,
            width: 130,
          },
        ]
      : []),
    {
      title: "Cơ quan ban hành",
      dataIndex: ["unit", "unitName"],
      key: "unit",
      render: (unitName, record) => {
        if (record.docType === "received") {
          return unitName || "N/A";
        } else if (record.docType === "sent") {
          return "Trường";
        }
        return "-";
      },
      width: 150,
    },
    {
      title: "Thông tin văn bản",
      dataIndex: "title",
      key: "info",
      render: (title, record) => (
        <div className="space-y-1 text-sm">
          {title && <strong className="text-base text-blue-700 block mb-1">{title}</strong>}
          <p className="text-gray-700">
            Số ký hiệu:{" "}
            <span className="font-semibold text-blue-600">{record.docNum || "N/A"}/{record.docCode || "N/A"}</span>
          </p>
          <p className="text-gray-700">
            Người gửi: <span className="font-semibold">{record.sentBy?.name || "Không rõ"}</span>
          </p>
          <p className="text-gray-700">
            Ngày ban hành:{" "}
            <span className="font-semibold">{record.createdAt ? moment(record.createdAt).format("DD/MM/YYYY") : "N/A"}</span>
          </p>
          <p className="text-gray-700">
            Trích yếu:
            <span className="text-blue-500 hover:underline cursor-pointer font-semibold ml-1">{truncateText(record.shortDescription)}</span>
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
        </div>
      ),
      width: 350,
    },
    {
      title: "Loại tài liệu",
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
      onFilter: (value, record) => record.urgency === value,
      width: 120,
    },
    ...(userRole === "staff" || filterType === "received"
      ? [
          {
            title: "Trạng thái đọc",
            dataIndex: "isRead",
            key: "isRead",
            render: (text, record) => {
              if (!userId) return <Tag color="default">N/A</Tag>;
              const userAssignment = record.assignedToUsers?.find((assignment) => {
                const assignmentUserId = typeof assignment.userId === "object" ? assignment.userId?._id : assignment.userId;
                return assignmentUserId === userId;
              });
              const isUserRead = userAssignment?.isRead || false;
              return (
                <Tag color={isUserRead ? "green" : "red"} className="rounded-full px-2 py-0.5 text-xs">
                  {isUserRead ? "Đã xem" : "Chưa xem"}
                </Tag>
              );
            },
            filters: [
              { text: "Đã xem", value: true },
              { text: "Chưa xem", value: false },
            ],
            width: 120,
          },
        ]
      : []),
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

        const userAssignment = record.assignedToUsers?.find((assignment) => {
          const assignmentUserId = typeof assignment.userId === "object" ? assignment.userId?._id : assignment.userId;
          return assignmentUserId === currentUserId;
        });
        const isUserRead = userAssignment?.isRead || false;
        const isSender = (typeof record.sentBy === "object" ? record.sentBy?._id : record.sentBy) === currentUserId;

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
            {userRole !== "staff" && ((isSender && record.docType === "sent") || record.docType === "received") && (
              <Button
                type="default"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEdit(record._id);
                }}
                className="w-full rounded-md border-blue-500 text-blue-500 hover:bg-blue-50"
              >
                Cập nhật
              </Button>
            )}
            {isSender && record.docType === "sent" && userRole !== "staff" && (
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
                <Button
                  type="default"
                  size="small"
                  danger
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-md"
                >
                  Xóa
                </Button>
              </Popconfirm>
            )}
            {(userRole === "staff" || filterType === "received") && !isUserRead && (
              <Button
                type="default"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMarkAsRead(record._id);
                }}
                className="w-full rounded-md border-yellow-500 text-yellow-500 hover:bg-yellow-50"
              >
                Đã xem
              </Button>
            )}
            {userRole === "staff" && (
              <Button
                type="default"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleReply(record._id);
                }}
                className="w-full rounded-md border-green-500 text-green-500 hover:bg-green-50"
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

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-4 md:mb-6">Danh sách tài liệu</h2>

      <Card className="mb-4 md:mb-6 p-3 md:p-4 shadow-sm rounded-lg border border-gray-200">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4 items-end">
          <Input
            placeholder="Số văn bản (VD: 123)"
            value={filters.docNum}
            onChange={(e) => handleFilterChange("docNum", e.target.value)}
            className="w-full rounded-md"
            allowClear
            type="number"
          />
          <Input
            placeholder="Số ký hiệu (VD: ABC)"
            value={filters.docCode}
            onChange={(e) => handleFilterChange("docCode", e.target.value)}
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
            placeholder="Phòng ban liên quan"
            value={filters.departments}
            onChange={(value) => handleFilterChange("departments", value)}
            mode="multiple"
            allowClear
            className="w-full"
            maxTagCount="responsive"
          >
            {departments.map((dept) => (
              <Option key={dept._id} value={dept._id}>
                {dept.departmentName}
              </Option>
            ))}
          </Select>
          {(filterType === "all" || filterType === "received") && (
            <Select
              placeholder="Cơ quan ban hành"
              value={filters.unit}
              onChange={(value) => handleFilterChange("unit", value)}
              allowClear
              className="w-full"
              showSearch
              filterOption={(input, option) => (option?.children ?? "").toLowerCase().includes(input.toLowerCase())}
            >
              {units.map((unit) => (
                <Option key={unit._id} value={unit._id}>
                  {unit.unitName}
                </Option>
              ))}
            </Select>
          )}
          <DatePicker
            placeholder="Hạn xử lý"
            value={filters.deadlineDay ? moment(filters.deadlineDay, "YYYY-MM-DD") : null}
            onChange={(date) => handleFilterChange("deadlineDay", date ? date.format("YYYY-MM-DD") : null)}
            className="w-full rounded-md"
            format="DD/MM/YYYY"
            allowClear
          />
          <Select
            placeholder="Độ khẩn"
            value={filters.urgency}
            onChange={(value) => handleFilterChange("urgency", value)}
            allowClear
            className="w-full"
          >
            <Option value="normal">Bình thường</Option>
            <Option value="high">Khẩn</Option>
            <Option value="immediately">Hỏa tốc</Option>
          </Select>
          <div className="flex gap-2 col-span-full sm:col-span-1 justify-end">
            <Button type="primary" onClick={handleSearch} className="rounded-md">
              Tìm kiếm
            </Button>
            <Button type="default" onClick={handleResetFilters} className="rounded-md">
              đặt lại
            </Button>
          </div>
        </div>
      </Card>

      {userRole !== "staff" && (
        <Card className="mb-4 md:mb-6 p-3 md:p-4 shadow-sm rounded-lg border border-gray-200">
          <Radio.Group
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value);
              setPagination((prev) => ({ ...prev, current: 1 }));
              fetchDocuments(1, pagination.pageSize);
            }}
            className="space-x-2"
            optionType="button"
            buttonStyle="solid"
          >
            <Radio.Button value="all">Tất cả</Radio.Button>
            <Radio.Button value="sent">Văn bản đi</Radio.Button>
            <Radio.Button value="received">Văn bản đến</Radio.Button>
          </Radio.Group>
        </Card>
      )}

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
        {selectedDocument && (
          <div className="space-y-4 p-4">
            <Card size="small" className="border-gray-200 rounded-lg">
              <div className="flex justify-between items-center">
                <p className="text-gray-700 mb-0">
                  Loại tài liệu: <Tag color="cyan">{selectedDocument.docVariant?.docVariantName || "N/A"}</Tag>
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
                <p>
                  <strong>Người ký:</strong> {selectedDocument.signer?.name || "N/A"}
                </p>
                <p>
                  <strong>Phòng ban:</strong> {selectedDocument.departments?.map((dept) => dept.departmentName).join(", ") || "N/A"}
                </p>
                <p>
                  <strong>Đơn vị nhận :</strong>{" "}
                  {selectedDocument.executors?.map((exec) => findExecutorName(exec.executorId)).join(", ") || "N/A"}
                </p>
                {selectedDocument.docType === "received" && (
                  <p>
                    <strong>Cơ quan ban hành:</strong> {selectedDocument.unit?.unitName || "N/A"}
                  </p>
                )}
                <p>
                  <strong>Người nhận :</strong>{" "}
                  {selectedDocument.assignedToUsers?.map((assign) => findExecutorName(assign.userId?._id || assign.userId)).join(", ") || "N/A"}
                </p>
              </Card>
              <Card size="small" className="border-gray-200 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2 border-b pb-1">Thông tin pháp lý</h3>
                <p>
                  <strong>Số/Ký hiệu:</strong> {selectedDocument.docNum || "N/A"}/{selectedDocument.docCode || "N/A"}
                </p>
                <p>
                  <strong>Ngày ban hành:</strong> {selectedDocument.createdAt ? moment(selectedDocument.createdAt).format("DD/MM/YYYY") : "N/A"}
                </p>
                <p>
                  <strong>Hạn xử lý:</strong> {selectedDocument.deadlineDay ? moment(selectedDocument.deadlineDay).format("DD/MM/YYYY") : "N/A"}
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
        {selectedDocument && <p className="text-gray-700 whitespace-pre-wrap">{selectedDocument.note || "Không có ghi chú"}</p>}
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

export default DocumentList;