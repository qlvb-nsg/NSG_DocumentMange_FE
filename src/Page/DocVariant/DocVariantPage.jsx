import { useState, useEffect } from "react";
import { Button, message, Select } from "antd";
import { getTotalsByYear, createDocVariant, updateDocVariant, deleteDocVariant } from "../../api/docVariantApi";
import DocVariantTable from "../../components/DocVariantTable";
import DocVariantModal from "../../components/DocVariantModal";

const { Option } = Select;

const DocVariantPage = () => {
    const currentYear = new Date().getFullYear(); 
    
 
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingVariant, setEditingVariant] = useState(null);
    const [selectedYear, setSelectedYear] = useState(currentYear);

    const yearOptions = Array.from(
        { length: 11 }, 
        (_, i) => currentYear - 5 + i
    );

    const fetchData = async (year) => {
        try {
            setLoading(true);
            const result = await getTotalsByYear(year);
            if (Array.isArray(result)) {
                setData(result);
            } else if (result?.error) {
                message.error(result.error);
                setData([]);
            } else {
                setData([]);
                message.error("Dữ liệu không đúng định dạng");
            }
        } catch (error) {
            message.error("Lỗi khi tải dữ liệu");
            setData([]);
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData(selectedYear);
    }, [selectedYear]);

    const handleAdd = () => {
        setEditingVariant(null);
        setModalVisible(true);
    };

    const handleEdit = (variant) => {
        setEditingVariant(variant);
        setModalVisible(true);
    };

    const handleDelete = async (id) => {
        try {
            setLoading(true);
            const response = await deleteDocVariant(id);
            if (response.error) {
                message.error(response.error);
            } else {
                message.success("Xóa thành công!");
                fetchData(selectedYear);
            }
        } catch (error) {
            message.error("Lỗi khi xóa");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (docVariantName) => {
        try {
            setLoading(true);
            if (editingVariant) {
                const response = await updateDocVariant(editingVariant.docVariantId, docVariantName);
                if (response.error) {
                    message.error(response.error);
                } else {
                    message.success("Cập nhật thành công!");
                    fetchData(selectedYear);
                }
            } else {
                const response = await createDocVariant(docVariantName);
                if (response.error) {
                    message.error(response.error);
                } else {
                    message.success("Thêm thành công!");
                    fetchData(selectedYear);
                }
            }
        } catch (error) {
            message.error("Lỗi khi lưu");
            console.error(error);
        } finally {
            setLoading(false);
            setModalVisible(false);
        }
    };

    return (
        <div className="p-5">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-xl font-bold">Quản lý loại văn bản</h1>
                <div className="flex items-center gap-4">
                    <div>
                        <label className="mr-2">Chọn năm:</label>
                        <Select
                            value={selectedYear}
                            onChange={(value) => setSelectedYear(value)}
                            style={{ width: 100 }}
                            loading={loading}
                            disabled={loading}
                        >
                            {yearOptions.map((year) => (
                                <Option key={year} value={year}>
                                    {year}
                                </Option>
                            ))}
                        </Select>
                    </div>
                    <Button
                        type="primary"
                        onClick={handleAdd}
                        loading={loading}
                        disabled={loading}
                    >
                        Thêm Mới
                    </Button>
                </div>
            </div>
            <DocVariantTable
                data={data}
                onEdit={handleEdit}
                onDelete={handleDelete}
                loading={loading}
            />
            <DocVariantModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSave={handleSave}
                editingVariant={editingVariant}
                loading={loading}
            />
        </div>
    );
};

export default DocVariantPage;