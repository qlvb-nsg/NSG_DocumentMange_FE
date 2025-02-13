import { useState, useEffect } from 'react';
import { Form, Input, Select, Button, DatePicker, Upload, message, Row, Col } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { getAllPositions } from '../../api/PositionAPI';
import { uploadDocument, getNextDocNum } from '../../api/documentApi';
import { getAllDocVariants } from '../../api/docVariantApi';
import { getAllDepartments } from '../../api/DepartmentAPI';
import { getAllUsers } from '../../api/auth';

const { Option } = Select;

const DocumentForm = () => {
  const [form] = Form.useForm();
  const [signers, setSigners] = useState([]); // Danh sách người ký
  // eslint-disable-next-line no-unused-vars
  const [positions, setPositions] = useState([]); // Danh sách chức vụ
  const [departments, setDepartments] = useState([]); // Danh sách phòng ban
  const [users, setUsers] = useState([]); // Danh sách người dùng
  const [docVariants, setDocVariants] = useState([]); // Danh sách loại văn bản
  const [nextDocNum, setNextDocNum] = useState(null); // Số thứ tự tiếp theo
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState([]); // Danh sách file đính kèm

  // Fetch dữ liệu từ API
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
      } catch (error) {
        console.error('Error fetching data:', error);
        message.error('Không thể tải dữ liệu');
      }
    };
    fetchData();
  }, []);

  // Hàm lấy số thứ tự tiếp theo dựa trên loại văn bản được chọn
  const handleGetNextDocNum = async () => {
    const selectedVariant = form.getFieldValue("docVariant");
    if (!selectedVariant) {
      message.warning("Vui lòng chọn loại văn bản trước!");
      return;
    }
    try {
      const response = await getNextDocNum(selectedVariant);
      if (response.success) {
        setNextDocNum(response.nextDocNum);
        form.setFieldsValue({ docNum: response.nextDocNum });
      } else {
        message.error("Không thể lấy số thứ tự tiếp theo");
      }
    } catch (error) {
      console.error("Lỗi khi lấy số thứ tự tiếp theo:", error);
      message.error("Đã xảy ra lỗi khi lấy số thứ tự tiếp theo");
    }
  };

  // Xử lý thay đổi file tải lên
  const handleFileChange = ({ fileList }) => {
    setFileList(fileList);
  };

  // Xử lý khi chọn Người ký: tự động điền Chức vụ và Phòng ban từ thông tin user
  const handleSignerChange = (signerId) => {
    const selectedSigner = signers.find(signer => signer._id === signerId);
    if (selectedSigner) {
      form.setFieldsValue({
        position: selectedSigner.position?.positionName || '',
        departments: selectedSigner.department?.departmentName || '',
      });
    }
  };

  // Xử lý submit form
  const handleSubmit = async (values) => {
    setLoading(true);
    try {
        // Tạo đối tượng FormData
        const formData = new FormData();

        // Thêm các trường dữ liệu text vào FormData
        formData.append('docType', values.docType);
        formData.append('docVariant', values.docVariant);
        formData.append('year', values.year);
        formData.append('deadlineDay', values.deadlineDay?.format("YYYY-MM-DD"));
        formData.append('docNum', nextDocNum);
        formData.append('signer', values.signer);

        // Lấy id của position và departments từ người ký được chọn
        const selectedSigner = signers.find(signer => signer._id === values.signer);
        const positionId = selectedSigner?.position?._id || null;
        const departmentId = selectedSigner?.department?._id || null;

        // Đảm bảo positionId và departmentId là ObjectId hợp lệ
        if (positionId) {
            formData.append('position', positionId);
        } else {
            throw new Error("Position ID không hợp lệ");
        }

        if (departmentId) {
            formData.append('departments', JSON.stringify([departmentId])); // Chuyển thành mảng
        } else {
            throw new Error("Department ID không hợp lệ");
        }

        formData.append('principalIdea', values.principalIdea);
        formData.append('numOfPages', values.numOfPages);
        formData.append('shortDescription', values.shortDescription);
        formData.append('note', values.note);

        // Xử lý executors
        const executors = values.executors.map(executor => {
            const [type, id] = executor.split('|');
            return {
                executorId: id,
                executorType: type,
            };
        });
        formData.append('executors', JSON.stringify(executors));

        // Xử lý assignedToUsers
        const assignedToUsers = values.assignedToUsers.map(userId => ({
            userId,
            status: "received",
        }));
        formData.append('assignedToUsers', JSON.stringify(assignedToUsers));

        // Thêm file vào FormData
        fileList.forEach(file => {
            formData.append('files', file.originFileObj);
        });

        // Gọi API upload document với FormData
        await uploadDocument(formData);
        message.success('Tải lên tài liệu thành công');

        // Reset form sau khi submit
        form.resetFields();
        setFileList([]);
        setNextDocNum(null);
    } catch (error) {
        console.error('Error uploading document:', error);
        message.error('Lỗi khi tải lên tài liệu');
    } finally {
        setLoading(false);
    }
};
  return (
    <Form form={form} layout="vertical" onFinish={handleSubmit}>
      <Row gutter={16}>
        <Col span={8}>
          <Form.Item name="docType" label="Loại văn bản" rules={[{ required: true }]}>
            <Select>
              <Option value="sent">Gửi đi</Option>
              <Option value="received">Nhận về</Option>
            </Select>
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item name="docVariant" label="Loại văn bản chi tiết" rules={[{ required: true }]}>
            <Select onChange={handleGetNextDocNum}>
              {docVariants.map(variant => (
                <Option key={variant._id} value={variant._id}>
                  {variant.docVariantName}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item name="year" label="Năm" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={8}>
          <Form.Item name="deadlineDay" label="Hạn chót" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item
            name="docNum"
            label="Số thứ tự"
            rules={[{ required: true, message: "Vui lòng nhập số thứ tự!" }]}
          >
            <Input
              placeholder="Nhập số thứ tự hoặc lấy tự động"
              value={nextDocNum}
              onChange={(e) => setNextDocNum(e.target.value)}
            />
          </Form.Item>
          <Button type="default" onClick={handleGetNextDocNum}> 
            Lấy số thứ tự tiếp theo
          </Button>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={8}>
          <Form.Item name="signer" label="Người ký" rules={[{ required: true }]}>
            <Select onChange={handleSignerChange}>
              {signers.map(signer => (
                <Option key={signer._id} value={signer._id}>
                  {signer.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item name="position" label="Chức vụ">
            <Input disabled placeholder="Tự động điền từ người ký" />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item name="departments" label="Phòng ban">
            <Input disabled placeholder="Tự động điền từ người ký" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="executors" label="Người thực hiện">
            <Select mode="multiple">
              {/* Options for Users */}
              {users.map(user => (
                <Option key={`User|${user._id}`} value={`User|${user._id}`}>
                  {`User: ${user.name}`}
                </Option>
              ))}
              {/* Options for Departments */}
              {departments.map(department => (
                <Option key={`Department|${department._id}`} value={`Department|${department._id}`}>
                  {`Department: ${department.departmentName}`}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="assignedToUsers" label="Người được giao">
            <Select mode="multiple">
              {users.map(user => (
                <Option key={user._id} value={user._id}>
                  {user.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Form.Item name="principalIdea" label="Ý kiến chủ đạo">
        <Input.TextArea rows={4} />
      </Form.Item>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="numOfPages" label="Số trang">
            <Input type="number" />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="shortDescription" label="Mô tả ngắn">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item name="note" label="Ghi chú">
        <Input.TextArea rows={4} />
      </Form.Item>

      <Form.Item name="files" label="Tải lên file">
    <Upload fileList={fileList} onChange={handleFileChange} beforeUpload={() => false}>
        <Button icon={<UploadOutlined />}>Chọn file</Button>
    </Upload>
</Form.Item>

      <Button type="primary" htmlType="submit" loading={loading}>
        Lưu
      </Button>
    </Form>
  );
};

export default DocumentForm;