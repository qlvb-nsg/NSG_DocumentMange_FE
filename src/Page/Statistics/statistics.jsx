import { useState, useEffect } from 'react';
import { Table, Spin, message, InputNumber, Row, Col, DatePicker, Button } from 'antd';
import axiosInstance from '../../api/axiosInstance';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;

const UserStatisticsTable = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    year: dayjs().year(),
    fromDate: null,
    toDate: null,
    userId: null,
    docVariantId: null,
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const fetchData = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params = {
        year: filters.year,
        docVariantId: filters.docVariantId,
        fromDate: filters.fromDate ? dayjs(filters.fromDate).format('YYYY-MM-DD') : null,
        toDate: filters.toDate ? dayjs(filters.toDate).format('YYYY-MM-DD') : null,
        userId: filters.userId,
      };
      const response = await axiosInstance.get('/statistics', {
        params: { ...params, page, limit: pageSize },
      });
      const result = response.data.map((item, index) => ({
        ...item,
        stt: (page - 1) * pageSize + index + 1,
      }));
      setData(result);
      setPagination(prev => ({ ...prev, total: response.data.length, current: page }));
    } catch (error) {
      message.error('Lỗi khi tải dữ liệu thống kê: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setLoading(true);
      const params = {
        year: filters.year,
        docVariantId: filters.docVariantId,
        fromDate: filters.fromDate ? dayjs(filters.fromDate).format('YYYY-MM-DD') : null,
        toDate: filters.toDate ? dayjs(filters.toDate).format('YYYY-MM-DD') : null,
        userId: filters.userId,
      };

      const response = await axiosInstance.get('/exports/userStatistics', {
        params,
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `thongke-${dayjs().format("YYYY-MM-DD")}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('Xuất file Excel thành công!');
    } catch (error) {
      message.error('Lỗi khi xuất file Excel: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(pagination.current, pagination.pageSize);
  }, [filters, pagination.current, pagination.pageSize]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleDateRangeChange = (dates) => {
    handleFilterChange('fromDate', dates ? dates[0] : null);
    handleFilterChange('toDate', dates ? dates[1] : null);
  };

  const handleTableChange = (pagination) => {
    setPagination(pagination);
  };

  const handleSearch = () => {
    fetchData(1, pagination.pageSize);
  };

  const handleReset = () => {
    setFilters({
      year: dayjs().year(),
      fromDate: null,
      toDate: null,
      userId: null,
      docVariantId: null,
    });
    fetchData(1, pagination.pageSize);
  };

  const columns = [
    { title: 'STT', dataIndex: 'stt', key: 'stt', width: 60 },
    { 
      title: 'Tên đơn vị / Người nhận', 
      dataIndex: 'userName', 
      key: 'userName', 
      width: 200,
      sorter: (a, b) => a.userName.localeCompare(b.userName),
    },
    { 
      title: 'Tổng số văn bản đến', 
      dataIndex: 'totalReceived', 
      key: 'totalReceived', 
      width: 120,
      sorter: (a, b) => a.totalReceived - b.totalReceived,
    },
    { 
      title: 'Tổng số văn bản đi', 
      dataIndex: 'totalSent', 
      key: 'totalSent', 
      width: 120,
      sorter: (a, b) => a.totalSent - b.totalSent,
    },
    { 
      title: 'Tổng số văn bản trình ký', 
      dataIndex: 'totalReplied', 
      key: 'totalReplied', 
      width: 120,
      sorter: (a, b) => a.totalReplied - b.totalReplied,
    },
    { 
      title: 'Tổng số văn bản chưa xem', 
      dataIndex: 'totalUnread', 
      key: 'totalUnread', 
      width: 120,
      sorter: (a, b) => a.totalUnread - b.totalUnread,
    },
    { 
      title: 'Số lượng văn bản đúng hạn', 
      dataIndex: 'onTimeCount', 
      key: 'onTimeCount', 
      width: 120,
      sorter: (a, b) => a.onTimeCount - b.onTimeCount,
    },
    { 
      title: 'Số lượng văn bản trước hạn', 
      dataIndex: 'soonCount', 
      key: 'soonCount', 
      width: 120,
      sorter: (a, b) => a.soonCount - b.soonCount,
    },
    { 
      title: 'Số lượng văn bản trễ hạn', 
      dataIndex: 'lateCount', 
      key: 'lateCount', 
      width: 120,
      sorter: (a, b) => a.lateCount - b.lateCount,
    },
  ];

  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4 text-gray-700">Thống kê tài liệu theo người dùng</h2>
      
      <Row gutter={[12, 12]} className="mb-4 items-center">
        <Col xs={24} sm={12} md={6} lg={4}>
          <InputNumber
            value={filters.year}
            onChange={(value) => handleFilterChange('year', value)}
            placeholder="Năm"
            style={{ width: '100%' }}
            min={1900}
            max={dayjs().year() + 10}
          />
        </Col>
        <Col xs={24} sm={12} md={8} lg={6}>
          <RangePicker
            placeholder={["Từ ngày", "Đến ngày"]}
            value={filters.fromDate && filters.toDate ? [dayjs(filters.fromDate), dayjs(filters.toDate)] : null}
            onChange={handleDateRangeChange}
            style={{ width: '100%' }}
            format="YYYY-MM-DD"
          />
        </Col>
        <Col xs={24} sm={12} md={6} lg={4}>
          <Button onClick={handleSearch} type="primary" style={{ width: '100%' }}>
            Tìm kiếm
          </Button>
        </Col>
        <Col xs={24} sm={12} md={6} lg={4}>
          <Button onClick={handleReset} type="default" style={{ width: '100%' }}>
            Đặt lại
          </Button>
        </Col>
        <Col xs={24} sm={12} md={6} lg={4}>
          <Button onClick={handleExportExcel} type="primary" style={{ width: '100%' }} loading={loading}>
            Xuất Excel
          </Button>
        </Col>
      </Row>

      <Spin spinning={loading} size="large" tip="Đang tải dữ liệu...">
        <Table
          columns={columns}
          dataSource={data}
          rowKey="userId"
          pagination={{
            ...pagination,
            showSizeChanger: true,
          
            showTotal: (total, range) => `${range[0]}-${range[1]} của ${total} bản ghi`,
          }}
          onChange={handleTableChange}
          scroll={{ x: 'max-content' }}
          className="shadow-md rounded-lg overflow-hidden border border-gray-200"
        />
      </Spin>
    </div>
  );
};

export default UserStatisticsTable;