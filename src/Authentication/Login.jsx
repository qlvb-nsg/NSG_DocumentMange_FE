/* eslint-disable no-unused-vars */
import React from "react";
import { Form, Input, Button } from "antd";
import { LockOutlined, UserOutlined } from "@ant-design/icons";
import AppHeader from "./Header";
import LOGONSG from "../assets/LOGONSG.png";

const Login = () => {
    const onFinish = (values) => {
        console.log("Form values:", values);
    };

    return (
        <>
            <AppHeader />
            <div className="flex items-center justify-center min-h-[80vh]">
                <div className="flex flex-col bg-white rounded-lg shadow-lg overflow-hidden w-[100%] max-w-2xl">
                    <div className="flex bg-blue-500 items-center justify-center p-6">
                        <img
                            src={LOGONSG}
                            alt="Login Illustration"
                            className="min-w-3.5 h-auto object-contain"
                        />
                    </div>

                    <div className="p-8 ">
                        <h2 className="text-3xl font-bold text-center text-gray-700 mb-6">
                            Đăng Nhập
                        </h2>
                        <Form
                            name="login_form"
                            onFinish={onFinish}
                            layout="vertical"
                            autoComplete="off"
                            className="p-10 "
                        >
                            <Form.Item
                                name="username"
                                rules={[
                                    { required: true, message: "Vui lòng nhập tên đăng nhập!" },
                                ]}
                            >
                                <Input
                                    prefix={<UserOutlined className="text-gray-400" />}
                                    placeholder="Tên đăng nhập / Email  "
                                    className="rounded-lg"
                                />
                            </Form.Item>

                            {/* Password */}
                            <Form.Item
                                name="password"
                                rules={[{ required: true, message: "Vui lòng nhập mật khẩu!" }]}
                            >
                                <Input.Password
                                    prefix={<LockOutlined className="text-gray-400" />}
                                    placeholder="Mật khẩu"
                                    className="rounded-lg"
                                />
                            </Form.Item>

                            {/* Submit button */}
                            <Form.Item className="mx-24">
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    className="w-[100%] mx-auto  bg-blue-500 hover:bg-blue-600 border-none rounded-lg"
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
