import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import StudentLogin from "./pages/StudentLogin";
import StudentDashboard from "./pages/StudentDashboard";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard/:uid" element={<Dashboard />} />
        <Route path="/student-login" element={<StudentLogin />} />
        <Route path="/student-dashboard/:id" element={<StudentDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;