/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from "react";
import { Form, Input, Button, message } from "antd";
import { LockOutlined, UserOutlined } from "@ant-design/icons";
import Header from "./Header";
import LOGONSG from "../../assets/LOGONSG.png";
import { useDispatch } from "react-redux"; 
import { login } from "../../redux/authActions"; 
import { useNavigate } from "react-router-dom"; 

// Hàm lấy giá trị từ cookie
const getCookie = (name) => {
    const cookies = document.cookie.split("; ");
    const cookie = cookies.find((row) => row.startsWith(`${name}=`));
    return cookie ? cookie.split("=")[1] : null;
};

const Login = () => {
    const dispatch = useDispatch();
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    
    // Lấy accessToken từ cookie
    const accessToken = getCookie("accessToken");

    // Kiểm tra nếu đã đăng nhập thì điều hướng về dashboard
    useEffect(() => {
        if (accessToken) {
            navigate("/dashboard");
        }
    }, [accessToken, navigate]);

    const onFinish = async (values) => {    
        const { email, password } = values;

        setLoading(true);
        try {
            await dispatch(login(email, password));  
            message.success("Đăng nhập thành công!");
            navigate("/dashboard"); 
        } catch (error) {
            const errorMessage = error?.response?.data?.message || error.message || "Đăng nhập thất bại. Vui lòng kiểm tra lại!";
            message.error(errorMessage); 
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
                            <a href="/reset-password" className="text-blue-500 hover:underline">
                            Quên mật khẩu ? 
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Login;
