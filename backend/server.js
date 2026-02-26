// ===============================
// IMPORTS
// ===============================
const express = require("express");
const cors = require("cors");
const { exec } = require("child_process");
const path = require("path");
const admin = require("firebase-admin");

// ===============================
// FIREBASE INIT
// ===============================
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

// ===============================
// APP CONFIG
// ===============================
const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;

// ===============================
// ✅ Generate Lesson Plan
// ===============================
app.post("/generate-lesson", async (req, res) => {
  try {
    const { uid, subject, syllabus } = req.body;

    if (!uid || !subject || !syllabus) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const topics = syllabus.split(",").map(t => t.trim());

    let lessonPlan = `
📚 SUBJECT: ${subject}

==============================
🎯 LEARNING OBJECTIVES
==============================
`;

    topics.forEach((topic, i) => {
      lessonPlan += `\n${i + 1}. Understand the concept of ${topic}\n`;
    });

    lessonPlan += `
==============================
👨‍🏫 TEACHING STRATEGY
==============================
- Begin with real-life examples.
- Explain theory step-by-step.
- Solve example problems.
- Encourage student interaction.

==============================
📝 CLASSROOM ACTIVITIES
==============================
`;

    topics.forEach((topic) => {
      lessonPlan += `- Group discussion on ${topic}\n`;
      lessonPlan += `- Practice problems on ${topic}\n`;
    });

    lessonPlan += `
==============================
📖 HOMEWORK
==============================
- Solve 5 problems from each topic.
- Prepare short notes for revision.

==============================
📊 ASSESSMENT QUESTIONS
==============================
`;

    topics.forEach((topic, i) => {
      lessonPlan += `${i + 1}. Explain ${topic} with an example.\n`;
    });

    const docRef = await db.collection("lessonPlans").add({
      teacherId: uid,
      subject,
      syllabus,
      lessonPlan,
      createdAt: new Date(),
    });

    res.json({
      message: "Lesson Plan Generated Successfully",
      lessonPlan,
      lessonId: docRef.id,
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===============================
// ✅ Generate PPT
// ===============================
app.post("/generate-ppt", async (req, res) => {
  try {
    const { lessonPlan, lessonId } = req.body;

    if (!lessonPlan || !lessonId) {
      return res.status(400).json({ error: "Lesson plan and lesson ID required" });
    }

    const safeText = lessonPlan.replace(/"/g, '\\"');

    exec(
      `python generate_ppt.py "${safeText}"`,
      { cwd: __dirname },
      async (error) => {
        if (error) return res.status(500).json({ error: "PPT generation failed" });

        const filePath = path.join(__dirname, "lesson_slides.pptx");

        await db.collection("lessonPlans").doc(lessonId).update({
          pptPath: filePath,
          updatedAt: new Date(),
        });

        res.download(filePath);
      }
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===============================
// ✅ Get Lesson by ID
// ===============================
app.get("/lesson/:lessonId", async (req, res) => {
  try {
    const doc = await db.collection("lessonPlans").doc(req.params.lessonId).get();
    if (!doc.exists) return res.status(404).json({ error: "Lesson not found" });

    res.json(doc.data());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===============================
// ✅ Generate Test
// ===============================
app.post("/generate-test", async (req, res) => {
  try {
    const { lessonId, numQuestions = 5 } = req.body;

    const lessonDoc = await db.collection("lessonPlans").doc(lessonId).get();
    if (!lessonDoc.exists) return res.status(404).json({ error: "Lesson not found" });

    const lesson = lessonDoc.data();
    const topics = lesson.syllabus.split(",").map(t => t.trim());

    const questions = topics.slice(0, numQuestions).map((topic, i) => ({
      questionId: `Q${i + 1}`,
      question: `Explain the concept of ${topic}`,
      type: "short-answer",
      correctAnswer: `Basic explanation of ${topic}`
    }));

    const testDoc = await db.collection("tests").add({
      lessonId,
      teacherId: lesson.teacherId,
      questions,
      createdAt: new Date()
    });

    res.json({
      message: "Test generated",
      testId: testDoc.id,
      questions
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===============================
// ✅ Get Test for Student
// ===============================
app.get("/test/:testId", async (req, res) => {
  try {
    const doc = await db.collection("tests").doc(req.params.testId).get();
    if (!doc.exists) return res.status(404).json({ error: "Test not found" });

    const test = doc.data();

    const studentQuestions = test.questions.map(q => ({
      questionId: q.questionId,
      question: q.question,
      type: q.type
    }));

    res.json({ testId: req.params.testId, questions: studentQuestions });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===============================
// ✅ Submit Test
// ===============================
app.post("/submit-test", async (req, res) => {
  try {
    const { studentId, testId, answers } = req.body;

    const testDoc = await db.collection("tests").doc(testId).get();
    if (!testDoc.exists) return res.status(404).json({ error: "Test not found" });

    const test = testDoc.data();

    let obtainedMarks = 0;

    test.questions.forEach((q, i) => {
      if (
        answers[i] &&
        answers[i].trim().toLowerCase() ===
          q.correctAnswer.toLowerCase()
      ) {
        obtainedMarks++;
      }
    });

    const totalMarks = test.questions.length;
    const percentage = ((obtainedMarks / totalMarks) * 100).toFixed(2);

    const resultDoc = await db.collection("results").add({
      studentId,
      testId,
      lessonId: test.lessonId,
      teacherId: test.teacherId,
      obtainedMarks,
      totalMarks,
      percentage: Number(percentage),
      submittedAt: new Date(),
    });

    res.json({
      message: "Test submitted successfully",
      obtainedMarks,
      totalMarks,
      percentage,
      resultId: resultDoc.id
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===============================
// ✅ Teacher Dashboard
// ===============================
app.get("/dashboard/:teacherId", async (req, res) => {
  try {
    const testsSnapshot = await db.collection("tests")
      .where("teacherId", "==", req.params.teacherId)
      .get();

    const testIds = testsSnapshot.docs.map(doc => doc.id);

    const resultsSnapshot = await db.collection("results").get();

    let totalStudents = 0;
    let totalMarksSum = 0;

    resultsSnapshot.forEach(doc => {
      const data = doc.data();
      if (testIds.includes(data.testId)) {
        totalStudents++;
        totalMarksSum += data.obtainedMarks;
      }
    });

    const average = totalStudents > 0
      ? (totalMarksSum / totalStudents).toFixed(2)
      : 0;

    res.json({
      totalTests: testIds.length,
      totalStudents,
      averageScore: average,
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===============================
// START SERVER
// ===============================
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});