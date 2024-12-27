import axios from "axios";

axios.defaults.withCredentials = true;

const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL, 
    timeout: 5000, 
});

axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("accessToken"); 
        if (token) {
            config.headers.Authorization = `Bearer ${token}`; 
        }
        return config; 
    },
    (error) => {
        return Promise.reject(error); 
    }
);

axiosInstance.interceptors.response.use(    
    (response) => response, 
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("accessToken");
        }
        return Promise.reject(error); 
    }
);

export default axiosInstance;
