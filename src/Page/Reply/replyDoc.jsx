import { useState, useEffect } from 'react';
import { Form, Input, Select, Button, DatePicker, Upload, message, Row, Col } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { getAllUsers } from '../../api/auth';
import { getAllDepartments } from '../../api/DepartmentAPI';
import { getAllDocVariants } from '../../api/docVariantApi';
import { getAllDocuments } from '../../api/documentApi';
import { createRepliedDoc } from '../../api/repliedDocApi';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';

const { Option } = Select;

const ReplyDocForm = () => {
  const [form] = Form.useForm();
  const [userId, setUserId] = useState(null);
  const [fileList, setFileList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [docVariants, setDocVariants] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (token) {
      try {
        const decodedToken = jwtDecode(token);
        setUserId(decodedToken.userId || decodedToken.id);
      } catch (err) {
        console.error('Invalid token:', err);
        message.error('Invalid or expired token. Please log in again.');
      }
    } else {
      message.error('No token found. Please log in.');
    }
  }, []);

  useEffect(() => {
    if (!userId) return;

    const fetchData = async () => {
      try {
        const [usersRes, departmentsRes, docVariantsRes, documentsRes] = await Promise.all([
          getAllUsers(),
          getAllDepartments(),
          getAllDocVariants(),
          getAllDocuments(1, 10, userId),
        ]);
        setUsers(usersRes.users || []);
        setDepartments(departmentsRes?.AllDepartment || []);
        setDocVariants(docVariantsRes || []);

        // Lọc chỉ các văn bản đến (received)
        const receivedDocuments = documentsRes.data.filter(doc => doc.docType === 'received');
        setDocuments(receivedDocuments);
      } catch (error) {
        console.error('Error fetching data:', error);
        message.error('Không thể tải dữ liệu');
      }
    };
    fetchData();
  }, [userId]);

  const handleFileChange = ({ fileList }) => setFileList(fileList);

  const handleSubmit = async (values) => {
    if (!userId) {
      message.error('User not authenticated. Please log in.');
      return;
    }

    setLoading(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('replyBy', userId);
      formDataToSend.append('status', 'pending'); // Explicitly set as 'pending'
      formDataToSend.append('docVariant', values.docVariant);
      formDataToSend.append('repliedDoc', values.repliedDoc);
      formDataToSend.append('shortDescription', values.shortDescription);
      formDataToSend.append('replyAt', values.replyAt?.format('YYYY-MM-DD HH:mm') || new Date().toISOString());

      const representFor = values.representFor.map(item => {
        const [type, id] = item.split('|');
        return { representForId: id, representForType: type };
      });
      formDataToSend.append('representFor', JSON.stringify(representFor));

      fileList.forEach(file => {
        formDataToSend.append('files', file.originFileObj);
      });

      const response = await createRepliedDoc(formDataToSend);
      message.success(response.message || 'Tạo văn bản trả lời thành công');
      form.resetFields();
      setFileList([]);
    } catch (err) {
      console.error('Error submitting replyDoc:', err);
      message.error(err.response?.data?.message || 'Đã xảy ra lỗi khi gửi văn bản trả lời');
    } finally {
      setLoading(false);
    }
  };

  const handleRepliedDocChange = (value) => {
    const selectedDoc = documents.find(doc => doc._id === value);
    if (selectedDoc) {
      form.setFieldsValue({ docVariant: selectedDoc.docVariant._id });
    }
  };

  return (
    <>
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">Create Reply Document</h1>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ representFor: [], replyAt: null }}
      >
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="docVariant" label="Loại văn bản" rules={[{ required: true, message: 'Vui lòng chọn loại văn bản!' }]}>
              <Select placeholder="Chọn loại văn bản">
                {docVariants.map(variant => (
                  <Option key={variant._id} value={variant._id}>{variant.docVariantName}</Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="repliedDoc" label="Văn bản trả lời cho" rules={[{ required: true, message: 'Vui lòng chọn văn bản trả lời!' }]}>
              <Select placeholder="Chọn văn bản trả lời" onChange={handleRepliedDocChange}>
                {documents.map(doc => (
                  <Option key={doc._id} value={doc._id}>{doc.shortDescription || doc.docCode || doc._id}</Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item name="representFor" label="Đơn vị đại diện" rules={[{ required: true, message: 'Vui lòng chọn ít nhất một đơn vị đại diện!' }]}>
              <Select mode="multiple" showSearch placeholder="Tìm kiếm theo tên hoặc phòng ban" filterOption={(input, option) => option?.children?.toLowerCase().includes(input.toLowerCase())}>
                {users.map(user => (
                  <Option key={`User|${user._id}`} value={`User|${user._id}`}>{user.name}</Option>
                ))}
                {departments.map(department => (
                  <Option key={`Department|${department._id}`} value={`Department|${department._id}`}>{department.departmentName}</Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item name="shortDescription" label="Trích yếu" rules={[{ required: true, message: 'Vui lòng nhập trích yếu!' }]}>
              <Input.TextArea rows={4} placeholder="Nhập trích yếu" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="replyAt" label="Thời gian trả lời">
              <DatePicker showTime format="YYYY-MM-DD HH:mm" style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="files" label="File đính kèm">
          <Upload multiple fileList={fileList} onChange={handleFileChange} beforeUpload={() => false}>
            <Button icon={<UploadOutlined />}>Chọn file</Button>
          </Upload>
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>Lưu</Button>
        </Form.Item>
      </Form>
    </>
  );
};

export default ReplyDocForm;