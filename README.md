# 🚌📊 SafeRoute – Smart Attendance & Transport Management System

SafeRoute is a web-based system designed to help educational institutions manage **student attendance** and **school transport communication** in a structured, reliable, and transparent way.
The project combines **rule-based logic** with **limited AI assistance** to improve clarity and efficiency without over-reliance on automation.

---

## 📌 Problem Statement

Educational institutions often face challenges such as:

* Tracking daily attendance accurately
* Identifying attendance risk early
* Communicating transport delays or emergencies to parents quickly

Traditional systems are either fully manual or overly automated without transparency.
SafeRoute addresses this gap by providing a **hybrid system** that is reliable, explainable, and easy to use.

---

## 🎯 Objectives

* Monitor student attendance effectively
* Highlight attendance risk levels using predefined rules
* Assist administrators with clear summaries
* Help draft parent notifications for transport-related events
* Ensure system reliability even when AI services are unavailable

---

## 🛠️ Tech Stack

* **Frontend:** React + TypeScript
* **Build Tool:** Vite
* **UI & Icons:** Tailwind CSS, Lucide Icons
* **Notifications:** react-hot-toast
* **AI Integration:** Google Generative AI (Gemini)
* **Architecture:** Component-based, service-oriented

---

## 🧠 System Design Overview

The system follows a **hybrid design approach**:

### 1️⃣ Rule-Based Core (Primary)

* Attendance percentage calculation
* Risk level classification (Healthy / Warning / Critical)
* Decision-making and system control

### 2️⃣ AI-Assisted Layer (Secondary)

* Converts system-generated data into human-readable summaries
* Drafts polite and professional parent notification messages

> **Important:** AI does not make decisions.
> All critical logic is handled by deterministic, rule-based code.

---

## 🤖 AI Integration

AI is used **only as an assistive tool**, not as a decision-maker.

### AI Features:

* **Attendance Insight Summary**
  Generates a concise, professional explanation of attendance status for administrators.

* **Parent Notification Drafting**
  Creates draft SMS-style messages for transport delays, emergencies, or reminders.

### AI Safety Measures:

* Rule-based logic runs before any AI call
* Fallback system messages are used if AI is unavailable
* All AI outputs are reviewed before use

```text
If AI fails → the system still works normally.
```

---

## 📂 Key Features

* 📊 Attendance monitoring with risk levels
* 🧾 AI-generated summaries for principals
* 🚌 Transport delay & emergency communication
* ✍️ AI-assisted message drafting (admin-reviewed)
* 📜 Broadcast history tracking
* 🔐 Transparent and explainable logic

---

## 📸 Application Screens (Suggested)

* Dashboard overview
* Attendance insight summary
* Notification drafting panel
* Live message preview
* Broadcast history

*(Screenshots can be added here for documentation or presentation.)*

**live link**: https://vercel.com/pankaj-boris-projects/saferoute-smart-attendance-transport1
---

## ⚠️ Limitations

* Uses mock / sample data for demonstration
* AI does not learn from historical data
* Message delivery is simulated, not real-time

---

## 🚀 Future Scope

* Integration with real attendance databases
* Real-time GPS-based bus tracking
* Secure SMS and email gateway integration
* Role-based access control (Admin / Teacher / Transport Staff)
* Advanced analytics using real institutional datasets

---

## 🎓 Academic Declaration

This project was designed and implemented manually by the student.
AI tools were used **only for assistance in generating summaries and message drafts**, while system design, logic, data flow, and implementation were completed independently.

---

## 👤 Author

**Name:** Pankaj Bori
**Project Type:** Academic / Final Year / Mini Project
**Domain:** Smart Systems, AI-Assisted Applications

