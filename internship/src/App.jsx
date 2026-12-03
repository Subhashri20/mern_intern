//rafce-react arrow function component export
import { Route, Routes } from "react-router-dom"
import Home from "./pages/Home"
import About from "./pages/About"
import Service from "./pages/Service"
import Contact from "./pages/Contact"
import Navbar from "./components/Navbar"
import Products from "./pages/Products"
import ProductDetails from "./pages/ProductDetails"
import Task from "./pages/Task"
import Login from "./components/Login"
import Register from "./components/Register"
import AIChat from "./pages/AIChat"
const App = () => {
  return (
    <div className="app-shell">
      <Navbar/>
      <Routes>
          <Route path="/" Component={Home}/> 
          <Route path="/about" Component={About}/> 
          <Route path="/service" Component={Service}/> 
          <Route path="/contact" Component={Contact}/>
          <Route path="/task" Component={Task}/>
          <Route path="/login" Component={Login}/>
          <Route path="/ai" Component={AIChat}/>
          <Route path="/register" Component={Register}/>
          <Route path="/products" Component={Products}/>
          <Route path="/productDetails/:id" Component={ProductDetails}/>
      </Routes>
    </div>
  )
}
export default App