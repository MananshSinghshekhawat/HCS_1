# Hospital Management System (HCS) - Project Overview

This document outlines the current architecture, technologies, and features utilized in the HCS project, along with a comprehensive list of potential future enhancements.

## 🛠️ Current Tech Stack & Tools

### Frontend
*   **Core:** React 18, Vite, TypeScript
*   **Styling:** Tailwind CSS (for modern, responsive, and premium UI)
*   **State Management:**
    *   **Redux Toolkit:** For global data (Authentication state, user info).
    *   **Zustand:** For lightweight UI state (modals, active tabs, themes).
*   **Routing:** React Router DOM (with protected route wrappers)
*   **Forms & Validation:** React Hook Form paired with Yup schema validation.
*   **Real-time Communication:** `socket.io-client`
*   **Notifications:** React-Toastify
*   **Icons:** Lucide React

### Backend
*   **Core:** Node.js, Express.js, TypeScript
*   **Database:** MongoDB with Mongoose ODM
*   **Authentication & Security:** JSON Web Tokens (JWT), bcrypt (password hashing), Helmet, CORS
*   **Real-time Communication:** Socket.io (WebSocket server)
*   **AI Integration:** OpenAI API SDK (`gpt-4o-mini` model)

--- 

## ✨ Features Currently Implemented

### 1. Robust Authentication & Authorization
*   Unified secure login portal.
*   Strict Role-Based Access Control (RBAC) separating Patients, Doctors, and Admins.
*   Stateless JWT authentication stored securely.
*   Password-hashing for database security.

### 2. Private Dashboard Profiles
*   **Patient Profile:** Tracks critical demographics (Blood Group, DOB, Gender, Address, Phone).
*   **Doctor Profile:** Tracks professional credentials (Medical College, Certificates, Clinic Address, Specialty).

### 3. Patient Consultation System
*   Detailed symptom and medical history tracking form.
*   Instant Doctor Assignment based on matching criteria and availability.

### 4. Real-Time Chat System
*   Dedicated WebSocket (Socket.io) chat rooms for Patient-Doctor consultations.
*   Real-time message delivery and UI updates.
*   Browser-native Web Speech API for voice dictation.

### 5. AI-Driven Smart Features (OpenAI)
*   **Predictive Symptom Triage:** Analyzes patient symptoms to calculate a clinical Risk Score (Red/Emergency, Yellow/Urgent, Green/Routine) and provides a rationale.
*   **Specialty Matchmaker:** Automatically deduces the required medical specialty from raw symptoms to assign the perfect doctor.
*   **Ambient Scribe & Clinical Documentation:** Summarizes the entire consultation chat transcript into a highly structured "Doctor's Note" and "Prescription Draft" using LLMs. Fallback algorithms included for API rate limits.

---

## 🚀 Potential Future Enhancements (What you can add next)

### Diagnostics & AI Imaging
*   **Medical Report OCR & Summarizer:** Allow patients to upload photos of old blood reports or prescriptions. The system can use Tesseract.js or Google Vision API to extract the text data, then pass it to the OpenAI API to generate a concise 3-line clinical summary for the doctor, saving them review time.
*   **DICOM Viewer (Lite):** Integrate a basic DICOM image viewer (e.g., using `cornerstone.js` or `dwv`) directly into the dashboard. Patients can upload `.dcm` X-ray or MRI scans, and doctors can natively pan, zoom, and rotate the scans in the browser.

### Advanced Consultation
*   **WebRTC Video/Audio Calls:** Allow doctors and patients to have live video consultations directly within the app, upgrading from text/voice dictation.
*   **Advanced Calendar & Scheduling:** Implement an interactive calendar (e.g., `react-big-calendar`) where doctors block out specific time slots and patients book precise appointments rather than instant algorithmic assignment.
*   **EHR PDF Export:** Add a feature to generate and download beautifully formatted PDF files of the AI Clinical Notes and Prescriptions (using libraries like `jspdf` or `pdfmake`).

### Notifications & Reminders
*   **Email & SMS Integration:** Integrate **SendGrid** (Email) or **Twilio** (SMS) to send appointment confirmations, password reset links, and daily medication reminders.
*   **Push Notifications:** Use PWA features or Firebase Cloud Messaging to send alerts when the doctor replies in the chat.

### Financials & E-Commerce
*   **Payment Gateway Integration:** Implement **Stripe** or **Razorpay** so patients can pay consultation fees before entering the chat room or booking the appointment.
*   **Pharmacy/Lab Integration:** Allow doctors to click a button to send the AI-generated prescription directly to an integrated online pharmacy API or book a blood test.

### Security & UX Upgrades
*   **Two-Factor Authentication (2FA):** Add an extra layer of security using Google Authenticator (TOTP) for doctor and admin accounts.
*   **Multilingual Support (i18n):** Integrate `react-i18next` to translate the application into multiple languages for a diverse patient base.
*   **Dark Mode Toggle:** Implement a system-wide dark mode for the dashboards for better accessibility and user preference.
