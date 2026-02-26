import { useState } from "react";

function StudentLogin() {
  const [studentId, setStudentId] = useState("");

  const handleLogin = () => {
    if (!studentId) return alert("Enter Student ID");

    localStorage.setItem("studentId", studentId);
    window.location.href = `/student-dashboard/${studentId}`;
  };

  return (
    <div style={{ textAlign: "center", marginTop: "150px" }}>
      <h2>Student Login</h2>

      <input
        type="text"
        placeholder="Enter Student ID"
        value={studentId}
        onChange={(e) => setStudentId(e.target.value)}
        style={{ padding: "10px", width: "250px" }}
      />

      <br /><br />

      <button
        onClick={handleLogin}
        style={{
          padding: "10px 20px",
          backgroundColor: "#10b981",
          color: "white",
          border: "none",
        }}
      >
        Login
      </button>
    </div>
  );
}

export default StudentLogin;