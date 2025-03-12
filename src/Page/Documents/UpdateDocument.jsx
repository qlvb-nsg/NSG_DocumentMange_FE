import { useEffect, useState } from "react";
import { Form, Input, InputNumber, Select, Button, DatePicker, Upload, message, Row, Col, Card, Space, Tooltip, Collapse, Tag, Progress, Modal } from "antd";
import { UploadOutlined, InfoCircleOutlined, SaveOutlined } from "@ant-design/icons";
import { useParams, useNavigate } from "react-router-dom";
import { getDocumentById, updateDocument, getNextDocNum } from "../../api/documentApi";
import { getAllPositions } from "../../api/PositionAPI";
import { getAllDocVariants } from "../../api/docVariantApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import debounce from 'lodash/debounce';
import dayjs from "dayjs";

const { Option } = Select;
const { Panel } = Collapse;

const UpdateDocumentPage = () => {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [existingFiles, setExistingFiles] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [signers, setSigners] = useState([]);
  // eslint-disable-next-line no-unused-vars
  const [positions, setPositions] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [docVariants, setDocVariants] = useState([]);
  const [nextDocNum, setNextDocNum] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const fetchDataAndDocument = async () => {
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

        if (documentId) {
          const response = await getDocumentById(documentId);
          if (!response || !response.success || !response.data) {
            throw new Error("Không tìm thấy tài liệu hoặc dữ liệu không hợp lệ");
          }
          const doc = response.data;

          form.setFieldsValue({
            docType: doc.docType,
            docVariant: doc.docVariant?._id,
            year: doc.year,
            deadlineDay: doc.deadlineDay ? dayjs(doc.deadlineDay) : null,
            docNum: doc.docNum,
            docCode: doc.docCode,
            signer: doc.signer?._id,
            position: doc.position?.positionName,
            departments: doc.departments?.[0]?.departmentName,
            principalIdea: doc.principalIdea,
            numOfPages: doc.numOfPages,
            shortDescription: doc.shortDescription,
            note: doc.note,
            urgency: doc.urgency,
            executors: doc.executors?.map(executor => `${executor.executorType}|${executor.executorId}`),
            assignedToUsers: doc.assignedToUsers?.map(user => user.userId._id),
            createAt: doc.createAt ? dayjs(doc.createAt) : null,
          });

          const formattedFiles = (doc.files || []).map((file, index) => ({
            uid: `existing-${index}`,
            name: file.fileName || 'unknown',
            status: 'done',
            url: file.url || `/uploads/${file.fileId}`,
            fileId: file.fileId,
          }));

          setExistingFiles(formattedFiles);
          setFileList(formattedFiles);
        }
      } catch (error) {
        console.error("Lỗi khi tải dữ liệu:", error);
        message.error(error.message);
      }
    };

    fetchDataAndDocument();
  }, [documentId, form]);

  const handleSignerChange = (signerId) => {
    const selectedSigner = signers.find(signer => signer._id === signerId);
    if (selectedSigner) {
      form.setFieldsValue({
        position: selectedSigner.position?.positionName || '',
        departments: selectedSigner.department?.departmentName || '',
      });
    }
  };

  const handleFileChange = ({ fileList: newFileList }) => {
    setFileList(newFileList);
    const newUploadedFiles = newFileList.filter(file => !file.url);
    setNewFiles(newUploadedFiles);
    setProgress(newUploadedFiles.length > 0 ? 50 : 0);
  };

  const handlePreview = (file) => {
    setPreviewFile(file);
  };

  const handleGetNextDocNum = debounce(async () => {
    const selectedVariant = form.getFieldValue("docVariant");
    const selectedYear = form.getFieldValue("year");
    if (!selectedVariant || !selectedYear) {
      message.warning("Vui lòng chọn loại văn bản và năm!", 2);
      return;
    }
    try {
      const response = await getNextDocNum(selectedVariant, selectedYear);
      if (response.success) {
        setNextDocNum(response.nextDocNum);
        form.setFieldsValue({ docNum: response.nextDocNum });
        message.success(`Số thứ tự tiếp theo: ${response.nextDocNum}`, 2);
      } else {
        message.error("Không thể lấy số thứ tự!", 2);
      }
    } catch (error) {
      console.error("Lỗi khi lấy số thứ tự:", error);
      message.error("Lỗi hệ thống!", 2);
    }
  }, 300);

  const handleUpdate = async (values) => {
    setLoading(true);
    setProgress(10);
    try {
      const formData = new FormData();
      const selectedSigner = signers.find(signer => signer._id === values.signer);
      const positionId = selectedSigner?.position?._id;
      const departmentId = selectedSigner?.department?._id;

      if (!positionId || !departmentId) {
        throw new Error("Thông tin người ký không hợp lệ");
      }

      formData.append('docType', values.docType);
      formData.append('docVariant', values.docVariant);
      formData.append('year', values.year);
      formData.append('deadlineDay', values.deadlineDay?.format("YYYY-MM-DD") || '');
      formData.append('docNum', nextDocNum || values.docNum);
      formData.append('docCode', values.docCode);
      formData.append('signer', values.signer);
      formData.append('position', positionId);
      formData.append('departments', departmentId);
      formData.append('principalIdea', values.principalIdea || '');
      formData.append('numOfPages', values.numOfPages);
      formData.append('shortDescription', values.shortDescription || '');
      formData.append('note', values.note || '');
      formData.append('urgency', values.urgency);
      formData.append('createAt', values.createAt?.format("YYYY-MM-DD"));

      const executors = values.executors.map(executor => {
        const [type, id] = executor.split('|');
        return { executorId: id, executorType: type };
      });
      formData.append('executors', JSON.stringify(executors));

      const assignedToUsers = values.assignedToUsers.map(userId => ({
        userId,
        status: "received",
      }));
      formData.append('assignedToUsers', JSON.stringify(assignedToUsers));

      formData.append('existingFiles', JSON.stringify(existingFiles.map(file => ({
        fileId: file.fileId,
        fileName: file.name,
      }))));

      setProgress(30);
      newFiles.forEach(file => formData.append('files', file.originFileObj));
      setProgress(70);

      await updateDocument(documentId, formData);
      setProgress(100);
      message.success('Cập nhật tài liệu thành công!', 3);
      navigate("/documents/all");
    } catch (error) {
      console.error('Error updating document:', error);
      message.error(`Lỗi: ${error.message}`, 3);
      setProgress(0);
    } finally {
      setLoading(false);
    }
  };

  const urgencyTag = (urgency) => {
    switch (urgency) {
      case 'normal': return <Tag color="blue" className="animate-fade">Bình thường</Tag>;
      case 'high': return <Tag color="orange" className="animate-fade">Khẩn</Tag>;
      case 'immediately': return <Tag color="red" className="animate-fade">Hỏa tốc</Tag>;
      default: return null;
    }
  };

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 via-white to-gray-100 min-h-screen transition-all duration-500">
      <Card
        title={
          <Space>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Cập nhật văn bản</h1>
            <Tooltip title="Cập nhật thông tin văn bản (Ctrl+S để lưu)">
              <InfoCircleOutlined className="text-gray-600 hover:text-blue-500 transition-colors duration-300" />
            </Tooltip>
          </Space>
        }
        bordered={false}
        className="shadow-xl rounded-2xl overflow-hidden transform transition-transform hover:shadow-2xl"
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleUpdate}
          className="form-custom"
          onKeyDown={(e) => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); form.submit(); } }}
        >
          <Collapse defaultActiveKey={['1']} expandIconPosition="right" ghost className="custom-collapse">
            {/* Phần 1: Thông tin văn bản */}
            <Panel header={<span className="font-semibold text-lg text-gray-800">Thông tin văn bản</span>} key="1">
              <Row gutter={[24, 16]}>
                <Col xs={24} md={8}>
                  <Form.Item name="docType" label="Kiểu văn bản" rules={[{ required: true, message: 'Chọn kiểu!' }]}>
                    <Select placeholder="Chọn kiểu văn bản" className="input-shadow">
                      <Option value="sent">Văn bản đi</Option>
                      <Option value="received">Văn bản đến</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="docVariant" label="Loại văn bản" rules={[{ required: true, message: 'Chọn loại!' }]}>
                    <Select placeholder="Chọn loại văn bản" onChange={handleGetNextDocNum} className="input-shadow">
                      {docVariants.map(variant => (
                        <Option key={variant._id} value={variant._id}>{variant.docVariantName}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="year" label="Năm" rules={[{ required: true, message: 'Nhập năm!' }]}>
                    <InputNumber min={1900} max={new Date().getFullYear()} style={{ width: '100%' }} onChange={handleGetNextDocNum} className="input-shadow" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="createAt" label="Ngày văn bản" rules={[{ required: true, message: 'Chọn ngày!' }]}>
                    <DatePicker style={{ width: '100%' }} placeholder="Chọn ngày" className="input-shadow" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="deadlineDay" label="Hạn xử lý" tooltip="Ngày hết hạn xử lý (tuỳ chọn)">
                    <DatePicker style={{ width: '100%' }} placeholder="Chọn ngày" className="input-shadow" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item label="Số văn bản" required tooltip="Số văn bản gồm số thứ tự và ký hiệu">
                    <Space.Compact style={{ width: '100%' }}>
                      <Form.Item name="docNum" noStyle rules={[{ required: true, message: 'Nhập số!' }]}>
                        <InputNumber min={0} placeholder="Tự động" style={{ width: '40%' }} value={nextDocNum} onChange={setNextDocNum} className="input-shadow" />
                      </Form.Item>
                      <Input placeholder="/" disabled style={{ width: '10%', textAlign: 'center' }} />
                      <Form.Item name="docCode" noStyle rules={[{ required: true, message: 'Nhập ký hiệu!' }]}>
                        <Input placeholder="Số ký hiệu" style={{ width: '50%' }} className="input-shadow" />
                      </Form.Item>
                    </Space.Compact>
                    <Button type="link" onClick={handleGetNextDocNum} className="p-0 mt-2 text-blue-600 hover:text-blue-800 transition-colors">
                      Lấy số tự động
                    </Button>
                  </Form.Item>
                </Col>
              </Row>
            </Panel>

            {/* Phần 2: Người ký & Đơn vị */}
            <Panel header={<span className="font-semibold text-lg text-gray-800">Người ký & Đơn vị</span>} key="2">
              <Row gutter={[24, 16]}>
                <Col xs={24} md={8}>
                  <Form.Item name="signer" label="Người ký" rules={[{ required: true, message: 'Chọn người ký!' }]}>
                    <Select
                      placeholder="Chọn người ký"
                      onChange={handleSignerChange}
                      showSearch
                      filterOption={(input, option) => option.children.toLowerCase().includes(input.toLowerCase())}
                      className="input-shadow"
                    >
                      {signers.map(signer => (
                        <Option key={signer._id} value={signer._id}>{signer.name}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="position" label="Chức vụ">
                    <Input disabled placeholder="Tự động điền" className="bg-gray-100 input-shadow" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="departments" label="Phòng ban">
                    <Input disabled placeholder="Tự động điền" className="bg-gray-100 input-shadow" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="executors" label="Đơn vị nhận" tooltip="Chọn đơn vị hoặc cá nhân nhận văn bản">
                    <Select
                      mode="multiple"
                      placeholder="Chọn đơn vị nhận"
                      showSearch
                      filterOption={(input, option) => option.children.toLowerCase().includes(input.toLowerCase())}
                      className="input-shadow"
                    >
                      {users.map(user => (
                        <Option key={`User|${user._id}`} value={`User|${user._id}`}>{user.name} (Cá nhân)</Option>
                      ))}
                      {departments.map(dept => (
                        <Option key={`Department|${dept._id}`} value={`Department|${dept._id}`}>{dept.departmentName} (Phòng ban)</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="assignedToUsers" label="Người nhận" tooltip="Chọn người nhận cụ thể">
                    <Select
                      mode="multiple"
                      placeholder="Chọn người nhận"
                      showSearch
                      filterOption={(input, option) => option.children.toLowerCase().includes(input.toLowerCase())}
                      className="input-shadow"
                    >
                      {users.map(user => (
                        <Option key={user._id} value={user._id}>{user.name}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>
            </Panel>

            {/* Phần 3: Nội dung & Tệp */}
            <Panel header={<span className="font-semibold text-lg text-gray-800">Nội dung & Tệp đính kèm</span>} key="3">
              <Row gutter={[24, 16]}>
                <Col xs={24}>
                  <Form.Item name="shortDescription" label="Trích yếu" tooltip="Tóm tắt nội dung văn bản">
                    <Input.TextArea rows={3} placeholder="Nhập trích yếu nội dung văn bản" className="input-shadow resize-none" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="principalIdea" label="Ý kiến lãnh đạo" tooltip="Ghi chú từ lãnh đạo (nếu có)">
                    <Input.TextArea rows={2} placeholder="Nhập ý kiến bút phê (nếu có)" className="input-shadow" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item name="numOfPages" label="Số lượng phát hành" tooltip="Số bản phát hành">
                    <InputNumber min={0} style={{ width: '100%' }} placeholder="Số trang" className="input-shadow" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item name="urgency" label="Độ khẩn" rules={[{ required: true, message: 'Chọn độ khẩn!' }]}>
                    <Select placeholder="Chọn độ khẩn" onChange={(value) => form.setFieldsValue({ urgency: value })} className="input-shadow">
                      <Option value="normal">{urgencyTag('normal')}</Option>
                      <Option value="high">{urgencyTag('high')}</Option>
                      <Option value="immediately">{urgencyTag('immediately')}</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item name="note" label="Ghi chú" tooltip="Thông tin bổ sung (tuỳ chọn)">
                    <Input.TextArea rows={4} placeholder="Nhập ghi chú nếu cần" className="input-shadow resize-none" />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item name="files" label="Tệp đính kèm" tooltip="Tải lên hoặc thay thế tệp liên quan">
                    <Upload
                      multiple
                      fileList={fileList}
                      onChange={handleFileChange}
                      onPreview={handlePreview}
                      beforeUpload={() => false}
                      className="upload-custom"
                    >
                      <Button
                        icon={<UploadOutlined />}
                        type="dashed"
                        block
                        className="input-shadow hover:bg-gray-50 transition-colors"
                      >
                        Chọn tệp (hỗ trợ nhiều tệp)
                      </Button>
                    </Upload>
                    {fileList.length > 0 && (
                      <Progress
                        percent={progress}
                        size="small"
                        className="mt-3"
                        status={progress === 100 ? 'success' : 'active'}
                        strokeColor={{ '0%': '#108ee9', '100%': '#87d068' }}
                      />
                    )}
                  </Form.Item>
                </Col>
              </Row>
            </Panel>
          </Collapse>

          {/* Nút lưu */}
          <div className="mt-8 text-right">
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="large"
              icon={<SaveOutlined />}
              className="btn-submit"
              disabled={progress > 0 && progress < 100}
            >
              Cập nhật văn bản (Ctrl+S)
            </Button>
          </div>
        </Form>

        {/* Modal Preview */}
        <Modal
          visible={!!previewFile}
          title="Xem trước tệp"
          footer={null}
          onCancel={() => setPreviewFile(null)}
          width={900}
          bodyStyle={{ padding: 0 }}
          className="modal-custom"
        >
          {previewFile && (
            previewFile.type?.includes('image') ? (
              <img src={previewFile.url || URL.createObjectURL(previewFile.originFileObj)} alt="Preview" className="w-full rounded-lg shadow-md" />
            ) : (
              <iframe src={previewFile.url || URL.createObjectURL(previewFile.originFileObj)} className="w-full h-[600px] border-none rounded-lg" title="Preview" />
            )
          )}
        </Modal>
      </Card>
    </div>
  );
};

export default UpdateDocumentPage;