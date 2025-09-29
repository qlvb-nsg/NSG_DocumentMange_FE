import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  DatePicker,
  Upload,
  message,
  Row,
  Col,
  Card,
  Space,
  Tooltip,
  Collapse,
  Tag,
  Spin,
} from "antd";
import { UploadOutlined, InfoCircleOutlined, SaveOutlined, RedoOutlined } from "@ant-design/icons";
import { uploadDocument, getNextDocNum, getTotalDocNum, getDocumentById, updateDocument } from "../../api/documentApi";
import { getAllDocVariants } from "../../api/docVariantApi";
import { getAllDepartments } from "../../api/DepartmentAPI";
import { getAllUsers } from "../../api/auth";
import { getAllUnits } from "../../api/unitApi.js";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import dayjs from "dayjs";
import debounce from "lodash/debounce";

const { Option } = Select;
const { Panel } = Collapse;

const urgencyTag = (urgency) => {
  switch (urgency) {
    case "normal":
      return <Tag color="blue">Bình thường</Tag>;
    case "high":
      return <Tag color="orange">Khẩn</Tag>;
    case "immediately":
      return <Tag color="red">Hỏa tốc</Tag>;
    default:
      return null;
  }
};

/* eslint-disable react/prop-types */
const DocumentForm = ({ mode = "create" }) => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { documentId } = useParams(); // Chỉ có giá trị khi mode = "update"
  
  const [signers, setSigners] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [units, setUnits] = useState([]);
  const [users, setUsers] = useState([]);
  const [docVariants, setDocVariants] = useState([]);
  const [nextDocNum, setNextDocNum] = useState(null);
  const [nextDocNumReceived, setNextDocNumReceived] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [fileList, setFileList] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [displayPositionName, setDisplayPositionName] = useState("");
  // const [existingDocument, setExistingDocument] = useState(null);

  const docTypeWatch = Form.useWatch("docType", form);

  // Load initial data
  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setCurrentUserId(decoded.userId);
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

    const fetchData = async () => {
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

        // Load existing document for update mode
        if (mode === "update" && documentId) {
          loadExistingDocument();
        } else {
          // Set default values for create mode
          form.setFieldsValue({
            createAt: dayjs(),
            receivedAt: dayjs(),
            year: dayjs().year(),
            urgency: "normal",
            numOfPages: 1,
            assignedToUsers: [],
            executors: [],
            departments: [],
            unit: null,
            docType: "sent",
          });
        }

        // Only reset fileList for create mode; keep existing files in update mode
        if (mode !== "update") {
          setFileList([]);
        }
        setNextDocNum(null);
        setNextDocNumReceived(null);
      } catch (error) {
        console.error("Error fetching data:", error);
        message.error("Không thể tải dữ liệu cần thiết.");
      } finally {
        setLoadingData(false);
      }
    };
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, form, mode, documentId]);

  // Load existing document for update
  const loadExistingDocument = async () => {
    try {
      const response = await getDocumentById(documentId);
      if (response.success) {
        const doc = response.data;
        // setExistingDocument(doc);

        // Set form values
        form.setFieldsValue({
          docType: doc.docType,
          docVariant: doc.docVariant?._id,
          year: doc.year,
          createAt: doc.createAt ? dayjs(doc.createAt) : null,
          receivedAt: doc.receivedAt ? dayjs(doc.receivedAt) : null,
          deadlineDay: doc.deadlineDay ? dayjs(doc.deadlineDay) : null,
          docNum: doc.docNum,
          docCode: doc.docCode,
          docNumReceived: doc.docNum, // Số văn bản đến (thực tế là docNum)
          unit: doc.unit?._id,
          signer: doc.signer?._id,
          position: doc.position?._id,
          departments: doc.departments?.map(dept => dept._id) || [],
          executors: doc.executors?.map(exec => `${exec.executorType}|${exec.executorId}`) || [],
          assignedToUsers: doc.assignedToUsers?.map(assign => assign.userId?._id || assign.userId) || [],
          principalIdea: doc.principalIdea,
          numOfPages: doc.numOfPages,
          shortDescription: doc.shortDescription,
          note: doc.note,
          urgency: doc.urgency,
        });

        // Set existing files
        if (doc.files && doc.files.length > 0) {
          const existingFiles = doc.files.map((file, index) => ({
            uid: String(file.fileId || index),
            name: file.fileName || `file_${index + 1}`,
            status: 'done',
            url: `https://drive.google.com/file/d/${file.fileId}/view`,
            fileId: file.fileId,
            type: file.mimeType || undefined,
            size: undefined,
          }));
          setFileList(existingFiles);
          // Keep form field in sync for Antd Form-controlled Upload
          form.setFieldsValue({ files: existingFiles });
        }

        // Set signer info for display
        if (doc.signer?.name) {
          setDisplayPositionName(doc.position?.positionName || "");
        }
      }
    } catch (error) {
      console.error("Error loading document:", error);
      message.error("Không thể tải thông tin văn bản.");
    }
  };

  // Handle signer logic for document type
  useEffect(() => {
    if (docTypeWatch === "received") {
      // Với văn bản đến, backend sẽ tự động gán signer = hiệu trưởng
      if (mode === "create") {
        form.setFieldsValue({
          signer: null,
          position: "",
          departments: [],
        });
        setDisplayPositionName("Sẽ được tự động gán bởi hệ thống");
      }
    } else if (docTypeWatch === "sent" && mode === "create") {
      form.setFieldsValue({
        signer: undefined,
        position: "",
        departments: [],
      });
      setDisplayPositionName("");
    }
  }, [docTypeWatch, form, signers, mode]);

  const debouncedGetNextDocNum = debounce(async () => {
    if (mode === "update") return; // Không cần lấy số mới khi update

    const selectedDocType = form.getFieldValue("docType");
    const selectedVariant = form.getFieldValue("docVariant");
    const selectedYear = form.getFieldValue("year");

    if (!selectedDocType || !selectedVariant || !selectedYear) {
      setNextDocNum(null);
      setNextDocNumReceived(null);
      form.setFieldsValue({ docNum: null, docNumReceived: null });
      return;
    }

    try {
      if (selectedDocType === "received") {
        const [nextDocNumRes, totalDocNumRes] = await Promise.all([
          getNextDocNum(selectedDocType, selectedVariant, selectedYear),
          getTotalDocNum(selectedVariant, selectedYear),
        ]);

        if (nextDocNumRes.success) {
          setNextDocNum(nextDocNumRes.nextDocNum);
          form.setFieldsValue({ docNum: nextDocNumRes.nextDocNum });
        }

        if (totalDocNumRes.success) {
          setNextDocNumReceived(totalDocNumRes.totalNum);
          form.setFieldsValue({ docNumReceived: totalDocNumRes.totalNum });
        }
      } else {
        const response = await getNextDocNum(selectedDocType, selectedVariant, selectedYear);
        if (response.success) {
          setNextDocNum(response.nextDocNum);
          form.setFieldsValue({ docNum: response.nextDocNum });
        }
      }
    } catch (error) {
      console.error("Lỗi khi lấy số thứ tự:", error);
      setNextDocNum(null);
      setNextDocNumReceived(null);
    }
  }, 500);

  const handleFileChange = ({ fileList: newFileList }) => setFileList(newFileList);

  const handleSignerChange = (signerId) => {
    if (form.getFieldValue("docType") === "received") {
      return;
    }
    const selectedSigner = signers.find((signer) => signer._id === signerId);
    const signerDepartmentId = selectedSigner?.department?._id;
    const signerPositionId = selectedSigner?.position?._id || "";
    const signerPositionName = selectedSigner?.position?.positionName || "";
    form.setFieldsValue({
      position: signerPositionId,
      departments: signerDepartmentId ? [signerDepartmentId] : [],
    });
    setDisplayPositionName(signerPositionName);
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      if (!currentUserId) {
        throw new Error("Không xác định được người dùng hiện tại.");
      }

      const formData = new FormData();
      let finalSignerId = values.signer;
      let finalPositionId = values.position;
      let finalDepartments = values.departments;

      if (values.docType === "received") {
        // Với văn bản đến, gửi placeholder để backend tự động xử lý
        finalSignerId = null;
        finalPositionId = "";
        finalDepartments = [];
      } else {
        // Với văn bản đi, validate signer
        const selectedSignerDetails = signers.find((s) => s._id === finalSignerId);
        if (!selectedSignerDetails) {
          throw new Error(`Người ký được chọn không hợp lệ.`);
        }
        finalPositionId = selectedSignerDetails?.position?._id || "";
        const signerDepartmentId = selectedSignerDetails?.department?._id;
        finalDepartments = signerDepartmentId ? [signerDepartmentId] : [];

        if (!finalSignerId) {
          throw new Error("Vui lòng chọn người ký.");
        }
        if (!finalDepartments.length) {
          throw new Error("Phải chọn ít nhất một đơn vị.");
        }
      }

      // Format executors
      const executors = (values.executors || []).map((e) => {
        const [type, id] = e.split("|");
        if (!type || !id) throw new Error(`Định dạng không hợp lệ cho đơn vị nhận: ${e}`);
        return { executorId: id, executorType: type };
      });

      // Format assignedToUsers
      const assignedToUsers = (values.assignedToUsers || []).map((userId) => {
        if (!userId) throw new Error(`ID người nhận không hợp lệ: ${userId}`);
        return {
          userId,
          status: "received",
          onTime: values.deadlineDay ? "pending" : "onTime",
          isRead: false,
          receivedDate: null,
        };
      });

      // Append form data
      formData.append("sentBy", currentUserId);
      formData.append("docType", values.docType);
      formData.append("docVariant", values.docVariant);
      formData.append("year", values.year);
      formData.append("deadlineDay", values.deadlineDay ? values.deadlineDay.format("YYYY-MM-DD") : "");
      // Với văn bản đến, dùng docNumReceived làm docNum
      const finalDocNum = values.docType === "received" ? (values.docNumReceived || values.docNum) : values.docNum;
      formData.append("docNum", finalDocNum);
      formData.append("docCode", values.docCode);
      
      // Xử lý signer và position theo logic mới
      if (values.docType === "received") {
        formData.append("signer", "placeholder");
        formData.append("position", "placeholder");
      } else {
        formData.append("signer", finalSignerId);
        formData.append("position", finalPositionId || "");
      }
      
      formData.append("departments", JSON.stringify(finalDepartments));
      formData.append("executors", JSON.stringify(executors));
      formData.append("assignedToUsers", JSON.stringify(assignedToUsers));
      formData.append("principalIdea", values.principalIdea || "");
      formData.append("numOfPages", values.numOfPages || 1);
      formData.append("shortDescription", values.shortDescription || "");
      formData.append("note", values.note || "");
      formData.append("urgency", values.urgency);
      formData.append("createAt", values.createAt ? values.createAt.format("YYYY-MM-DD") : "");
      
      if (values.docType === "received") {
        if (!values.unit) throw new Error("Cơ quan ban hành là bắt buộc đối với văn bản đến.");
        formData.append("unit", values.unit);
        formData.append("receivedAt", values.receivedAt ? values.receivedAt.format("YYYY-MM-DD") : "");
        // docNumReceived chỉ là field display, không gửi lên backend
      }

      // Handle files
      if (mode === "update") {
        // For update: send existing files info
        const existingFiles = fileList.filter(file => file.fileId);
        formData.append("existingFiles", JSON.stringify(existingFiles.map(file => ({
          fileId: file.fileId,
          fileName: file.name,
          mimeType: file.type || "",
          size: file.size || ""
        }))));
      }

      // Append new files
      fileList.forEach((file) => {
        if (file.originFileObj) {
          formData.append("files", file.originFileObj);
        }
      });

      // Call API
      if (mode === "create") {
        await uploadDocument(formData);
      } else {
        await updateDocument(documentId, formData);
      }

      message.success(`${mode === "create" ? "Phát hành" : "Cập nhật"} văn bản thành công!`);
      
      if (mode === "create") {
        // Reset form for create mode
        form.resetFields();
        setFileList([]);
        setNextDocNum(null);
        setNextDocNumReceived(null);
        form.setFieldsValue({
          createAt: dayjs(),
          receivedAt: dayjs(),
          year: dayjs().year(),
          urgency: "normal",
          numOfPages: 1,
          assignedToUsers: [],
          executors: [],
          departments: [],
          unit: null,
          docType: "sent",
        });
      }
      
      navigate("/documents/SentDocumentList");
    } catch (error) {
      if (error.errorFields) {
        const firstErrorField = error.errorFields[0];
        const fieldName = firstErrorField.name.join(".");
        const errorMessage = firstErrorField.errors[0];
        form.scrollToField(fieldName, { behavior: "smooth", block: "center" });
        message.error(`Lỗi nhập liệu: ${errorMessage || "Vui lòng kiểm tra lại các trường đã nhập."}`);
      } else {
        console.error(`Error ${mode === "create" ? "creating" : "updating"} document:`, error);
        const serverErrorMessage = error.response?.data?.message || error.message || "Lỗi không xác định.";
        message.error(`Lỗi ${mode === "create" ? "phát hành" : "cập nhật"} văn bản: ${serverErrorMessage}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const pageTitle = mode === "create" ? "Ban hành văn bản mới" : "Cập nhật văn bản";
  const submitButtonText = mode === "create" ? "Phát hành văn bản" : "Cập nhật văn bản";

  return (
    <div className="p-2 sm:p-4 md:p-6 bg-gray-50 min-h-screen">
      <Spin spinning={loadingData} tip="Đang tải dữ liệu biểu mẫu..." size="large">
        <Card
          title={
            <Space className="flex-wrap">
              <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800">{pageTitle}</h1>
              <Tooltip title="Điền đầy đủ thông tin và nhấn Phát hành. Ctrl+S để lưu nhanh.">
                <InfoCircleOutlined className="text-gray-500" />
              </Tooltip>
            </Space>
          }
          bordered={false}
          className={`shadow-md rounded-lg transition-all ${loadingData ? "blur-sm" : ""}`}
        >
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            disabled={loadingData || loading}
            onKeyDown={(e) => {
              if (e.ctrlKey && e.key === "s") {
                e.preventDefault();
                form.submit();
              }
            }}
          >
            <Collapse defaultActiveKey={["1", "2", "3"]} expandIconPosition="right" ghost className="mb-6">
              <Panel
                header={<span className="font-semibold text-base md:text-lg">Thông tin cơ bản</span>}
                key="1"
                className="bg-white rounded-md mb-4 shadow-sm"
              >
                <Row gutter={[16, 16]}>
                  <Col xs={24} sm={12} md={8}>
                    <Form.Item
                      name="docType"
                      label="Kiểu văn bản"
                      rules={[{ required: true, message: "Chọn kiểu văn bản!" }]}
                    >
                      <Select placeholder="Chọn kiểu văn bản" onChange={debouncedGetNextDocNum} disabled={mode === "update"}>
                        <Option value="sent">Văn bản đi</Option>
                        <Option value="received">Văn bản đến</Option>
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} md={8}>
                    <Form.Item
                      name="docVariant"
                      label="Loại văn bản"
                      rules={[{ required: true, message: "Chọn loại văn bản!" }]}
                    >
                      <Select
                        placeholder="Chọn loại văn bản"
                        onChange={debouncedGetNextDocNum}
                        showSearch
                        filterOption={(input, option) =>
                          (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
                        }
                      >
                        {docVariants.map((variant) => (
                          <Option key={variant._id} value={variant._id}>
                            {variant.docVariantName}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} md={8}>
                    <Form.Item name="year" label="Năm" rules={[{ required: true, message: "Nhập năm!" }]}>
                      <InputNumber
                        min={1900}
                        max={dayjs().year() + 1}
                        style={{ width: "100%" }}
                        onChange={debouncedGetNextDocNum}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} md={8}>
                    <Form.Item
                      name="createAt"
                      label="Ngày văn bản"
                      rules={[{ required: true, message: "Chọn ngày văn bản!" }]}
                    >
                      <DatePicker style={{ width: "100%" }} placeholder="Chọn ngày" format="DD/MM/YYYY" />
                    </Form.Item>
                  </Col>
                  {docTypeWatch === "received" && (
                    <Col xs={24} sm={12} md={8}>
                      <Form.Item
                        name="receivedAt"
                        label="Ngày nhận văn bản đến"
                        rules={[{ required: true, message: "Chọn ngày nhận văn bản đến!" }]}
                      >
                        <DatePicker
                          style={{ width: "100%" }}
                          placeholder="Chọn ngày"
                          format="DD/MM/YYYY"
                        />
                      </Form.Item>
                    </Col>
                  )}
                  <Col xs={24} sm={12} md={8}>
                    <Form.Item name="deadlineDay" label="Hạn xử lý">
                      <DatePicker
                        style={{ width: "100%" }}
                        placeholder="Chọn ngày (nếu có)"
                        format="DD/MM/YYYY"
                      />
                    </Form.Item>
                  </Col>
                  {docTypeWatch === "received" && (
                    <Col xs={24} sm={12} md={8}>
                      <Form.Item
                        name="docNumReceived"
                        label="Số văn bản đến"
                        rules={[{ required: true, message: "Số văn bản đến là bắt buộc!" }]}
                      >
                        <InputNumber
                          min={1}
                          placeholder={nextDocNumReceived ? `${nextDocNumReceived}` : "Số văn bản đến"}
                          style={{ width: "100%" }}
                          disabled={mode === "create" && docTypeWatch === "received"}
                        />
                      </Form.Item>
                    </Col>
                  )}
                  <Col xs={24} sm={12} md={8}>
                    <Form.Item label="Số/Ký hiệu văn bản" required>
                      <Space.Compact style={{ width: "100%" }}>
                        <Form.Item
                          name="docNum"
                          noStyle
                          rules={[{ required: true, message: "Nhập số văn bản!" }]}
                        >
                          <InputNumber
                            min={1}
                            placeholder={nextDocNum ? `Gợi ý: ${nextDocNum}` : "Số văn bản"}
                            style={{ width: "40%" }}
                          />
                        </Form.Item>
                        <Input
                          placeholder="/"
                          disabled
                          style={{ width: "10%", textAlign: "center", background: "#fff", borderColor: "#d9d9d9" }}
                        />
                        <Form.Item
                          name="docCode"
                          noStyle
                          rules={[{ required: true, message: "Nhập ký hiệu!" }]}
                        >
                          <Input placeholder="Ký hiệu" style={{ width: "50%" }} />
                        </Form.Item>
                      </Space.Compact>
                      {mode === "create" && (
                        <Tooltip title={nextDocNum ? "Số đã được lấy tự động" : "Lấy gợi ý số tiếp theo (nếu cần)"}>
                          <Button
                            type="link"
                            onClick={debouncedGetNextDocNum}
                            icon={<RedoOutlined />}
                            className="p-0 mt-1 text-xs"
                          >
                            {nextDocNum ? "Đã lấy số" : "Gợi ý số"}
                          </Button>
                        </Tooltip>
                      )}
                    </Form.Item>
                  </Col>
                  {docTypeWatch === "received" && (
                    <Col xs={24}>
                      <Form.Item
                        name="unit"
                        label="Cơ quan ban hành"
                        rules={[{ required: true, message: "Vui lòng chọn cơ quan ban hành!" }]}
                      >
                        <Select
                          placeholder="Chọn cơ quan ban hành"
                          allowClear
                          showSearch
                          filterOption={(input, option) =>
                            (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
                          }
                        >
                          {units.map((unit) => (
                            <Option key={unit._id} value={unit._id}>
                              {unit.unitName}
                            </Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                  )}
                </Row>
              </Panel>

              <Panel
                header={<span className="font-semibold text-base md:text-lg">Người ký & Người nhận</span>}
                key="2"
                className="bg-white rounded-md mb-4 shadow-sm"
              >
                <Row gutter={[16, 16]}>
                  {docTypeWatch === "received" && (
                    <Col xs={24}>
                      <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-4">
                        <div className="flex items-center">
                          <div className="text-blue-600 font-medium">
                            📝 Thông tin người ký
                          </div>
                        </div>
                        <div className="text-sm text-blue-600 mt-1">
                          Văn bản đến sẽ được tự động gán người ký là Hiệu trưởng theo quy định
                        </div>
                      </div>
                    </Col>
                  )}
                  
                  {docTypeWatch !== "received" && (
                    <Col xs={24} sm={12} md={8}>
                      <Form.Item
                        name="signer"
                        label="Người ký"
                        rules={[{ required: true, message: "Chọn người ký!" }]}
                      >
                        <Select
                          placeholder="Chọn người ký"
                          onChange={handleSignerChange}
                          showSearch
                          filterOption={(input, option) => (option?.children ?? '').toLowerCase().includes(input.toLowerCase())}
                        >
                          {signers.map((signer) => (
                            <Option key={signer._id} value={signer._id}>
                              {signer.name}
                            </Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                  )}
                  {docTypeWatch !== "received" && (
                    <>
                      <Col xs={24} sm={12} md={8}>
                        <label className="ant-form-item-label">
                          <label title="Chức vụ">Chức vụ</label>
                        </label>
                        <Input
                          disabled
                          placeholder="Tự động"
                          className="bg-gray-100"
                          value={displayPositionName}
                        />
                        <Form.Item name="position" hidden>
                          <Input />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item
                          name="departments"
                          label="Đơn vị"
                          rules={[{ required: true, message: "Chọn ít nhất một đơn vị!" }]}
                        >
                          <Select
                            mode="multiple"
                            placeholder="Tự động điền theo người ký"
                            disabled
                            allowClear
                            filterOption={(input, option) =>
                              (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
                            }
                          >
                            {departments.map((dept) => (
                              <Option key={dept._id} value={dept._id}>
                                {dept.departmentName}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                    </>
                  )}
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="executors"
                      label="Đơn vị / Người nhận"
                      rules={[{ required: true, message: "Chọn ít nhất một đơn vị hoặc người nhận!" }]}
                    >
                      <Select
                        mode="multiple"
                        placeholder="Chọn đơn vị/cá nhân"
                        allowClear
                        showSearch
                        filterOption={(input, option) => {
                          let optionText = "";
                          if (Array.isArray(option?.children)) {
                            optionText = option.children.join("");
                          } else if (option?.children) {
                            optionText = String(option.children);
                          }
                          return (optionText || "").toLowerCase().includes((input || "").toLowerCase());
                        }}
                      >
                        <Select.OptGroup label="Người dùng">
                          {users.map((user) => (
                            <Option key={`User|${user._id}`} value={`User|${user._id}`}>
                              {String(user.name || "")}
                            </Option>
                          ))}
                        </Select.OptGroup>
                        <Select.OptGroup label="Đơn vị">
                          {departments.map((dept) => (
                            <Option key={`Department|${dept._id}`} value={`Department|${dept._id}`}>
                              {String(dept.departmentName || "")}
                            </Option>
                          ))}
                        </Select.OptGroup>
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item name="assignedToUsers" label="Người chủ trì">
                      <Select
                        mode="multiple"
                        placeholder="Chọn người chủ trì (nếu có)"
                        allowClear
                        showSearch
                        filterOption={(input, option) =>
                          (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
                        }
                      >
                        {users.map((user) => (
                          <Option key={user._id} value={user._id}>
                            {user.name}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                </Row>
              </Panel>

              <Panel
                header={<span className="font-semibold text-base md:text-lg">Nội dung & Tệp</span>}
                key="3"
                className="bg-white rounded-md shadow-sm"
              >
                <Row gutter={[16, 16]}>
                  <Col xs={24}>
                    <Form.Item
                      name="shortDescription"
                      label="Trích yếu"
                      rules={[{ required: true, message: "Vui lòng nhập trích yếu!" }]}
                    >
                      <Input.TextArea rows={3} placeholder="Tóm tắt nội dung chính của văn bản" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item name="principalIdea" label="Bút phê/Ý kiến">
                      <Input.TextArea rows={2} placeholder="Ý kiến chỉ đạo của lãnh đạo (nếu có)" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} md={6}>
                    <Form.Item
                      name="numOfPages"
                      label="Số lượng phát hành"
                      rules={[{ type: "number", min: 1, message: "Số lượng phát hành không hợp lệ!" }]}
                    >
                      <InputNumber min={1} style={{ width: "100%" }} placeholder="Số lượng phát hành" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} md={6}>
                    <Form.Item
                      name="urgency"
                      label="Độ khẩn"
                      rules={[{ required: true, message: "Chọn độ khẩn!" }]}
                    >
                      <Select
                        placeholder="Chọn độ khẩn"
                        onChange={(value) => form.setFieldsValue({ urgency: value })}
                      >
                        <Option value="normal">{urgencyTag("normal")}</Option>
                        <Option value="high">{urgencyTag("high")}</Option>
                        <Option value="immediately">{urgencyTag("immediately")}</Option>
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col xs={24}>
                    <Form.Item name="note" label="Ghi chú thêm">
                      <Input.TextArea
                        rows={3}
                        placeholder="Thông tin bổ sung, diễn giải thêm (nếu có)"
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24}>
                    <Form.Item
                      name="files"
                      label="Tệp đính kèm"
                      valuePropName="fileList"
                      getValueFromEvent={(e) => {
                        if (Array.isArray(e)) {
                          return e;
                        }
                        return e && e.fileList;
                      }}
                    >
                      <Upload
                        multiple
                        onChange={handleFileChange}
                        beforeUpload={() => false}
                        listType="picture"
                        fileList={fileList}
                      >
                        <Button icon={<UploadOutlined />} className="w-full md:w-auto">
                          Chọn hoặc kéo tệp vào đây
                        </Button>
                      </Upload>
                    </Form.Item>
                  </Col>
                </Row>
              </Panel>
            </Collapse>

            <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row gap-2 sm:justify-end">
              <Button onClick={() => navigate(-1)} size="large" disabled={loading} className="w-full sm:w-auto">
                Hủy
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                disabled={loadingData}
                size="large"
                icon={<SaveOutlined />}
                className="w-full sm:w-auto min-w-[150px]"
              >
                {submitButtonText}
              </Button>
            </div>
          </Form>
        </Card>
      </Spin>
    </div>
  );
};

export default DocumentForm;
