/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from "react";
import { Form, Input, Button, message } from "antd";
import { LockOutlined, UserOutlined, LoginOutlined, UnlockOutlined } from "@ant-design/icons";
import Header from "./Header";
import { useDispatch } from "react-redux";
import { login } from "../../redux/authActions";
import { useNavigate } from "react-router-dom";
import "../../../src/App.css";

const getCookie = (name) => {
    const cookies = document.cookie.split("; ");
    const cookie = cookies.find((row) => row.startsWith(`${name}=`));
    return cookie ? cookie.split("=")[1] : null;
};

const Login = () => {
    const dispatch = useDispatch();
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const accessToken = getCookie("accessToken");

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
            const errorMessage =
                error?.response?.data?.message ||
                error.message ||
                "Đăng nhập thất bại. Vui lòng kiểm tra lại!";
            message.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Header />
            <div className="login-container">
                <div className="login-form-wrapper mb-20">
                    <Form
                        name="login_form"
                        onFinish={onFinish}
                        layout="vertical"
                        autoComplete="off"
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

                        <div className="flex flex-row gap-4  items-center ">
                   
                            <Form.Item>
                        
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    className="w-full bg-blue-500 hover:bg-blue-600 border-none rounded-lg flex items-center justify-center"
                                    loading={loading}
                                    icon={<LoginOutlined />}
                                >
                                    Đăng Nhập
                                </Button>
                              
                            </Form.Item>  

                            <Form.Item>
                                <Button
                                    type="link"
                                    className="text-white bg-cyan-900 hover:bg-cyan-700 flex items-center justify-center"
                                    icon={<UnlockOutlined />}
                                    onClick={() => navigate("/reset-password")}
                                >
                                    Quên mật khẩu?
                                </Button>
                                </Form.Item>
                        </div>
                    </Form>
                </div>
            </div>
        </>
    );
};

export default Login;
