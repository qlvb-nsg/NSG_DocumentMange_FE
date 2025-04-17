// eslint-disable-next-line no-unused-vars
import React from "react";
import comingsoon from '../../assets/image.png'

const Report = () => {
  return (
    <div className="container mx-auto p-6 min-h-screen bg-gray-100">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">
          Báo cáo & Thống kê
        </h1>

        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <img
            src={comingsoon}
            alt="Tính năng đang phát triển"
            className="mx-auto mb-6 rounded-md"
          />
          <h2 className="text-xl font-semibold text-gray-700 mb-4">
            Tính năng đang được bổ sung
          </h2>
          <p className="text-gray-500 mb-6">
            Chúng tôi đang nỗ lực xây dựng các báo cáo và biểu đồ thống kê chi tiết để hỗ trợ bạn quản lý tài liệu hiệu quả hơn. Vui lòng quay lại sau để trải nghiệm!
          </p>
         
        </div>
      </div>
    </div>
  );
};

export default Report;