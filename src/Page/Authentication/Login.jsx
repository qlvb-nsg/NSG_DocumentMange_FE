/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from "react";
import { Form, Input, Button, message } from "antd";
import { LockOutlined, UserOutlined } from "@ant-design/icons";
import Header from "./Header";
import LOGONSG from "../../assets/LOGONSG.png";
import { useDispatch, useSelector } from "react-redux"; // Import useSelector
import { login } from "../../redux/authActions"; 
import { useNavigate } from "react-router-dom"; // Import useNavigate

const Login = () => {
    const dispatch = useDispatch();
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const isAuthenticated = useSelector((state) => state.auth.login.accessToken); // Kiểm tra trạng thái đăng nhập

    // Kiểm tra trạng thái đăng nhập và điều hướng nếu đã đăng nhập
    useEffect(() => {
        if (isAuthenticated) {
            navigate("/dashboard"); // Điều hướng đến trang dashboard nếu đã đăng nhập
        }
    }, [isAuthenticated, navigate]);

    const onFinish = async (values) => {    
        const { email, password } = values;

        setLoading(true);
        try {
            // Gửi yêu cầu đăng nhập
            await dispatch(login(email, password));  
            message.success("Đăng nhập thành công!");
            navigate("/dashboard"); // Dùng navigate để điều hướng trang chính   
        } catch (error) {
            // Xử lý lỗi và hiển thị thông báo cho người dùng
            const errorMessage = error?.response?.data?.message || error.message || "Đăng nhập thất bại. Vui lòng kiểm tra lại!";
            message.error(errorMessage); // Hiển thị thông báo lỗi
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Header />
            <div className="flex items-center justify-center min-h-[80vh]">
                <div className="flex flex-col bg-white rounded-lg shadow-lg overflow-hidden w-[100%] max-w-2xl">
                    <div className="flex bg-blue-500 items-center justify-center p-6">
                        <img
                            src={LOGONSG}
                            alt="Login Illustration"    
                            className="min-w-3.5 h-auto object-contain"
                        />
                    </div>

                    <div className="p-8">
                        <h2 className="text-3xl font-bold text-center text-gray-700 mb-6">
                            Đăng Nhập
                        </h2>
                        <Form
                            name="login_form"
                            onFinish={onFinish}
                            layout="vertical"
                            autoComplete="off"
                            className="p-10"
                        >
                            <Form.Item
                                name="email"
                                rules={[
                                    { required: true, message: "Vui lòng nhập email!" },
                                    { type: "email", message: "Email không hợp lệ!" }
                                ]}
                            >
                                <Input
                                    prefix={<UserOutlined className="text-gray-400" />}
                                    placeholder="Email"
                                    className="rounded-lg"
                                    autoComplete="email" 
                                />
                            </Form.Item>

                            <Form.Item
                                name="password"
                                rules={[
                                    { required: true, message: "Vui lòng nhập mật khẩu!" },
                                    { min: 6, message: "Mật khẩu phải có ít nhất 6 ký tự!" }
                                ]}
                            >
                                <Input.Password
                                    prefix={<LockOutlined className="text-gray-400" />}
                                    placeholder="Mật khẩu"
                                    className="rounded-lg"
                                    autoComplete="current-password" 
                                />
                            </Form.Item>

                            <Form.Item className="mx-24">
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    className="w-[100%] mx-auto bg-blue-500 hover:bg-blue-600 border-none rounded-lg"
                                    loading={loading}
                                >
                                    Đăng Nhập
                                </Button>
                            </Form.Item>
                        </Form>

                        <div className="text-center mt-4">
                            <span className="text-gray-600">Chưa có tài khoản? </span>
                            <a href="/signup" className="text-blue-500 hover:underline">
                                Đăng ký ngay
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Login;
