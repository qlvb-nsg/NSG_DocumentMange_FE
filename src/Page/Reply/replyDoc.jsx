import { useState, useEffect } from 'react';
import { Form, Input, Select, Button, DatePicker, Upload, message, Row, Col, Card, Space, Collapse } from 'antd';
import { UploadOutlined, SaveOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { getAllUsers } from '../../api/auth';
import { getAllDocVariants } from '../../api/docVariantApi';
import { getDocumentById } from '../../api/documentApi';
import { getAllDepartments } from '../../api/DepartmentAPI';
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
  const [departments, setDepartments] = useState([]);
  const [docVariants, setDocVariants] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [users, setUsers] = useState([]);
  const [isRecipientRequired, setIsRecipientRequired] = useState(false);
  const [isRepliedDocDisabled, setIsRepliedDocDisabled] = useState(false); // Trạng thái disable
  const location = useLocation();
  const navigate = useNavigate();

  // Lấy userId từ token
  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (token) {
      try {
        const decodedToken = jwtDecode(token);
        setUserId(decodedToken.userId || decodedToken.id);
      // eslint-disable-next-line no-unused-vars
      } catch (err) {
        message.error('Token không hợp lệ. Vui lòng đăng nhập lại.');
        navigate('/login');
      }
    } else {
      message.error('Không tìm thấy token. Vui lòng đăng nhập lại.');
      navigate('/login');
    }
  }, [navigate]);

  // Fetch dữ liệu và xử lý documentId từ location state
  useEffect(() => {
    if (!userId) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [usersRes, departmentsRes, docVariantsRes, documentsRes] = await Promise.all([
          getAllUsers(),
          getAllDepartments(),
          getAllDocVariants(),
          getDocumentsByUserAndType(userId, 'received', 1, 100),
        ]);

        const fetchedUsers = usersRes?.users || [];
        const managers = fetchedUsers.filter(user => user.role === 'manager' || user.role === 'admin');
        setUsers(managers);
        setDocVariants(docVariantsRes || []);
        setDepartments(departmentsRes?.AllDepartment || []);
        setDocuments(documentsRes?.data || []);

        const documentIdFromState = location.state?.documentId;
        // const docNumFromState = location.state?.docNum;
        // const docCodeFromState = location.state?.docCode;

        if (documentIdFromState) {
          const docResponse = await getDocumentById(documentIdFromState);
          if (docResponse && docResponse.success && docResponse.data) {
            const selectedDoc = docResponse.data;
            const originalSender = managers.find(u => u._id === selectedDoc.sentBy?._id);

            // Điền form với dữ liệu văn bản gốc
            form.setFieldsValue({
              repliedDoc: selectedDoc._id,
              docVariant: selectedDoc.docVariant?._id,
              replyAt: dayjs(),
              intendedRecipient: originalSender ? [`User|${originalSender._id}`] : [],
            });

            // Vô hiệu hóa trường repliedDoc và đặt isRecipientRequired thành false
            setIsRepliedDocDisabled(true);
            setIsRecipientRequired(false);
          } else {
            message.error('Không thể tải thông tin văn bản gốc để trả lời.');
            form.setFieldsValue({ replyAt: dayjs(), intendedRecipient: [] });
            setIsRecipientRequired(true);
            setIsRepliedDocDisabled(false);
          }
        } else {
          form.setFieldsValue({ replyAt: dayjs(), intendedRecipient: [] });
          setIsRecipientRequired(true);
          setIsRepliedDocDisabled(false);
        }

        // Trigger validation để đảm bảo không có lỗi sau khi điền giá trị
        form.validateFields(['intendedRecipient'], { force: true });
      } catch (error) {
        message.error(`Không thể tải dữ liệu cần thiết: ${error.message || 'Lỗi không xác định'}`);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userId, form, location.state, navigate]);

  // Xử lý thay đổi file upload
  const handleFileChange = ({ fileList: newFileList }) => {
    setFileList(newFileList);
  };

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
      formDataToSend.append('status', 'pending');
      formDataToSend.append('docVariant', values.docVariant);
      formDataToSend.append('shortDescription', values.shortDescription);
      formDataToSend.append('replyAt', values.replyAt.toISOString());

      if (values.repliedDoc) {
        formDataToSend.append('repliedDoc', values.repliedDoc);
      }

      if (values.representFor && values.representFor.length > 0) {
        const representForData = values.representFor.map(item => {
          const [type, id] = item.split('|');
          return { representForId: id, representForType: type };
        });
        formDataToSend.append('representFor', JSON.stringify(representForData));
      }

      const recipientIds = values.intendedRecipient ? values.intendedRecipient.map(item => item.split('|')[1]) : [];
      formDataToSend.append('intendedRecipient', JSON.stringify(recipientIds));

      // eslint-disable-next-line no-unused-vars
      fileList.forEach((file, index) => {
        if (file.originFileObj) {
          formDataToSend.append('files', file.originFileObj, file.name);
        }
      });

      const response = await createRepliedDoc(formDataToSend);
      message.success(response.message || 'Tạo văn bản trình ký thành công!', 3);
      form.resetFields();
      setFileList([]);
      setIsRecipientRequired(true);
      setIsRepliedDocDisabled(false);
      navigate('/getAllRepliedDoc');
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Đã xảy ra lỗi khi gửi văn bản trình ký';
      message.error(errorMsg, 5);
    } finally {
      setLoading(false);
    }
  };

  // Xử lý thay đổi repliedDoc
  const handleRepliedDocChange = (value) => {
    const selectedDoc = documents.find(doc => doc._id === value);
    setIsRecipientRequired(!value);

    if (selectedDoc) {
      const originalSender = users.find(u => u._id === selectedDoc.sentBy?._id);
      form.setFieldsValue({
        docVariant: selectedDoc.docVariant?._id,
        intendedRecipient: originalSender ? [`User|${originalSender._id}`] : [],
      });
    } else {
      form.setFieldsValue({
        docVariant: undefined,
        intendedRecipient: [],
      });
    }

    form.validateFields(['intendedRecipient'], { force: true });
  };

  return (
    <div className="p-4 md:p-8 bg-gradient-to-br from-gray-50 via-white to-gray-100 min-h-screen transition-all duration-500">
      <Card
        title={
          <Space className="w-full justify-between">
            <h1 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight mb-0">
              Tạo Văn Bản Trình Ký
            </h1>
          </Space>
        }
        bordered={false}
        className="shadow-lg rounded-lg overflow-hidden"
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{ replyAt: dayjs() }}
          className="form-custom"
        >
          <Collapse defaultActiveKey={['1']} expandIconPosition="right" ghost className="custom-collapse -m-2">
            <Panel header={<span className="font-semibold text-base md:text-lg text-gray-800">Thông tin văn bản trình ký</span>} key="1" className="p-2">
              <Row gutter={[24, 0]}>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="docVariant"
                    label="Loại văn bản"
                    rules={[{ required: true, message: 'Vui lòng chọn loại văn bản!' }]}
                  >
                    <Select placeholder="Chọn loại văn bản" loading={loading} className="input-shadow">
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
                    tooltip="Văn bản đến mà bạn đang trả lời"
                  >
                    <Select
                      placeholder="Chọn số ký hiệu (không bắt buộc)"
                      onChange={handleRepliedDocChange}
                      className="input-shadow"
                      allowClear
                      showSearch
                      loading={loading}
                      disabled={isRepliedDocDisabled} // Vô hiệu hóa nếu từ ReceivedDocumentList
                      filterOption={(input, option) =>
                        option.children.toLowerCase().includes(input.toLowerCase())
                      }
                      value={location.state?.documentId} // Đảm bảo hiển thị đúng văn bản
                    >
                      {documents.map(doc => (
                        <Option key={doc._id} value={doc._id}>
                          {`${doc.docNum ? doc.docNum + '/' : ''}${doc.docCode || ''}${doc.docNum || doc.docCode ? '' : ` (ID: ${doc._id.substring(0, 5)}...)`}`}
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
                    disabled
                      format="YYYY-MM-DD HH:mm"
                      showTime={{ format: 'HH:mm' }}
                      style={{ width: '100%' }}
                      className="input-shadow"
                      placeholder="Chọn ngày giờ trình ký"
                    />
                  </Form.Item>
                </Col>

                <Col xs={24}>
                  <Form.Item
                    name="representFor"
                    label="Đại diện cho"
                    rules={[{ required: true, message: 'Vui lòng chọn ít nhất một đơn vị/cá nhân đại diện!' }]}
                    tooltip="Chọn đơn vị hoặc cá nhân bạn đang đại diện để trình ký văn bản này"
                  >
                    <Select
                      mode="multiple"
                      showSearch
                      placeholder="Tìm và chọn đơn vị hoặc cá nhân đại diện"
                      filterOption={(input, option) =>
                        option.children.toLowerCase().includes(input.toLowerCase())
                      }
                      className="input-shadow"
                      loading={loading}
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
                    name="intendedRecipient"
                    label="Đơn vị/Người nhận"
                    rules={[{ required: isRecipientRequired, message: 'Vui lòng chọn người nhận!' }]}
                    tooltip={isRecipientRequired
                      ? "Bắt buộc chọn người nhận vì không trả lời cho Số ký hiệu cụ thể."
                      : "Đã chọn văn bản trả lời, mặc định gửi cho người tạo văn bản gốc."
                    }
                  >
                    <Select
                      mode="multiple"
                      showSearch
                      placeholder={isRecipientRequired ? "Tìm và chọn người nhận (bắt buộc)" : "Tìm và chọn người nhận bổ sung"}
                      filterOption={(input, option) => option?.children?.toLowerCase().includes(input.toLowerCase())}
                      className="input-shadow"
                      loading={loading}
                      allowClear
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
                    label="Trích yếu"
                    rules={[{ required: true, message: 'Vui lòng nhập trích yếu!' }]}
                    tooltip="Tóm tắt ngắn gọn nội dung văn bản trình ký"
                  >
                    <Input.TextArea rows={3} placeholder="Nhập nội dung tóm tắt..." className="input-shadow resize-y" />
                  </Form.Item>
                </Col>

                <Col xs={24}>
                  <Form.Item name="files" label="Tệp đính kèm" tooltip="Tải lên các tệp liên quan (nếu có)">
                    <Upload
                      multiple
                      fileList={fileList}
                      onChange={handleFileChange}
                      beforeUpload={() => false}
                      className="upload-custom"
                      listType="picture"
                    >
                      <Button
                        icon={<UploadOutlined />}
                        type="dashed"
                        block
                        className="input-shadow hover:bg-gray-50 transition-colors"
                      >
                        Nhấn để chọn hoặc kéo thả tệp vào đây
                      </Button>
                    </Upload>
                  </Form.Item>
                </Col>
              </Row>
            </Panel>
          </Collapse>

          <div className="mt-6 text-right space-x-2">
            <Button
              onClick={() => {
                form.resetFields();
                setFileList([]);
                setIsRecipientRequired(true);
                setIsRepliedDocDisabled(false);
                navigate('/received-documents');
              }}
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
              {loading ? 'Đang xử lý...' : 'Lưu và Trình ký'}
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default ReplyDocForm;