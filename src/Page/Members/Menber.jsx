import { Input, Button, Collapse } from "antd";

const { Panel } = Collapse;

const Member = () => {


  return (
    <div className="h-screen bg-gray-100 flex justify-center items-center p-6">
      <div className="bg-white rounded-lg shadow-md w-full h-full p-8 overflow-y-auto">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          Quản lý thông tin cá nhân
        </h2>

        <div className="flex flex-wrap">
      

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
                    <Input />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">Tài khoản</label>
                    <Input disabled />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Chức vụ/Vị trí công tác
                      <span className="text-red-500">*</span>
                    </label>
                    <Input defaultValue="" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Số điện thoại<span className="text-red-500">*</span>
                    </label>
                    <Input defaultValue="" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Email<span className="text-red-500">*</span>
                    </label>
                    <Input defaultValue="" />
                  </div>
                </div>
              </Panel>

              {/* Thông tin đơn vị */}
              <Panel header="Thông tin đơn vị" key="2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium mb-2">Đơn vị</label>
                    <Input defaultValue="" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">Email SSO</label>
                    <Input defaultValue="" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Số điện thoại cơ quan/đơn vị
                    </label>
                    <Input defaultValue="" />
                  </div>
                  <div>
                    <label className="block font-medium mb-2">
                      Địa chỉ cơ quan/đơn vị
                    </label>
                    <Input defaultValue="" />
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
