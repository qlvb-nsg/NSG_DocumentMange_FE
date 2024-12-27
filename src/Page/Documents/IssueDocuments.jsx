/* eslint-disable no-unused-vars */
import React from 'react';
import { Form, Input, Select, DatePicker, Upload, Button, Divider, Typography } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useForm, Controller } from 'react-hook-form';
import 'tailwindcss/tailwind.css';

const { Option } = Select;
const { TextArea } = Input;
const { Title } = Typography;

const DocumentForm = () => {
  const { handleSubmit, control, reset } = useForm();

  const onSubmit = (data) => {
    console.log('Form Data:', data);
  };

  return (
    <div className="p-8 bg-gray-100 min-h-screen">
      <Title level={2} className="text-center mb-6">
        Ban Hành Văn Bản
      </Title>
      <Form layout="vertical" onFinish={handleSubmit(onSubmit)} className="bg-white p-6 rounded-md shadow-md">
        <Divider orientation="left">Thông Tin Văn Bản</Divider>
        
        {/* Document Type */}
        <Form.Item label="Kiểu Văn Bản">
          <Controller
            name="documentType"
            control={control}
            defaultValue=""
            render={({ field }) => (
              <Select {...field} placeholder="Chọn kiểu văn bản">
                <Option value="Văn bản đi">Văn bản đi</Option>
                <Option value="Văn bản đến">Văn bản đến</Option>
              </Select>
            )}
          />
        </Form.Item>

        {/* Document Kind */}
        <Form.Item label="Loại Văn Bản">
          <Controller
            name="documentKind"
            control={control}
            defaultValue=""
            render={({ field }) => (
              <Select {...field} placeholder="Chọn loại văn bản">
                <Option value="Hợp đồng">Hợp đồng</Option>
                <Option value="Quyết định">Quyết định</Option>
                <Option value="Kế hoạch">Kế hoạch</Option>
              </Select>
            )}
          />
        </Form.Item>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4">
          <Form.Item label="Ngày Văn Bản">
            <Controller
              name="documentDate"
              control={control}
              render={({ field }) => <DatePicker {...field} className="w-full" />}
            />
          </Form.Item>
          <Form.Item label="Ngày Nhận Văn Bản">
            <Controller
              name="receivedDate"
              control={control}
              render={({ field }) => <DatePicker {...field} className="w-full" />}
            />
          </Form.Item>
        </div>

        {/* Document Number */}
        <Form.Item label="Số Ký Hiệu Văn Bản">
          <Controller
            name="documentNumber"
            control={control}
            defaultValue=""
            render={({ field }) => <Input {...field} placeholder="Nhập số ký hiệu" />}
          />
        </Form.Item>

        {/* Signer and Position */}
        <div className="grid grid-cols-2 gap-4">
          <Form.Item label="Người Ký">
            <Controller
              name="signer"
              control={control}
              defaultValue=""
              render={({ field }) => <Input {...field} placeholder="Người ký" />}
            />
          </Form.Item>
          <Form.Item label="Chức Vụ">
            <Controller
              name="position"
              control={control}
              defaultValue=""
              render={({ field }) => <Input {...field} placeholder="Chức vụ" />}
            />
          </Form.Item>
        </div>

        {/* File Upload */}
        <Form.Item label="Tệp Đính Kèm">
          <Controller
            name="attachments"
            control={control}
            render={({ field }) => (
              <Upload {...field} beforeUpload={() => false} multiple>
                <Button icon={<UploadOutlined />}>Chọn Tệp</Button>
              </Upload>
            )}
          />
        </Form.Item>

        {/* Notes */}
        <Form.Item label="Trích Yếu">
          <Controller
            name="summary"
            control={control}
            defaultValue=""
            render={({ field }) => <TextArea {...field} rows={4} placeholder="Nhập trích yếu" />}
          />
        </Form.Item>

        {/* Submit Button */}
        <Form.Item>
          <Button type="primary" htmlType="submit" className="w-full bg-blue-500 hover:bg-blue-600">
            Gửi Văn Bản
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
};

export default DocumentForm;
