/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */
import { useState } from "react";
import { Form, Select, Switch, Button, Row, Col, Input, DatePicker, Table, Collapse, Upload, message, Typography } from "antd";
import { PlusOutlined, UploadOutlined, UsergroupAddOutlined, FilePdfOutlined, FileWordOutlined, FileExcelOutlined } from "@ant-design/icons";

const { Option } = Select;
const { Panel } = Collapse;
const { Text } = Typography;

// UserRecipientField Component
const UserRecipientField = ({ onSwitchChange, isInterconnected, onSearch, options, loading, toggleConfig }) => {
  return (
    <Form.Item
      label="Nơi nhận"
      name="recipient"
      className="flex flex-col justify-start"
      rules={[{ required: true, message: "Vui lòng chọn nơi nhận!" }]} >
      <Row gutter={16}>
        <Col span={16}>
          <Select
            showSearch
            placeholder="Nhập tối thiểu 1 ký tự để tìm kiếm"
            filterOption={true}
            onSearch={onSearch}
            loading={loading}
            style={{ width: "70%" }}
          >
            {options.map((user) => (
              <Option key={user.id} value={user.username}>
                {user.username}
              </Option>
            ))}
          </Select>
        </Col>
      </Row>
    </Form.Item>
  );
};

// Main Component: IssueDocuments
const IssueDocuments = () => {
  const [form] = Form.useForm();
  const [isInterconnected, setIsInterconnected] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState([]);
  const [fileList, setFileList] = useState([]);

  // Handle search for user recipients
  const handleSearch = async (value) => {
    if (!value) {
      setOptions([]);
      return;
    }
    setLoading(true);

    // Simulate API call
    const mockApiFetchUsers = (searchTerm) =>
      new Promise((resolve) => {
        setTimeout(() => {
          resolve([
            { id: 1, username: "user1@example.com" },
            { id: 2, username: "user2@example.com" },
            { id: 3, username: "user3@example.com" },
          ].filter((user) => user.username.includes(searchTerm)));
        }, 500);
      });

    const results = await mockApiFetchUsers(value);
    setOptions(results);
    setLoading(false);
  };

  const onSwitchChange = (checked) => setIsInterconnected(checked);

  const toggleConfig = () => setIsConfigOpen(!isConfigOpen);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      console.log("Saving data: ", values);
      message.success("Lưu thành công!");
    } catch (error) {
      message.error("Có lỗi khi lưu dữ liệu.");
    }
  };

  const handleUploadChange = ({ fileList }) => setFileList(fileList);

  const beforeUpload = (file) => {
    const isImage = file.type.startsWith("image/");
    const isPDF = file.type === "application/pdf";
    const isWord = file.type === "application/msword" || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    const isExcel = file.type === "application/vnd.ms-excel" || file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    const isValidFileType = isImage || isPDF || isWord || isExcel;

    if (!isValidFileType) {
      message.error("Chỉ hỗ trợ hình ảnh, PDF, Word và Excel.");
      return false; // Ngừng tải tệp nếu không hợp lệ
    }

    const isValidSize = file.size / 1024 / 1024 < 50; // Giới hạn kích thước tệp tối đa là 50MB
    if (!isValidSize) {
      message.error("Kích thước tệp tối đa là 50MB.");
      return false; // Ngừng tải tệp nếu kích thước quá lớn
    }

    return true; // Chấp nhận tải tệp nếu hợp lệ
  };

  const handleRemoveFile = (file) => {
    const newFileList = fileList.filter((f) => f.uid !== file.uid);
    setFileList(newFileList);
  };

  const columns = [
    { title: "STT", dataIndex: "index", key: "index" },
    { title: "Số/Ký hiệu", dataIndex: "code", key: "code" },
    { title: "Ngày phát hành", dataIndex: "releaseDate", key: "releaseDate" },
    { title: "Trích yếu", dataIndex: "summary", key: "summary" },
    { title: "Thao tác", key: "actions", render: () => <Button danger>Xóa</Button> },
  ];

  const data = [];

  const resetForm = () => {
    form.resetFields();
    setFileList([]);
  };

  return (
    <div className="p-6 bg-gray-100">
      <h2 className="text-lg font-bold mb-4">Ban hành văn bản</h2>

      <Collapse defaultActiveKey={["1"]}>
        {/* Thông tin chung */}
        <Panel header="Thông tin chung" key="1">
          <Form form={form} layout="vertical" className="grid grid-cols-2 gap-x-6">
            <Form.Item label="Loại văn bản" name="documentType" rules={[{ required: true, message: "Vui lòng chọn loại văn bản!" }]}>
              <Select className="border">
                <Option value="contract">Hợp đồng</Option>
                <Option value="decision">Quyết định</Option>
                <Option value="plan">Kế hoạch</Option>
                <Option value="plan">...</Option>
            
              </Select>
            </Form.Item>

            <Form.Item label="Ngày văn bản" name="documentDate" rules={[{ required: true }]}>
              <DatePicker className="w-full border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Ngày nhận văn bản" name="receivedDate">
              <DatePicker className="w-full border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Số ký hiệu văn bản" name="documentCode">
              <Input className="w-20 border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Người ký" name="signer">
              <Input className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Chức vụ" name="position">
              <Input className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Đơn vị tham mưu văn bản" name="advisoryUnit">
              <Input className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Nơi nhận (Đơn vị chủ trì)" name="mainRecipient">
              <Input className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Nơi nhận (Đơn vị phối hợp)" name="coordinatingUnit">
              <Input className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Ý kiến bút phê chỉ của lãnh đạo" name="leaderNote">
              <Input.TextArea className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Số lượng phát hành" name="quantityIssued">
              <Input className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Nơi lưu" name="storageLocation">
              <Input className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Trích yếu" name="summary">
              <Input.TextArea className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <Form.Item label="Ghi chú" name="note">
              <Input.TextArea className="border border-gray-300 p-2 rounded-md" />
            </Form.Item>

            <UserRecipientField
              onSwitchChange={onSwitchChange}
              isInterconnected={isInterconnected}
              onSearch={handleSearch}
              options={options}
              loading={loading}
              toggleConfig={toggleConfig}
              isConfigOpen={isConfigOpen}
            />
          </Form>
        </Panel>

        {/* Tài liệu đính kèm */}
        <Panel header="Tài liệu đính kèm" key="3">
          <Upload
            multiple
            fileList={fileList}
            onChange={handleUploadChange}
            beforeUpload={beforeUpload}
            onRemove={handleRemoveFile}
          >
            <Button icon={<UploadOutlined />}>Tải tệp lên</Button>
          </Upload>
          <div className="mt-4 flex flex-wrap space-x-4">
            {fileList.map((file) => (
              <div key={file.uid} className="flex items-center space-x-2">
                {file.type.startsWith("image/") && <img src={URL.createObjectURL(file.originFileObj)} alt="Preview" className="w-24 h-24" />}
                {file.type === "application/pdf" && <FilePdfOutlined />}
                {file.type === "application/msword" && <FileWordOutlined />}
                {file.type === "application/vnd.ms-excel" && <FileExcelOutlined />}
                <span>{file.name}</span>
              </div>
            ))}
          </div>
        </Panel>
      </Collapse>

      <div className="mt-4 flex justify-between">
        <Button type="default" onClick={resetForm}>Reset</Button>
        <Button type="primary" onClick={handleSave}>Lưu</Button>
      </div>
    </div>
  );
};

export default IssueDocuments;
