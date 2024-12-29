// PositionPage.js

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, notification } from 'antd';
import { getAllPositions, createPosition } from '../../api/PositionAPI';

const PositionPage = () => {
  const [positions, setPositions] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 5 });

  const fetchPositions = async (page = 1, pageSize = 5) => {
    try {
      const allPositions = await getAllPositions();
      const paginatedData = allPositions.slice(
        (page - 1) * pageSize,  
        page * pageSize
      );
      setPositions(paginatedData);
      setPagination({ ...pagination, total: allPositions.length });
    } catch (error) {
      notification.error({
        message: 'Error Fetching Positions',
        description: error.message,
      });
    }
  };

  useEffect(() => {
    fetchPositions(pagination.current, pagination.pageSize);
  }, [pagination.current, pagination.pageSize]);

  const handleSubmit = async (values) => {
    try {
      await createPosition(values);
      notification.success({
        message: 'Position Created Successfully',
      });
      setIsModalVisible(false);
      fetchPositions(pagination.current, pagination.pageSize);
    } catch (error) {
      notification.error({
        message: 'Error Creating Position',
        description: error.message,
      });
    }
  };

  const handleTableChange = (pagination) => {
    setPagination({
      ...pagination,
      current: pagination.current,
      pageSize: pagination.pageSize,
    });
  };

  const columns = [
    {
      title: 'Mã Chức Vụ',
      dataIndex: 'positionCode',
      key: 'positionCode',
    },
    {
      title: 'Tên Chức Vụ',
      dataIndex: 'positionName',
      key: 'positionName',
    },
  ];

  return (
    <div>
      <Button
        type="primary"
        onClick={() => setIsModalVisible(true)}
        style={{ marginBottom: '16px' }}
      >
        Thêm Chức Vụ
      </Button>
      <Table
        columns={columns}
        dataSource={positions}
        rowKey="positionCode"
        pagination={{
          ...pagination,
          showSizeChanger: true,
        }}
        onChange={handleTableChange}
      />

      <Modal
        title="Thêm Chức vụ mới"
        visible={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item
            label="Mã Chức Vụ"
            name="positionCode"
            rules={[{ required: true, message: 'Please input the position code!' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label="Tên Chức Vụ"
            name="positionName"
            rules={[{ required: true, message: 'Please input the position name!' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              Create Position
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PositionPage;
