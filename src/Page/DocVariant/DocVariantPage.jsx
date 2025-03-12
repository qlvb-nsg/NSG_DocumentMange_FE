import { useState, useEffect } from "react";
import { Button, message } from "antd";
import { getAllDocVariants, createDocVariant, updateDocVariant, deleteDocVariant } from "../../api/docVariantApi";
import DocVariantTable from "../../components/DocVariantTable";
import DocVariantModal from "../../components/DocVariantModal";

const DocVariantPage = () => {
    const [data, setData] = useState([]);
    // eslint-disable-next-line no-unused-vars
    const [ Loading , setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingVariant, setEditingVariant] = useState(null);

    const fetchData = async () => {
        setLoading(true);
        const result = await getAllDocVariants();
        setData(result);
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAdd = () => {
        setEditingVariant(null);
        setModalVisible(true);
    };

    const handleEdit = (variant) => {
        setEditingVariant(variant);
        setModalVisible(true);
    };

    const handleDelete = async (id) => {
        const response = await deleteDocVariant(id);
        if (response.error) {
            message.error(response.error);
        } else {
            message.success("Xóa thành công!");
            fetchData();
        }
    };

    const handleSave = async (docVariantName) => {
        setModalVisible(false);
        if (editingVariant) {
            const response = await updateDocVariant(editingVariant._id, docVariantName);
            if (response.error) {
                message.error(response.error);
            } else {
                message.success("Cập nhật thành công!");
                fetchData();
            }
        } else {
            const response = await createDocVariant(docVariantName);
            if (response.error) {
                message.error(response.error);
            } else {
                message.success("Thêm thành công!");
                fetchData();
            }
        }
    };

    return (
        <div className="p-5">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-xl font-bold">Quản lý Quản lý loại văn bản</h1>
                <Button type="primary" onClick={handleAdd}>
                    Thêm Mới
                </Button>
            </div>
            <DocVariantTable data={data} onEdit={handleEdit} onDelete={handleDelete} />
            <DocVariantModal visible={modalVisible} onClose={() => setModalVisible(false)} onSave={handleSave} editingVariant={editingVariant} />
        </div>
    );
};

export default DocVariantPage;
