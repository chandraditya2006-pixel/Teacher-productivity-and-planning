import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell } from "recharts";
import { getFirestore, collection, onSnapshot, query, where } from "firebase/firestore";
import { initializeApp } from "firebase/app";
import "./Dashboard.css";

// Firebase config (replace with your config)
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function Dashboard() {
  const { uid } = useParams();
  const navigate = useNavigate();

  if (!localStorage.getItem("teacherUid")) navigate("/");

  const [lesson, setLesson] = useState("");
  const [topic, setTopic] = useState("");
  const [lessonId, setLessonId] = useState(null);
  const [test, setTest] = useState(null);
  const [analytics, setAnalytics] = useState({ totalLessons: 0, totalPPT: 0 });

  const COLORS = ["#2563eb", "#10b981"];

  // Real-time analytics
  useEffect(() => {
    const q = query(collection(db, "results"), where("teacherId", "==", uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let totalStudents = 0;
      let totalMarksSum = 0;
      let highest = 0;
      let lowest = 999999;

      snapshot.forEach((doc) => {
        const data = doc.data();
        totalStudents++;
        totalMarksSum += data.obtainedMarks;
        if (data.obtainedMarks > highest) highest = data.obtainedMarks;
        if (data.obtainedMarks < lowest) lowest = data.obtainedMarks;
      });

      const average = totalStudents > 0 ? (totalMarksSum / totalStudents).toFixed(2) : 0;

      setAnalytics((prev) => ({
        ...prev,
        totalStudents,
        highestScore: highest === 0 ? 0 : highest,
        lowestScore: lowest === 999999 ? 0 : lowest,
      }));
    });

    return () => unsubscribe();
  }, [uid]);

  const generateLesson = async () => {
    try {
      const res = await axios.post("http://localhost:5000/generate-lesson", {
        uid,
        subject: topic,
        syllabus: topic,
      });
      setLesson(res.data.lessonPlan);
      setLessonId(res.data.lessonId);
      setAnalytics((prev) => ({ ...prev, totalLessons: prev.totalLessons + 1 }));
      alert("Lesson generated!");
    } catch {
      alert("Error generating lesson");
    }
  };

  const generatePPT = async () => {
    if (!lessonId) return alert("Generate a lesson first!");
    try {
      const res = await axios.post(
        "http://localhost:5000/generate-ppt",
        { lessonPlan: lesson, lessonId },
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "lesson_slides.pptx");
      document.body.appendChild(link);
      link.click();
      setAnalytics((prev) => ({ ...prev, totalPPT: prev.totalPPT + 1 }));
    } catch {
      alert("Error generating PPT");
    }
  };

  const generateTest = async () => {
    if (!lessonId) return alert("Generate a lesson first!");
    try {
      const res = await axios.post("http://localhost:5000/generate-test", { lessonId });
      setTest(res.data);
      alert("Test generated!");
    } catch {
      alert("Error generating test");
    }
  };

  // Charts
  const barData = [
    {
      name: "Scores",
      Average: analytics.averageScore || 0,
      Highest: analytics.highestScore || 0,
      Lowest: analytics.lowestScore || 0,
    },
  ];

  const pieData = [
    { name: "Lessons", value: analytics.totalLessons || 0 },
    { name: "PPTs", value: analytics.totalPPT || 0 },
  ];

  return (
    <div className="dashboard-container">
      <div className="sidebar">
        <h2>Teacher Panel</h2>
        <p>Dashboard</p>
        <p>Generate Lesson</p>
        <p>Analytics</p>
        <p
          onClick={() => {
            localStorage.removeItem("teacherUid");
            navigate("/");
          }}
        >
          Logout
        </p>
      </div>

      <div className="main-content">
        <div className="topbar">
          <h2>Welcome, Teacher</h2>
          <p>UID: {uid}</p>
        </div>

        <div className="card-container">
          <div className="card">
            <h3>Total Lessons</h3>
            <p>{analytics.totalLessons || 0}</p>
          </div>
          <div className="card">
            <h3>PPT Generated</h3>
            <p>{analytics.totalPPT || 0}</p>
          </div>
          <div className="card">
            <h3>Students</h3>
            <p>{analytics.totalStudents || 0}</p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "50px", marginBottom: "30px" }}>
          <BarChart width={400} height={250} data={barData}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="Average" fill="#8884d8" />
            <Bar dataKey="Highest" fill="#82ca9d" />
            <Bar dataKey="Lowest" fill="#ff7300" />
          </BarChart>

          <PieChart width={300} height={250}>
            <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </div>

        <div className="input-section">
          <h3>Generate New Lesson</h3>
          <input type="text" placeholder="Enter Subject / Topic" value={topic} onChange={(e) => setTopic(e.target.value)} />
          <button onClick={generateLesson} className="primary-btn">
            Generate Lesson
          </button>
          <button onClick={generatePPT} className="secondary-btn">
            Download PPT
          </button>
          <button onClick={generateTest} className="secondary-btn">
            Generate Test
          </button>
        </div>

        <div className="lesson-preview">{lesson || "Lesson preview will appear here..."}</div>

        {test && (
          <div className="lesson-preview" style={{ marginTop: "20px" }}>
            <h3>Test Preview</h3>
            {test.questions.map((q) => (
              <p key={q.questionId}>
                {q.questionId}: {q.question} ({q.type})
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;