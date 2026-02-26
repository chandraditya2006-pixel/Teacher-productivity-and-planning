import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import { PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis } from "recharts";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, onSnapshot } from "firebase/firestore";

// Firebase config
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function StudentDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [lessons, setLessons] = useState([]);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [testAnswers, setTestAnswers] = useState([]);
  const [testResult, setTestResult] = useState(null);
  const [completedLessonIds, setCompletedLessonIds] = useState([]);

  const COLORS = ["#2563eb", "#10b981"];

  // Redirect if not logged in
  useEffect(() => {
    if (!localStorage.getItem("studentId")) navigate("/student-login");
  }, [navigate]);

  // Real-time lesson updates
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "lessonPlans"), (snapshot) => {
      const allLessons = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

      setLessons(allLessons);
      const completed = allLessons.filter((l) => l.completedBy?.includes(id)).map((l) => l.id);
      setCompletedLessonIds(completed);
    });

    return () => unsubscribe();
  }, [id]);

  const selectLesson = async (lesson) => {
    setSelectedLesson(lesson);
    setTestResult(null);

    try {
      const res = await axios.get(`http://localhost:5000/test-by-lesson/${lesson.id}`);
      if (res.data) {
        setTestAnswers(Array(res.data.questions.length).fill(""));
        setSelectedLesson({ ...lesson, test: res.data });
      } else {
        setTestAnswers([]);
        setSelectedLesson({ ...lesson, test: null });
      }
    } catch (err) {
      console.log(err);
    }
  };

  const handleAnswerChange = (index, value) => {
    const updated = [...testAnswers];
    updated[index] = value;
    setTestAnswers(updated);
  };

  const submitTest = async () => {
    if (!selectedLesson?.test) return;
    try {
      const res = await axios.post("http://localhost:5000/submit-test", {
        studentId: id,
        testId: selectedLesson.test.testId,
        answers: testAnswers,
      });
      setTestResult(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const downloadPPT = async () => {
    if (!selectedLesson) return alert("Select a lesson first!");

    try {
      const res = await axios.post(
        "http://localhost:5000/generate-ppt",
        { lessonId: selectedLesson.id },
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${selectedLesson.subject}.pptx`);
      document.body.appendChild(link);
      link.click();
    } catch (err) {
      console.log("Error downloading PPT:", err);
      alert("Failed to download PPT.");
    }
  };

  const pieData = [
    { name: "Completed", value: completedLessonIds.length },
    { name: "Pending", value: lessons.length - completedLessonIds.length },
  ];

  const barData = testResult
    ? [
        { name: "Your Score", Score: testResult.obtainedMarks },
        { name: "Total Marks", Score: testResult.totalMarks },
      ]
    : [];

  return (
    <div style={{ padding: "40px" }}>
      <h2>Student Dashboard</h2>
      <p>Welcome Student: {id}</p>

      <div style={{ display: "flex", gap: "40px", marginTop: "20px" }}>
        <div style={{ flex: 1, background: "white", padding: "20px", borderRadius: "10px" }}>
          <h3>Available Lessons</h3>
          {lessons.map((lesson) => (
            <p
              key={lesson.id}
              style={{
                cursor: "pointer",
                marginBottom: "10px",
                fontWeight: completedLessonIds.includes(lesson.id) ? "bold" : "normal",
              }}
              onClick={() => selectLesson(lesson)}
            >
              {lesson.subject} {completedLessonIds.includes(lesson.id) && "(Completed)"}
            </p>
          ))}
        </div>

        {selectedLesson && (
          <div style={{ flex: 2, background: "white", padding: "20px", borderRadius: "10px", maxHeight: "80vh", overflowY: "auto" }}>
            <h3>Lesson Preview</h3>
            <pre>{selectedLesson.content || "No content available"}</pre>

            <button
              onClick={downloadPPT}
              style={{ marginTop: "10px", padding: "10px 15px", backgroundColor: "#10b981", color: "white", border: "none", borderRadius: "6px", cursor: "pointer" }}
            >
              Download PPT
            </button>

            {selectedLesson.test && (
              <>
                <h3>Attempt Test</h3>
                {selectedLesson.test.questions.map((q, idx) => (
                  <div key={q.questionId} style={{ marginBottom: "10px" }}>
                    <p>{q.question}</p>
                    <input type="text" value={testAnswers[idx]} onChange={(e) => handleAnswerChange(idx, e.target.value)} style={{ width: "100%", padding: "5px" }} />
                  </div>
                ))}
                <button
                  onClick={submitTest}
                  style={{ marginTop: "10px", padding: "10px 15px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "6px", cursor: "pointer" }}
                >
                  Submit Test
                </button>
              </>
            )}

            {testResult && (
              <div style={{ marginTop: "20px" }}>
                <h4>Test Result</h4>
                <p>Score: {testResult.obtainedMarks} / {testResult.totalMarks}</p>
                <BarChart width={300} height={200} data={barData}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="Score" fill="#2563eb" />
                </BarChart>
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ marginTop: "40px", display: "flex", justifyContent: "center" }}>
        <PieChart width={300} height={250}>
          <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8" label>
            {pieData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </div>
    </div>
  );
}

export default StudentDashboard;