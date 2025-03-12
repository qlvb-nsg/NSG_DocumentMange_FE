import { useState, useEffect } from "react";
import { Form, Input, InputNumber, Select, Button, DatePicker, Upload, message, Row, Col, Card, Space, Tooltip, Collapse, Tag } from "antd";
import { UploadOutlined, InfoCircleOutlined, SaveOutlined } from "@ant-design/icons";
import { getAllPositions } from "../../api/PositionAPI";
import { uploadDocument, getNextDocNum } from "../../api/documentApi";
import { getAllDocVariants } from "../../api/docVariantApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import dayjs from "dayjs";

const { Option } = Select;
const { Panel } = Collapse;

const DocumentForm = () => {
  const [form] = Form.useForm();
  const [signers, setSigners] = useState([]);
  // eslint-disable-next-line no-unused-vars
  const [positions, setPositions] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [docVariants, setDocVariants] = useState([]);
  const [nextDocNum, setNextDocNum] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, positionsRes, departmentsRes, docVariantsRes] = await Promise.all([
          getAllUsers(),
          getAllPositions(),
          getAllDepartments(),
          getAllDocVariants(),
        ]);
        setSigners(usersRes.users || []);
        setUsers(usersRes.users || []);
        setPositions(positionsRes?.AllPosition || []);
        setDepartments(departmentsRes?.AllDepartment || []);
        setDocVariants(docVariantsRes || []);
        form.setFieldsValue({ createAt: dayjs(), urgency: "normal", numOfPages: 1, assignedToUsers: [] });
      } catch (error) {
        console.error("Error fetching data:", error);
        message.error("Không thể tải dữ liệu");
      }
    };
    fetchData();
  }, [form]);

  const handleGetNextDocNum = async () => {
    const selectedVariant = form.getFieldValue("docVariant");
    const selectedYear = form.getFieldValue("year");
    if (!selectedVariant || !selectedYear) {
      message.warning("Vui lòng chọn loại văn bản và năm!");
      return;
    }
    try {
      const response = await getNextDocNum(selectedVariant, selectedYear);
      if (response.success) {
        setNextDocNum(response.nextDocNum);
        form.setFieldsValue({ docNum: response.nextDocNum });
        message.success(`Số thứ tự tiếp theo: ${response.nextDocNum}`);
      } else {
        message.error("Không thể lấy số thứ tự!");
      }
    } catch (error) {
      console.error("Lỗi khi lấy số thứ tự:", error);
      message.error("Lỗi hệ thống khi lấy số thứ tự!");
    }
  };

  const handleFileChange = ({ fileList }) => setFileList(fileList);

  const handleSignerChange = (signerId) => {
    const selectedSigner = signers.find((signer) => signer._id === signerId);
    if (selectedSigner) {
      form.setFieldsValue({
        position: selectedSigner.position?.positionName || "Không có",
        departments: selectedSigner.department?.departmentName || "Không có",
      });
    }
  };

  const getUserIdFromToken = () => {
    const token = Cookies.get("accessToken");
    if (!token) return null;
    const decoded = jwtDecode(token);
    return decoded.userId;
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      console.log("Form values:", values);
      console.log("File list:", fileList);
      setLoading(true);
  
      if (!nextDocNum) {
        await handleGetNextDocNum();
        values.docNum = nextDocNum;
      }
  
      const formData = new FormData();
      const selectedSigner = signers.find((signer) => signer._id === values.signer);
      const positionId = selectedSigner?.position?._id;
      const departmentId = selectedSigner?.department?._id;
      const sentBy = getUserIdFromToken();
  
      if (!positionId || !departmentId || !sentBy) throw new Error("Thông tin không hợp lệ!");
  
      // Chuẩn bị executors
      const executors = (values.executors || []).map((e) => {
        const [type, id] = e.split("|");
        if (!type || !id) throw new Error(`Định dạng không hợp lệ cho executor: ${e}`);
        return { executorId: id, executorType: type };
      });
      console.log("Executors prepared:", executors);
  
      // Chuẩn bị assignedToUsers
      const assignedToUsers = (values.assignedToUsers || []).map((userId) => {
        if (!userId) throw new Error(`ID người nhận không hợp lệ: ${userId}`);
        return { userId, status: "received" };
      });
      console.log("AssignedToUsers prepared:", assignedToUsers);
  
      formData.append("docType", values.docType);
      formData.append("docVariant", values.docVariant);
      formData.append("year", values.year);
      formData.append("deadlineDay", values.deadlineDay?.format("YYYY-MM-DD") || "");
      formData.append("docNum", values.docNum || nextDocNum);
      formData.append("docCode", values.docCode);
      formData.append("signer", values.signer);
      formData.append("position", positionId);
      formData.append("departments", JSON.stringify([departmentId]));
      formData.append("principalIdea", values.principalIdea || "");
      formData.append("numOfPages", values.numOfPages);
      formData.append("shortDescription", values.shortDescription || "");
      formData.append("note", values.note || "");
      formData.append("sentBy", sentBy);
      formData.append("urgency", values.urgency);
      formData.append("createAt", values.createAt?.format("YYYY-MM-DD"));
  
      // Thử gửi dưới dạng mảng object (định dạng hiện tại)
      formData.append("executors", JSON.stringify(executors));
      formData.append("assignedToUsers", JSON.stringify(assignedToUsers));
  
      // Nếu lỗi vẫn xảy ra, thử gửi dưới dạng mảng ID thuần túy (bỏ comment nếu cần)
      // formData.append("executors", JSON.stringify(executors.map(e => e.executorId)));
      // formData.append("assignedToUsers", JSON.stringify(assignedToUsers.map(u => u.userId)));
  
      fileList.forEach((file) => {
        if (file.originFileObj) {
          formData.append("files", file.originFileObj);
        }
      });
  
      const response = await uploadDocument(formData);
      console.log("Response from server:", response);
      message.success("Tải lên tài liệu thành công!");
      form.resetFields();
      setFileList([]);
      setNextDocNum(null);
    } catch (error) {
      if (error.errorFields) {
        const firstErrorField = error.errorFields[0];
        const fieldName = firstErrorField.name[0];
        const errorMessage = firstErrorField.errors[0];
        form.scrollToField(fieldName, { behavior: "smooth", block: "center" });
        message.error(errorMessage);
      } else {
        console.error("Error uploading document:", error);
        const serverErrorMessage = error.response?.data?.message || error.message;
        const serverErrorDetail = error.response?.data?.error || "Không có chi tiết lỗi";
        message.error(`${serverErrorMessage}: ${serverErrorDetail}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const urgencyTag = (urgency) => {
    switch (urgency) {
      case "normal":
        return <Tag color="blue">Bình thường</Tag>;
      case "high":
        return <Tag color="orange">Khẩn</Tag>;
      case "immediately":
        return <Tag color="red">Hỏa tốc</Tag>;
      default:
        return null;
    }
  };

  return (
    <div className="p-6 bg-gradient-to-r from-gray-50 to-gray-100 min-h-screen">
      <Card
        title={
          <Space>
            <h1 className="text-2xl font-bold text-gray-800">Ban hành văn bản</h1>
            <Tooltip title="Điền đầy đủ thông tin để lưu văn bản">
              <InfoCircleOutlined className="text-gray-500" />
            </Tooltip>
          </Space>
        }
        bordered={false}
        className="shadow-lg rounded-xl transition-all hover:shadow-xl"
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} className="form-custom">
          <Collapse defaultActiveKey={["1", "2", "3"]} ghost>
            {/* Phần 1: Thông tin văn bản */}
            <Panel header={<span className="font-semibold text-lg">Thông tin văn bản</span>} key="1">
              <Row gutter={[24, 16]}>
                <Col xs={24} md={8}>
                  <Form.Item name="docType" label="Kiểu văn bản" rules={[{ required: true, message: "Chọn kiểu văn bản!" }]}>
                    <Select placeholder="Chọn kiểu văn bản">
                      <Option value="sent">Văn bản đi</Option>
                      <Option value="received">Văn bản đến</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="docVariant" label="Loại văn bản" rules={[{ required: true, message: "Chọn loại văn bản!" }]}>
                    <Select placeholder="Chọn loại văn bản" onChange={handleGetNextDocNum}>
                      {docVariants.map((variant) => (
                        <Option key={variant._id} value={variant._id}>{variant.docVariantName}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="year"
                    label="Năm"
                    rules={[{ required: true, message: "Nhập năm!" }]}
                    initialValue={new Date().getFullYear()}
                  >
                    <InputNumber min={1900} max={new Date().getFullYear()} style={{ width: "100%" }} onChange={handleGetNextDocNum} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="createAt" label="Ngày văn bản" rules={[{ required: true, message: "Chọn ngày!" }]}>
                    <DatePicker style={{ width: "100%" }} placeholder="Chọn ngày" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="deadlineDay" label="Hạn xử lý">
                    <DatePicker style={{ width: "100%" }} placeholder="Chọn ngày" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item label="Số văn bản" required>
                    <Space.Compact style={{ width: "100%" }}>
                      <Form.Item name="docNum" noStyle rules={[{ required: true, message: "Nhập số!" }]}>
                        <InputNumber min={0} placeholder="Tự động" style={{ width: "40%" }} value={nextDocNum} onChange={setNextDocNum} />
                      </Form.Item>
                      <Input placeholder="/" disabled style={{ width: "10%", textAlign: "center" }} />
                      <Form.Item name="docCode" noStyle rules={[{ required: true, message: "Nhập ký hiệu!" }]}>
                        <Input placeholder="Số ký hiệu" style={{ width: "50%" }} />
                      </Form.Item>
                    </Space.Compact>
                    <Button type="link" onClick={handleGetNextDocNum} className="p-0 mt-1">
                      Lấy số tự động
                    </Button>
                  </Form.Item>
                </Col>
              </Row>
            </Panel>

            {/* Phần 2: Người ký & Đơn vị */}
            <Panel header={<span className="font-semibold text-lg">Người ký & Đơn vị</span>} key="2">
              <Row gutter={[24, 16]}>
                <Col xs={24} md={8}>
                  <Form.Item name="signer" label="Người ký" rules={[{ required: true, message: "Chọn người ký!" }]}>
                    <Select
                      placeholder="Chọn người ký"
                      onChange={handleSignerChange}
                      showSearch
                      filterOption={(input, option) => option.children.toLowerCase().includes(input.toLowerCase())}
                    >
                      {signers.map((signer) => (
                        <Option key={signer._id} value={signer._id}>{signer.name}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="position" label="Chức vụ">
                    <Input disabled placeholder="Tự động điền" className="bg-gray-100" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="departments" label="Phòng ban">
                    <Input disabled placeholder="Tự động điền" className="bg-gray-100" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="executors" label="Đơn vị nhận" rules={[{ required: true, message: "Chọn đơn vị nhận!" }]}>
                    <Select
                      mode="multiple"
                      placeholder="Chọn đơn vị nhận"
                      showSearch
                      filterOption={(input, option) => option.children.toLowerCase().includes(input.toLowerCase())}
                    >
                      {users.map((user) => (
                        <Option key={`User|${user._id}`} value={`User|${user._id}`}>{user.name}</Option>
                      ))}
                      {departments.map((dept) => (
                        <Option key={`Department|${dept._id}`} value={`Department|${dept._id}`}>{dept.departmentName}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="assignedToUsers" label="Người nhận" initialValue={[]}>
                    <Select
                      mode="multiple"
                      placeholder="Chọn người nhận"
                      showSearch
                      filterOption={(input, option) => option.children.toLowerCase().includes(input.toLowerCase())}
                    >
                      {users.map((user) => (
                        <Option key={user._id} value={user._id}>{user.name}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>
            </Panel>

            {/* Phần 3: Nội dung & Tệp */}
            <Panel header={<span className="font-semibold text-lg">Nội dung & Tệp đính kèm</span>} key="3">
              <Row gutter={[24, 16]}>
                <Col xs={24}>
                  <Form.Item name="shortDescription" label="Trích yếu">
                    <Input.TextArea rows={3} placeholder="Nhập trích yếu nội dung văn bản" className="resize-none" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="principalIdea" label="Ý kiến lãnh đạo">
                    <Input.TextArea rows={2} placeholder="Nhập ý kiến bút phê (nếu có)" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item name="numOfPages" label="Số lượng phát hành" initialValue={1} rules={[{ required: true, message: "Nhập số lượng phát hành!" }]}>
                    <InputNumber min={0} style={{ width: "100%" }} placeholder="Số trang" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item name="urgency" label="Độ khẩn" rules={[{ required: true, message: "Chọn độ khẩn!" }]}>
                    <Select placeholder="Chọn độ khẩn" onChange={(value) => form.setFieldsValue({ urgency: value })}>
                      <Option value="normal">{urgencyTag("normal")}</Option>
                      <Option value="high">{urgencyTag("high")}</Option>
                      <Option value="immediately">{urgencyTag("immediately")}</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item name="note" label="Ghi chú">
                    <Input.TextArea rows={4} placeholder="Nhập ghi chú nếu cần" className="resize-none" />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item name="files" label="Tệp đính kèm" rules={[{ required: true, message: "vui lòng chọn file!" }]}>
                    <Upload
                      multiple
                      fileList={fileList}
                      onChange={handleFileChange}
                      beforeUpload={() => false}
                      className="upload-custom"
                    >
                      <Button icon={<UploadOutlined />} type="dashed" block>
                        Chọn tệp (hỗ trợ nhiều tệp)
                      </Button>
                    </Upload>
                  </Form.Item>
                </Col>
              </Row>
            </Panel>
          </Collapse>

          <div className="mt-6 text-right">
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="large"
              icon={<SaveOutlined />}
              className="btn-submit"
            >
              Lưu văn bản
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default DocumentForm;