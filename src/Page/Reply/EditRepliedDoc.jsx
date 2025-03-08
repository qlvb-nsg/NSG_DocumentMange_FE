import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Form, Input, Select, Button, DatePicker, Upload, message, Row, Col } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import moment from 'moment';
import { getAllUsers } from '../../api/auth';
import { getAllDepartments } from '../../api/DepartmentAPI';
import { getAllDocVariants } from '../../api/docVariantApi';
import { getAllDocuments } from '../../api/documentApi';
import { getRepliedDocById, updateRepliedDoc } from '../../api/repliedDocApi';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';

const { Option } = Select;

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
      message.error('Không tìm thấy token. Vui lòng đăng nhập.');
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
          getAllDocuments(1, 10, userId),
          getRepliedDocById(id), // Lấy chi tiết repliedDoc theo ID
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
          shortDescription: repliedDoc.shortDescription,
          replyAt: repliedDoc.replyAt ? moment(repliedDoc.replyAt) : null,
          replyContent: repliedDoc.replyContent || '', // Thêm replyContent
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

  // Xử lý thay đổi file
  const handleFileChange = ({ fileList: newFileList }) => setFileList(newFileList);

  // Xử lý submit form
  const handleSubmit = async (values) => {
    if (!userId) {
      message.error('Người dùng chưa xác thực. Vui lòng đăng nhập.');
      return;
    }

    setLoading(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('replyBy', userId);
      formDataToSend.append('docVariant', values.docVariant);
      formDataToSend.append('repliedDoc', values.repliedDoc);
      formDataToSend.append('shortDescription', values.shortDescription);
      formDataToSend.append('replyAt', values.replyAt?.format('YYYY-MM-DD HH:mm:ss') || new Date().toISOString());
      formDataToSend.append('replyContent', values.replyContent || '');

      // Xử lý representFor
      const representFor = values.representFor.map(item => {
        const [type, id] = item.split('|');
        return { representForId: id, representForType: type };
      });
      formDataToSend.append('representFor', JSON.stringify(representFor));

      // Chỉ append các file mới
      fileList.forEach(file => {
        if (file.originFileObj) {
          formDataToSend.append('files', file.originFileObj);
        }
      });

      const response = await updateRepliedDoc(id, formDataToSend);
      message.success(response.message || 'Cập nhật văn bản trả lời thành công');
      navigate('/getAllRepliedDoc');
    } catch (err) {
      console.error('Lỗi khi cập nhật repliedDoc:', err);
      message.error(err.response?.data?.message || 'Đã xảy ra lỗi khi cập nhật văn bản trả lời');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">Chỉnh sửa văn bản trả lời</h1>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ representFor: [], replyAt: null }}
      >
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="docVariant"
              label="Loại văn bản"
              rules={[{ required: true, message: 'Vui lòng chọn loại văn bản!' }]}
            >
              <Select placeholder="Chọn loại văn bản">
                {docVariants.map(variant => (
                  <Option key={variant._id} value={variant._id}>{variant.docVariantName}</Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="repliedDoc"
              label="Trả lời văn bản"
              rules={[{ required: true, message: 'Vui lòng chọn văn bản trả lời!' }]}
            >
              <Select placeholder="Chọn văn bản trả lời">
                {documents.map(doc => (
                  <Option key={doc._id} value={doc._id}>
                    {doc.shortDescription || doc.docCode || doc._id}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              name="shortDescription"
              label="Trích yếu"
              rules={[{ required: true, message: 'Vui lòng nhập trích yếu!' }]}
            >
              <Input.TextArea rows={4} placeholder="Nhập trích yếu" />
            </Form.Item>
          </Col>
        </Row>
  
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="replyAt"
              label="Thời gian trả lời"
              rules={[{ required: true, message: 'Vui lòng chọn thời gian trả lời!' }]}
            >
              <DatePicker showTime format="YYYY-MM-DD HH:mm:ss" style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="representFor"
              label="Đơn vị đại diện"
              rules={[{ required: true, message: 'Vui lòng chọn ít nhất một đơn vị đại diện!' }]}
            >
              <Select
                mode="multiple"
                showSearch
                placeholder="Tìm kiếm theo tên hoặc phòng ban"
                filterOption={(input, option) => option?.children?.toLowerCase().includes(input.toLowerCase())}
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
        </Row>
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item name="files" label="File đính kèm">
              <Upload multiple fileList={fileList} onChange={handleFileChange} beforeUpload={() => false}>
                <Button icon={<UploadOutlined />}>Chọn file</Button>
              </Upload>
            </Form.Item>
          </Col>
        </Row>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            Cập nhật
          </Button>
          <Button className="ml-2" onClick={() => navigate('/replyDoc')}>
            Hủy
          </Button>
        </Form.Item>
      </Form>
    </>
  );
};

export default EditRepliedDoc;