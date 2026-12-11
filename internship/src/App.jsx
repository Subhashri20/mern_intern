
import { Route, Routes } from "react-router-dom";

import Home from "./pages/Home";
import About from "./pages/About";
import Service from "./pages/Service";
import Contact from "./pages/Contact";
import Navbar from "./components/Navbar";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Task from "./pages/Task";
import Login from "./components/Login";
import Register from "./components/Register";
import Chat from "./components/Chat";
import AIChat from "./pages/AIChat";
import PdfChat from "./pages/PdfChat";
import SocketDemo from "./services/socketDemo";

const App = () => {
  return (
    <div className="app-shell">
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/service" element={<Service />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/task" element={<Task />} />

        <Route path="/socket" element={<SocketDemo />} />
        <Route path="/chat" element={<Chat />} />

        <Route path="/login" element={<Login />} />
        <Route path="/ai" element={<AIChat />} />
        <Route path="/pdf-chat" element={<PdfChat />} />
        <Route path="/register" element={<Register />} />
        <Route path="/products" element={<Products />} />
        <Route path="/productDetails/:id" element={<ProductDetails />} />
      </Routes>
    </div>
  );
};

export default App;
