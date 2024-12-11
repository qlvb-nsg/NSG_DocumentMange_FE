import { useState } from "react";
import { Input, Button, Collapse, Upload } from "antd";
import { UploadOutlined } from "@ant-design/icons";

const { Panel } = Collapse;

const Member = () => {
  const [profileImage, setProfileImage] = useState(
    "https://via.placeholder.com/120"
  );

  // Hàm xử lý khi tải ảnh lên
  const handleUpload = (info) => {
    const file = info.file.originFileObj;
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setProfileImage(e.target.result); // Cập nhật ảnh mới
        }
      };
      reader.readAsDataURL(file); // Chuyển file thành base64
    }
  };

  return (
    <div className="h-screen bg-gray-100 flex justify-center items-center p-6">
      <div className="bg-white rounded-lg shadow-md w-full h-full p-8 overflow-y-auto">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          Quản lý thông tin cá nhân
        </h2>

        <div className="flex flex-wrap">
          {/* Phần ảnh đại diện bên trái */}
          <div className="flex flex-col items-center mr-6">
            <div className="relative">
              <img
                src={profileImage}
                alt="Profile"
                className="w-32 h-32 rounded-full border border-gray-300 mb-4 object-cover"
              />
              {/* Nút tải ảnh */}
              <Upload
                showUploadList={false}
                accept="image/*"
                beforeUpload={() => false}
                onChange={handleUpload}
              >
                <Button icon={<UploadOutlined />} size="small">
                  Tải ảnh lên
                </Button>
              </Upload>
              <Button
                danger
                size="small"
                onClick={() =>
                  setProfileImage("https://via.placeholder.com/120")
                }
                className="mt-2 mx-2"
              >
                Xóa ảnh đại diện
              </Button>
            </div>
          </div>

          {/* Phần thông tin bên phải */}
          <div className="flex-1">
            <Collapse defaultActiveKey={["1", "2"]} className="mb-6">
              {/* Thông tin tài khoản */}
              <Panel header="Thông tin tài khoản" key="1">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium mb-2">
                      Tên hiển thị <span className="text-red-500">*</span>
                    </label>
                    <Input defaultValue="Nguyễn Văn Luyện" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">Tài khoản</label>
                    <Input disabled defaultValue="huynhbao" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Chức vụ/Vị trí công tác
                      <span className="text-red-500">*</span>
                    </label>
                    <Input defaultValue="Chuyên viên Phòng Tổ chức - Hành chính" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Số điện thoại<span className="text-red-500">*</span>
                    </label>
                    <Input defaultValue="0917919522" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Email<span className="text-red-500">*</span>
                    </label>
                    <Input defaultValue="nguyenluyen@nsg.edu.vn" />
                  </div>
                </div>
              </Panel>

              {/* Thông tin đơn vị */}
              <Panel header="Thông tin đơn vị" key="2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium mb-2">Đơn vị</label>
                    <Input defaultValue="[H29.4.206] Trường Cao đẳng Bách khoa Nam Sài Gòn - TPHCM" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">Email SSO</label>
                    <Input defaultValue="namsaigon@namsaigon.edu.vn" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Số điện thoại cơ quan/đơn vị
                    </label>
                    <Input defaultValue="02838503120" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Địa chỉ cơ quan/đơn vị
                    </label>
                    <Input defaultValue="47 Cao Lỗ, Phường 4, Quận 8, TP Hồ Chí Minh" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Website cơ quan/đơn vị
                    </label>
                    <Input defaultValue="https://namsaigon.edu.vn" />
                  </div>
                </div>
              </Panel>
            </Collapse>

            {/* Nút lưu và hủy */}
            <div className="flex justify-end gap-4">
              <Button type="primary" className="bg-blue-500" size="large">
                Lưu
              </Button>
              <Button danger size="large">
                Hủy
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Member;
