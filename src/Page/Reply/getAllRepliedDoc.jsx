import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Table, Button, message, Modal, Tag, Popconfirm, Input, Upload, Form, Pagination } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import {
  fetchAllRepliedDocs,
  fetchRepliedDocsByUserId,
  createRepliedDoc,
  processRepliedDoc,
  deleteRepliedDoc,
} from "../../api/repliedDocApi";

const RepliedDocList = () => {
  const [repliedDocs, setRepliedDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalDocs, setTotalDocs] = useState(0);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const pageSize = 10;

  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      const decodedToken = jwtDecode(token);
      setUserRole(decodedToken.role);
      setUserId(decodedToken.userId);
      console.log(decodedToken);
    }
  }, []);
  
  useEffect(() => {
    if (userRole && userId) {
      fetchRepliedDocs();
    }
  }, [currentPage, userRole, userId]);
  
  const fetchRepliedDocs = async () => {
    if (!userRole || !userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      let response;
      if (userRole === "manager") {
        response = await fetchAllRepliedDocs(currentPage, pageSize);
      } else {
        response = await fetchRepliedDocsByUserId(userId, currentPage, pageSize);
      }
      setRepliedDocs(response.data);
      setTotalDocs(response.total);
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể tải danh sách văn bản trình ký!");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReplyDoc = async (values) => {
    const formData = new FormData();
    Object.keys(values).forEach((key) => {
      if (key === "files") {
        values[key].forEach((file) => formData.append("files", file.originFileObj));
      } else {
        formData.append(key, values[key]);
      }
    });
    formData.append("replyBy", userId);

    try {
      await createRepliedDoc(formData);
      message.success("Tạo văn bản trình ký thành công!");
      fetchRepliedDocs();
      form.resetFields();
      setIsModalVisible(false);
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể tạo văn bản trình ký!");
    }
  };

  const handleUpdateStatus = async (docId, action) => {
    try {
      await processRepliedDoc(docId, action);
      message.success(`Đã ${action === "approve" ? "duyệt" : "từ chối"} văn bản!`);
      fetchRepliedDocs();
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể cập nhật trạng thái!");
    }
  };

  const handleDelete = async (docId) => {
    try {
      await deleteRepliedDoc(docId, userId);
      message.success("Xóa văn bản thành công!");
      fetchRepliedDocs();
    // eslint-disable-next-line no-unused-vars
    } catch (error) {
      message.error("Không thể xóa văn bản!");
    }
  };

  const columns = [
    { title: "STT", render: (text, record, index) => (currentPage - 1) * pageSize + index + 1 },
    { title: "Người trình ký", dataIndex: "replyBy", key: "replyBy", render: (replyBy) => replyBy || "N/A" },
    { title: "Trích yếu", dataIndex: "shortDescription", key: "shortDescription" },
    { title: "Ngày trình ký", dataIndex: "replyAt", key: "replyAt", render: (date) => new Date(date).toLocaleDateString() },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={status === "approved" ? "green" : status === "rejected" ? "red" : "blue"}>
          {status === "approved" ? "Đã duyệt" : status === "rejected" ? "Đã từ chối" : "Chờ duyệt"}
        </Tag>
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
        <div>
          {/* Chỉ hiển thị nút Sửa và Xóa nếu không phải là manager */}
          {userRole !== "manager" && (
            <>
              <Button size="small" onClick={() => navigate(`/repliedDocs/edit/${record._id}`)}>
                Sửa
              </Button>
              <Popconfirm title="Bạn chắc chắn muốn xóa?" onConfirm={() => handleDelete(record._id)}>
                <Button size="small" danger className="ml-2">
                  Xóa
                </Button>
              </Popconfirm>
            </>
          )}
          {/* Nút Duyệt và Từ chối chỉ dành cho manager khi trạng thái là pending */}
          {userRole === "manager" && record.status === "pending" && (
            <>
              <Button size="small" type="primary" className="ml-2" onClick={() => handleUpdateStatus(record._id, "approve")}>
                Duyệt
              </Button>
              <Button size="small" danger className="ml-2" onClick={() => handleUpdateStatus(record._id, "reject")}>
                Từ chối
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Danh sách văn bản trình ký</h2>

      <Table columns={columns} dataSource={repliedDocs} rowKey="_id" loading={loading} pagination={false} />
      <Pagination
        className="mt-4 flex justify-end"
        current={currentPage}
        total={totalDocs}
        pageSize={pageSize}
        onChange={(page) => setCurrentPage(page)}
      />

      <Modal title="Tạo văn bản trình ký" open={isModalVisible} onCancel={() => setIsModalVisible(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleCreateReplyDoc}>
          <Form.Item name="shortDescription" label="Trích yếu" rules={[{ required: true, message: "Vui lòng nhập trích yếu" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="replyAt" label="Ngày trình ký" rules={[{ required: true, message: "Vui lòng chọn ngày" }]}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="docVariant" label="Loại văn bản">
            <Input />
          </Form.Item>
          <Form.Item name="repliedDoc" label="Văn bản liên quan">
            <Input />
          </Form.Item>
          <Form.Item name="representFor" label="Đại diện cho">
            <Input />
          </Form.Item>
          <Form.Item name="files" label="Tệp đính kèm" valuePropName="fileList" getValueFromEvent={(e) => e.fileList}>
            <Upload multiple listType="text" beforeUpload={() => false}>
              <Button icon={<UploadOutlined />}>Chọn tệp</Button>
            </Upload>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit">
              Tạo
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default RepliedDocList;