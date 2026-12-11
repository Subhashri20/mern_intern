
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.DEV
    ? "http://localhost:3000"
    : "https://mern-intern-1-xq7e.onrender.com",
  withCredentials: true,
});

export default api;
