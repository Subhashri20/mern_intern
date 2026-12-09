import axios from "axios"

const api = axios.create({
  baseURL: "https://mern-intern-1-xq7e.onrender.com",
  withCredentials: true,
})
export default api;