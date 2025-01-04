import { useState, useEffect } from 'react';
import { Form, Input, Button, message, Select, Spin } from 'antd';
import { createUser } from '../../api/auth';  
import { getAllPositions } from '../../api/PositionAPI';
import { getAllDepartments } from '../../api/DepartmentAPI';

const CreateUserPage = () => {
  const [loading, setLoading] = useState(false);
  const [positions, setPositions] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [form] = Form.useForm();

  // Fetch positions và departments khi trang được load
  useEffect(() => {
    const fetchPositionsAndDepartments = async () => {
      try {
       
        const positionsData = await getAllPositions();
        const departmentsData = await getAllDepartments();
        if (positionsData && Array.isArray(positionsData.AllPosition)) {
          const positionNames = positionsData.AllPosition.map(position => ({
            _id: position._id, 
            name: position.positionName
          }));
          setPositions(positionNames);
        } else {
          message.error('Dữ liệu Chức vụ không hợp lệ');
        }

        if (departmentsData && Array.isArray(departmentsData.AllDepartment)) {
          const departmentNames = departmentsData.AllDepartment.map(department => ({
            _id: department._id, 
            name: department.departmentName
          }));
          setDepartments(departmentNames);
        } else {
          message.error('Dữ liệu phòng ban không hợp lệ');
        }
        
      } catch (error) {
        console.error('Error fetching positions or departments:', error);
      }
    };

    fetchPositionsAndDepartments();
  }, []);

  const handleCreateUser = async (values) => {
    setLoading(true);
    try {
      const response = await createUser(values);
      message.success(response.message);
      form.resetFields();  
    } catch (error) {
      message.error(error.message || 'Có lỗi xảy ra!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>Tạo Người Dùng Mới</h2>
      <Form form={form} layout="vertical" onFinish={handleCreateUser}>
        <Form.Item
          label="Email"
          name="email"
          rules={[{ required: true, message: 'Vui lòng nhập email!' }]}
        >
          <Input placeholder="Nhập email" />
        </Form.Item>

        <Form.Item
          label="Mật khẩu"
          name="password"
          rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
        >
          <Input.Password placeholder="Nhập mật khẩu" />
        </Form.Item>

        <Form.Item
          label="Tên Người Dùng"
          name="name"
          rules={[{ required: true, message: 'Vui lòng nhập tên người dùng!' }]}
        >
          <Input placeholder="Nhập tên người dùng" />
        </Form.Item>

        <Form.Item
          label="Số Điện Thoại"
          name="mobile"
          rules={[{ required: true, message: 'Vui lòng nhập số điện thoại!' }]}
        >
          <Input placeholder="Nhập số điện thoại" />
        </Form.Item>

        <Form.Item
          label="Vị Trí"
          name="position"
          rules={[{ required: true, message: 'Vui lòng chọn vị trí!' }]}
        >
          <Select placeholder="Chọn vị trí">
            {positions.length > 0 ? (
              positions.map((position) => (
                <Select.Option key={position._id} value={position._id}>
                  {position.name}
                </Select.Option>
              ))
            ) : (
              <Spin size="small" />
            )}
          </Select>
        </Form.Item>

        <Form.Item
          label="Phòng Ban"
          name="department"
          rules={[{ required: true, message: 'Vui lòng chọn phòng ban!' }]}
        >
          <Select placeholder="Chọn phòng ban">
            {departments.length > 0 ? (
              departments.map((department) => (
                <Select.Option key={department._id} value={department._id}>
                  {department.name}
                </Select.Option>
              ))
            ) : (
              <Spin size="small" />
            )}
          </Select>
        </Form.Item>

        <Form.Item
          label="Mô Tả"
          name="description"
          rules={[{ required: true, message: 'Vui lòng nhập mô tả!' }]}
        >
          <Input placeholder="Nhập mô tả" />
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
          >
            Tạo Người Dùng
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
};

export default CreateUserPage;
