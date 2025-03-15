import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Form, Input, Select, Button, DatePicker, Upload, message, Row, Col, Card, Space, Tooltip, Collapse } from 'antd';
import { UploadOutlined, InfoCircleOutlined, SaveOutlined } from '@ant-design/icons';
import { getAllUsers } from '../../api/auth';
import { getAllDepartments } from '../../api/DepartmentAPI';
import { getAllDocVariants } from '../../api/docVariantApi';
import { getDocumentsByUserAndType } from '../../api/documentApi';
import { getRepliedDocById, updateRepliedDoc } from '../../api/repliedDocApi';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';
import dayjs from 'dayjs';

const { Option } = Select;
const { Panel } = Collapse;

const EditRepliedDoc = () => {
  const [form] = Form.useForm();
  const { id } = useParams(); // Lấy repliedDoc ID từ URL
  const navigate = useNavigate();
  const [userId, setUserId] = useState(null);
  const [fileList, setFileList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [docVariants, setDocVariants] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);

  // Lấy userId từ token
  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (token) {
      try {
        const decodedToken = jwtDecode(token);
        setUserId(decodedToken.userId || decodedToken.id);
      } catch (err) {
        console.error('Invalid token:', err);
        message.error('Token không hợp lệ. Vui lòng đăng nhập lại.');
      }
    } else {
      message.error('Không tìm thấy token. Vui lòng đăng nhập lại.');
    }
  }, []);

  // Fetch dữ liệu ban đầu và chi tiết repliedDoc
  useEffect(() => {
    if (!userId || !id) return;

    const fetchData = async () => {
      try {
        const [usersRes, departmentsRes, docVariantsRes, documentsRes, repliedDocRes] = await Promise.all([
          getAllUsers(),
          getAllDepartments(),
          getAllDocVariants(),
          getDocumentsByUserAndType(userId, 'received', 1, 10),
          getRepliedDocById(id),
        ]);

        setUsers(usersRes.users || []);
        setDepartments(departmentsRes?.AllDepartment || []);
        setDocVariants(docVariantsRes || []);
        setDocuments(documentsRes.data || []);

        // Populate form với dữ liệu repliedDoc
        const repliedDoc = repliedDocRes.data || repliedDocRes;
        form.setFieldsValue({
          docVariant: repliedDoc.docVariant?._id || repliedDoc.docVariant,
          repliedDoc: repliedDoc.repliedDoc?._id || repliedDoc.repliedDoc,
          shortDescription: repliedDoc.shortDescription || '',
          replyAt: repliedDoc.replyAt ? dayjs(repliedDoc.replyAt) : dayjs(),
          representFor: repliedDoc.representFor?.map(item => `${item.representForType}|${item.representForId}`) || [],
        });

        // Hiển thị danh sách file hiện có
        if (repliedDoc.files && repliedDoc.files.length > 0) {
          setFileList(repliedDoc.files.map(file => ({
            uid: file.fileId,
            name: file.fileName,
            status: 'done',
            url: `https://drive.google.com/file/d/${file.fileId}/view`,
          })));
        }
      } catch (error) {
        console.error('Lỗi khi tải dữ liệu:', error);
        message.error('Không thể tải dữ liệu');
      }
    };
    fetchData();
  }, [userId, id, form]);

  const handleFileChange = ({ fileList }) => {
    setFileList(fileList);
  };

  const handleSubmit = async (values) => {
    if (!userId) {
      message.error('Người dùng chưa xác thực. Vui lòng đăng nhập.');
      return;
    }

    setLoading(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('replyBy', userId);
      formDataToSend.append('status', 'pending');
      formDataToSend.append('docVariant', values.docVariant);

      // Chỉ gửi repliedDoc, docNum, docCode nếu có giá trị
      if (values.repliedDoc) {
        formDataToSend.append('repliedDoc', values.repliedDoc);
        const selectedDoc = documents.find(doc => doc._id === values.repliedDoc);
        if (selectedDoc) {
          formDataToSend.append('docNum', selectedDoc.docNum || '');
          formDataToSend.append('docCode', selectedDoc.docCode || '');
        }
      }

      formDataToSend.append('replyAt', values.replyAt.format('YYYY-MM-DD HH:mm'));
      formDataToSend.append('shortDescription', values.shortDescription);

      const representFor = values.representFor.map(item => {
        const [type, id] = item.split('|');
        return { representForId: id, representForType: type };
      });
      formDataToSend.append('representFor', JSON.stringify(representFor));

      fileList.forEach(file => {
        if (file.originFileObj) {
          formDataToSend.append('files', file.originFileObj);
        }
      });

      const response = await updateRepliedDoc(id, formDataToSend);
      message.success(response.message || 'Cập nhật văn bản trả lời thành công', 3);
      navigate('/getAllRepliedDoc');
    } catch (err) {
      console.error('Lỗi khi cập nhật repliedDoc:', err);
      message.error(err.response?.data?.message || 'Đã xảy ra lỗi khi cập nhật văn bản trả lời', 3);
    } finally {
      setLoading(false);
    }
  };

  const handleRepliedDocChange = (value) => {
    const selectedDoc = documents.find(doc => doc._id === value);
    if (selectedDoc) {
      form.setFieldsValue({
        docVariant: selectedDoc.docVariant?._id,
      });
    }
  };

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 via-white to-gray-100 min-h-screen transition-all duration-500">
      <Card
        title={
          <Space>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Chỉnh sửa văn bản trả lời</h1>
            <Tooltip title="Điền thông tin để chỉnh sửa văn bản trả lời (Ctrl+S để lưu)">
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
          onFinish={handleSubmit}
          initialValues={{ representFor: [], replyAt: dayjs() }}
          className="form-custom"
          onKeyDown={(e) => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); form.submit(); } }}
        >
          <Collapse defaultActiveKey={['1']} expandIconPosition="right" ghost className="custom-collapse">
            <Panel header={<span className="font-semibold text-lg text-gray-800">Thông tin văn bản trả lời</span>} key="1">
              <Row gutter={[24, 16]}>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="docVariant"
                    label="Loại văn bản"
                    rules={[{ required: true, message: 'Vui lòng chọn loại văn bản!' }]}
                  >
                    <Select placeholder="Chọn loại văn bản" className="input-shadow">
                      {docVariants.map(variant => (
                        <Option key={variant._id} value={variant._id}>{variant.docVariantName}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="repliedDoc"
                    label="Số ký hiệu văn bản"
                    tooltip="Không bắt buộc - Chọn văn bản liên quan nếu có"
                  >
                    <Select
                      placeholder="Chọn số ký hiệu văn bản (không bắt buộc)"
                      onChange={handleRepliedDocChange}
                      className="input-shadow"
                      allowClear // Cho phép xóa lựa chọn
                    >
                      {documents.map(doc => (
                        <Option key={doc._id} value={doc._id}>
                          {doc.docNum && doc.docCode ? `${doc.docNum}/${doc.docCode}` : doc.docCode || doc.docNum || doc._id}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="replyAt"
                    label="Thời gian trả lời"
                    rules={[{ required: true, message: 'Vui lòng kiểm tra thời gian trả lời!' }]}
                  >
                    <DatePicker
                      value={dayjs()}
                      format="YYYY-MM-DD HH:mm"
                      style={{ width: '100%' }}
                      disabled
                      className="input-shadow"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item
                    name="representFor"
                    label="Đơn vị/Người nhận văn bản"
                    rules={[{ required: true, message: 'Vui lòng chọn ít nhất một đơn vị đại diện!' }]}
                    tooltip="Chọn đơn vị hoặc cá nhân nhận văn bản trả lời"
                  >
                    <Select
                      mode="multiple"
                      showSearch
                      placeholder="Tìm kiếm theo tên hoặc phòng ban"
                      filterOption={(input, option) => option?.children?.toLowerCase().includes(input.toLowerCase())}
                      className="input-shadow"
                    >
                      {users.map(user => (
                        <Option key={`User|${user._id}`} value={`User|${user._id}`}>{user.name}</Option>
                      ))}
                      {departments.map(department => (
                        <Option key={`Department|${department._id}`} value={`Department|${department._id}`}>
                          {department.departmentName}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item
                    name="shortDescription"
                    label="Trích yếu"
                    rules={[{ required: true, message: 'Vui lòng nhập trích yếu!' }]}
                    tooltip="Tóm tắt nội dung văn bản trả lời"
                  >
                    <Input.TextArea rows={4} placeholder="Nhập trích yếu" className="input-shadow resize-none" />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item name="files" label="File đính kèm" tooltip="Tải lên tệp liên quan (nếu có)">
                    <Upload
                      multiple
                      fileList={fileList}
                      onChange={handleFileChange}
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
                  </Form.Item>
                </Col>
              </Row>
            </Panel>
          </Collapse>

          <div className="mt-8 text-right">
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="large"
              icon={<SaveOutlined />}
              className="btn-submit"
            >
              Cập nhật văn bản trả lời
            </Button>
            <Button
              size="large"
              className="ml-4"
              onClick={() => navigate('/getAllRepliedDoc')}
            >
              Hủy
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default EditRepliedDoc;