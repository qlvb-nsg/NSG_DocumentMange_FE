import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Form, Input, Select, Button, DatePicker, Upload, message, Row, Col, Card, Space, Tooltip, Collapse } from 'antd';
import { UploadOutlined, InfoCircleOutlined, SaveOutlined } from '@ant-design/icons';
import { getAllUsers } from '../../api/auth';
import { getAllDepartments } from '../../api/DepartmentAPI';
import { getAllDocVariants } from '../../api/docVariantApi';
// Import getDocumentById instead of getDocumentsByUserAndType
import { getDocumentById } from '../../api/documentApi';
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
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  // State to control if representFor is disabled
  const [isRepresentForDisabled, setIsRepresentForDisabled] = useState(false);
  // State to store original document details for display
  const [originalDocDisplay, setOriginalDocDisplay] = useState({ id: null, text: 'Đang tải...' });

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
        navigate('/login'); // Navigate to login if token is invalid
      }
    } else {
      message.error('Không tìm thấy token. Vui lòng đăng nhập lại.');
      navigate('/login'); // Navigate to login if no token
    }
  }, [navigate]);

  // Fetch dữ liệu ban đầu và chi tiết repliedDoc
  useEffect(() => {
    if (!userId || !id) return;

    const fetchData = async () => {
      setLoading(true); // Start loading indicator
      try {
        // 1. Fetch the replied document being edited
        const repliedDocRes = await getRepliedDocById(id);
        const repliedDocData = repliedDocRes.data || repliedDocRes;

        if (!repliedDocData) {
            throw new Error('Không tìm thấy văn bản trả lời.');
        }

        const originalDocId = repliedDocData.repliedDoc?._id || repliedDocData.repliedDoc;
        let originalDocData = null;
        let fetchedUsers = [];
        let fetchedDepartments = [];
        let fetchedDocVariants = [];

        // 2. Fetch other necessary data (Users, Departments, Variants)
        // 3. Fetch the original document if it exists
        const requests = [
            getAllUsers(),
            getAllDepartments(),
            getAllDocVariants(),
            originalDocId ? getDocumentById(originalDocId) : Promise.resolve(null) // Fetch original doc only if ID exists
        ];

        const [usersRes, departmentsRes, docVariantsRes, originalDocResponse] = await Promise.all(requests);

        fetchedUsers = usersRes.users || [];
        fetchedDepartments = departmentsRes?.AllDepartment || [];
        fetchedDocVariants = docVariantsRes || [];
        setUsers(fetchedUsers);
        setDepartments(fetchedDepartments);
        setDocVariants(fetchedDocVariants);


        if (originalDocResponse && originalDocResponse.success && originalDocResponse.data) {
             originalDocData = originalDocResponse.data;
             // Set display text for the disabled original document field
             const code = originalDocData.docCode || '';
             const num = originalDocData.docNum || '';
             const displayText = num && code ? `${num}/${code}` : code || String(num) || `ID: ${originalDocData._id}`;
             setOriginalDocDisplay({ id: originalDocData._id, text: displayText });
        } else if (originalDocId) {
             console.error('Original document not found or error fetching:', originalDocResponse?.message);
             // Keep the ID for display if fetching failed
             setOriginalDocDisplay({ id: originalDocId, text: `ID: ${originalDocId} (Không tải được chi tiết)` });
        } else {
            setOriginalDocDisplay({ id: null, text: 'Không có văn bản gốc' });
        }


        // 4. Populate form fields
        form.setFieldsValue({
          docVariant: repliedDocData.docVariant?._id || repliedDocData.docVariant,
          repliedDoc: originalDocId, // Keep original document ID
          shortDescription: repliedDocData.shortDescription || '',
          replyAt: repliedDocData.replyAt ? dayjs(repliedDocData.replyAt) : dayjs(), // Should replyAt be editable? Setting to original replyAt
        });

        // 5. Logic for representFor based on ORIGINAL document sender
        setIsRepresentForDisabled(false); // Default to enabled
        const originalSender = originalDocData ? fetchedUsers.find(u => u._id === originalDocData.sentBy?._id) : null;

        if (originalSender && (originalSender.role === 'manager' || originalSender.role === 'admin')) {
           form.setFieldsValue({
               representFor: [`User|${originalSender._id}`]
           });
           setIsRepresentForDisabled(true); // Disable if original sender is manager/admin
        } else {
           // Populate with existing recipients if not disabled
           form.setFieldsValue({
                representFor: repliedDocData.representFor?.map(item => `${item.representForType}|${item.representForId}`) || [],
           });
        }


        // 6. Handle existing files
        if (repliedDocData.files && repliedDocData.files.length > 0) {
          setFileList(repliedDocData.files.map(file => ({
            uid: file.fileId || file._id, // Use fileId or _id as unique key
            name: file.fileName,
            status: 'done', // Mark existing files as 'done'
            url: `https://drive.google.com/file/d/${file.fileId}/view`, // Optional: Link to view file
            // Keep reference to original file data if needed for removal logic later
            existingFile: true,
            fileId: file.fileId,
            _id: file._id
          })));
        } else {
            setFileList([]); // Ensure fileList is empty if no files
        }

      } catch (error) {
        console.error('Lỗi khi tải dữ liệu:', error);
        message.error(`Không thể tải dữ liệu: ${error.message || 'Lỗi không xác định'}`);
        // Optionally navigate back or show an error state
        // navigate('/getAllRepliedDoc');
      } finally {
          setLoading(false); // Stop loading indicator
      }
    };
    fetchData();
  }, [userId, id, form, navigate]); // Add navigate to dependencies

  const handleFileChange = ({ fileList: newFileList }) => {
      // Filter out files marked for removal if using Upload's remove functionality
      setFileList(newFileList);
  };


  const handleSubmit = async (values) => {
    if (!userId) {
      message.error('Người dùng chưa xác thực. Vui lòng đăng nhập.');
      return;
    }
     if (!values.representFor || values.representFor.length === 0) {
      message.error('Vui lòng chọn ít nhất một người hoặc phòng ban quản lý để trình ký.');
      return;
    }

    setLoading(true);
    try {
      const formDataToSend = new FormData();
      // Append fields that are always sent
      formDataToSend.append('replyBy', userId); // Should be current user updating
      formDataToSend.append('status', 'pending'); // Reset status to pending on update? Or keep original? Decided: Resetting to pending.
      formDataToSend.append('docVariant', values.docVariant);
      formDataToSend.append('shortDescription', values.shortDescription);

      // Append repliedDoc only if it exists
      if (values.repliedDoc) {
        formDataToSend.append('repliedDoc', values.repliedDoc);
      }

      // Append formatted replyAt date (Consider if this should be updated or kept original)
      // Using the value from the form (which was set initially and is disabled)
      formDataToSend.append('replyAt', values.replyAt.toISOString()); // Send ISO string

      // Append representFor (handle array of strings)
      const representFor = values.representFor.map(item => {
        const [type, representId] = item.split('|'); // Use representId to avoid conflict with component id
        return { representForId: representId, representForType: type };
      });
      formDataToSend.append('representFor', JSON.stringify(representFor));

      // --- File Handling ---
      const existingFileIds = [];
      // eslint-disable-next-line no-unused-vars
      const newFiles = [];

      fileList.forEach(file => {
          if (file.originFileObj) {
              // This is a new file added by the user
              formDataToSend.append('files', file.originFileObj);
          } else if (file.existingFile && file.status !== 'removed') {
              // This is an existing file that wasn't removed
              existingFileIds.push(file.fileId || file._id); // Send back IDs of files to keep
          }
      });
      // Send existing file IDs if your API supports partial updates/keeping files  
      // If API expects only new files and replaces all, adjust this logic.
      // Assuming API needs to know which old files to keep:
      formDataToSend.append('existingFileIds', JSON.stringify(existingFileIds));
      // --- End File Handling ---


      const response = await updateRepliedDoc(id, formDataToSend);
      message.success(response.message || 'Cập nhật văn bản trả lời thành công', 3);
      navigate('/getAllRepliedDoc'); // Navigate back to the list page
    } catch (err) {
      console.error('Lỗi khi cập nhật repliedDoc:', err);
      message.error(err.response?.data?.message || err.message || 'Đã xảy ra lỗi khi cập nhật văn bản trả lời', 3);
    } finally {
      setLoading(false);
    }
  };

  // No handleRepliedDocChange needed as it's disabled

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
          // initialValues={{ representFor: [], replyAt: dayjs() }} // Initial values set in useEffect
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
                    label="Trả lời cho văn bản (Số ký hiệu)" // Updated Label
                    tooltip="Văn bản gốc mà văn bản này trả lời (Không thể thay đổi)"
                  >
                    <Select
                      placeholder={originalDocDisplay.text} // Show fetched display text
                      className="input-shadow"
                      disabled // Disable this field during edit
                      value={originalDocDisplay.id} // Set value for display consistency
                      allowClear={false} // Cannot clear a disabled field linked to the record
                    >
                      {/* Render a single option representing the linked document */}
                      {originalDocDisplay.id && (
                        <Option key={originalDocDisplay.id} value={originalDocDisplay.id}>
                             {originalDocDisplay.text}
                        </Option>
                      )}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="replyAt"
                    label="Thời gian trả lời"
                    rules={[{ required: true, message: 'Vui lòng kiểm tra thời gian trả lời!' }]}
                    tooltip="Thời gian gửi trả lời gốc (Không thể thay đổi)" // Clarify tooltip
                  >
                    <DatePicker
                      // value={dayjs()} // Value is set by form.setFieldsValue
                      showTime // Keep showTime if you want time part displayed
                      format="YYYY-MM-DD HH:mm"
                      style={{ width: '100%' }}
                      disabled // Keep disabled as requested
                      className="input-shadow"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item
                    name="representFor"
                    label="Trình ký cho Quản lý / Phòng ban" // Updated Label
                    rules={[{ required: true, message: 'Vui lòng chọn ít nhất một người hoặc phòng ban!' }]}
                    tooltip={isRepresentForDisabled
                        ? "Tự động trình ký cho người gửi gốc (Manager/Admin)"
                        : "Chọn các tài khoản Quản lý hoặc phòng ban sẽ xử lý văn bản này"
                    }
                  >
                    <Select
                      mode="multiple"
                      showSearch
                      placeholder={isRepresentForDisabled ? "Tự động trình ký" : "Tìm kiếm theo tên hoặc phòng ban"}
                      filterOption={(input, option) => option?.children?.toLowerCase().includes(input.toLowerCase())}
                      className="input-shadow"
                      disabled={isRepresentForDisabled} // Control disabled state
                    >
                      {/* Options remain the same */}
                      {users.map(user => (
                         <Option key={`User|${user._id}`} value={`User|${user._id}`}>{user.name} ({user.role})</Option>
                      ))}
                      {departments.map(department => (
                        <Option key={`Department|${department._id}`} value={`Department|${department._id}`}>
                          {department.departmentName} (Phòng ban)
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item
                    name="shortDescription"
                    label="Trích yếu (Nội dung trả lời)" // Updated Label
                    rules={[{ required: true, message: 'Vui lòng nhập trích yếu trả lời!' }]}
                    tooltip="Tóm tắt nội dung văn bản trả lời"
                  >
                    <Input.TextArea rows={4} placeholder="Nhập nội dung trả lời" className="input-shadow resize-none" />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item name="files" label="File đính kèm (Trả lời)" tooltip="Tải lên tệp mới hoặc giữ nguyên tệp cũ">
                    <Upload
                      multiple
                      fileList={fileList}
                      onChange={handleFileChange}
                      beforeUpload={() => false} // Prevent auto-upload
                      // Add onRemove if needed to handle file removal from state before submit
                      // eslint-disable-next-line no-unused-vars
                      onRemove={(file) => {
                          // If you need special handling for removing existing files vs new ones
                          // You might need to update fileList state here explicitly
                          // For simplicity, assuming AntD handles removal from list correctly for handleFileChange
                          return true; // Allow removal
                      }}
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
             {/* Button for saving changes */}
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="large"
              icon={<SaveOutlined />}
              className="btn-submit" // Use consistent class name if desired
            >
              {loading ? 'Đang cập nhật...' : 'Cập nhật và Trình ký lại'}
            </Button>
             {/* Button for cancelling */}
            <Button
              size="large"
              className="ml-4"
              onClick={() => navigate('/getAllRepliedDoc')} // Navigate back to list
            >
              Hủy bỏ
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default EditRepliedDoc;