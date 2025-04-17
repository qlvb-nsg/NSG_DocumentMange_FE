import { useState, useEffect } from 'react';
import { Form, Input, Select, Button, DatePicker, Upload, message, Row, Col, Card, Space, Tooltip, Collapse } from 'antd';
import { UploadOutlined, InfoCircleOutlined, SaveOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { getAllUsers } from '../../api/auth';
import { getAllDocVariants } from '../../api/docVariantApi';
import { getDocumentById } from '../../api/documentApi';
import { createRepliedDoc } from '../../api/repliedDocApi';
import { getDocumentsByUserAndType } from '../../api/documentApi';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';
import dayjs from 'dayjs';

const { Option } = Select;
const { Panel } = Collapse;

const ReplyDocForm = () => {
  const [form] = Form.useForm();
  const [userId, setUserId] = useState(null);
  const [fileList, setFileList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [docVariants, setDocVariants] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [users, setUsers] = useState([]);
  const [isRepresentForDisabled, setIsRepresentForDisabled] = useState(false);
  const location = useLocation();
  // eslint-disable-next-line no-unused-vars
  const navigate = useNavigate();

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

  useEffect(() => {
    if (!userId) return;

    const fetchData = async () => {
      try {
        const [usersRes, docVariantsRes, documentsRes] = await Promise.all([
          getAllUsers(),
          getAllDocVariants(),
          getDocumentsByUserAndType(userId, 'received', 1, 10),
        ]);

        // Filter users to only include managers
        const fetchedUsers = usersRes.users || [];
        const managers = fetchedUsers.filter(user => user.role === 'manager' ||  user.role === 'admin' );
        setUsers(managers); // Set only managers
        setDocVariants(docVariantsRes || []);
        setDocuments(documentsRes.data || []);

        const documentId = location.state?.documentId;
        if (documentId) {
          const docResponse = await getDocumentById(documentId);
          if (docResponse && docResponse.success && docResponse.data) {
            const selectedDoc = docResponse.data;
            const originalSender = managers.find(u => u._id === selectedDoc.sentBy?._id);

            form.setFieldsValue({
              repliedDoc: selectedDoc._id,
              docVariant: selectedDoc.docVariant?._id,
              replyAt: dayjs(),
            });

            if (originalSender && (originalSender.role === 'manager' || originalSender.role === 'admin')) {
              form.setFieldsValue({
                representFor: [`User|${originalSender._id}`]
              });
              setIsRepresentForDisabled(true);
            } else {
              form.setFieldsValue({ representFor: [] });
            }
          } else {
            console.error('Original document not found or error fetching:', docResponse?.message);
            message.error('Không thể tải thông tin văn bản gốc.');
            form.setFieldsValue({ replyAt: dayjs(), representFor: [] });
          }
        } else {
          form.setFieldsValue({ replyAt: dayjs(), representFor: [] });
        }
      } catch (error) {
        console.error('Lỗi khi tải dữ liệu:', error);
        message.error('Không thể tải dữ liệu cần thiết.');
      }
    };
    fetchData();
  }, [userId, form, location.state]);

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

      // Only send repliedDoc, docNum, docCode if they have values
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

      fileList.forEach(file => formDataToSend.append('files', file.originFileObj));

      const response = await createRepliedDoc(formDataToSend);

      message.success(response.message || 'Tạo văn bản trả lời thành công', 3);
      setIsRepresentForDisabled(false);
      form.resetFields();
      setFileList([]);
    } catch (err) {
      console.error('Lỗi khi gửi repliedDoc:', err);
      message.error(err.response?.data?.message || 'Đã xảy ra lỗi khi gửi văn bản trả lời', 3);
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
    } else {
      form.setFieldsValue({
        docVariant: undefined, // Reset if no repliedDoc is selected
      });
    }
  };

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 via-white to-gray-100 min-h-screen transition-all duration-500">
      <Card
        title={
          <Space>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">văn bản trình ký</h1>
            <Tooltip title="Điền thông tin để tạo văn bản trả lời (Ctrl+S để lưu)">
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
            <Panel header={<span className="font-semibold text-lg text-gray-800">Thông tin văn bản</span>} key="1">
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
                    label="Số ký hiệu"
                  >
                    <Select
                      placeholder="Số ký hiệu văn bản (không bắt buộc)"
                      onChange={handleRepliedDocChange}
                      className="input-shadow"
                      allowClear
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
                    label="Thời gian trình ký"
                    rules={[{ required: true, message: 'Vui lòng kiểm tra thời gian trình ký!' }]}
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
                    label="Đơn vị/ người nhận"
                    rules={[{ required: true, message: 'Vui lòng chọn ít nhất một người hoặc phòng ban!' }]}
                    tooltip={isRepresentForDisabled
                        ? "Tự động trình ký cho người gửi gốc "
                        : "Chọn các tài khoản Quản lý hoặc phòng ban sẽ xử lý văn bản này"
                    }
                  >
                    <Select
                      mode="multiple"
                      showSearch
                      placeholder={isRepresentForDisabled ? "Tự động trình ký" : "Tìm kiếm theo tên quản lý"}
                      filterOption={(input, option) => option?.children?.toLowerCase().includes(input.toLowerCase())}
                      className="input-shadow"
                      disabled={isRepresentForDisabled}
                    >
                      {users.map(user => (
                        <Option key={`User|${user._id}`} value={`User|${user._id}`}>{user.name}</Option>  
                      ))} 
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item
                    name="shortDescription"
                    label="Trích yếu (tóm tắt nội dung trình kỳ)"
                    rules={[{ required: true, message: 'Vui lòng nhập trích yếu!' }]}
                    tooltip="Tóm tắt nội dung văn bản trình ký"
                  >
                    <Input.TextArea rows={4} placeholder="Nhập trích yếu" className="input-shadow resize-none" />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item name="files" label="tệp đính kèm" tooltip="Tải lên tệp liên quan (nếu có)">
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

          <div className="mt-8 text-right  space-x-2">
          <Button
                onClick={() => navigate(-1)}
                size="large"
                disabled={loading}
              >
                Hủy
              </Button> 
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="large"
              icon={<SaveOutlined />}
              className="btn-submit"
            >
             Lưu và Trình ký
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default ReplyDocForm;