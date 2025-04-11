import { useEffect, useState } from "react";
import { Form, Input, InputNumber, Select, Button, DatePicker, Upload, message, Row, Col, Card, Space, Tooltip, Collapse, Tag, Modal, Spin } from "antd";
import { UploadOutlined, InfoCircleOutlined, SaveOutlined} from "@ant-design/icons";
import { useParams, useNavigate } from "react-router-dom";
import { getDocumentById, updateDocument } from "../../api/documentApi";
import { getAllDocVariants } from "../../api/docVariantApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import dayjs from "dayjs";
import { getAllUnits } from "../../api/unitApi.js";

const { Option } = Select;
const { Panel } = Collapse;

// Use environment variable for fixed signer ID
// const FIXED_RECEIVED_SIGNER_ID = 'YOUR_FIXED_USER_ID_HERE'; // Assuming this is defined in .env

const UpdateDocumentPage = () => {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [signers, setSigners] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  // eslint-disable-next-line no-unused-vars
  const [units, setUnits] = useState([]);
  const [docVariants, setDocVariants] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [previewFile, setPreviewFile] = useState(null);
  const docTypeWatch = Form.useWatch('docType', form); // Watch docType field
  const [displayPositionName, setDisplayPositionName] = useState(''); // Add state for display name

  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      try {
        jwtDecode(token);
      } catch (e) {
        console.error("Invalid token:", e);
        message.error("Token không hợp lệ, vui lòng đăng nhập lại.");
        navigate("/login");
        return;
      }
    } else {
       message.error("Vui lòng đăng nhập để tiếp tục.");
       navigate("/login");
       return;
    }

    const fetchDataAndDocument = async () => {
      setLoadingData(true);
      try {
        const [usersRes, departmentsRes, docVariantsRes, unitsRes] = await Promise.all([
          getAllUsers(),
          getAllDepartments(),
          getAllDocVariants(),
          getAllUnits(),
        ]);
        setSigners(usersRes.users || []);
        setUsers(usersRes.users || []);
        setDepartments(departmentsRes?.AllDepartment || []);
        setDocVariants(docVariantsRes || []);
        setUnits(unitsRes || []);

        if (!documentId) {
           throw new Error("Không có ID tài liệu được cung cấp.");
        }

        const response = await getDocumentById(documentId);
        if (!response || !response.success || !response.data) {
          throw new Error(response?.message || "Không tìm thấy tài liệu.");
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
          position: doc.signer?.position?.positionName || '',
          departments: doc.departments?.map(dept => dept._id) || [],
          principalIdea: doc.principalIdea,
          numOfPages: doc.numOfPages,
          shortDescription: doc.shortDescription,
          note: doc.note,
          urgency: doc.urgency,
          executors: doc.executors?.map(executor => `${executor.executorType}|${executor.executorId}`) || [],
          assignedToUsers: doc.assignedToUsers?.map(user => user.userId?._id || user.userId) || [],
          createAt: doc.createAt ? dayjs(doc.createAt) : null,
          unit: doc.unit?._id,
        });

        const filesFromDoc = doc.files || [];
        console.log("Files array from document:", filesFromDoc);

        const formattedFiles = filesFromDoc.map((file, index) => {
          const uid = file.fileId || `existing-${index}-${Date.now()}`;
          const name = file.fileName || `file_không_tên_${index}`;
          const url = file.fileId ? `https://drive.google.com/file/d/${file.fileId}/view?usp=sharing` : '#';
          const previewUrl = file.fileId ? `https://drive.google.com/file/d/${file.fileId}/preview` : '#';

          return {
            uid: uid,
            name: name,
            status: 'done',
            url: url,
            previewUrl: previewUrl,
            linkProps: { download: name, target: '_blank' },
            fileId: file.fileId,
            isExisting: true,
            type: file.mimeType || '',
          };
        });
        setFileList(formattedFiles);

      } catch (error) {
        console.error("Lỗi khi tải dữ liệu cập nhật:", error);
        message.error(error.message || "Lỗi khi tải dữ liệu. Vui lòng thử lại.");
        navigate(-1);
      } finally {
          setLoadingData(false);
      }
    };

    fetchDataAndDocument();
  }, [documentId, form, navigate]);

  // Effect to handle fixed signer and dynamic position/department update
  useEffect(() => {
    const fixedSignerId = import.meta.env.VITE_FIXED_RECEIVED_SIGNER_ID;

    if (docTypeWatch === 'received') {
      if (!fixedSignerId) {
        console.error("Lỗi: Biến môi trường VITE_FIXED_RECEIVED_SIGNER_ID chưa được đặt!");
        message.error("Lỗi cấu hình hệ thống. Vui lòng liên hệ quản trị viên.");
        // Optionally clear fields or return
        form.setFieldsValue({ signer: undefined, position: '', departments: [] });
        setDisplayPositionName('');
        return;
      }

      const fixedSignerDetails = signers.find(s => s._id === fixedSignerId);
      const fixedSignerPositionId = fixedSignerDetails?.position?._id || '';
      const fixedSignerPositionName = fixedSignerDetails?.position?.positionName || '';
      const fixedSignerDepartmentId = fixedSignerDetails?.department?._id;

      // Only set if not already set or different (avoids unnecessary re-renders)
      if (form.getFieldValue('signer') !== fixedSignerId) {
        form.setFieldsValue({
          signer: fixedSignerId,
          position: fixedSignerPositionId,
          departments: fixedSignerDepartmentId ? [fixedSignerDepartmentId] : []
        });
        setDisplayPositionName(fixedSignerPositionName); // Keep name state updated
      }
    } else if (docTypeWatch === 'sent') {
      // When switching back to 'sent', re-evaluate position/department based on the current signer
      const currentSignerId = form.getFieldValue('signer');
      if (currentSignerId && currentSignerId !== fixedSignerId) {
        const selectedSigner = signers.find(s => s._id === currentSignerId);
        const signerPositionId = selectedSigner?.position?._id || '';
        const signerPositionName = selectedSigner?.position?.positionName || '';
        const signerDepartmentId = selectedSigner?.department?._id;
        form.setFieldsValue({
          position: signerPositionId,
          departments: signerDepartmentId ? [signerDepartmentId] : []
        });
        setDisplayPositionName(signerPositionName);
      } else {
         // If no signer selected or it's the fixed one (which shouldn't happen for 'sent'), clear fields
         // Note: We might not need to clear signer here if the user is expected to select one for 'sent'
         form.setFieldsValue({ position: '', departments: [] });
         setDisplayPositionName('');
      }
    }
  }, [docTypeWatch, form, signers]); // Add signers dependency

  const handleSignerChange = (signerId) => {
    // This should only trigger for 'sent' type due to the disabled prop on Select
    if (form.getFieldValue('docType') === 'received') {
      return; // Should not happen, but safeguard
    }
    const selectedSigner = signers.find(signer => signer._id === signerId);
    const signerDepartmentId = selectedSigner?.department?._id;
    const signerPositionId = selectedSigner?.position?._id || ''; // Get ID
    const signerPositionName = selectedSigner?.position?.positionName || ''; // Get Name
    form.setFieldsValue({
      position: signerPositionId, // Set ID in form state
      departments: signerDepartmentId ? [signerDepartmentId] : [],
    });
    setDisplayPositionName(signerPositionName); // Set Name for display
  };

  const handleFileChange = ({ fileList: newFileList }) => {
    setFileList(newFileList);
  };
  const handleCancelPreview = () => {
      if (previewFile && previewFile.isObjectUrl && previewFile.url) {
          URL.revokeObjectURL(previewFile.url);
      }
      setPreviewFile(null);
  };

  const handleUpdate = async (values) => {
    setLoading(true);
    try {
      const formData = new FormData();

      let finalSignerId = values.signer;
      let finalPositionId = values.position; // Get position ID from form values
      let finalDepartments = values.departments; // Get departments from form values

      // If 'received', ensure the fixed signer ID and its details are used
      if (values.docType === 'received') {
        const fixedSignerId = import.meta.env.VITE_FIXED_RECEIVED_SIGNER_ID;
        if (!fixedSignerId) throw new Error("Lỗi cấu hình: Thiếu ID người ký cố định cho văn bản đến.");

        const fixedSignerDetails = signers.find(s => s._id === fixedSignerId);
        if (!fixedSignerDetails) throw new Error(`Không tìm thấy thông tin người ký cố định (ID: ${fixedSignerId})`);

        finalSignerId = fixedSignerId;
        finalPositionId = fixedSignerDetails?.position?._id || ''; // Use fixed signer's position ID
        const fixedSignerDepartmentId = fixedSignerDetails?.department?._id;
        finalDepartments = fixedSignerDepartmentId ? [fixedSignerDepartmentId] : []; // Use fixed signer's department
      } else {
         // For 'sent', ensure the position ID corresponds to the selected signer
         const selectedSignerDetails = signers.find(s => s._id === finalSignerId);
         finalPositionId = selectedSignerDetails?.position?._id || '';
         // Departments should already be correctly set by handleSignerChange or initial load
      }

      if (!finalSignerId) {
        throw new Error("ID người ký không hợp lệ hoặc không được cung cấp.");
      }

      formData.append('docType', values.docType);
      formData.append('docVariant', values.docVariant);
      formData.append('year', values.year);
      formData.append('deadlineDay', values.deadlineDay ? values.deadlineDay.format("YYYY-MM-DD") : "");
      formData.append('docNum', values.docNum);
      formData.append('docCode', values.docCode);
      formData.append('signer', finalSignerId); // Append the final signer ID
      
      // Append position ID (use finalPositionId determined above)
      formData.append('position', finalPositionId || ""); // Send empty string if no ID
      
      // Append departments (use finalDepartments determined above)
      formData.append("departments", JSON.stringify(finalDepartments || []));
      formData.append('principalIdea', values.principalIdea || '');
      formData.append('numOfPages', values.numOfPages || 0);
      formData.append('shortDescription', values.shortDescription || '');
      formData.append('note', values.note || '');
      formData.append('urgency', values.urgency);
      formData.append('createAt', values.createAt ? values.createAt.format("YYYY-MM-DD") : "");

      if (values.docType === 'received' && values.unit) {
          formData.append('unit', values.unit);
      } else if (values.docType === 'received' && !values.unit) {
          throw new Error("Cơ quan ban hành là bắt buộc đối với văn bản đến.");
      }

      const executors = (values.executors || []).map(executorValue => {
        const [type, id] = executorValue.split('|');
        if (!type || !id) return null;
        return { executorId: id, executorType: type };
      }).filter(Boolean);
      formData.append('executors', JSON.stringify(executors));

      const assignedToUsers = (values.assignedToUsers || []).map(userId => ({
        userId,
        status: "received",
      }));
      formData.append('assignedToUsers', JSON.stringify(assignedToUsers));

      const newFilesToUpload = fileList.filter(file => !file.isExisting && file.originFileObj);
      newFilesToUpload.forEach(file => {
          formData.append('files', file.originFileObj);
      });

      await updateDocument(documentId, formData);
      message.success('Cập nhật tài liệu thành công!', 3);
      navigate("/documents/all");
    } catch (error) {
      console.error('Error updating document:', error);
      const errorMsg = error.response?.data?.message || error.message || "Lỗi không xác định.";
      message.error(`Lỗi cập nhật: ${errorMsg}`, 3);
    } finally {
      setLoading(false);
    }
  };

  const urgencyTag = (urgency) => {
    switch (urgency) {
      case 'normal': return <Tag color="blue">Bình thường</Tag>;
      case 'high': return <Tag color="orange">Khẩn</Tag>;
      case 'immediately': return <Tag color="red">Hỏa tốc</Tag>;
      default: return null;
    }
  };

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
       <Spin spinning={loadingData} tip="Đang tải dữ liệu văn bản..." size="large">
           <Card
             title={
               <Space>
                 <h1 className="text-xl md:text-2xl font-bold text-gray-800">Cập nhật văn bản</h1>
                 <Tooltip title="Sửa thông tin văn bản. Ctrl+S để lưu nhanh.">
                   <InfoCircleOutlined className="text-gray-500" />
                 </Tooltip>
               </Space>
             }
             bordered={false}
             className={`shadow-md rounded-lg overflow-hidden transition-all ${loadingData ? 'blur-sm' : ''}`}
           >
             <Form
               form={form}
               layout="vertical"
               onFinish={handleUpdate}
               disabled={loadingData || loading}
               onKeyDown={(e) => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); form.submit(); } }}
             >
               <Collapse defaultActiveKey={['1', '2', '3']} expandIconPosition="right" ghost className="mb-6">
                 <Panel header={<span className="font-semibold text-base md:text-lg">Thông tin cơ bản</span>} key="1" className="bg-white rounded-md mb-4 shadow-sm">
                   <Row gutter={[16, 16]}>
                     <Col xs={24} sm={12} md={8}>
                       <Form.Item name="docType" label="Kiểu văn bản" rules={[{ required: true }]}>
                         <Select placeholder="Chọn kiểu văn bản">
                           <Option value="sent">Văn bản đi</Option>
                           <Option value="received">Văn bản đến</Option>
                         </Select>
                       </Form.Item>
                     </Col>
                     <Col xs={24} sm={12} md={8}>
                       <Form.Item name="docVariant" label="Loại văn bản" rules={[{ required: true }]}>
                         <Select placeholder="Chọn loại văn bản" showSearch filterOption={(input, option) => (option?.children ?? '').toLowerCase().includes(input.toLowerCase())}>
                           {docVariants.map(variant => (
                             <Option key={variant._id} value={variant._id}>{variant.docVariantName}</Option>
                           ))}
                         </Select>
                       </Form.Item>
                     </Col>
                     <Col xs={24} sm={12} md={8}>
                       <Form.Item name="year" label="Năm" rules={[{ required: true }]}>
                         <InputNumber min={1900} max={dayjs().year() + 1} style={{ width: '100%' }} />
                       </Form.Item>
                     </Col>
                     <Col xs={24} sm={12} md={8}>
                       <Form.Item name="createAt" label="Ngày văn bản" rules={[{ required: true }]}>
                         <DatePicker style={{ width: '100%' }} placeholder="Chọn ngày" format="DD/MM/YYYY"/>
                       </Form.Item>
                     </Col>
                     <Col xs={24} sm={12} md={8}>
                       <Form.Item name="deadlineDay" label="Hạn xử lý">
                         <DatePicker style={{ width: "100%" }} placeholder="Chọn ngày (nếu có)" format="DD/MM/YYYY"/>
                       </Form.Item>
                     </Col>
                     <Col xs={24} sm={12} md={8}>
                       <Form.Item label="Số/Ký hiệu văn bản" required>
                         <Space.Compact style={{ width: '100%' }}>
                           <Form.Item name="docNum" noStyle rules={[{ required: true, message: "Nhập số văn bản!" }]}>
                             <InputNumber min={1} placeholder="Số" style={{ width: '40%' }} />
                           </Form.Item>
                           <Input placeholder="/" disabled style={{ width: '10%', textAlign: 'center', background: '#fff', borderColor: '#d9d9d9' }} />
                           <Form.Item name="docCode" noStyle rules={[{ required: true, message: "Nhập ký hiệu!" }]}>
                             <Input placeholder="Ký hiệu" style={{ width: '50%' }} />
                           </Form.Item>
                         </Space.Compact>
                       </Form.Item>
                     </Col>
                   </Row>
                   <Row gutter={[16, 16]} className="mt-4">
                      <Col xs={24}>
                           {docTypeWatch === 'received' ? (
                               <Form.Item
                                  name="unit"
                                  label="Tên Cơ quan ban hành"
                                  rules={[{ required: true, message: 'Vui lòng chọn cơ quan ban hành!' }]}
                               >
                                  <Select
                                   placeholder="Chọn cơ quan ban hành"
                                   allowClear
                                   showSearch
                                   filterOption={(input, option) => (option?.children ?? '').toLowerCase().includes(input.toLowerCase())}
                                  >
                                    {units.map(unit => (
                                      <Option key={unit._id} value={unit._id}>{unit.unitName}</Option>
                                    ))}
                                  </Select>
                                </Form.Item>
                           ) : (
                               <Form.Item label="Tên Cơ quan ban hành">
                                   <Input disabled value="Trường" className="bg-gray-100" />
                               </Form.Item>
                           )}
                     </Col>
                 </Row>
                 </Panel>

                 <Panel header={<span className="font-semibold text-base md:text-lg">Người ký & Đơn vị </span>} key="2" className="bg-white rounded-md mb-4 shadow-sm">
                   <Row gutter={[16, 16]}>
                     <Col xs={24} sm={12} md={8}>
                       <Form.Item name="signer" label="Người ký" rules={[{ required: true }]}>
                         <Select
                           placeholder="Chọn người ký"
                           onChange={handleSignerChange}
                           showSearch
                           filterOption={(input, option) => (option?.children ?? '').toLowerCase().includes(input.toLowerCase())}
                           disabled={docTypeWatch === 'received'} // Disable if docType is 'received'
                         >
                           {signers.map(signer => (
                             <Option key={signer._id} value={signer._id}>{signer.name}</Option>
                           ))}
                         </Select>
                       </Form.Item>
                     </Col>
                     {/* Conditionally RENDER Position and Department based on docType */}
                     {docTypeWatch !== 'received' && (
                       <>
                         <Col xs={24} sm={12} md={8}>
                           {/* Use manual label and Input bound to display state */}
                           <label className="ant-form-item-label"><label title="Chức vụ">Chức vụ</label></label>
                           <Input
                             disabled
                             placeholder="Tự động"
                             className="bg-gray-100"
                             value={displayPositionName} // Bind to display name state
                           />
                           {/* Hidden Form.Item to keep value in form state */}
                           <Form.Item name="position" hidden><Input /></Form.Item>
                         </Col>
                         <Col xs={24} md={8}>
                           <Form.Item name="departments" label="Phòng ban">
                             {/* Use disabled Select to show auto-filled department */}
                             <Select
                               mode="multiple"
                               placeholder="Tự động điền theo người ký"
                               disabled
                               allowClear
                               filterOption={(input, option) => (option?.children ?? '').toLowerCase().includes(input.toLowerCase())}
                             >
                               {departments.map(dept => (
                                 <Option key={dept._id} value={dept._id}>{dept.departmentName}</Option>
                               ))}
                             </Select>
                           </Form.Item>
                         </Col>
                       </>
                     )}
                     <Col xs={24} md={12}>
                       <Form.Item name="executors" label="Đơn vị nhận xử lý">
                         <Select
                          mode="multiple"
                          placeholder="Chọn đơn vị/cá nhân"
                          allowClear
                          showSearch
                          filterOption={(input, option) => {
                            let optionText = '';
                            if (Array.isArray(option?.children)) {
                              optionText = option.children.join('');
                            } else if (option?.children) {
                              optionText = String(option.children);
                            }
                            return (optionText || '').toLowerCase().includes((input || '').toLowerCase());
                          }}
                        >
                          {users.map(user => (
                            <Option key={`User|${user._id}`} value={`User|${user._id}`}>{String(user.name || '')} </Option>
                          ))}
                          {departments.map(dept => (
                            <Option key={`Department|${dept._id}`} value={`Department|${dept._id}`}>{String(dept.departmentName || '')}</Option>
                          ))}
                        </Select>
                       </Form.Item>
                     </Col>
                     <Col xs={24} md={12}>
                       <Form.Item name="assignedToUsers" label="Người nhận trực tiếp">
                         <Select
                          mode="multiple"
                          placeholder="Chọn người nhận"
                          allowClear
                          showSearch
                          filterOption={(input, option) => {
                            let optionText = '';
                            if (Array.isArray(option?.children)) {
                              optionText = option.children.join('');
                            } else if (option?.children) {
                              optionText = String(option.children);
                            }
                            return (optionText || '').toLowerCase().includes((input || '').toLowerCase());
                          }}
                        >
                          {users.map(user => (
                            <Option key={user._id} value={user._id}>{String(user.name || '')}</Option>
                          ))}
                        </Select>
                       </Form.Item>
                     </Col>
                   </Row>
                 </Panel>

                 <Panel header={<span className="font-semibold text-base md:text-lg">Nội dung & Tệp</span>} key="3" className="bg-white rounded-md shadow-sm">
                   <Row gutter={[16, 16]}>
                     <Col xs={24}>
                       <Form.Item name="shortDescription" label="Trích yếu" rules={[{ required: true, message: "Vui lòng nhập trích yếu!" }]}>
                         <Input.TextArea rows={3} placeholder="Tóm tắt nội dung chính" />
                       </Form.Item>
                     </Col>
                     <Col xs={24} md={12}>
                       <Form.Item name="principalIdea" label="Bút phê/Ý kiến">
                         <Input.TextArea rows={2} placeholder="Ý kiến của lãnh đạo (nếu có)" />
                       </Form.Item>
                     </Col>
                     <Col xs={24} sm={12} md={6}>
                       <Form.Item name="numOfPages" label="Số trang văn bản" rules={[{ type: 'number', min: 0, message: 'Số trang không hợp lệ' }]}>
                         <InputNumber min={0} style={{ width: '100%' }} placeholder="Số trang"/>
                       </Form.Item>
                     </Col>
                     <Col xs={24} sm={12} md={6}>
                       <Form.Item name="urgency" label="Độ khẩn" rules={[{ required: true }]}>
                         <Select placeholder="Chọn độ khẩn" onChange={(value) => form.setFieldsValue({ urgency: value })}>
                           <Option value="normal">{urgencyTag('normal')}</Option>
                           <Option value="high">{urgencyTag('high')}</Option>
                           <Option value="immediately">{urgencyTag('immediately')}</Option>
                         </Select>
                       </Form.Item>
                     </Col>
                     <Col xs={24}>
                       <Form.Item name="note" label="Ghi chú thêm">
                         <Input.TextArea rows={3} placeholder="Thông tin bổ sung (nếu có)" />
                       </Form.Item>
                     </Col>
                     <Col xs={24}>
                  <Form.Item name="files" label="File đính kèm" tooltip="Tải lên tệp liên quan (nếu có)">
                    <Upload
                      multiple
                      fileList={fileList}
                      onChange={handleFileChange}
                      beforeUpload={() => false}
                      className="upload-custom"
                    >
                      <Button
                        icon={<UploadOutlined />}
                        type="dashed"
                        block
                        className="input-shadow hover:bg-gray-50 transition-colors"
                      >
                        Chọn tệp (hỗ trợ nhiều tệp)
                      </Button>
                    </Upload>
                  </Form.Item>
                </Col>
                   </Row>
                 </Panel>
               </Collapse>

               <div className="mt-6 text-right space-x-2">
                 <Button
                   onClick={() => navigate(-1)}
                   size="large"
                   disabled={loading}
                 >
                   Hủy
                 </Button>
                 <Button
                   type="primary"
                   htmlType="submit"
                   loading={loading}
                   size="large"
                   icon={<SaveOutlined />}
                   className="min-w-[150px]"
                 >
                   Cập nhật văn bản
                 </Button>
               </div>
             </Form>
           </Card>
       </Spin>

       <Modal
          open={!!previewFile}
          title={previewFile?.name || "Xem trước tệp"}
          footer={null}
          onCancel={handleCancelPreview}
          width={previewFile?.isImage ? 'fit-content' : '90%'}
          style={{ top: 20 }}
          destroyOnClose
          centered={previewFile?.isImage}
          bodyStyle={{ padding: previewFile?.isImage ? 0 : '16px 0 0 0', height: previewFile?.isImage ? 'auto' : 'calc(100vh - 120px)' }}
       >
         {previewFile && (
           previewFile.isImage ? (
             <img
                src={previewFile.url}
                alt={previewFile.name}
                style={{ maxWidth: '100%', maxHeight: 'calc(100vh - 120px)', display: 'block', margin: 'auto' }}
                onError={(e) => { e.target.onerror = null; e.target.src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23ccc' d='M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-4.86 8.86l-3 3.87L9 13.14 6 17h12l-3.86-5.14z'/%3E%3C/svg%3E"; message.error("Không thể tải ảnh xem trước.");}}
             />
           ) : (
             <iframe
                src={previewFile.url}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title={previewFile.name}
                onError={() => message.error("Không thể tải bản xem trước cho tệp này.")}
             />
           )
         )}
       </Modal>
    </div>
  );
};

export default UpdateDocumentPage;