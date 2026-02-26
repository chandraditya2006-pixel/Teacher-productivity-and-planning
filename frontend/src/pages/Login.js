import { useState } from "react";

function Login() {
  const [uid, setUid] = useState("");

  const handleLogin = () => {
    if (!uid) return alert("Enter Teacher UID");

    localStorage.setItem("teacherUid", uid);
    window.location.href = `/dashboard/${uid}`;
  };

  return (
    <div style={styles.container}>
      <h2>Teacher Login</h2>

      <input
        type="text"
        placeholder="Enter Teacher UID"
        value={uid}
        onChange={(e) => setUid(e.target.value)}
        style={styles.input}
      />

      <button onClick={handleLogin} style={styles.button}>
        Login
      </button>

      <br /><br />

      <button
        onClick={() => window.location.href = "/student-login"}
        style={styles.studentBtn}
      >
        Student Login
      </button>
    </div>
  );
}

const styles = {
  container: {
    textAlign: "center",
    marginTop: "150px",
  },
  input: {
    padding: "10px",
    width: "250px",
    margin: "10px",
  },
  button: {
    padding: "10px 20px",
    cursor: "pointer",
    backgroundColor: "#2563eb",
    color: "white",
    border: "none",
  },
  studentBtn: {
    padding: "8px 15px",
    cursor: "pointer",
    backgroundColor: "#10b981",
    color: "white",
    border: "none",
  }
};

export default Login;