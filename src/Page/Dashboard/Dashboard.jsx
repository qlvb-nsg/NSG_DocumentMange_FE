/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Legend } from "recharts";
import { Select, Input, Spin } from "antd";
import axiosInstance from '../../api/axiosInstance';

const { Option } = Select;

const DocumentStatsChart = () => {
  const [mode, setMode] = useState("month");
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/charts/stats?mode=${mode}&year=${year}`);
      setData(res.data);
    } catch (error) {
      console.error("Lỗi khi lấy dữ liệu thống kê tài liệu", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [mode, year]);

  const handleModeChange = (value) => {
    setMode(value);
  };

  const handleYearChange = (e) => {
    setYear(e.target.value);
  };

  const getXAxisKey = () => {
    if (mode === "month") return "month";
    if (mode === "quarter") return "quarter";
    return "year";
  };

  const formatXAxis = (value) => {
    if (mode === "month") {
      return `Tháng ${value}`;
    }
    if (mode === "quarter") {
      return `Quý ${value}`;
    }
    return `Năm ${value}`;
  };

  // Tùy chỉnh legend
  const customLegendFormatter = (value) => {
    if (value === "sent") return "Văn bản đi";
    if (value === "received") return "Văn bản đến";
    return value;
  };

  // Tùy chỉnh Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ backgroundColor: "#fff", padding: "5px 10px", border: "1px solid #ccc", borderRadius: 4 }}>
          <p style={{ margin: 0, fontWeight: "bold" }}>{formatXAxis(label)}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ margin: 0, color: entry.fill }}>
              {entry.dataKey === "sent" ? "Văn bản đi" : "Văn bản đến"}: {new Intl.NumberFormat().format(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ width: "100%", padding: 20, backgroundColor: "#f5f5f5", borderRadius: 8, fontFamily: "Roboto, Arial, sans-serif" }}>
      <div style={{ marginBottom: 20, display: "flex", gap: "10px", alignItems: "center" }}>
        <Select value={mode} onChange={handleModeChange} style={{ width: 150, borderRadius: 4, boxShadow: "0 2px 5px rgba(0,0,0,0.1)" }}>
          <Option value="month">Theo tháng</Option>
          <Option value="quarter">Theo quý</Option>
          <Option value="year">Theo năm</Option>
        </Select>
        {(mode === "month" || mode === "quarter" || mode === "year") && (
          <Input
            type="number"
            value={year}
            onChange={handleYearChange}
            placeholder="Nhập năm"
            style={{ width: 120, borderRadius: 4, boxShadow: "0 2px 5px rgba(0,0,0,0.1)" }}
          />
        )}
      </div>

      {loading ? (
        <Spin />
      ) : (
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={getXAxisKey()} tickFormatter={formatXAxis} />
            <YAxis />
            <Tooltip content={<CustomTooltip />} /> {/* Sử dụng Tooltip tùy chỉnh */}
            <Legend formatter={customLegendFormatter} />
            <Bar dataKey="sent" fill="#0080ff" barSize={40} isAnimationActive={true}>
              <LabelList
                dataKey="sent"
                position="top"
                style={{ fill: "#0080ff", fontWeight: "bold", fontFamily: "Roboto, Arial, sans-serif" }}
                
              />
            </Bar>
            <Bar dataKey="received" fill="#82ca9d" barSize={40} isAnimationActive={true}>
              <LabelList
                dataKey="received"
                position="top"
                style={{ fill: "#82ca9d", fontWeight: "bold", fontFamily: "Roboto, Arial, sans-serif" }}
                
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default DocumentStatsChart;