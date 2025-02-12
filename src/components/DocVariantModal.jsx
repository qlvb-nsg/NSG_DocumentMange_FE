import { useEffect } from "react";
import { Modal, Input, Form, message } from "antd";

// eslint-disable-next-line react/prop-types
const DocVariantModal = ({ visible, onClose, onSave, editingVariant }) => {
    const [form] = Form.useForm();

    useEffect(() => {
        if (editingVariant) {
            // eslint-disable-next-line react/prop-types
            form.setFieldsValue({ docVariantName: editingVariant.docVariantName });
        } else {
            form.resetFields();
        }
    }, [editingVariant, visible, form]);

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            onSave(values.docVariantName);
        // eslint-disable-next-line no-unused-vars
        } catch (error) {
            message.error("Vui lòng nhập tên document variant");
        }
    };

    return (
        <Modal title={editingVariant ? "Sửa Document Variant" : "Thêm Document Variant"} 
            visible={visible} 
            onCancel={onClose} 
            onOk={handleSave}
        >
            <Form form={form} layout="vertical">
                <Form.Item
                    label="Tên Document Variant"
                    name="docVariantName"
                    rules={[{ required: true, message: "Vui lòng nhập tên!" }]}
                >
                    <Input placeholder="Nhập tên document variant..." />
                </Form.Item>
            </Form>
        </Modal>
    );
};

export default DocVariantModal;
