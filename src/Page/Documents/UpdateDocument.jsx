import { useEffect, useState } from "react";
import { Form, Input, InputNumber, Select, Button, DatePicker, Upload, message, Row, Col } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { useParams, useNavigate } from "react-router-dom";
import { getDocumentById, updateDocument, getNextDocNum } from "../../api/documentApi";
import { getAllPositions } from "../../api/PositionAPI";
import { getAllDocVariants } from "../../api/docVariantApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import dayjs from "dayjs";

const { Option } = Select;

const UpdateDocumentPage = () => {
    const { documentId } = useParams();
    const navigate = useNavigate();
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [fileList, setFileList] = useState([]);
    const [existingFiles, setExistingFiles] = useState([]);
    const [newFiles, setNewFiles] = useState([]);
    const [signers, setSigners] = useState([]);
    // eslint-disable-next-line no-unused-vars
    const [positions, setPositions] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [users, setUsers] = useState([]);
    const [docVariants, setDocVariants] = useState([]);
    const [nextDocNum, setNextDocNum] = useState(null);

    useEffect(() => {
        const fetchDataAndDocument = async () => {
            try {
                const [usersRes, positionsRes, departmentsRes, docVariantsRes] = await Promise.all([
                    getAllUsers(),
                    getAllPositions(),
                    getAllDepartments(),
                    getAllDocVariants(),
                ]);
                setSigners(usersRes.users || []);
                setUsers(usersRes.users || []);
                setPositions(positionsRes?.AllPosition || []);
                setDepartments(departmentsRes?.AllDepartment || []);
                setDocVariants(docVariantsRes || []);

                if (documentId) {
                    const response = await getDocumentById(documentId);
                    console.log("API Response:", response);
                    console.log("doc.files:", response.data.files);
                    console.log("doc.assignedToUsers:", response.data.assignedToUsers);

                    if (!response || !response.success || !response.data) {
                        throw new Error("Không tìm thấy tài liệu hoặc dữ liệu không hợp lệ");
                    }
                    const doc = response.data;

                    form.setFieldsValue({
                        docType: doc.docType,
                        docVariant: doc.docVariant?._id,
                        year: doc.year,
                        deadlineDay: doc.deadlineDay ? dayjs(doc.deadlineDay) : null,
                        docNum: doc.docNum,
                        docCode: doc.docCode,
                        signer: doc.signer?._id,
                        position: doc.position?.positionName,
                        departments: doc.departments?.[0]?.departmentName,
                        principalIdea: doc.principalIdea,
                        numOfPages: doc.numOfPages,
                        shortDescription: doc.shortDescription,
                        note: doc.note,
                        urgency: doc.urgency,
                        executors: doc.executors?.map(executor => `${executor.executorType}|${executor.executorId}`),
                        assignedToUsers: doc.assignedToUsers?.map(user => user.userId._id), // Sửa ở đây
                    });

                    const formattedFiles = (doc.files || []).map((file, index) => {
                        return {
                            uid: `existing-${index}`,
                            name: file.fileName || 'unknown',
                            status: 'done',
                            url: file.url || `/uploads/${file.fileId}`,
                            fileId: file.fileId,
                        };
                    });

                    setExistingFiles(formattedFiles);
                    setFileList(formattedFiles);
                }
            } catch (error) {
                console.error("Lỗi khi tải dữ liệu:", error);
                message.error(error.message);
            }
        };

        fetchDataAndDocument();
    }, [documentId, form]);

    const handleSignerChange = (signerId) => {
        const selectedSigner = signers.find(signer => signer._id === signerId);
        if (selectedSigner) {
            form.setFieldsValue({
                position: selectedSigner.position?.positionName || '',
                departments: selectedSigner.department?.departmentName || '',
            });
        }
    };

    const handleFileChange = ({ fileList: newFileList }) => {
        setFileList(newFileList);
        const newUploadedFiles = newFileList.filter(file => !file.url);
        setNewFiles(newUploadedFiles);
    };

    const handleGetNextDocNum = async () => {
        const selectedVariant = form.getFieldValue("docVariant");
        const selectedYear = form.getFieldValue("year");

        if (!selectedVariant || !selectedYear) {
            message.warning("Vui lòng chọn loại văn bản và năm trước!");
            return;
        }

        try {
            const response = await getNextDocNum(selectedVariant, selectedYear);
            if (response.success) {
                setNextDocNum(response.nextDocNum);
                form.setFieldsValue({ docNum: response.nextDocNum });
            } else {
                message.error("Không thể lấy số thứ tự tiếp theo");
            }
        } catch (error) {
            console.error("Lỗi khi lấy số thứ tự tiếp theo:", error);
            message.error("Đã xảy ra lỗi khi lấy số thứ tự tiếp theo");
        }
    };

    const handleUpdate = async (values) => {
        setLoading(true);
        try {
            const formData = new FormData();
            const selectedSigner = signers.find(signer => signer._id === values.signer);
            const positionId = selectedSigner?.position?._id;
            const departmentId = selectedSigner?.department?._id;

            if (!positionId || !departmentId) {
                throw new Error("Thông tin người ký không hợp lệ");
            }

            formData.append('docType', values.docType);
            formData.append('docVariant', values.docVariant);
            formData.append('year', values.year);
            formData.append('deadlineDay', values.deadlineDay?.format("YYYY-MM-DD"));
            formData.append('docNum', nextDocNum || values.docNum);
            formData.append('docCode', values.docCode);
            formData.append('signer', values.signer);
            formData.append('position', positionId);
            formData.append('departments', JSON.stringify([departmentId]));
            formData.append('principalIdea', values.principalIdea);
            formData.append('numOfPages', values.numOfPages);
            formData.append('shortDescription', values.shortDescription);
            formData.append('note', values.note);
            formData.append('urgency', values.urgency);

            const executors = values.executors.map(executor => {
                const [type, id] = executor.split('|');
                return { executorId: id, executorType: type };
            });
            formData.append('executors', JSON.stringify(executors));

            const assignedToUsers = values.assignedToUsers.map(userId => ({
                userId,
                status: "received",
            }));
            formData.append('assignedToUsers', JSON.stringify(assignedToUsers));

            formData.append('existingFiles', JSON.stringify(existingFiles.map(file => ({
                fileId: file.fileId,
                fileName: file.name,
            }))));

            newFiles.forEach(file => {
                formData.append('files', file.originFileObj);
            });

            await updateDocument(documentId, formData);
            message.success('Cập nhật tài liệu thành công!');
            navigate("/documents/all");
        } catch (error) {
            console.error('Error updating document:', error);
            message.error(`Lỗi khi cập nhật tài liệu: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <h1 className="text-2xl font-semibold text-gray-800 mb-6">Cập nhật văn bản</h1>
            <Form form={form} layout="vertical" onFinish={handleUpdate}>
                <Row gutter={16}>
                    <Col span={8}>
                        <Form.Item name="docType" label="Kiểu văn bản" rules={[{ required: true }]}>
                            <Select>
                                <Option value="sent">Văn bản đi</Option>
                                <Option value="received">Văn bản đến</Option>
                            </Select>
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item name="docVariant" label="Loại văn bản">
                            <Select onChange={handleGetNextDocNum}>
                                {docVariants.map(variant => (
                                    <Option key={variant._id} value={variant._id}>
                                        {variant.docVariantName}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item name="year" label="Năm">
                            <InputNumber
                                min={1900}
                                max={new Date().getFullYear()}
                                style={{ width: '100%' }}
                                onChange={handleGetNextDocNum}
                            />
                        </Form.Item>
                    </Col>
                </Row>
                <Row gutter={6}>
                    <Col span={8}>
                        <Form.Item name="deadlineDay" label="Hạn xử lý">
                            <DatePicker style={{ width: '100%' }} />
                        </Form.Item>
                    </Col>
                    <div className="flex items-center gap-2">
                        <Form.Item
                            name="docNum"
                            label="Số thứ tự"
                            rules={[{ required: true, message: "Vui lòng nhập số thứ tự!" }]}
                        >
                            <InputNumber
                                disabled
                                placeholder="Tự động"
                                min={0}
                                value={nextDocNum}
                                onChange={(value) => setNextDocNum(value)}
                                style={{ width: "100px" }}
                            />
                        </Form.Item>
                        <span className="font-bold text-lg mx-1">/</span>
                        <Form.Item
                            name="docCode"
                            label="Số Ký hiệu văn bản"
                            rules={[{ required: true, message: "Vui lòng nhập số ký hiệu!" }]}
                        >
                            <Input
                                placeholder="Số ký hiệu văn bản"
                                style={{ width: "150px" }}
                            />
                        </Form.Item>
                        <Button type="default" onClick={handleGetNextDocNum} className="ml-2">
                            Lấy số thứ tự tiếp theo
                        </Button>
                    </div>
                </Row>
                <Col span={24}>
                    <Form.Item name="shortDescription" label="Trích yếu">
                        <Input.TextArea rows={20} />
                    </Form.Item>
                </Col>
                <Row gutter={12}>
                    <Col span={6}>
                        <Form.Item name="signer" label="Người ký">
                            <Select onChange={handleSignerChange}>
                                {signers.map(signer => (
                                    <Option key={signer._id} value={signer._id}>
                                        {signer.name}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>
                    <Col span={6}>
                        <Form.Item name="position" label="Chức vụ">
                            <Input disabled placeholder="Tự động điền từ người ký" />
                        </Form.Item>
                    </Col>
                    <Col span={6} className='ml-8'>
                        <Form.Item name="departments" label="Phòng ban">
                            <Input disabled placeholder="Tự động điền từ người ký" />
                        </Form.Item>
                    </Col>
                </Row>
                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item name="executors" label="Đơn vị chủ trì">
                            <Select
                                mode="multiple"
                                showSearch
                                placeholder="Tìm kiếm theo tên hoặc phòng ban"
                                filterOption={(input, option) =>
                                    option.children.toLowerCase().includes(input.toLowerCase())
                                }
                            >
                                {users.map(user => (
                                    <Option key={`User|${user._id}`} value={`User|${user._id}`}>
                                        {user.name}
                                    </Option>
                                ))}
                                {departments.map(department => (
                                    <Option key={`Department|${department._id}`} value={`Department|${department._id}`}>
                                        {department.departmentName}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item name="assignedToUsers" label="Đơn vị nhận">
                            <Select
                                mode="multiple"
                                showSearch
                                placeholder="Tìm kiếm theo tên"
                                filterOption={(input, option) =>
                                    option.children.toLowerCase().includes(input.toLowerCase())
                                }
                            >
                                {users.map(user => (
                                    <Option key={user._id} value={user._id}>
                                        {user.name}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>
                </Row>
                <div className="flex flex-wrap gap-4">
                    <Form.Item className="w-1/5" name="principalIdea" label="Ý kiến bút phê chỉ của lãnh đạo">
                        <Input.TextArea rows={4} />
                    </Form.Item>
                    <Form.Item className="w-1/3" name="numOfPages" label="Số lượng phát hành">
                        <InputNumber min={0} className="w-full" />
                    </Form.Item>
                    <Form.Item className="w-1/3" name="urgency" label="Độ khẩn">
                        <Select placeholder="Chọn độ khẩn" className="w-full">
                            <Option value="normal">Bình thường</Option>
                            <Option value="high">Khẩn</Option>
                            <Option value="immediately">Hỏa tốc</Option>
                        </Select>
                    </Form.Item>
                </div>
                <Form.Item name="note" label="Ghi chú">
                    <Input.TextArea rows={4} />
                </Form.Item>
                <Form.Item name="files" label="File đính kèm">
                    <Upload multiple fileList={fileList} onChange={handleFileChange} beforeUpload={() => false}>
                        <Button icon={<UploadOutlined />}>Chọn file</Button>
                    </Upload>
                </Form.Item>
                <Button type="primary" htmlType="submit" loading={loading}>
                    Cập nhật
                </Button>
            </Form>
        </>
    );
};

export default UpdateDocumentPage;