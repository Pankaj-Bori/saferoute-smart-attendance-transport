import { GoogleGenAI } from "@google/genai";
import { Student, StudentStatus } from "../types";

// Safely get API key or empty string. The implementation will handle the error if key is missing.
const apiKey = process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey });

export const draftParentNotification  = async (
  type: 'delay' | 'emergency' | 'reminder',
  route: string,
  details: string
): Promise<string> => {
  // SYSTEM FALLBACK (WORKS EVEN WITHOUT AI)
  const fallbackMessage = `${type.toUpperCase()}: ${details} (Route: ${route})`;

  // If AI key is missing → return system-generated message
  if (!apiKey) return fallbackMessage;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `
      Notification Type: ${type}
      Target: ${route}
      Details: ${details}

      Task:
      Create a clear, professional parent notification message based on the above information.
      The message should be 2-3 sentences maximum, appropriate for SMS and push notifications.
      Be concise and actionable.
      `,
    });

    return response.text || fallbackMessage;
  } catch (error) {
    console.error("GenAI Error:", error);
    return fallbackMessage;
  }
};

export const generateAttendanceInsight = async (students: Student[]): Promise<string> => {
  const total = students.length;
  const absentCount = students.filter(
    s => s.status === StudentStatus.ABSENT
  ).length;
  const presentCount = students.filter(
    s => s.status === StudentStatus.PRESENT
  ).length;
  const lateCount = students.filter(
    s => s.status === StudentStatus.LATE
  ).length;
  const onBusCount = students.filter(
    s => s.status === StudentStatus.ON_BUS
  ).length;

  const attendanceRate = total > 0 ? ((presentCount + lateCount) / total) * 100 : 0;

  // RULE-BASED CORE LOGIC (SYSTEM DECISION)
  let riskLevel: "Healthy" | "Warning" | "Critical" = "Healthy";

  if (attendanceRate < 65) riskLevel = "Warning";
  if (attendanceRate < 50) riskLevel = "Critical";

  // SYSTEM FALLBACK (WORKS EVEN WITHOUT AI)
  const fallbackMessage = `Attendance Rate: ${attendanceRate.toFixed(
    1
  )}%. Status: ${riskLevel}. Manual review recommended.`;

  // If AI key is missing → return system-generated message
  if (!apiKey) return fallbackMessage;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `
      Attendance Summary (System Generated):
      - Total Students: ${total}
      - Present: ${presentCount}
      - Absent: ${absentCount}
      - Late: ${lateCount}
      - On Bus: ${onBusCount}
      - Attendance Rate: ${attendanceRate.toFixed(1)}%
      - Risk Level: ${riskLevel}

      Task:
      Convert this into a concise, professional 2-sentence
      summary for the school principal.
      Do NOT make predictions.
      Do NOT change the risk level.
      `,
    });

    return response.text || fallbackMessage;
  } catch (error) {
    console.error("GenAI Error:", error);
    return fallbackMessage;
  }
};
